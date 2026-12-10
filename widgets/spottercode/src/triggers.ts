/**
 * The header's SpotLine AI button (.ask-ai-btn) and #ask-ai-input are what Kapa used to bind. Delegate
 * from the document so they work however the header is rendered. When this widget is enabled the
 * template does not load Kapa, so only one panel ever opens.
 */
export const TRIGGER_SELECTOR = '.ask-ai-btn, #ask-ai-input';

export function bindTriggers(): () => void {
  const handler = (e: Event) => {
    const target = e.target as Element | null;
    if (!target?.closest?.(TRIGGER_SELECTOR)) return;
    e.preventDefault(); // the button is <a href="#">
    // The button toggles (a second click closes an open panel); the input only ever opens it, since clicking back
    // into a text box you are typing in shouldn't dismiss the panel.
    const isButton = !!target.closest('.ask-ai-btn');
    window.dispatchEvent(new CustomEvent(isButton ? 'spottercode-toggle' : 'spottercode-open'));
  };
  document.addEventListener('click', handler);
  return () => document.removeEventListener('click', handler);
}
