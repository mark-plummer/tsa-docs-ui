import { API_PATHS, getBaseUrl } from './constants';
import { parseSseStream } from './helpers';
import type { AskBody, Message, SseEvent } from './types';

/**
 * Request body for the product-docs agent. Only role/content are sent (no UI-only fields), there is
 * deliberately no `pageId` (on the agent it means a developer-docs page id), and `environment` is
 * included only when a release was found.
 */
export function buildAskBody(messages: Message[], release: string | undefined): AskBody {
  const body: AskBody = {
    agentType: 'product-docs',
    messages: messages.map(({ role, content }) => ({ role, content })),
    client: 'tsa-docs',
  };
  if (release) body.environment = { clusterVersion: release };
  return body;
}

export async function* streamAgentResponse(
  messages: Message[],
  release: string | undefined,
  signal: AbortSignal,
): AsyncGenerator<SseEvent> {
  const response = await fetch(`${getBaseUrl()}${API_PATHS.AGENT}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify(buildAskBody(messages, release)),
  });
  if (!response.ok || !response.body) throw new Error(`API error: ${response.status}`);
  yield* parseSseStream(response);
}

export async function sendFeedback(
  traceId: string,
  observationId: string | undefined,
  value: 'up' | 'down',
): Promise<void> {
  const response = await fetch(`${getBaseUrl()}${API_PATHS.FEEDBACK}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ traceId, observationId, value }),
  });
  if (!response.ok) throw new Error(`Feedback API error: ${response.status}`);
}
