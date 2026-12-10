export type Message = {
  role: 'user' | 'assistant';
  content: string;
  quotedText?: string;
  toolSteps?: string[];
  durationMs?: number;
  sentAt?: number;
  traceId?: string;
  observationId?: string;
};

/** The subset of a Message that is sent to the backend. */
export type WireMessage = { role: 'user' | 'assistant'; content: string };

export type SseEvent =
  | { type: 'trace'; traceId: string; observationId?: string; generationId?: string }
  | { type: 'text'; content: string }
  | { type: 'tool-start'; toolName: string; toolCallId?: string; content: string; input: unknown }
  | { type: 'tool-result'; toolName: string; toolCallId?: string; content: string; output: unknown }
  | { type: 'usage'; tokens: { input: number; output: number; total: number } }
  | { type: 'summary'; content: string }
  | { type: 'done' }
  | { type: 'error'; content: string };

export type AskBody = {
  agentType: 'product-docs';
  messages: WireMessage[];
  environment?: { clusterVersion: string };
  client: 'tsa-docs';
};
