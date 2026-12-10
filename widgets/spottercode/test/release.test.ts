import { describe, expect, it } from 'vitest';
import { releaseFromLocation, starterQuestions, currentRelease } from '../src/release';

describe('releaseFromLocation', () => {
  it('reads a Cloud release from the path', () => {
    expect(releaseFromLocation('/cloud/26.11.0.cl/a.html')).toBe('26.11.0.cl');
  });
  it('reads a Software release from the path', () => {
    expect(releaseFromLocation('/software/26.3.0.sw/a.html')).toBe('26.3.0.sw');
  });
  it('prefers the path over the version menu text', () => {
    expect(releaseFromLocation('/cloud/26.11.0.cl/a.html', '26.3.0.sw')).toBe('26.11.0.cl');
  });
  it('falls back to the version menu text, then undefined, for /home/ pages', () => {
    expect(releaseFromLocation('/home/', ' 26.11.0.cl ')).toBe('26.11.0.cl');
    expect(releaseFromLocation('/home/', 'latest')).toBeUndefined();
    expect(releaseFromLocation('/home/')).toBeUndefined();
    expect(releaseFromLocation('/home/', null)).toBeUndefined();
  });
  it('rejects a malformed release (four numeric parts)', () => {
    expect(releaseFromLocation('/cloud/26.11.0.1.cl/')).toBeUndefined();
    expect(releaseFromLocation('/cloud/26.11.0.1.cl/', '26.11.0.cl')).toBe('26.11.0.cl');
  });
  it('rejects other suffixes and the first segment', () => {
    expect(releaseFromLocation('/cloud/26.11.0.xx/a.html')).toBeUndefined();
    expect(releaseFromLocation('/26.11.0.cl/a.html')).toBeUndefined();
    expect(releaseFromLocation('/')).toBeUndefined();
  });
});

describe('currentRelease', () => {
  it('reads the version menu toggle from the document', () => {
    document.body.innerHTML = '<button class="version-menu-toggle">26.3.0.sw</button>';
    expect(currentRelease()).toBe('26.3.0.sw'); // jsdom path is "/", so the menu is the source
    document.body.innerHTML = '';
    expect(currentRelease()).toBeUndefined();
  });
});

describe('starterQuestions', () => {
  it('adds the Linux shell question for Software only', () => {
    expect(starterQuestions('26.3.0.sw')).toContain('How do I log in to the Linux shell?');
    expect(starterQuestions('26.11.0.cl')).not.toContain('How do I log in to the Linux shell?');
    expect(starterQuestions(undefined)).toContain('How do I schedule a Liveboard?');
  });
});
