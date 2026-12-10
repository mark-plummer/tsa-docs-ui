/** Staging worker. Production rejects agentType "product-docs" until embed-ai promotes it to `release`. */
export const DEFAULT_BASE_URL = 'https://spotter-code-staging.thoughtspot-485.workers.dev';

// document.currentScript is only set while the script first runs, so capture the override once at load.
const SCRIPT_BASE_URL = (() => {
  try {
    return document.currentScript?.getAttribute('data-base-url') || undefined;
  } catch {
    return undefined;
  }
})();

/** Base URL: script tag `data-base-url` (set from the UI bundle) > build-time VITE_SPOTTERCODE_URL > staging. */
export const getBaseUrl = (): string =>
  (SCRIPT_BASE_URL || import.meta.env.VITE_SPOTTERCODE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');

export const API_PATHS = {
  AGENT: '/agent/embed-assistant',
  FEEDBACK: '/agent/embed-assistant/feedback',
} as const;

export const ASSISTANT_NAME = 'SpotLine AI';

export const LOADING_PHASES = [
  'Processing your request...',
  'Thinking...',
  'Understanding your query...',
  'Searching documentation...',
  'Generating response...',
];
export const LOADING_PHASE_DELAYS = [0, 1200, 2800, 4800, 7000];

export const TOOL_LABELS: Record<string, string> = {
  'get-product-docs-reference': 'Searching ThoughtSpot docs',
  'get-developer-docs-reference': 'Searching developer docs',
  'get-rest-api-reference': 'Searching REST API docs',
  web_search_preview: 'Searching the web',
};

export const PANEL_MIN_WIDTH = 360;
export const PANEL_MAX_WIDTH = 720;
export const PANEL_DEFAULT_WIDTH = 360;

export const ERROR_MESSAGES = {
  DEFAULT: 'Sorry, something went wrong. Please try again.',
  NO_RESPONSE: 'No response received.',
} as const;

export const STORAGE_KEY = 'spotterCodeAssistantState';

/** Questions that fit both products. */
const SHARED_STARTERS = ['How do I schedule a Liveboard?', 'How do I set up row-level security?'];
export const CLOUD_STARTERS = [...SHARED_STARTERS, 'What can Spotter do?'];
/** Spotter is not in ThoughtSpot Software, so it must not appear here. */
export const SOFTWARE_STARTERS = [...SHARED_STARTERS, 'How do I log in to the Linux shell?'];

export const LANG_LABEL_MAP: Record<string, string> = {
  javascript: 'JavaScript', typescript: 'TypeScript', python: 'Python',
  bash: 'Bash', shell: 'Shell', sh: 'Shell', sql: 'SQL', json: 'JSON',
  html: 'HTML', css: 'CSS', scss: 'SCSS', java: 'Java', go: 'Go',
  ruby: 'Ruby', rust: 'Rust', cpp: 'C++', c: 'C', csharp: 'C#',
  yaml: 'YAML', xml: 'XML', markdown: 'Markdown', curl: 'cURL',
};
