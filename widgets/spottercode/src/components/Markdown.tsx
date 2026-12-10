import { memo, useMemo } from 'react';
import { renderMarkdown } from '../helpers';

/** Renders model output. renderMarkdown sanitises with DOMPurify, so this is the only innerHTML path for it. */
export const Markdown = memo(({ text }: { text: string }) => {
  const html = useMemo(() => renderMarkdown(text), [text]);
  return (
    <div
      className="floating-assistant__message-text floating-assistant__message-text--md"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});
Markdown.displayName = 'Markdown';
