import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveTheme, syncTheme } from '../src/theme';
import { measureHeaderBottom, syncHeaderOffset } from '../src/layout';
import { bindTriggers } from '../src/triggers';
import { bindSelectionCta, selectedArticleText } from '../src/selection';

const mockMatchMedia = (matches: boolean) => {
  const listeners: Array<() => void> = [];
  const mq = {
    matches,
    addEventListener: (_: string, l: () => void) => listeners.push(l),
    removeEventListener: vi.fn(),
  };
  vi.stubGlobal('matchMedia', () => mq);
  return { mq, fire: () => listeners.forEach((l) => l()) };
};

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('data-theme');
});

describe('theme', () => {
  it('uses data-theme when present, else the OS preference', () => {
    const html = document.documentElement;
    expect(resolveTheme(html, true)).toBe('dark');
    expect(resolveTheme(html, false)).toBe('light');
    html.dataset.theme = 'light';
    expect(resolveTheme(html, true)).toBe('light');
    html.dataset.theme = 'dark';
    expect(resolveTheme(html, false)).toBe('dark');
  });

  it('mirrors live changes of <html data-theme> and of the OS setting onto the host', async () => {
    const { mq, fire } = mockMatchMedia(false);
    const host = document.createElement('div');
    const stop = syncTheme(host);
    expect(host.dataset.theme).toBe('light');
    document.documentElement.dataset.theme = 'dark';
    await new Promise((r) => setTimeout(r, 0));
    expect(host.dataset.theme).toBe('dark');
    document.documentElement.removeAttribute('data-theme');
    (mq as { matches: boolean }).matches = true;
    fire();
    expect(host.dataset.theme).toBe('dark');
    stop();
    expect(mq.removeEventListener).toHaveBeenCalled();
  });
});

describe('layout', () => {
  const header = (selector: string, bottom: number) => {
    const el = document.createElement('div');
    el.className = selector;
    el.getBoundingClientRect = () => ({ bottom }) as DOMRect;
    document.body.appendChild(el);
    return el;
  };

  it('measures the lowest visible fixed header edge', () => {
    expect(measureHeaderBottom()).toBe(0);
    header('navbar', 63);
    const subnav = header('subnav', 110.4);
    expect(measureHeaderBottom()).toBe(111);
    subnav.style.display = 'none';
    expect(measureHeaderBottom()).toBe(63);
  });

  it('publishes --sc-top on the host and updates on resize', async () => {
    header('navbar', 63);
    const host = document.createElement('div');
    const stop = syncHeaderOffset(host);
    expect(host.style.getPropertyValue('--sc-top')).toBe('63px');
    window.dispatchEvent(new Event('resize'));
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    stop();
  });
});

describe('triggers', () => {
  it('toggles from .ask-ai-btn, opens from #ask-ai-input, and prevents navigation', () => {
    document.body.innerHTML = '<a class="ask-ai-btn" href="#"><span id="inner">x</span></a><input id="ask-ai-input"><p id="other">y</p>';
    const opened = vi.fn();
    const toggled = vi.fn();
    window.addEventListener('spottercode-open', opened);
    window.addEventListener('spottercode-toggle', toggled);
    const stop = bindTriggers();
    const click = (sel: string) => {
      const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
      document.querySelector(sel)!.dispatchEvent(ev);
      return ev.defaultPrevented;
    };
    expect(click('#inner')).toBe(true);
    expect(click('#ask-ai-input')).toBe(true);
    expect(click('#other')).toBe(false);
    // the button toggles; the input only opens
    expect(toggled).toHaveBeenCalledTimes(1);
    expect(opened).toHaveBeenCalledTimes(1);
    stop();
    click('.ask-ai-btn');
    expect(toggled).toHaveBeenCalledTimes(1);
    window.removeEventListener('spottercode-open', opened);
    window.removeEventListener('spottercode-toggle', toggled);
  });
});

describe('selection', () => {
  const selectionOf = (anchor: Node | null, focus: Node | null, text: string, collapsed = false) =>
    ({ rangeCount: 1, isCollapsed: collapsed, anchorNode: anchor, focusNode: focus, toString: () => text }) as unknown as Selection;

  it('only offers select-to-ask inside article.doc', () => {
    document.body.innerHTML = '<nav id="nav">Menu</nav><main class="article"><article class="doc"><p id="p">Body text</p></article></main>';
    const p = document.getElementById('p')!.firstChild;
    const nav = document.getElementById('nav')!.firstChild;
    expect(selectedArticleText(selectionOf(p, p, '  Body  '))).toBe('Body');
    expect(selectedArticleText(selectionOf(nav, nav, 'Menu'))).toBe('');
    expect(selectedArticleText(selectionOf(p, nav, 'mixed'))).toBe('');
    expect(selectedArticleText(selectionOf(p, p, '', true))).toBe('');
    expect(selectedArticleText(null)).toBe('');
  });

  it('shows the CTA after a drag-select in the article and dispatches the quote on click', () => {
    document.body.innerHTML = '<article class="doc"><p id="p">Body text</p></article>';
    const p = document.getElementById('p')!;
    const range = { getBoundingClientRect: () => ({ top: 300 }) } as Range;
    vi.spyOn(window, 'getSelection').mockReturnValue({
      rangeCount: 1, isCollapsed: false, anchorNode: p.firstChild, focusNode: p.firstChild,
      toString: () => 'Body text', getRangeAt: () => range, removeAllRanges: vi.fn(),
    } as unknown as Selection);
    const asked = vi.fn();
    window.addEventListener('spotter-code-ask', asked as EventListener);
    const stop = bindSelectionCta();

    p.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 10, clientY: 10 }));
    p.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: 10, clientY: 10 })); // plain click
    expect(document.querySelector('.spottercode-ask-cta')).toBeNull();

    p.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 10, clientY: 10 }));
    p.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: 200, clientY: 10 }));
    const cta = document.querySelector<HTMLButtonElement>('.spottercode-ask-cta')!;
    expect(cta.textContent).toBe('Ask SpotLine AI');
    cta.click();
    expect(asked).toHaveBeenCalledTimes(1);
    expect((asked.mock.calls[0][0] as CustomEvent).detail).toEqual({ quotedText: 'Body text' });
    expect(document.querySelector('.spottercode-ask-cta')).toBeNull();

    // a new mousedown elsewhere dismisses an open CTA
    p.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientX: 10, clientY: 10 }));
    p.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, clientX: 200, clientY: 10 }));
    expect(document.querySelector('.spottercode-ask-cta')).not.toBeNull();
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    expect(document.querySelector('.spottercode-ask-cta')).toBeNull();
    stop();
    window.removeEventListener('spotter-code-ask', asked as EventListener);
    vi.restoreAllMocks();
  });
});
