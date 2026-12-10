import { createRoot } from 'react-dom/client';
import { Assistant } from './Assistant';
import { syncHeaderOffset } from './layout';
import { bindSelectionCta } from './selection';
import { syncTheme } from './theme';
import { bindTriggers } from './triggers';
import widgetCss from './styles/index.scss?inline';

const HOST_ID = 'spottercode-root';

function mount() {
  if (document.getElementById(HOST_ID)) return; // already mounted (script included twice)

  // site.css has global element selectors (a, button, pre, code, ul...) that would restyle the panel, so the
  // widget lives in a Shadow DOM. CSS custom properties and @font-face (Geist) still reach into it.
  const host = document.createElement('div');
  host.id = HOST_ID;
  host.className = 'hide-for-print';
  const shadow = host.attachShadow({ mode: 'open' });
  const style = document.createElement('style');
  style.textContent = widgetCss;
  const app = document.createElement('div');
  app.className = 'fa-root';
  shadow.append(style, app);
  document.body.appendChild(host);

  // Typing in the panel must not trigger the site's document-level keyboard shortcuts.
  const stopTyping = (e: Event) => {
    const t = e.composedPath()[0] as HTMLElement | undefined;
    if (t && (t.tagName === 'TEXTAREA' || t.tagName === 'INPUT')) e.stopPropagation();
  };
  ['keydown', 'keyup', 'keypress'].forEach((type) => host.addEventListener(type, stopTyping));

  syncTheme(host);
  syncHeaderOffset(host);
  bindTriggers();
  bindSelectionCta();
  createRoot(app).render(<Assistant />);
}

// Load after the page is ready and the browser is idle so it never costs page render.
const start = () => ('requestIdleCallback' in window ? window.requestIdleCallback(mount, { timeout: 2000 }) : setTimeout(mount, 200));
if (document.readyState === 'complete') start();
else window.addEventListener('load', start, { once: true });
