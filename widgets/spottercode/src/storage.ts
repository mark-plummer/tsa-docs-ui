import { STORAGE_KEY } from './constants';
import type { Message } from './types';

export type PersistedState = { isOpen: boolean; messages: Message[] };

export const isPageReload = (): boolean => {
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    return nav?.type === 'reload';
  } catch {
    return false;
  }
};

/**
 * Antora pages are full page loads, so sessionStorage is what carries the conversation across pages.
 * A hard reload clears it.
 */
export function loadState(): PersistedState {
  const empty: PersistedState = { isOpen: false, messages: [] };
  try {
    if (isPageReload()) {
      sessionStorage.removeItem(STORAGE_KEY);
      return empty;
    }
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (!saved) return empty;
    const parsed = JSON.parse(saved);
    return {
      isOpen: !!parsed.isOpen,
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
    };
  } catch {
    return empty;
  }
}

export function saveState(state: PersistedState): void {
  try {
    if (!state.isOpen && state.messages.length === 0) sessionStorage.removeItem(STORAGE_KEY);
    else sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable (private mode, quota): the conversation just won't persist */
  }
}
