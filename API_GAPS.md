# API Gaps

Running log of places where the read-only `ahsp` backend can't give the UI what
it needs. **We never patch around these by editing the backend or using
`as any`** — we design around them client-side and record the gap here as a
suggested backend addition for a future (separate) decision.

| # | Gap | Impact | Current workaround | Suggested backend change |
|---|---|---|---|---|
| 1 | ~~**No `GET /agencies`**~~ **RESOLVED** | The 15-agency filter list can't be fetched. | Agency→code map embedded client-side in `frontend/src/lib/agencies.ts`; may diverge from the server's canonical list. | Resolved: `GET /agencies` now returns the canonical seed (`{ name, aliases, homepage }[]`, config order) from `config/agencies.yaml`; see `main.py` `list_agencies`. The frontend resolves names/aliases from this endpoint (`useAgencies` / `AgencyProvider`) with the embedded seed as an offline/first-paint fallback. The 2-letter badge monogram (`code`) stays a frontend visual concern — the backend has no such glyph. |
| 2 | ~~**No `GET /scans` index / no "latest scan"**~~ **RESOLVED** | The app can't discover a running or last scan on load; it must retain the id returned from `POST /scans`. Blocks a faithful "a scan is already running" state and any scan history. | Client tracks the scan id after starting it. | Resolved: `GET /scans?status=&limit=` now returns scans newest-first (first element = latest); see `main.py` `list_scans` / `ScanStore.list_recent`. |
| 3 | **No source `kind` field** | Detail's official/primary/press/talk badge can't be server-driven. | Client-side heuristic on the source hostname. | Add `kind` to each source. |
| 4 | **`needs_enrichment` is int `0`/`1`** | Not a boolean at the wire. | Coerced to boolean once, in the query hook (the typed edge). | Return a real `boolean`. |
| 5 | **Datetimes carry no timezone** | `first_seen` / `last_updated` / scan times are `YYYY-MM-DD HH:MM:SS` with no tz suffix. | Parsed as UTC client-side. | Emit ISO-8601 with a tz offset (e.g. trailing `Z`). |
| 6 | **No pagination** | `GET /projects` returns the full list every call. | Client-side filter/sort/search over the whole list. | Add `limit`/`offset` (or cursor) once the list grows. |
| 7 | **FastAPI responses are untyped (`-> dict`)** | `/openapi.json` has empty response schemas, so a generated client from it would be useless. | Contract hand-authored in `api/openapi.slim.yaml`; the typed client is generated from that instead. | Add Pydantic response models to the routes so `/openapi.json` is authoritative. |
