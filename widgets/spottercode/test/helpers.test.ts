import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatDuration, formatTimestamp, parseSseStream, renderMarkdown, stripDisclaimer, stripMarkdown } from '../src/helpers';
import hljs from '../src/highlight';

const streamOf = (...chunks: string[]): Response => {
  const enc = new TextEncoder();
  return new Response(
    new ReadableStream({
      start(c) {
        chunks.forEach((chunk) => c.enqueue(enc.encode(chunk)));
        c.close();
      },
    }),
  );
};

const collect = async (res: Response) => {
  const out = [];
  for await (const e of parseSseStream(res)) out.push(e);
  return out;
};

describe('parseSseStream', () => {
  it('reassembles an event split across two chunks', async () => {
    const events = await collect(streamOf('data: {"type":"text","con', 'tent":"hi"}\n\ndata: {"type":"done"}\n\n'));
    expect(events).toEqual([{ type: 'text', content: 'hi' }, { type: 'done' }]);
  });
  it('skips malformed and non-data lines', async () => {
    const events = await collect(streamOf('data: {not json}\n\n: keepalive\n\ndata: {"type":"done"}\n\n'));
    expect(events).toEqual([{ type: 'done' }]);
  });
  it('handles CRLF separators and a final event without a trailing blank line', async () => {
    const events = await collect(streamOf('data: {"type":"text","content":"a"}\r\n\r\ndata: {"type":"done"}'));
    expect(events).toEqual([{ type: 'text', content: 'a' }, { type: 'done' }]);
  });
});

describe('renderMarkdown', () => {
  afterEach(() => vi.restoreAllMocks());

  it('strips script tags and inline event handlers', () => {
    const html = renderMarkdown('hello <script>alert(1)</script> <img src=x onerror="alert(2)"> world');
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/onerror/i);
    expect(html).toContain('hello');
  });
  it('strips javascript: links', () => {
    expect(renderMarkdown('[x](javascript:alert(1))')).not.toMatch(/javascript:/i);
  });
  it('opens every link in a new tab with noopener noreferrer', () => {
    const html = renderMarkdown('[Docs](https://docs.thoughtspot.com/cloud/26.11.0.cl/a.html) and [**bold**](https://x.test)');
    const anchors = [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('a')];
    expect(anchors).toHaveLength(2);
    anchors.forEach((a) => {
      expect(a.getAttribute('target')).toBe('_blank');
      expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    });
  });
  it('replaces a bare URL label with a readable page name', () => {
    const html = renderMarkdown('[https://docs.thoughtspot.com/cloud/26.11.0.cl/schedule-liveboard.html](https://docs.thoughtspot.com/cloud/26.11.0.cl/schedule-liveboard.html)');
    expect(html).toContain('>Schedule Liveboard</a>');
  });
  it('wraps code in a block with a language label and Copy button', () => {
    const html = renderMarkdown('```bash\necho "a & b"\n```');
    expect(html).toContain('fa-code-block');
    expect(html).toContain('>Bash</span>');
    expect(html).toContain('class="fa-code-copy"');
    expect(html).toContain(`data-code="${encodeURIComponent('echo "a & b"\n')}"`);
  });
  it('escapes code when highlighting fails', () => {
    vi.spyOn(hljs, 'highlight').mockImplementation(() => { throw new Error('boom'); });
    vi.spyOn(hljs, 'highlightAuto').mockImplementation(() => { throw new Error('boom'); });
    const known = renderMarkdown('```javascript\n<script>alert(1)</script><img src=x onerror=alert(2)>\n```');
    const auto = renderMarkdown('```\n<script>alert(1)</script>\n```');
    for (const html of [known, auto]) {
      expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
      expect(html).not.toMatch(/<script|<img/i);
    }
  });
  it('removes citation artefacts', () => {
    expect(renderMarkdown('Answer【4】 here')).not.toContain('【');
  });
});

describe('formatters', () => {
  it('formats durations', () => {
    expect(formatDuration(1000)).toBe('1 second');
    expect(formatDuration(5000)).toBe('5 seconds');
    expect(formatDuration(60000)).toBe('1 min');
    expect(formatDuration(125000)).toBe('2 mins 5 seconds');
  });
  it('formats timestamps', () => {
    expect(formatTimestamp(new Date(2026, 10, 5, 15, 7).getTime())).toBe('3:07 PM, 11/05/2026');
    expect(formatTimestamp(new Date(2026, 0, 2, 0, 0).getTime())).toBe('12:00 AM, 01/02/2026');
  });
  it('strips markdown for copy', () => {
    expect(stripMarkdown('# Title\n**bold** `code` [link](http://x)\n- item\n1. one')).toBe('Title\nbold code link\nitem\none');
  });
});

describe('stripDisclaimer', () => {
  const D = 'You are interacting with an AI system. Responses should be reviewed.';
  it('removes a trailing disclaimer in plain, emphasised or rule-separated form', () => {
    expect(stripDisclaimer(`Answer.\n\n${D}`)).toBe('Answer.');
    expect(stripDisclaimer(`Answer.\n\n*${D}*\n`)).toBe('Answer.');
    expect(stripDisclaimer(`Answer.\n\n---\n_${D}_`)).toBe('Answer.');
  });
  it('leaves other text alone and keeps it out of rendered HTML', () => {
    expect(stripDisclaimer('Answer.')).toBe('Answer.');
    expect(renderMarkdown(`Hello\n\n${D}`)).not.toContain('interacting with an AI');
  });
});
