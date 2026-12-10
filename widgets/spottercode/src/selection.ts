/**
 * "Ask SpotLine AI" call-to-action on text selected inside the article. It lives in the page's light DOM
 * (it is positioned against the selection), so it has its own prefixed class and a small injected style.
 */
import { ASSISTANT_NAME } from './constants';

export const ARTICLE_SELECTOR = 'article.doc';
const CTA_CLASS = 'spottercode-ask-cta';
const HOST_ID = 'spottercode-root';

const CTA_CSS = `
.${CTA_CLASS}{position:fixed;z-index:2147483000;display:inline-flex;align-items:center;gap:6px;padding:7px 14px;
font:500 13px/1 var(--body-font-family,sans-serif);color:#2770ef;background:var(--panel-background,#fff);
border:1px solid var(--panel-border-color,#e1e1e1);border-radius:100px;cursor:pointer;white-space:nowrap;
box-shadow:0 4px 16px rgba(25,35,49,.16)}
.${CTA_CLASS}:hover{box-shadow:0 8px 24px rgba(25,35,49,.24)}
.${CTA_CLASS}::before{content:'';width:14px;height:14px;background:currentColor;
-webkit-mask:var(--sc-spark) center/contain no-repeat;mask:var(--sc-spark) center/contain no-repeat}
:root[data-theme='dark'] .${CTA_CLASS}{color:#71a1f4}
@media (prefers-color-scheme:dark){:root:not([data-theme='light']) .${CTA_CLASS}{color:#71a1f4}}
@media print{.${CTA_CLASS}{display:none}}
`;

const SPARK =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 18'><path d='M7.5 3.5l1.3 3.7 3.7 1.3-3.7 1.3-1.3 3.7-1.3-3.7L2.5 8.5l3.7-1.3zM14 1.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z'/></svg>\")";

/** Returns the selected text if the whole selection is inside the article body, otherwise ''. */
export function selectedArticleText(sel: Selection | null): string {
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return '';
  const inArticle = (n: Node | null) => !!(n && (n instanceof Element ? n : n.parentElement)?.closest(ARTICLE_SELECTOR));
  if (!inArticle(sel.anchorNode) || !inArticle(sel.focusNode)) return '';
  return sel.toString().trim();
}

export function bindSelectionCta(): () => void {
  const style = document.createElement('style');
  style.textContent = CTA_CSS;
  document.head.appendChild(style);

  let cta: HTMLButtonElement | null = null;
  let text = '';
  let downX = 0;
  let downY = 0;

  const hide = () => {
    cta?.remove();
    cta = null;
  };

  const onMouseDown = (e: MouseEvent) => {
    downX = e.clientX;
    downY = e.clientY;
    if ((e.target as Element | null)?.closest?.(`.${CTA_CLASS}`)) return;
    hide();
  };

  const onMouseUp = (e: MouseEvent) => {
    const target = e.target as Element | null;
    if (target?.closest?.(`.${CTA_CLASS}, #${HOST_ID}`)) return;
    if (Math.abs(e.clientX - downX) <= 3 && Math.abs(e.clientY - downY) <= 3) return; // plain click
    const sel = window.getSelection();
    text = selectedArticleText(sel);
    if (!text || !sel) return hide();

    const rect = sel.getRangeAt(0).getBoundingClientRect();
    hide();
    cta = document.createElement('button');
    cta.type = 'button';
    cta.className = CTA_CLASS;
    cta.style.setProperty('--sc-spark', SPARK);
    cta.textContent = `Ask ${ASSISTANT_NAME}`;
    const headerBottom = parseInt(document.getElementById(HOST_ID)?.style.getPropertyValue('--sc-top') ?? '0', 10) || 0;
    cta.style.top = `${Math.max(headerBottom + 4, rect.top - 42)}px`;
    cta.style.left = `${Math.max(8, Math.min(e.clientX - 80, window.innerWidth - 180))}px`;
    cta.addEventListener('click', () => {
      const quoted = text;
      hide();
      window.getSelection()?.removeAllRanges();
      window.dispatchEvent(new CustomEvent('spotter-code-ask', { detail: { quotedText: quoted } }));
    });
    document.body.appendChild(cta);
  };

  document.addEventListener('mousedown', onMouseDown);
  document.addEventListener('mouseup', onMouseUp);
  return () => {
    document.removeEventListener('mousedown', onMouseDown);
    document.removeEventListener('mouseup', onMouseUp);
    hide();
    style.remove();
  };
}
