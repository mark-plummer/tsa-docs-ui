# SpotLine AI panel: light-mode styles

Handoff for re-creating the SpotLine AI window on a light-only site. Everything is taken from `widgets/spottercode/src/styles/` (`tokens.scss`, `index.scss`, `highlight.scss`). Dark-mode overrides are left out. SCSS nesting is flattened to plain CSS, and the site CSS variables the widget reads (`--panel-background` and so on) are replaced by their resolved light-mode values.

## 1. What it is

A right-docked chat panel that slides in below the site header. It is a fixed-position column with three parts: a 52px header, a scrolling message area and a pinned input row. A footer line sits under the input. Class names all start with `floating-assistant__` or `fa-`.

The original runs inside a Shadow DOM, so the styles are isolated. If you can't use Shadow DOM, scope every selector under a wrapper (for example `#spotline-ai`) and reset inherited styles on it.

## 2. Resolved site values (light mode)

On the docs site these come from the site's own variables. Use the literal values on your site.

| Original variable | Light value | Used for |
|---|---|---|
| `--panel-background` | `#fafafa` | input box fill, edit bubble, toast |
| `--panel-border-color` | `#e1e1e1` | borders, dividers |
| `--body-font-color` | `#4a4a4a` | main text |
| `--body-font-family` | `"Geist", sans-serif` | all text. Falls back to `system-ui, sans-serif` |
| `--monospace-font-family` | `"Geist Mono", monospace` | inline and block code |
| `--sc-top` | measured px (fallback `108px`) | panel top offset |

Fonts: Geist and Geist Mono. If the other site doesn't load them, load them or accept the fallback. Text sizes are 11px to 22px.

`--sc-top` is the bottom edge of the site's fixed header or subnav. The widget measures it in JS (`layout.ts`) on resize, scroll and header resize. On the other site, set it to the header height, or hard-code it with `top: <header height>`.

## 3. Colour tokens (light)

```css
.spotline-ai, :host {
  --fa-bg:                  #fafafa;
  --fa-panel-bg:            #fafafa;
  --fa-surface:             #F6F8FA;
  --fa-surface-hover:       #eef1f5;
  --fa-border:              #e1e1e1;
  --fa-border-strong:       #e1e1e1;
  --fa-text:                #4a4a4a;
  --fa-text-secondary:      #5f6368;
  --fa-text-muted:          #7b8190;
  --fa-accent:              #2770ef;   /* brand blue: links, avatar, send button */
  --fa-accent-hover:        #1a5fd4;
  --fa-btn-primary-pressed: #1a5fd4;
  --fa-btn-secondary-bg:         #fff;
  --fa-btn-secondary-bg-hover:   #F6F8FA;
  --fa-btn-secondary-bg-pressed: #eef1f5;
  --fa-user-bubble-bg:      #e8eaed;
  --fa-user-bubble-border:  #e8eaed;
  --fa-scrollbar:           #d0d4db;
  --fa-scrollbar-hover:     #a5acb9;
  --fa-scroll-btn-bg:       #fff;
  --fa-scroll-btn-border:   #e0e4ea;
  --fa-shadow:              0 4px 16px 0 rgba(25, 35, 49, 0.10);
  --fa-shadow-hover:        0 8px 24px 0 rgba(25, 35, 49, 0.16);
  --fa-panel-shadow:        -4px 0 24px 0 rgba(25, 35, 49, 0.10);
  --fa-input-border-idle:   #d0d4db;
  --fa-input-row-border:    #dfe3ea;
  --fa-conversation-bg:     #f2f6fa;   /* panel base colour */
  --fa-header-border:       #eaedf2;
  --fa-top-accent:          0.25;      /* strength of the teal glow at the panel's top edge */
  --fa-suggestion-bg:       #e8eaed;
  --fa-suggestion-bg-hover: #dcdfe4;
  --fa-fade-color:          var(--fa-conversation-bg);
  --fa-code-inline-bg:      #f1f4f8;
  --fa-code-inline-border:  #e3e6eb;
  --fa-hover-overlay:       rgba(0, 0, 0, 0.06);
  /* soft pink / purple / blue wash across the panel */
  --fa-panel-wash-1:        rgba(255, 120, 160, 0.3);
  --fa-panel-wash-2:        rgba(160, 100, 255, 0.2);
  --fa-panel-wash-3:        rgba(100, 160, 255, 0.3);
}
```

Fixed colours outside the tokens:

| Colour | Where |
|---|---|
| `#0d9f6e` | "copied" success state (copy button and code copy) |
| `#fff` | icon colour on the blue send and stop buttons |
| `#1d232f`, `#1a1f2b`, `#2a3142` | code blocks stay dark in light mode. The block is `#1d232f`, the `pre` is `#1a1f2b`, the header bar is `#2a3142` |
| `#e6edf3`, `#a5acb9`, `#71a1f4` | code text, language label, "Copy" link |
| `#8C62F5`, `#48D1E0`, `#2770EF` | animated focus ring on the input |
| `rgba(88, 215, 219, …)` | teal glow at the panel's top edge |

## 4. Markup structure

```
.floating-assistant__panel  (+ --conversation once a chat has started)
├─ .floating-assistant__resize-handle        left-edge drag handle (desktop)
├─ .floating-assistant__header
│   ├─ .floating-assistant__title            "SpotLine AI"
│   └─ .floating-assistant__close-btn
├─ .floating-assistant__messages             scroll area
│   ├─ .floating-assistant__landing          empty state
│   │   └─ __landing-intro → __landing-title (+ <span> in accent), __suggestions → __suggestion (pill buttons)
│   └─ .floating-assistant__message --user / --assistant
│       ├─ __user-message-wrap → __user-bubble, __user-meta (timestamp, edit buttons)
│       └─ __assistant-block → __avatar-icon (three-star SVG), __message-text--md, __feedback
├─ .floating-assistant__messages-fade  → __scroll-down   fade + "scroll to bottom" button
├─ .floating-assistant__input-row
│   └─ __input-wrapper → (__quote-chip), __input (textarea), __input-buttons → __reset-input, __send / __stop
└─ .floating-assistant__footer               "You are interacting with an AI system. Responses should be reviewed."
```

Landing title copy: `Hey, I'm <span>SpotLine AI</span>.<br>How can I help?`

Icons are inline SVG that follow `currentColor`. The three-star avatar mark is in `src/components/SparkleMark.tsx`. The other icons are in `src/components/Icon.tsx` and `src/icons.ts`. Copy them across.

## 5. Complete CSS (light mode, flattened)

Paste the section 3 token block first. Add `box-sizing: border-box` and the base rules at the top of the file. Replace `var(--body-font-family, system-ui, sans-serif)` with your font stack if you prefer.

```css
/* ── Base ─────────────────────────────────────────────── */
.spotline-ai {
  font-family: "Geist", system-ui, sans-serif;
  color: var(--fa-text);
}
.spotline-ai *, .spotline-ai *::before, .spotline-ai *::after { box-sizing: border-box; }
button { font: inherit; color: inherit; }
button:focus-visible,
.floating-assistant__edit-input:focus-visible { outline: 2px solid var(--fa-accent); outline-offset: 2px; }
.fa-icon { display: block; flex-shrink: 0; }

/* ── Panel ────────────────────────────────────────────── */
.floating-assistant__resize-handle {
  position: absolute; top: 0; left: 0; width: 5px; height: 100%;
  cursor: ew-resize; z-index: 10;
}
.floating-assistant__resize-handle:hover,
.floating-assistant__resize-handle:active { background: rgba(39, 112, 239, 0.15); }

.floating-assistant__panel {
  position: fixed;
  top: var(--sc-top, 108px);
  right: 0; bottom: 0;
  width: 360px;                       /* user-resizable between 360px and 720px */
  background:
    linear-gradient(180deg, transparent 0%, var(--fa-conversation-bg) 35%),
    linear-gradient(90deg, var(--fa-panel-wash-1) 0%, var(--fa-panel-wash-2) 60%, var(--fa-panel-wash-3) 90%),
    var(--fa-conversation-bg);
  display: flex; flex-direction: column; overflow: hidden;
  z-index: 1002;
  box-shadow: var(--fa-panel-shadow);
  animation: fa-slide-in 0.25s ease-out forwards;
}
.floating-assistant__panel.closing { animation: fa-slide-out 0.25s ease-in forwards; }
/* once a conversation starts, the colour wash goes and the panel is a flat colour */
.floating-assistant__panel--conversation { background: var(--fa-conversation-bg); }

/* teal glow at the top edge (matches the site's subnav glow); desktop only */
.floating-assistant__panel::before {
  content: ''; position: absolute; top: 0; left: 0; right: 0; height: 30px;
  z-index: 5; pointer-events: none;
  background: linear-gradient(180deg, rgba(88, 215, 219, var(--fa-top-accent, 0.25)), transparent);
}
@media (max-width: 1023.5px) { .floating-assistant__panel::before { display: none; } }

/* ── Header ───────────────────────────────────────────── */
.floating-assistant__header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 16px; height: 52px; flex-shrink: 0;
  background: transparent; border: none; outline: none;
  border-bottom: 1px solid var(--fa-header-border);
}
.floating-assistant__close-btn {
  background: none; border: none; cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  padding: 4px; border-radius: 4px; color: var(--fa-text);
  transition: background 0.15s;
}
.floating-assistant__close-btn:hover { background: var(--fa-surface); }
.floating-assistant__title { font-size: 16px; font-weight: 600; color: var(--fa-text); }

/* ── Messages area ────────────────────────────────────── */
.floating-assistant__messages {
  flex: 1; overflow-y: auto; overflow-x: hidden;
  padding: 16px 16px 8px;
  display: flex; flex-direction: column; gap: 16px;
  background: transparent;
  scrollbar-width: thin; scrollbar-color: var(--fa-scrollbar) transparent;
}
.floating-assistant__messages::-webkit-scrollbar { width: 4px; }
.floating-assistant__messages::-webkit-scrollbar-track { background: transparent; }
.floating-assistant__messages::-webkit-scrollbar-thumb { background: var(--fa-scrollbar); border-radius: 2px; }
.floating-assistant__messages::-webkit-scrollbar-thumb:hover { background: var(--fa-scrollbar-hover); }

/* fade at the bottom of the scroll area + scroll-to-bottom button */
.floating-assistant__messages-fade {
  position: relative; flex-shrink: 0; height: 0; pointer-events: none; z-index: 10;
}
.floating-assistant__messages-fade::before {
  content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 48px;
  background: linear-gradient(to top, var(--fa-fade-color) 0%, transparent 100%);
  opacity: 0; transition: opacity 0.2s ease;
}
.floating-assistant__messages-fade--visible::before { opacity: 1; }

.floating-assistant__scroll-down {
  position: absolute; bottom: 8px; left: 50%; transform: translateX(-50%);
  pointer-events: all;
  animation: fa-fade-in 0.15s ease-out forwards;
  display: inline-flex; align-items: center; justify-content: center;
  background: var(--fa-scroll-btn-bg); border: 1px solid var(--fa-scroll-btn-border);
  border-radius: 50%; width: 28px; height: 28px; cursor: pointer;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
  color: var(--fa-text-secondary);
}

/* ── Landing (empty state) ────────────────────────────── */
.floating-assistant__landing { display: flex; flex-direction: column; flex: 1; padding: 32px 16px 16px; }
.floating-assistant__landing-intro {
  display: flex; flex-direction: column; align-items: center; justify-content: space-evenly;
  gap: 24px; flex: 1;
}
.floating-assistant__landing-title {
  font-size: 22px; font-weight: 700; color: var(--fa-text);
  line-height: 1.3; letter-spacing: -0.4px; text-align: center;
}
.floating-assistant__landing-title span { color: var(--fa-accent); }

.floating-assistant__suggestions { display: flex; flex-direction: column; gap: 10px; width: 100%; padding-bottom: 8px; }
.floating-assistant__suggestion {
  background: var(--fa-suggestion-bg);
  border: 1px solid var(--fa-border);
  border-radius: 40px;                 /* pill */
  color: var(--fa-text);
  cursor: pointer; font-size: 12px; line-height: 1.4;
  padding: 14px; text-align: left;
  backdrop-filter: blur(4px);
  transition: background 0.15s ease, box-shadow 0.15s ease;
  animation: fa-suggestion-in 0.3s ease-out both;   /* stagger with animation-delay per item if desired */
  opacity: 0;
}
.floating-assistant__suggestion:hover { background: var(--fa-suggestion-bg-hover); }

/* ── Conversation ─────────────────────────────────────── */
.floating-assistant__message { display: flex; flex-direction: column; gap: 8px; }

.floating-assistant__user-message-wrap { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.floating-assistant__user-meta { display: flex; align-items: center; gap: 6px; justify-content: flex-end; }
.floating-assistant__timestamp { font-size: 11px; color: var(--fa-text-muted); }

.floating-assistant__user-bubble {
  background: var(--fa-user-bubble-bg);
  border: 1px solid var(--fa-user-bubble-border);
  border-radius: 10px; padding: 10px 14px;
  font-size: 13px; font-weight: 400; color: var(--fa-text);
  line-height: 1.5; word-break: break-word; outline: none;
  width: 100%;
}
.floating-assistant__user-bubble--editing {
  border-color: var(--fa-accent); background: var(--fa-panel-bg);
  cursor: text; white-space: pre-wrap;
}
.floating-assistant__edit-input {
  display: block; width: 100%; resize: none; border: none; outline: none;
  background: transparent; color: inherit; font: inherit; line-height: 1.5; padding: 0; overflow: hidden;
}

/* edit-mode round buttons */
.floating-assistant__edit-action-btn {
  border: none; cursor: pointer; width: 26px; height: 26px;
  display: flex; align-items: center; justify-content: center;
  border-radius: 50%; transition: background 0.15s; background: none;
  color: var(--fa-text-secondary);
}
.floating-assistant__edit-action-btn:hover { background: var(--fa-scrollbar); }
.floating-assistant__edit-action-btn--send { background: var(--fa-accent); color: #fff; }
.floating-assistant__edit-action-btn--send:hover { background: var(--fa-accent-hover); }
.floating-assistant__edit-action-btn:disabled { opacity: 0.4; cursor: not-allowed; }

.floating-assistant__assistant-block { display: flex; flex-direction: column; gap: 8px; }
.floating-assistant__avatar-icon { width: 20px; height: 20px; flex-shrink: 0; color: var(--fa-accent); }
.floating-assistant__avatar-icon svg { display: block; width: 20px; height: 20px; }

/* assistant text: flat, no bubble */
.floating-assistant__message-text {
  font-size: 13px; line-height: 1.6; color: var(--fa-text); word-break: break-word;
}
.floating-assistant__message-text--md { padding: 0; white-space: normal; }
.floating-assistant__message-text--md p { margin: 0 0 8px; }
.floating-assistant__message-text--md p:last-child { margin-bottom: 0; }
.floating-assistant__message-text--md ul,
.floating-assistant__message-text--md ol { margin: 4px 0 8px; padding-left: 20px; }
.floating-assistant__message-text--md li { margin-bottom: 3px; }
.floating-assistant__message-text--md strong { font-weight: 600; }
.floating-assistant__message-text--md em { font-style: italic; }
.floating-assistant__message-text--md a { color: var(--fa-accent); text-decoration: underline; }
.floating-assistant__message-text--md h1,
.floating-assistant__message-text--md h2,
.floating-assistant__message-text--md h3 { font-weight: 600; margin: 10px 0 4px; color: var(--fa-text); }
.floating-assistant__message-text--md h1 { font-size: 15px; }
.floating-assistant__message-text--md h2 { font-size: 14px; }
.floating-assistant__message-text--md h3 { font-size: 13px; }
.floating-assistant__message-text--md code {
  font-family: "Geist Mono", ui-monospace, monospace; font-size: 12px;
  background: var(--fa-code-inline-bg); color: var(--fa-text);
  border-radius: 3px; padding: 1px 5px; border: 1px solid var(--fa-code-inline-border);
}
.floating-assistant__message-text--md pre {
  background: #1d232f; color: #e6edf3; border-radius: 8px;
  padding: 10px 12px; margin: 6px 0; overflow-x: auto; font-size: 12px; line-height: 1.5;
}
.floating-assistant__message-text--md pre code { background: none; border: none; padding: 0; color: inherit; }
/* tables, rules, quotes */
.floating-assistant__message-text--md table {
  display: block; max-width: 100%; overflow-x: auto; border-collapse: collapse; margin: 8px 0; font-size: 12px;
}
.floating-assistant__message-text--md th,
.floating-assistant__message-text--md td {
  padding: 5px 8px; border: 1px solid var(--fa-border); text-align: left; vertical-align: top;
  word-break: normal; overflow-wrap: normal; min-width: 4.5em;
}
.floating-assistant__message-text--md th { background: var(--fa-surface); font-weight: 600; }
.floating-assistant__message-text--md hr { border: none; border-top: 1px solid var(--fa-border); margin: 10px 0; }
.floating-assistant__message-text--md blockquote {
  margin: 6px 0; padding: 2px 0 2px 10px;
  border-left: 3px solid var(--fa-border-strong); color: var(--fa-text-secondary);
}

/* "Generated in…" summary line, feedback row */
.floating-assistant__gen-summary-header {
  display: inline-flex; align-items: center; gap: 5px;
  font-size: 13px; font-weight: 400; color: var(--fa-text-secondary);
  cursor: default; user-select: none;
}
.floating-assistant__feedback { display: flex; align-items: center; gap: 4px; margin-top: 2px; min-height: 26px; }

.fa-msg-copy-btn {
  display: inline-flex; align-items: center; gap: 4px;
  background: none; border: none; cursor: pointer; padding: 2px; border-radius: 4px;
  font-size: 11px; color: var(--fa-text-muted);
  transition: color 0.15s, background 0.15s;
}
.fa-msg-copy-btn:hover { color: var(--fa-text); background: var(--fa-surface); }
.fa-msg-copy-btn--copied { color: #0d9f6e; }

.fa-feedback-btn {
  display: inline-flex; align-items: center; justify-content: center;
  background: none; border: none; cursor: pointer; padding: 4px; border-radius: 4px;
  opacity: 0.7; transition: opacity 0.15s, background 0.15s;
  color: var(--fa-text-secondary);
}
.fa-feedback-btn:hover { opacity: 1; background: var(--fa-hover-overlay); }
.fa-feedback-btn--active { opacity: 1; color: var(--fa-accent); }

/* loading */
.floating-assistant__loading-status { display: flex; align-items: center; gap: 8px; }
.floating-assistant__loading-phase {
  font-size: 13px; color: var(--fa-text-secondary);
  animation: fa-phase-in 0.4s ease-out forwards;
}
.fa-spinner {
  width: 14px; height: 14px; border-radius: 50%;
  border: 2px solid var(--fa-border-strong); border-top-color: var(--fa-accent);
  animation: fa-spin 0.8s linear infinite; flex-shrink: 0;
}

/* quoted-text chip above the input */
.floating-assistant__quote-chip {
  display: flex; align-items: center; gap: 6px;
  background: var(--fa-surface); border-radius: 8px;
  padding: 6px 8px 6px 10px; margin-bottom: 4px; color: var(--fa-text-secondary);
}
.floating-assistant__quote-chip svg { flex-shrink: 0; color: var(--fa-text-muted); }
.floating-assistant__quote-text {
  flex: 1; font-size: 12px; color: var(--fa-text-secondary);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 240px;
}
.floating-assistant__quote-dismiss,
.floating-assistant__quote-dismiss-inline {
  background: none; border: none; cursor: pointer; padding: 0; display: flex; align-items: center;
  opacity: 0.6; border-radius: 3px; transition: opacity 0.15s; flex-shrink: 0;
}
.floating-assistant__quote-dismiss:hover,
.floating-assistant__quote-dismiss-inline:hover { opacity: 1; }
.floating-assistant__quote-chip .floating-assistant__quote-dismiss { color: var(--fa-text-secondary); }

/* ── Code blocks (dark, also in light mode) ───────────── */
.fa-code-block { border-radius: 10px; overflow: hidden; margin: 6px 0; background: #1d232f; }
.fa-code-block pre {
  background: #1a1f2b; color: #e6edf3; padding: 12px 14px;
  overflow: auto; max-height: 300px; font-size: 12px; line-height: 1.6;
  margin: 0; white-space: pre; border-radius: 0 0 10px 10px;
}
.fa-code-block pre code {
  background: none; border: none; padding: 0; color: inherit;
  font-family: "Geist Mono", ui-monospace, monospace; white-space: pre;
}
.fa-code-header {
  display: flex; align-items: center; justify-content: space-between;
  padding: 8px 14px; background: #2a3142; border-radius: 10px 10px 0 0;
}
.fa-code-lang { font-size: 12px; color: #a5acb9; font-weight: 500; letter-spacing: 0.02em; }
.fa-code-copy {
  background: none; border: none; color: #71a1f4; cursor: pointer;
  font-size: 12px; font-weight: 500; padding: 0;
  transition: color 0.3s ease, opacity 0.3s ease;
}
.fa-code-copy:hover { color: #5592f5; }
.fa-code-copy--copied { color: #0d9f6e !important; }
.fa-code-copy--fading { opacity: 0; }

/* ── Input row ────────────────────────────────────────── */
.floating-assistant__input-row {
  padding: 8px 12px; flex-shrink: 0;
  border-top: 1px solid var(--fa-input-row-border);
  background: var(--fa-conversation-bg);
}
.floating-assistant__input-wrapper {
  display: flex; flex-direction: column; gap: 6px;
  background: var(--fa-bg); border-radius: 12px; padding: 10px 10px 8px;
  cursor: text; position: relative;
}
/* 1.5px border drawn with a masked pseudo-element: grey at rest, animated gradient on focus */
.floating-assistant__input-wrapper::before,
.floating-assistant__input-wrapper::after {
  content: ''; position: absolute; inset: 0; border-radius: 12px; padding: 1.5px; pointer-events: none;
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask-composite: exclude;
  transition: opacity 0.25s ease;
}
.floating-assistant__input-wrapper::before { background: var(--fa-input-border-idle); }
.floating-assistant__input-wrapper::after {
  background: linear-gradient(135deg, #8C62F5, #48D1E0, #2770EF, #8C62F5);
  background-size: 300% 300%;
  opacity: 0;
  animation: fa-gradient-border 3s ease 1 forwards;
}
.floating-assistant__input-wrapper:focus-within::before { opacity: 0; }
.floating-assistant__input-wrapper:focus-within::after  { opacity: 1; }

.floating-assistant__input {
  flex: 0 1 auto; resize: none; border: none; outline: none;
  font-size: 14px; background: transparent; color: var(--fa-text);
  min-height: 28px; max-height: calc(14px * 1.5 * 4);   /* 4 lines */
  overflow-y: auto; line-height: 1.5;
  scrollbar-width: thin; scrollbar-color: var(--fa-scrollbar) transparent;
}
.floating-assistant__input::placeholder { color: var(--fa-text-muted); }
.floating-assistant__input:focus-visible { outline: none; }   /* the gradient ring is the focus state */

.floating-assistant__input-buttons { display: flex; align-items: center; justify-content: flex-end; gap: 6px; }

.floating-assistant__reset-input {                      /* "new chat" */
  width: 30px; height: 30px; border-radius: 50%;
  border: 1px solid var(--fa-border-strong); background: var(--fa-btn-secondary-bg);
  cursor: pointer; display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; transition: background 0.15s; color: var(--fa-text-secondary);
}
.floating-assistant__reset-input:hover  { background: var(--fa-btn-secondary-bg-hover); }
.floating-assistant__reset-input:active { background: var(--fa-btn-secondary-bg-pressed); }
.floating-assistant__reset-input:disabled { opacity: 0.45; cursor: not-allowed; }

.floating-assistant__send {
  width: 30px; height: 30px; border-radius: 50%; border: none;
  background: var(--fa-accent); color: #fff; cursor: pointer;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  transition: background 0.15s;
}
.floating-assistant__send:disabled { opacity: 0.4; cursor: not-allowed; }
.floating-assistant__send:not(:disabled):hover  { background: var(--fa-accent-hover); }
.floating-assistant__send:not(:disabled):active { background: var(--fa-btn-primary-pressed); }

.floating-assistant__stop {
  width: 30px; height: 30px; border-radius: 50%; border: 0;
  background: var(--fa-accent); color: #fff; cursor: pointer;
  display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  transition: background 0.15s, border-color 0.15s;
}

/* ── Footer ───────────────────────────────────────────── */
.floating-assistant__footer {
  padding: 6px 16px 12px; font-size: 11.5px; color: var(--fa-text-muted); text-align: center;
}
.floating-assistant__footer a { color: var(--fa-accent); text-decoration: none; }
.floating-assistant__footer a:hover { text-decoration: underline; }

/* ── Toast ("Thank you for submitting feedback.") ─────── */
.fa-toast {
  position: fixed; top: calc(var(--sc-top, 108px) + 16px); left: 50%; transform: translateX(-50%);
  z-index: 1003; display: flex; align-items: center; gap: 12px;
  padding: 10px 14px; border-radius: 8px; font-size: 13px;
  color: var(--fa-text); background: var(--fa-panel-bg);
  border: 1px solid var(--fa-border-strong); box-shadow: var(--fa-shadow-hover);
  animation: fa-toast-in 0.25s ease-out forwards;
}
.fa-toast--exit { animation: fa-toast-out 0.25s ease-in forwards; }
.fa-toast__close { display: inline-flex; background: none; border: none; cursor: pointer; padding: 2px; color: var(--fa-text-secondary); }

/* ── Animations ───────────────────────────────────────── */
@keyframes fa-slide-in  { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
@keyframes fa-slide-out { from { transform: translateX(0); opacity: 1; } to { transform: translateX(100%); opacity: 0; } }
@keyframes fa-fade-in   { from { opacity: 0; transform: translateX(-50%) translateY(4px); } to { opacity: 1; transform: translateX(-50%) translateY(0); } }
@keyframes fa-suggestion-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
@keyframes fa-phase-in  { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
@keyframes fa-spin      { to { transform: rotate(360deg); } }
@keyframes fa-gradient-border { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
@keyframes fa-toast-in  { from { transform: translate(-50%, -12px); opacity: 0; } to { transform: translate(-50%, 0); opacity: 1; } }
@keyframes fa-toast-out { from { transform: translate(-50%, 0); opacity: 1; } to { transform: translate(-50%, -12px); opacity: 0; } }

/* ── Responsive / print / motion ──────────────────────── */
@media (max-width: 768px) {
  .floating-assistant__panel { width: 100vw !important; max-width: 100vw; }
  .floating-assistant__resize-handle { display: none; }
}
@media print { .spotline-ai { display: none !important; } }
@media (prefers-reduced-motion: reduce) {
  .spotline-ai *, .spotline-ai *::before, .spotline-ai *::after {
    animation-duration: 0.01ms !important; transition-duration: 0.01ms !important;
  }
  .floating-assistant__suggestion { opacity: 1; }
}
```

## 6. Syntax highlighting (code blocks)

Code blocks use highlight.js with one palette (GitHub-dark style) in both themes. Include it as-is.

```css
.hljs { color: #e6edf3; }
.hljs-comment, .hljs-quote { color: #8b949e; font-style: italic; }
.hljs-keyword, .hljs-selector-tag, .hljs-doctag, .hljs-type, .hljs-meta .hljs-keyword { color: #ff7b72; }
.hljs-string, .hljs-regexp, .hljs-meta .hljs-string, .hljs-addition { color: #a5d6ff; }
.hljs-number, .hljs-literal, .hljs-variable, .hljs-template-variable, .hljs-symbol, .hljs-bullet { color: #79c0ff; }
.hljs-title, .hljs-title.function_, .hljs-section { color: #d2a8ff; }
.hljs-attr, .hljs-attribute, .hljs-built_in, .hljs-name, .hljs-tag { color: #7ee787; }
.hljs-params, .hljs-subst { color: #e6edf3; }
.hljs-deletion { color: #ffa198; }
.hljs-emphasis { font-style: italic; }
.hljs-strong { font-weight: 700; }
```

## 7. The SpotLine AI button (header trigger)

The button sits in the site header, next to the search box. It is plain page CSS, not part of the panel. It is an `<a>` with an icon and a text label. Clicking it opens the panel, wired by JS that listens for `.ask-ai-btn`. If the other site uses a different class, change `TRIGGER_SELECTOR` in `src/triggers.ts`.

**This button is designed for a dark header.** The docs site's navbar is dark navy (`#0a082d`) in its light theme too. So the button is a transparent outline with light text, not a light-mode button. If the other site's header is light, the colours below will not work. See the notes at the end of this section.

Markup:

```html
<a class="ask-ai-btn" href="#">
  <svg class="ask-ai-icon" viewBox="-0.87 0.84 20.37 20" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M13 4.5L15.08 8.92L19.5 11L15.08 13.08L13 17.5L10.92 13.08L6.5 11L10.92 8.92Z"/>
    <path d="M3.5 1.63L4.77 4.73L7.87 6L4.77 7.27L3.5 10.37L2.23 7.27L-0.87 6L2.23 4.73Z"/>
    <path d="M5.1 13.95L6.32 15.78L8.15 17L6.32 18.22L5.1 20.05L3.88 18.22L2.05 17L3.88 15.78Z"/>
  </svg>
  SpotLine AI
</a>
```

CSS, with the site variables resolved. The site's root font size is 17px, so the rem values are shown in px:

```css
.ask-ai-btn {
  align-items: center;
  background: transparent;
  border: 2px solid #2a2860;
  border-radius: 6px;                       /* 0.375rem */
  /* dim the label and icon, not the whole button, so the border keeps its true colour */
  color: color-mix(in srgb, #d4d4d4 75%, transparent);   /* navbar font colour at 75% */
  cursor: pointer;
  display: inline-flex;
  flex: none;
  font-family: inherit;                     /* Geist */
  font-size: 14px;
  font-weight: 600;
  gap: 6px;                                 /* 0.375rem */
  height: 38px;
  padding: 0 15px;                          /* 0.875rem */
  text-decoration: none;
  transition: color 0.15s ease, background-color 0.15s ease;
  white-space: nowrap;
}

.ask-ai-btn:hover {
  background: #1f1c47;                      /* same fill as the header search input */
  color: #d4d4d4;                           /* full-strength text */
  text-decoration: none;
}

.ask-ai-icon {
  flex: none;
  width: 23.4px;                            /* 1.375rem */
  height: 23.4px;
  transform: translateY(-0.5px);            /* the large star sits low in the glyph; lift it to look centred */
}
```

Resolved values:

| Item | Value |
|---|---|
| Header background | `#0a082d` |
| Label and icon | `#d4d4d4`, 75% opacity at rest and full on hover |
| Border | `#2a2860`, 2px |
| Hover fill | `#1f1c47` |
| Size | 38px high, 14px / 600 label, 6px radius |

Notes for adapting it:
- **Dark header:** copy the CSS as-is. It matches the original.
- **Light header:** keep the geometry (height, radius, padding, gap, font and icon size) and change only the colours. A direct light version would be a `#d0d4db` or `#e1e1e1` border, `#4a4a4a` label and icon, and a `#eef1f5` hover fill. I haven't designed or checked a light-header variant, so the other site's designer should confirm those colours.
- **Icon colour:** the icon uses `currentColor`, so it always matches the label.
- **Hover fill:** the original also has a `[data-theme="dark"]` hover of `#333`. It is left out because the other site has no dark mode.
- **Mobile:** this CSS has no mobile rules. The button sits inside the header's search wrapper, which is hidden on small screens. The other site will need its own mobile behaviour.

## 8. Notes for the implementer

- **Panel background:** it is layered. A vertical fade into `#f2f6fa` sits over a horizontal pink, purple and blue wash on a `#f2f6fa` base. The wash only shows on the empty landing view. After the first message, the `--conversation` modifier makes the panel flat `#f2f6fa`.
- **Input border:** it is a mask-composite pseudo-element, not a real `border`. It is grey (`#d0d4db`) at rest. On focus it cross-fades to the purple, cyan and blue gradient, animated once over 3s.
- **Top glow:** the teal gradient at the panel's top edge only matches if the other site has a similar teal glow under its header. If it doesn't, drop the `::before` rule.
- **Z-index:** the panel is at 1002 and the toast at 1003. Adjust them if the other site has overlays above that.
- **Not covered:** the panel's SVG icons are not included. Copy them from `src/components/` and `src/icons.ts`. The header button's own icon is in section 7.
- **Source of truth:** if the look changes, update `tokens.scss` and `index.scss` and refresh this file. It was generated from them and won't update itself.
