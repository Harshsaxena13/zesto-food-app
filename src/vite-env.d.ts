/// <reference types="vite-plugin-pwa/react" />

interface ImportMetaEnv {
  /** Base URL of the Zesto API. Defaults to http://localhost:4000 (the dev server). */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** True in the Tauri desktop build (src-tauri), false on the web. Replaced at build time. */
declare const __DESKTOP__: boolean;
