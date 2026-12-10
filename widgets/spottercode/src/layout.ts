/**
 * The panel and chip must sit below the fixed site header, whose height changes between desktop and
 * mobile and between layouts (the subnav is only shown on some). Measure it instead of hard-coding it
 * and publish it as --sc-top on the host.
 */
const HEADER_SELECTORS = ['.header', '.navbar', '.subnav'];

export function measureHeaderBottom(doc: Document = document): number {
  let bottom = 0;
  for (const selector of HEADER_SELECTORS) {
    const el = doc.querySelector<HTMLElement>(selector);
    if (!el) continue;
    const style = getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') continue;
    bottom = Math.max(bottom, Math.ceil(el.getBoundingClientRect().bottom));
  }
  return Math.max(0, bottom);
}

export function syncHeaderOffset(host: HTMLElement): () => void {
  let frame = 0;
  const update = () => {
    frame = 0;
    host.style.setProperty('--sc-top', `${measureHeaderBottom()}px`);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  update();
  window.addEventListener('resize', schedule);
  window.addEventListener('scroll', schedule, { passive: true });
  const ro = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(schedule);
  HEADER_SELECTORS.forEach((s) => {
    const el = document.querySelector(s);
    if (el) ro?.observe(el);
  });
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('resize', schedule);
    window.removeEventListener('scroll', schedule);
    ro?.disconnect();
  };
}
