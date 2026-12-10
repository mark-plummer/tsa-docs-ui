import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildAskBody, sendFeedback, streamAgentResponse } from '../src/api';
import { DEFAULT_BASE_URL, getBaseUrl } from '../src/constants';
import type { Message } from '../src/types';

const history: Message[] = [
  { role: 'user', content: 'hi', sentAt: 1, quotedText: 'q' },
  { role: 'assistant', content: 'hello', toolSteps: ['x'], durationMs: 5, traceId: 't' },
];

describe('buildAskBody', () => {
  it('targets product-docs, sends only role/content, and never a pageId', () => {
    const body = buildAskBody(history, '26.11.0.cl');
    expect(body.agentType).toBe('product-docs');
    expect(body.client).toBe('tsa-docs');
    expect(body.messages).toEqual([
      { role: 'user', content: 'hi' },
      { role: 'assistant', content: 'hello' },
    ]);
    expect(body).not.toHaveProperty('pageId');
    expect(body).not.toHaveProperty('playgroundType');
  });
  it('includes environment only when a release was found', () => {
    expect(buildAskBody(history, '26.3.0.sw').environment).toEqual({ clusterVersion: '26.3.0.sw' });
    expect(buildAskBody(history, undefined)).not.toHaveProperty('environment');
  });
});

describe('network calls', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('POSTs the ask body to the agent endpoint and streams events', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response('data: {"type":"text","content":"x"}\n\ndata: {"type":"done"}\n\n'),
    );
    vi.stubGlobal('fetch', fetchMock);
    const events = [];
    for await (const e of streamAgentResponse(history, '26.11.0.cl', new AbortController().signal)) events.push(e);
    expect(events).toHaveLength(2);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${DEFAULT_BASE_URL}/agent/embed-assistant`);
    expect(JSON.parse(init.body).environment.clusterVersion).toBe('26.11.0.cl');
  });
  it('throws on a non-2xx response', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('no', { status: 400 })));
    await expect(async () => {
      for await (const _ of streamAgentResponse(history, undefined, new AbortController().signal)) { /* drain */ }
    }).rejects.toThrow('API error: 400');
  });
  it('posts feedback and rejects on failure', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    await sendFeedback('trace', 'obs', 'up');
    expect(fetchMock.mock.calls[0][0]).toBe(`${DEFAULT_BASE_URL}/agent/embed-assistant/feedback`);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ traceId: 'trace', observationId: 'obs', value: 'up' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 500 })));
    await expect(sendFeedback('t', undefined, 'down')).rejects.toThrow('Feedback API error: 500');
  });
});

describe('getBaseUrl', () => {
  it('defaults to staging with no trailing slash', () => {
    expect(getBaseUrl()).toBe(DEFAULT_BASE_URL);
  });
});
