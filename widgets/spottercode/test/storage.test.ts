import { beforeEach, describe, expect, it, vi } from 'vitest';
import { STORAGE_KEY } from '../src/constants';
import { isPageReload, loadState, saveState } from '../src/storage';

const navType = (type: string | undefined) =>
  vi.spyOn(performance, 'getEntriesByType').mockReturnValue(type ? [{ type } as PerformanceNavigationTiming] : []);

describe('storage', () => {
  beforeEach(() => { sessionStorage.clear(); vi.restoreAllMocks(); });

  it('restores the conversation on a normal navigation', () => {
    navType('navigate');
    saveState({ isOpen: true, messages: [{ role: 'user', content: 'hi' }] });
    expect(loadState()).toEqual({ isOpen: true, messages: [{ role: 'user', content: 'hi' }] });
  });
  it('clears the conversation on a hard reload', () => {
    navType('navigate');
    saveState({ isOpen: true, messages: [{ role: 'user', content: 'hi' }] });
    navType('reload');
    expect(isPageReload()).toBe(true);
    expect(loadState()).toEqual({ isOpen: false, messages: [] });
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
  });
  it('removes the key when there is nothing to keep', () => {
    saveState({ isOpen: true, messages: [] });
    expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull();
    saveState({ isOpen: false, messages: [] });
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull();
  });
  it('tolerates corrupt data, missing entries and a throwing store', () => {
    navType(undefined);
    expect(isPageReload()).toBe(false);
    sessionStorage.setItem(STORAGE_KEY, '{nope');
    expect(loadState()).toEqual({ isOpen: false, messages: [] });
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ isOpen: 1, messages: 'x' }));
    expect(loadState()).toEqual({ isOpen: true, messages: [] });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    expect(() => saveState({ isOpen: true, messages: [] })).not.toThrow();
    vi.spyOn(performance, 'getEntriesByType').mockImplementation(() => { throw new Error('x'); });
    expect(isPageReload()).toBe(false);
  });
});
