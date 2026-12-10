import { CLOUD_STARTERS, SOFTWARE_STARTERS } from './constants';

/** A real release identifier, e.g. 26.11.0.cl or 26.3.0.sw. */
const RELEASE_RE = /^\d+\.\d+\.\d+\.(cl|sw)$/;

export const isRelease = (value: string | null | undefined): value is string =>
  !!value && RELEASE_RE.test(value);

/**
 * The reader's release, used as `environment.clusterVersion`. Sources, in order:
 *  1. URL path segment 2 (/cloud/26.11.0.cl/page.html, /software/26.3.0.sw/page.html)
 *  2. the version menu toggle's text
 *  3. undefined (backend then serves the newest Cloud docs, correct for /home/ pages)
 * A wrong value on a Software page yields Cloud answers, so anything that is not exactly a release is rejected.
 */
export function releaseFromLocation(pathname: string, menuText?: string | null): string | undefined {
  const segment = pathname.split('/').filter(Boolean)[1];
  if (isRelease(segment)) return segment;
  const text = menuText?.trim();
  if (isRelease(text)) return text;
  return undefined;
}

/** Reads the live page. Called at send time because the reader can switch versions between questions. */
export function currentRelease(): string | undefined {
  const toggle = document.querySelector('.version-menu-toggle');
  return releaseFromLocation(window.location.pathname, toggle?.textContent);
}

/** Static starter questions per product line (the backend's suggested-questions endpoint is dev-docs only). */
export function starterQuestions(release: string | undefined): string[] {
  return release?.endsWith('.sw') ? SOFTWARE_STARTERS : CLOUD_STARTERS;
}
