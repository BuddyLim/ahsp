import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

// The mock service worker used in dev when VITE_USE_MOCKS is on (see main.tsx).
export const worker = setupWorker(...handlers);
