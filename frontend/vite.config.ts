import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// The backend is read-only and has no CORS. Rather than touch it, the dev
// server proxies `/api/*` to the FastAPI origin and strips the `/api` prefix,
// so the client's `baseUrl: "/api"` reaches bare backend routes unchanged.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api/, ""),
      },
    },
  },
});
