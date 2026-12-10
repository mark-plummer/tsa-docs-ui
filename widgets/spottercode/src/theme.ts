/**
 * The site sets <html data-theme="light|dark"> only when the reader picked a theme; otherwise it follows
 * the OS (`prefers-color-scheme`). Mirror whichever applies onto the widget host.
 */
export type Theme = 'light' | 'dark';

export function resolveTheme(root: HTMLElement, prefersDark: boolean): Theme {
  const attr = root.dataset.theme;
  if (attr === 'dark' || attr === 'light') return attr;
  return prefersDark ? 'dark' : 'light';
}

/** Keeps `host[data-theme]` in step with the site. Returns a cleanup function. */
export function syncTheme(host: HTMLElement, root: HTMLElement = document.documentElement): () => void {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const apply = () => {
    const theme = resolveTheme(root, mq.matches);
    if (host.dataset.theme !== theme) host.dataset.theme = theme;
  };
  apply();
  // <html> never remounts, so one observer on it is enough.
  const observer = new MutationObserver(apply);
  observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  mq.addEventListener('change', apply);
  return () => {
    observer.disconnect();
    mq.removeEventListener('change', apply);
  };
}
