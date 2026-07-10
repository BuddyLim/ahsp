import createClient from "openapi-fetch";
import type { paths } from "./schema";

/**
 * The single typed gateway to the backend. Every request/response is checked
 * against the generated `paths` (which comes from api/openapi.slim.yaml), so
 * callers get full type inference and there is no `any` at this boundary.
 *
 * `baseUrl` is `/api`; the Vite dev proxy rewrites `/api/*` onto the real
 * backend origin (see vite.config.ts) and MSW intercepts the same paths in
 * mock mode. Nothing outside `src/api/` may call `fetch`/`axios` directly —
 * all access flows components → TanStack Query hooks → this client.
 */
export const apiClient = createClient<paths>({ baseUrl: "/api" });
