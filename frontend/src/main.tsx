import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import { AgencyProvider } from "./lib/AgencyContext";
import "./index.css";

const queryClient = new QueryClient();

// Dev talks to the real backend through the /api proxy by default. MSW mocks are
// opt-in — `pnpm dev:mock` (VITE_USE_MOCKS=true) runs offline without the backend.
// Starting the worker is async, so we await it before the first render to avoid a
// race where a query fires before it's listening. Returns whether it was started.
async function enableMocksInDev(): Promise<boolean> {
  if (!import.meta.env.DEV) return false;
  if (import.meta.env.VITE_USE_MOCKS !== "true") return false;
  const { worker } = await import("./mocks/browser");
  await worker.start({ onUnhandledRequest: "bypass" });
  return true;
}

function render(): void {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <AgencyProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </AgencyProvider>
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
