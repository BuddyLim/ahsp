/// <reference types="vite/client" />

interface ImportMetaEnv {
  // "false" runs the dev app against the real backend (through the /api proxy)
  // instead of MSW. Any other value (or unset) keeps mocks on in dev.
  readonly VITE_USE_MOCKS?: string;
}
