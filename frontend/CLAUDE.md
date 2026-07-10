# Frontend conventions — `ahsp` UI

React + TypeScript + Vite + Tailwind. This file governs how the frontend is
built. It inherits the repo-root `AGENTS.md` (naming, deep modules, comments
explain _why_, thin typed boundaries, one test file per module) — everything
there applies here too.

> **Read `DESIGN.md` before generating or modifying any UI.** It is the visual
> source of truth (tokens, principles, interaction states, anti-patterns).

---

## 1. Prime directive — the backend is read-only

No file under `../src/`, `../config/`, `../tests/`, or any `*.db` may change.
The only backend write action the product has is `POST /scans`. If the UI needs
something the API can't give, **stop and log it in `../API_GAPS.md`** — never
add a backend endpoint, never edit backend config, never paper over a mismatch
with `as any`.

## 2. Typed boundary — all API access goes through the generated client

- The contract is `../api/openapi.slim.yaml`. It is hand-authored because the
  FastAPI routes return untyped `dict`; `/openapi.json` is unusable.
- `pnpm gen:api` regenerates `src/api/schema.d.ts` from that spec.
  **`schema.d.ts` is generated — never hand-edit it.**
- `src/api/client.ts` is the one `openapi-fetch` client, typed by the schema.
- **Raw `fetch`/`axios` is forbidden outside `src/api/`.** A Phase-4 grep
  enforces this. If a call you need isn't expressible through the client, the
  spec is wrong: fix `openapi.slim.yaml`, run `pnpm gen:api`, and go through the
  client. Never bypass it.
- There must be **zero `any` at the API boundary** — `src/api/` is fully typed
  by the generated schema.

## 3. Data fetching — TanStack Query wraps the client

- Components never call `apiClient` directly. Server state is fetched through
  **TanStack Query hooks** that wrap the typed client (e.g. `useProjects`,
  `useScan`). Components consume the hook.
- Boundary coercions live in the hook, once, at the typed edge — e.g.
  `needs_enrichment` (int `0|1`) → boolean, datetime string → `Date`. Never
  coerce in components.

## 4. State rules

- **Server state → TanStack Query only.** Don't mirror fetched data into
  component state or a store.
- **UI state → component state** (`useState`/`useReducer`): filters, sort,
  search text, open/closed menus.
- **No global store** (Redux/Zustand/Context-as-store) without approval. If a
  case for one appears, flag it first.

## 5. Component conventions

- One component per file, `PascalCase.tsx`, named export matching the filename.
- **Co-locate** components with the route that uses them. Only genuinely shared
  primitives live in `src/components/ui/` (currently `AgencyBadge`,
  `StatusChip`, `ConfidenceMeter`).
- Server components / interactivity: this is a Vite SPA, so everything is
  client-rendered; keep interactive logic close to where it renders and avoid
  prop-drilling fetched data.
- Styling is Tailwind against the `tailwind.config.ts` tokens. Reach for raw
  hex/`style` only for the handoff's exact pixel values that have no token.

## 6. Commands (pnpm only)

| Command | Purpose |
|---|---|
| `pnpm dev` | Vite dev server against the **live backend** (via the `/api` proxy) |
| `pnpm dev:mock` | Vite dev server against **MSW mocks** (offline, no backend) |
| `pnpm gen:api` | Regenerate `src/api/schema.d.ts` from the slim spec |
| `pnpm build` | Typecheck (app + node configs) then `vite build` |
| `pnpm typecheck` | Typecheck only, zero-emit |
| `pnpm mock:init` | Re-emit the MSW service worker into `public/` |

> `node`/`pnpm` come from **nvm**, which `~/.zshrc` loads with `--no-use` — so
> they are **not** on `PATH` in a non-interactive tool shell until you select
> the default version. Prefix pnpm commands with this once per shell:
>
> ```sh
> export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh" && nvm use default
> ```
>
> e.g. `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh" && nvm use default && pnpm build`.
> `default` resolves to Node v22 (`~/.nvm/versions/node/v22.16.0/bin`).

## 7. Live by default, mocks on demand

`pnpm dev` talks to the real backend through the Vite dev proxy
(`/api` → `http://127.0.0.1:8000`), so start the backend first
(`uv run uvicorn ahsp.main:app --port 8000`). `pnpm dev:mock` instead serves the
MSW mocks in `src/mocks/` (seeded from the design handoff datasets) for offline
work with no backend. Mock and live responses are shaped to the same slim spec,
so they're interchangeable and the app code doesn't branch on which is active.
