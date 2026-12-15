# SpotLine AI panel: changes since Friday, December 11, 2026

Handoff for adding the same changes to another site (light mode only). Everything here is in the widget source under
`widgets/spottercode/`.

**If the site loads a hosted `spottercode.js` (SkillJar), read "Using the rebuilt spottercode.js" first. That is all that is
needed.** The "Reference: the source changes" section after it explains what changed and where, and is only needed if
the widget is rebuilt from source or you want to see the individual changes.

Files in this folder:
- `SPOTLINE-AI-CHANGES-2026-12.md`: this file
- `SPOTLINE-AI-CHANGES-2026-12.css`: the style changes as plain light-mode CSS (reference; see note below)
- `SPOTLINE-AI-CHANGES-2026-12.patch`: exact diff of the four widget source files
- `../../src/static/js/spottercode.js`: the rebuilt widget (the file to host)

The existing `SPOTLINE-AI-LIGHT-MODE-STYLES.md` describes the light-mode panel as a whole; this file only covers what changed.


## Using the rebuilt spottercode.js (SkillJar, light mode only)

SkillJar only allows custom snippets (JS/CSS) to be added, and the other site is light mode only, so use the rebuilt, hosted
`spottercode.js` (all six changes described under "Reference" below are already in it) rather than patching the source. The panel lives in a Shadow DOM,
so pasted page CSS cannot restyle it; that is why the changes ship inside the script.

File: `src/static/js/spottercode.js` in this repo (built from the current widget source with `npm run build:spottercode`).

**1. Load the hosted file** with a normal script tag, not one injected from JS, so the backend setting below is read:

```html
<script defer src="https://YOUR-HOST/path/spottercode.js" data-base-url="https://YOUR-BACKEND"></script>
```

`data-base-url` is optional. Without it the widget talks to the **staging** SpotterCode worker. Production does not accept
the `product-docs` agent yet, so confirm which backend you want.

**2. Force light mode.** The panel follows `<html data-theme="light|dark">`; if that attribute is absent it follows the
visitor's OS setting, so a visitor on a dark-mode OS would get the dark panel. Set it before the widget loads, for example in
SkillJar's header snippet:

```html
<script>document.documentElement.setAttribute('data-theme', 'light');</script>
```

(The widget only reads this attribute; it will not change SkillJar's own styling unless SkillJar itself keys off
`data-theme`.)

**3. Page CSS variables the panel reads** (all have fallbacks, so nothing breaks if they are missing):

| Variable | Used for | Fallback |
|---|---|---|
| `--link-font-color`, `--link_hover-font-color` | links in answers and the footer | `#3d2894`, `#104d92` |
| `--body-font-family` | panel text (our site uses Geist) | `system-ui, sans-serif` |
| `--monospace-font-family` | code | `ui-monospace, monospace` |
| `--body-font-color`, `--panel-background`, `--panel-border-color` | text, panel and border colours | `#1d232f`, `#fff`, `#EAEDF2` |
| `--sc-top` | top offset set by the widget itself | (set by `syncHeaderOffset`) |

To match SkillJar's links, define the two link variables on `:root` in SkillJar's custom CSS, for example
`:root { --link-font-color: #0b5fff; --link_hover-font-color: #0847b8; }` (use SkillJar's actual link colours). Those variables
cross into the Shadow DOM. Beta badge width depends on the body font, so it will be about 38px wide in Geist and may differ
slightly in another font.

**Panel position:** the panel sits below the site header, which the widget measures by looking for the first visible element
matching `.header`, `.navbar` or `.subnav` (`src/layout.ts`). SkillJar's header probably has none of those classes, so the
panel would start at the very top of the page. Fix on SkillJar by giving its header one of those class names, or set the
offset yourself in SkillJar's custom CSS: `#spottercode-root { --sc-top: 64px !important; }` (use the header's real height).
The `!important` is needed because the widget sets `--sc-top` as an inline style on that element, which would otherwise win.

**4. Header trigger.** The panel opens from any element with class `ask-ai-btn` (or `#ask-ai-input`) on the page. Those
buttons are part of our site's header markup, not the widget, so on SkillJar add your own button with that class, for example
`<a class="ask-ai-btn" href="#">SpotLine AI</a>`, and style it with SkillJar's own CSS.

---

# Reference: the source changes

### CSS only

If you only need the CSS, use `SPOTLINE-AI-CHANGES-2026-12.css` (same folder): every style change described in this reference as plain, light-mode
CSS, ready to paste after the widget's existing rules. The feedback-button order, the Beta badge element and the
disclaimer stripping are markup/JS changes and are not in that file; see sections 1, 2 and 4.

### Files changed

| File | Changes |
|---|---|
| `src/helpers.ts` | 1. Strip the duplicate disclaimer from responses |
| `src/Assistant.tsx` | 1. Strip it from copied text, 2. feedback button order, 3. Beta badge markup |
| `src/styles/index.scss` | 2. Button gap, 3. light code block, 4. Beta badge, 5. link colours, 6. footer wrap |
| `test/helpers.test.ts` | Tests for `stripDisclaimer` |
| `../../src/static/js/spottercode.js` | Build output of the widget (`npm run build:spottercode` from the repo root). Ship this file, or rebuild. |

Apply the patch from the repo root (it uses `widgets/spottercode/...` paths):

```
git apply SPOTLINE-AI-CHANGES-2026-12.patch          # from the root of a repo with the same layout
git apply -p3 --directory=<path-to-widget> ...       # if the widget lives elsewhere
npm run build:spottercode                             # then rebuild spottercode.js
```

If the other site's widget has drifted, use the snippets below instead.

---

### 1. Redundant disclaimer text (Dec 11)

The panel footer already shows "You are interacting with an AI system. Responses should be reviewed." The SpotterCode agent
also appends that sentence to its answers, so it appeared twice. We cannot change the backend, so the widget strips it.

**`src/helpers.ts`**: add `stripDisclaimer` (above `cleanCitations`) and call it in `renderMarkdown`:

```ts
export const stripDisclaimer = (text: string): string =>
  text.replace(
    /(?:\n\s*(?:[-*_]{3,}\s*\n)?)?\s*[*_>\s]*You are interacting with an AI system\.?\s*(?:Responses should be reviewed\.?)?[*_\s]*$/i,
    '',
  );

export function renderMarkdown(text: string): string {
  const html = marked.parse(cleanCitations(stripDisclaimer(text)), { async: false }) as string;
  // ...unchanged
}
```

**`src/Assistant.tsx`**: import it and use it in the copy-response button so copied text does not include it either:

```tsx
import { formatDuration, formatTimestamp, stripDisclaimer, stripMarkdown } from './helpers';
// in MsgCopyButton:
navigator.clipboard?.writeText(stripMarkdown(stripDisclaimer(text))).catch(() => {});
```

Notes: only a disclaimer at the very end of a response is removed (plain, wrapped in `*`/`_`/`>`, or after a `---` rule). If the
agent changes the wording or puts it mid-answer, it will show again. While an answer streams in, the text can flash briefly
before it is removed. The footer text (`.floating-assistant__footer` in `Assistant.tsx`) stays as is.

### 2. Feedback button order and spacing (Dec 11)

Order is now **thumbs up, thumbs down, copy**, with an **8px** gap.

**`src/Assistant.tsx`**, inside `<div className="floating-assistant__feedback">`: swap the two feedback buttons so the
"Thumbs up" `<button>` comes first, then "Thumbs down", then `<MsgCopyButton text={msg.content} />`. The button markup itself
is unchanged.

**`src/styles/index.scss`**:

```scss
.floating-assistant__feedback {
    display: flex;
    align-items: center;
    gap: 8px;            // was 4px
    margin-top: 2px;
    min-height: 26px;
}
```

(The buttons have 4px padding inside, so the visible space between icons looks slightly larger than 8px.)

### 3. Light code block in light mode (Dec 11)

White card (12px padding, soft shadow) with the label and Copy on the card (no dark bar), a white code area with a 1px
`#EAEDF2` border and 8px radius, text 12px/22px monospace in `#1D232F`, long lines wrap, max height 300px. Syntax colours use a
light (GitHub-style) palette because the default one is tuned for a dark background.

No JS change: the markup (`.fa-code-block` > `.fa-code-header` + `pre > code`) comes from `enhanceCodeBlocks` in
`src/helpers.ts` and is unchanged.

**`src/styles/index.scss`**: in our widget this block is scoped to light mode with `:host(:not([data-theme='dark']))`, placed
after the dark code-chrome block and before `.fa-code-lang`. On a light-only site you can drop that wrapper and either edit the
base `.fa-code-*` rules or keep the block as is. Plain CSS equivalent (flattened):

```css
.fa-code-block {
  background: #fff;
  padding: 12px;
  border-radius: 10px;
  box-shadow: 0 2px 8px 0 rgba(25, 35, 49, 0.10);
}
.fa-code-block pre {
  background: #fff;
  color: #1d232f;
  border: 1px solid #eaedf2;
  border-radius: 8px;
  padding: 12px 14px;
  font-size: 12px;
  line-height: 22px;
  max-height: 300px;
  overflow-x: hidden;
  overflow-y: auto;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.fa-code-block pre code { color: #1d232f; white-space: pre-wrap; overflow-wrap: anywhere; }
.fa-code-header { background: transparent; padding: 0 0 8px; border-radius: 0; }
.fa-code-lang { font-size: 14px; color: #2770ef; }              /* --fa-accent */
.fa-code-copy { font-size: 14px; color: #2770ef; }
.fa-code-copy:hover { color: #1a5fd4; }                          /* --fa-accent-hover */
.fa-code-copy--copied { color: #0d9f6e !important; }

.hljs { color: #1d232f; }
.hljs-comment, .hljs-quote { color: #6e7781; }
.hljs-keyword, .hljs-selector-tag, .hljs-doctag, .hljs-type, .hljs-meta .hljs-keyword { color: #cf222e; }
.hljs-string, .hljs-regexp, .hljs-meta .hljs-string, .hljs-addition { color: #0a3069; }
.hljs-number, .hljs-literal, .hljs-variable, .hljs-template-variable, .hljs-symbol, .hljs-bullet { color: #0550ae; }
.hljs-title, .hljs-title.function_, .hljs-section { color: #8250df; }
.hljs-attr, .hljs-attribute, .hljs-built_in, .hljs-name, .hljs-tag { color: #116329; }
.hljs-params, .hljs-subst { color: #1d232f; }
.hljs-deletion { color: #82071e; }
```

Specificity: if you edit the base rules instead of overriding them, make sure the new values win over the old dark-bar
values (`background: #1d232f` card, `#2a3142` header, `#1a1f2b` pre).

### 4. Beta badge next to the title (added Dec 11, size fixed Dec 14)

Copy of the docs' Beta badge (`.badge-beta-relnotes`): green `#06bf7f`, white 13px text, 6px radius, 37.85 x 19px.

**`src/Assistant.tsx`**: wrap the title and add the badge in the header:

```tsx
<div className="floating-assistant__header">
  <div className="floating-assistant__title-group">
    <span className="floating-assistant__title">{ASSISTANT_NAME}</span>
    <span className="floating-assistant__beta-badge">Beta</span>
  </div>
  <button className="floating-assistant__close-btn" ...>...</button>
</div>
```

**`src/styles/index.scss`** (final version, includes the Dec 14 size fix: `line-height: 1`, `text-align`, `white-space`):

```scss
.floating-assistant__title-group {
    display: flex;
    align-items: center;
    gap: 8px;
}

.floating-assistant__beta-badge {
    display: inline-block;
    padding: 3px 5px;
    border-radius: 6px;
    background-color: #06bf7f;
    color: #fff;
    font-size: 13px;
    font-weight: 400;
    font-style: normal;
    line-height: 1;      // 13px text + 3px padding top/bottom = 19px tall, same as the docs badge
    text-align: center;
    white-space: nowrap;
    font-family: var(--body-font-family, system-ui, sans-serif);
}
```

The badge was measured at 37.85 x 19px in Geist; width depends on the site's body font.

### 5. Link colours match the site (Dec 14)

Links in assistant answers (and the footer) now use the site's link colours instead of the panel's blue accent
(`--fa-accent`, `#2770ef`).

**`src/styles/index.scss`**: in `.floating-assistant__message-text`:

```scss
a { color: var(--link-font-color, #3d2894); text-decoration: underline; &:hover { color: var(--link_hover-font-color, #104d92); } }
```

and in `.floating-assistant__footer`:

```scss
a {
    color: var(--link-font-color, #3d2894);
    text-decoration: none;
    &:hover { color: var(--link_hover-font-color, #104d92); text-decoration: underline; }
}
```

Our site defines `--link-font-color` and `--link_hover-font-color` on `:root`, and CSS variables on `:root` reach into the
widget's Shadow DOM. Light-mode values on our site: link `#3d2894`, hover `#104d92` (the dark-mode values are `#4da3ff` and
`#74b8ff`). **On the other site, either define those two variables on `:root`, or replace the variable names with that
site's own link-colour variables, or just use the literal colours of that site's links.** The fallbacks in the snippet
only apply if the variable is undefined.

### 6. Footer disclaimer wrapping (Dec 14)

At the default 360px panel width the footer text wrapped with "reviewed." alone on line 2. `text-wrap: balance` splits it into
two even lines ("You are interacting with an AI system." / "Responses should be reviewed."). Browsers without support
(before about Chrome 114 / Safari 17.5) ignore it.

**`src/styles/index.scss`**, in `.floating-assistant__footer`:

```scss
text-wrap: balance;
```

---

## Verifying

- `npm run test:spottercode` (40 tests pass, including the new `stripDisclaimer` tests in `test/helpers.test.ts`).
- Disclaimer: ask a question; the answer should end without the sentence, the footer should still show it, and Copy should
  not include it.
- Feedback row: up, down, copy, left to right.
- Code block: ask for a code sample; check card, label, Copy, wrapping and the 300px height cap.
- Title: "SpotLine AI" with a green "Beta" badge 8px to the right.
- Links: an answer link should match a link on the surrounding page.

## Source of truth

All of the above is in this repo (`antora-ui-default`, GitHub `tsa-docs-ui`). Dec 11 changes are commit `356c394`. The Dec 14
changes (badge size, link colours, footer wrap) were still uncommitted when this file was written.

