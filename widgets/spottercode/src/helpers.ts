import { marked } from 'marked';
import DOMPurify from 'dompurify';
import hljs from './highlight';
import { LANG_LABEL_MAP } from './constants';
import type { SseEvent } from './types';

// Every link in a rendered answer opens in a new tab. Runs inside DOMPurify, after sanitising, so it
// also covers links that wrap other markup. A bare-URL label is replaced with a readable page name.
DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName !== 'A' || !node.hasAttribute('href')) return;
  node.setAttribute('target', '_blank');
  node.setAttribute('rel', 'noopener noreferrer');
  const label = node.textContent?.trim() ?? '';
  if (node.children.length === 0 && /^https?:\/\//i.test(label)) {
    try {
      const url = new URL(label);
      const slug = url.pathname.split('/').filter(Boolean).pop() || url.hostname;
      node.textContent = slug
        .replace(/\.html?$/i, '')
        .replace(/[-_]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
    } catch {
      /* keep the original label */
    }
  }
});

/**
 * The panel footer already shows "You are interacting with an AI system. Responses should be reviewed.", so drop
 * the copy the agent appends to its answers (plain or wrapped in markdown emphasis, optionally after a rule).
 */
export const stripDisclaimer = (text: string): string =>
  text.replace(
    /(?:\n\s*(?:[-*_]{3,}\s*\n)?)?\s*[*_>\s]*You are interacting with an AI system\.?\s*(?:Responses should be reviewed\.?)?[*_\s]*$/i,
    '',
  );

/** Strips citation artefacts the model sometimes emits. */
const cleanCitations = (text: string): string =>
  text
    .replace(/【[\d]+】/g, '')
    .replace(/【[\d†]+†?[^】]*】/g, '')
    .replace(/\s*\bcite\w*/gi, '')
    .replace(/\s*\[cite[^\]]*\]/gi, '');

function enhanceCodeBlocks(html: string): string {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  tpl.content.querySelectorAll('pre > code').forEach((codeEl) => {
    const pre = codeEl.parentElement as HTMLElement;
    const lang = /(?:^|\s)language-(\S+)/.exec(codeEl.getAttribute('class') ?? '')?.[1];
    const source = codeEl.textContent ?? '';
    let detected = lang;
    const out = document.createElement('code');
    if (lang) out.className = `language-${lang}`;
    try {
      if (lang && hljs.getLanguage(lang)) {
        out.innerHTML = hljs.highlight(source, { language: lang }).value;
      } else {
        const result = hljs.highlightAuto(source);
        out.innerHTML = result.value;
        detected = result.language;
      }
    } catch {
      // Highlighting failed: fall back to plain text. textContent is escaped on serialisation, so the
      // code can never become markup.
      out.textContent = source;
    }
    const label = detected ? LANG_LABEL_MAP[detected.toLowerCase()] || detected.toUpperCase() : 'Code';

    const block = document.createElement('div');
    block.className = 'fa-code-block';
    const header = document.createElement('div');
    header.className = 'fa-code-header';
    const langEl = document.createElement('span');
    langEl.className = 'fa-code-lang';
    langEl.textContent = label;
    const copy = document.createElement('button');
    copy.className = 'fa-code-copy';
    copy.setAttribute('data-code', encodeURIComponent(source));
    copy.textContent = 'Copy';
    header.append(langEl, copy);
    const newPre = document.createElement('pre');
    newPre.appendChild(out);
    block.append(header, newPre);
    pre.replaceWith(block);
  });
  return tpl.innerHTML;
}

/** Markdown from the model -> sanitised HTML. Never put model output in innerHTML any other way. */
export function renderMarkdown(text: string): string {
  const html = marked.parse(cleanCitations(stripDisclaimer(text)), { async: false }) as string;
  const sanitized = DOMPurify.sanitize(html, { ADD_ATTR: ['target', 'rel'] });
  return enhanceCodeBlocks(sanitized);
}

export function formatTimestamp(ts: number): string {
  const d = new Date(ts);
  const h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  const month = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${h12}:${m} ${ampm}, ${month}/${day}/${d.getFullYear()}`;
}

export function formatDuration(ms: number): string {
  const totalSec = Math.round(ms / 1000);
  if (totalSec < 60) return `${totalSec} second${totalSec !== 1 ? 's' : ''}`;
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const minPart = `${mins} min${mins !== 1 ? 's' : ''}`;
  return secs > 0 ? `${minPart} ${secs} second${secs !== 1 ? 's' : ''}` : minPart;
}

function parseEvent(part: string): SseEvent | undefined {
  const line = part.trim();
  if (!line.startsWith('data:')) return undefined;
  try {
    return JSON.parse(line.slice('data:'.length).trim()) as SseEvent;
  } catch {
    return undefined; // malformed line: skip
  }
}

/** Parses a text/event-stream body. Handles events split across chunks and skips malformed lines. */
export async function* parseSseStream(response: Response): AsyncGenerator<SseEvent> {
  const reader = response.body!.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    const parts = buffer.split('\n\n');
    buffer = parts.pop() ?? '';
    for (const part of parts) {
      const event = parseEvent(part);
      if (event) yield event;
    }
  }
  const tail = parseEvent(buffer + decoder.decode());
  if (tail) yield tail;
}

export const stripMarkdown = (md: string): string =>
  md
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```\w*\n?/, '').replace(/```$/, '').trim())
    .replace(/`([^`]+)`/g, '$1')
    .replace(/#{1,6}\s+/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^[-*+]\s+/gm, '')
    .replace(/^\d+\.\s+/gm, '')
    .trim();
