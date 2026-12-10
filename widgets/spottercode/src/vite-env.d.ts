/// <reference types="vite/client" />

declare module '*.scss?inline' {
  const css: string;
  export default css;
}

interface ImportMetaEnv {
  /** Base URL of the spotter-code worker. Overridable at runtime via the script tag's data-base-url. */
  readonly VITE_SPOTTERCODE_URL?: string;
}
