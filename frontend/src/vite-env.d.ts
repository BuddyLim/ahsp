/// <reference types="vite/client" />

interface ImportMetaEnv {
  // "true" runs the dev app against MSW mocks (offline, no backend). Any other
  // value (or unset) talks to the real backend through the /api proxy.
  readonly VITE_USE_MOCKS?: string;
}
