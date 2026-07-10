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
// worker is listening.
async function enableMocksInDev(): Promise<void> {
  if (!import.meta.env.DEV) return;
  // Phase 3 seam: `VITE_USE_MOCKS=false pnpm dev` skips the worker so requests
  // fall through the /api proxy to the real backend, one env flip — no code edit.
  if (import.meta.env.VITE_USE_MOCKS === "false") return;
  const { worker } = await import("./mocks/browser");
  await worker.start({ onUnhandledRequest: "bypass" });
}

enableMocksInDev().then(() => {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </QueryClientProvider>
    </StrictMode>,
  );
});
