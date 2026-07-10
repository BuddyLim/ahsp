import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import "./index.css";

const queryClient = new QueryClient();

// In dev everything runs against MSW (Phase 2 is mock-first — the live backend
// isn't wired until a later slice). Starting the worker is async, so we await
// it before the first render to avoid a race where a query fires before the
// worker is listening. Returns whether the worker was actually started.
async function enableMocksInDev(): Promise<boolean> {
  if (!import.meta.env.DEV) return false;
  // Phase 3 seam: `VITE_USE_MOCKS=false pnpm dev` skips the worker so requests
  // fall through the /api proxy to the real backend, one env flip — no code edit.
  if (import.meta.env.VITE_USE_MOCKS === "false") return false;
  const { worker } = await import("./mocks/browser");
  await worker.start({ onUnhandledRequest: "bypass" });
  return true;
}

function render(): void {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </StrictMode>,
  );
}

enableMocksInDev().then((mocksEnabled) => {
  // A hard refresh loads the document with the service worker bypassed, so the
  // page starts *uncontrolled*. In that state MSW's `worker.start()` resolves
  // early: it schedules a one-off `location.reload()` to regain control and
  // returns without waiting (mswjs/msw getWorkerInstance). Rendering now would
  // let TanStack Query fire `/api/*` before the reload lands — uncontrolled, so
  // the calls bypass the mocks and escape to the `/api` dev proxy, which points
  // at a backend that isn't running in mock mode. The result is the reported
  // "Explorer fails to load on refresh". Defer the first paint to MSW's reload,
  // which remounts a controlled page. Fresh/normal loads are already controlled
  // here (start() awaits worker activation + clients.claim), so they render now.
  if (mocksEnabled && !navigator.serviceWorker.controller) return;
  render();
});
