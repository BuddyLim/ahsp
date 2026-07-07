# SG Government AI Landscape Scanner — Design Spec

**Date:** 2026-07-07
**Project:** ahsp
**Status:** Approved design, pre-implementation

## Problem

There is no consolidated view of what AI projects Singapore's ministries and
agencies are undertaking or planning. Signals are scattered across news
articles, press releases, and agency announcements. We want a service that
scans these sources on a daily cadence, deduplicates the noise, and curates
the signals into structured AI-project records queryable over an API.

## Non-goals (v1)

- Procurement sources (GeBIZ/tenders) and budget/parliament documents —
  noted for future phases.
- Built-in scheduler — scans are triggered externally (manual or cron
  hitting the API).
- A frontend/dashboard — the query API is the product surface for now.
- Authentication — single-user local deployment.
- Semantic/embedding-based dedupe — exact-hash plus LLM entity resolution
  is sufficient for v1.

## Stack

- **Python + uv** for project/dependency management.
- **FastAPI** — API server; scans run via `BackgroundTasks`.
- **LangGraph** — deterministic pipeline `StateGraph`; the distillation node
  contains a small bounded ReAct-style sub-agent (hybrid approach).
- **Tavily** (via `langchain-tavily`) — web search. Basic searches only
  (1 credit each); stay within the 1,000-credit/month free tier.
- **httpx + trafilatura** — page fetch and article text extraction.
- **SQLite** — storage, behind a repository layer so a future Postgres swap
  touches one module.
- **LLM: provider-agnostic** via LangChain `init_chat_model`, configured
  entirely by env vars.

## Architecture

```
FastAPI app
│
├── POST /scans          → start a scan (background task); refuses if the
│                          monthly search budget would be exceeded
├── GET  /scans/{id}     → scan status, counters, errors
├── GET  /projects       → list/search curated AI-project records
│                          (filters: agency, status, date range, text query)
├── GET  /projects/{id}  → one project with its source documents
└── GET  /usage          → month-to-date Tavily credit usage
```

### Scan pipeline (LangGraph StateGraph)

Deterministic control flow; the LLM works *inside* nodes:

1. **plan_queries** — pick the stalest cohort of agencies (see Rotation),
   combine with topic templates, LLM refines into search queries.
2. **search** — Tavily basic search per query, drawing from the scan's
   credit budget; every call recorded in the usage ledger.
3. **fetch_extract** — httpx fetch + trafilatura extraction to clean text.
4. **dedupe** — skip documents whose normalized URL hash or content hash
   already exists (see Dedupe).
5. **relevance_filter** — LLM classifies each new document: is this a
   Singapore-government AI project signal? Uses the cheap filter model.
6. **distill** — agentic node. A ReAct sub-agent with a single Tavily
   search tool extracts a structured `ProjectFinding`; it may issue
   follow-up searches to fill gaps (agency, status, timeline), bounded by
   the per-finding cap and remaining scan budget. If the budget is
   exhausted, the finding is flagged `needs_enrichment` instead.
7. **merge_projects** — LLM-assisted entity resolution: given the finding
   plus candidate existing projects for the same agency, decide
   merge/update vs create-new.

### Agency rotation

`config/agencies.yaml` seeds ~15 agencies (PMO, Smart Nation Group, IMDA,
GovTech, MOH, MOE, MOM, MAS, MINDEF/DSTA, HTX, LTA, NEA, IRAS, CPF Board,
A*STAR), each with name, aliases, and homepage. Adding an agency is a
config edit.

Each daily scan covers a cohort of **5 agencies** — the ones with the
oldest `last_scanned_at` — so the full list is swept every 3 days.
5 agencies × 4 topic templates = 20 planned searches, leaving ~10 credits
of headroom for distill follow-ups within the 30-credit scan budget.

### Search budget

- `AHSP_TAVILY_BUDGET_PER_SCAN` (default **30**) — hard per-scan cap.
  Query planning allocates up to 20; distill follow-ups draw from the
  remainder (default **1 follow-up per finding**).
- `AHSP_TAVILY_MONTHLY_LIMIT` (default **970**) — `POST /scans` checks the
  month-to-date ledger and refuses (409) if a full scan budget would
  exceed it.
- Every Tavily call inserts a row in `search_usage`; `GET /usage` and scan
  records expose the counts.
- Daily scans at these defaults ≈ 900 credits/month, inside the free tier.

### Dedupe

1. **Fetch-time (exact):** normalize URL (lowercase host, strip tracking
   params, trailing slashes) → skip seen `url_hash`; after extraction,
   skip seen `content_hash` (SHA-256 of normalized text). Catches re-crawls
   and syndicated copies. This is also the LLM cost firewall — duplicate
   pages never reach an LLM call.
2. **Curation-time (semantic):** `merge_projects` merges multiple articles
   about the same initiative into one project record.

## Data model

SQLite via a repository layer (`ProjectStore`, `DocumentStore`,
`ScanStore`, `UsageLedger`) — deep modules; no SQL outside `store/`.

- **documents** — id, url, url_hash, content_hash, title, text, source
  agency-cohort, fetched_at, scan_id.
- **projects** — id, agency, name, status (`announced` | `planned` |
  `speculative`), summary, timeline, budget_mentioned,
  needs_enrichment (bool), confidence, first_seen, last_updated.
- **project_sources** — project_id ↔ document_id.
- **scans** — id, status (`running` | `completed` | `failed`), started_at,
  finished_at, cohort, counters (queries_run, pages_fetched,
  duplicates_skipped, findings_extracted, projects_created,
  projects_updated), errors (JSON list).
- **agency_scan_state** — agency, last_scanned_at (drives rotation).
- **search_usage** — timestamp, scan_id, query, credits.

`ProjectFinding` (Pydantic): agency, project_name, status, description,
timeline, budget_mentioned, confidence, source_urls.

## LLM configuration

All via env (pydantic-settings):

- `AHSP_MODEL` — default model, `init_chat_model` string
  (e.g. `anthropic:claude-sonnet-5`).
- `AHSP_MODEL_FILTER` — cheap model for relevance filtering (falls back to
  `AHSP_MODEL`).
- `AHSP_MODEL_DISTILL` — model for distillation/merging (falls back to
  `AHSP_MODEL`).
- `AHSP_DISTILL_MAX_FOLLOWUPS` — default 1.
- `TAVILY_API_KEY`, provider API keys as required by the chosen models.

Structured outputs are validated with Pydantic and retried once on parse
failure.

## Error handling

- Per-document failures (fetch timeout, extraction junk, LLM parse/refusal)
  are logged onto the scan record's error list and skipped; the scan
  continues.
- A scan fails wholesale only on Tavily auth failure or DB unavailability.
- `POST /scans` while a scan is already running returns 409 (single-flight).

## Project layout

```
ahsp/
├── pyproject.toml              # uv-managed
├── config/agencies.yaml
├── src/ahsp/
│   ├── main.py                 # FastAPI app + routes
│   ├── settings.py             # pydantic-settings env config
│   ├── models.py               # Pydantic schemas
│   ├── store/                  # SQLite repositories behind interfaces
│   ├── pipeline/               # LangGraph graph + one module per node
│   └── search_budget.py        # credit ledger + budget checks
└── tests/
```

## Testing

- Unit tests: URL normalization, content hashing, budget ledger,
  rotation/cohort selection, store repositories.
- Pipeline node tests with faked Tavily responses and stubbed LLMs.
- One API-level test: `POST /scans` → pipeline with stubs → `GET /projects`.
- No live API calls in tests.

## Alternatives considered

- **ReAct agent driving the whole scan** — rejected: unpredictable cost and
  latency for a recurring job; dedupe and budget enforcement become
  unreliable. The hybrid keeps agency only where it adds signal
  (gap-filling during distillation).
- **Firecrawl instead of Tavily+trafilatura** — rejected for v1: paid-only
  and vendor lock-in; Tavily free tier + local extraction covers news and
  press pages.
- **Postgres from day one** — rejected: setup overhead with no v1 benefit;
  the repository layer keeps the swap cheap.
- **Thin daily sweep (all agencies, fewer templates)** — rejected in favor
  of rotating cohorts: same monthly coverage but rotation preserves
  follow-up budget for the distill agent.

## Decision log

- Chose rotating 5-agency cohorts over a full daily sweep because the
  1,000-credit/month Tavily free tier allows ~32 credits/day and a full
  sweep (60+ searches) doesn't fit; a 3-day revisit cadence loses little.
- Chose `init_chat_model` provider-agnostic config over a fixed provider
  because the user wants model/provider to be an env-var decision.
- Chose SQLite behind repository interfaces over Postgres because v1 is
  single-user/local; interfaces preserve a cheap migration path.
- Chose deterministic pipeline with one bounded agentic node (hybrid) over
  fully agentic because cost and dedupe consistency matter for a daily job.

## Risks & rollback

- **Tavily free-tier changes or rate limits** — ledger makes usage visible;
  budget env vars adjust without code changes.
- **trafilatura fails on some gov sites (JS-heavy)** — those documents log
  extraction errors; future phase can add a browser-based fetcher for
  flagged domains.
- **LLM merge quality (wrong project merges)** — project records keep all
  source links, so bad merges are auditable; confidence field flags shaky
  extractions.
- Rollback: the system is additive (new SQLite file, no external state);
  deleting the DB file resets it.

## Open questions

None — all v1 decisions resolved above.
