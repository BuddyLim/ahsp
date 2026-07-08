# ahsp — Singapore Government AI Landscape Scanner

A backend service that periodically scans the web for AI projects run by Singapore
government agencies, distills each into a structured record, and de-duplicates findings
into a tracked project list. Built on **FastAPI** (HTTP API) + **LangGraph** (scan
pipeline) + **SQLite** (storage).

---

## How it works

A scan picks a **cohort** of agencies (least-recently-scanned first), runs them through a
fixed seven-node LangGraph pipeline, and merges the results into the `projects` table.
Each node reads the accumulated `ScanState` and returns the slice it produced.

```
POST /scans
    │
    ▼  (background task)
┌─────────────────────────────────────────────────────────────────────────┐
│  plan_queries → search → fetch_extract → dedupe → relevance_filter      │
│       │           │            │           │            │               │
│    queries   search_results  pages     documents     relevant           │
│                                                          │              │
│                                          distill ────────┘              │
│                                             │                           │
│                                          findings                       │
│                                             │                           │
│                                       merge_projects → projects table   │
└─────────────────────────────────────────────────────────────────────────┘
```

| Node | Does | External dep |
|---|---|---|
| `plan_queries` | Builds search queries per agency (LLM, template fallback) | LLM |
| `search` | Runs each query, dedupes URLs, spends the Tavily budget | Tavily |
| `fetch_extract` | Fetches pages/PDFs, extracts article text, skips unsupported hosts | httpx, trafilatura, pypdf |
| `dedupe` | Drops content already stored (by content hash), persists new docs | — |
| `relevance_filter` | Keeps only genuine SG-gov AI stories (LLM classifier) | LLM |
| `distill` | Extracts each relevant doc into a structured `ProjectFinding` | LLM |
| `merge_projects` | Canonicalizes the agency, decides create-vs-update against existing projects | LLM |

The nodes depend on external collaborators through narrow structural interfaces
(`StructuredLLM`, `HttpClient`, `TavilySearch`, `Extractor`) defined in
`src/ahsp/pipeline/protocols.py`, so tests substitute lightweight fakes.

---

## Layout

```
src/ahsp/
  main.py             FastAPI app + routes (thin controllers)
  settings.py         Pydantic-settings config (AHSP_-prefixed env)
  rotation.py         pick_cohort — least-recently-scanned agency selection
  search_budget.py    SearchBudget — per-scan Tavily credit cap
  config.py           agency seed list + agency-name canonicalization
  models.py           Pydantic request/response + LLM output schemas
  pipeline/           the seven scan nodes + graph wiring + protocols
  store/
    db.py             SQLite schema + connection factory
    repos.py          one repository class per table
config/agencies.yaml  seed list of 15 agencies (name, aliases, homepage)
tests/                pytest suite (unit + API integration)
```

Layering follows controller → service → repository: route handlers stay thin, the
pipeline holds the business logic, and repositories are the only code that touches SQL.

---

## HTTP API

| Method & path | Purpose |
|---|---|
| `POST /scans` | Start a scan (202). Refuses if one is running or the monthly budget is spent (409). |
| `GET /scans/{scan_id}` | Scan status + per-stage counters + errors. |
| `GET /projects` | List tracked projects. Filters: `agency`, `status`, `q` (name/summary search). |
| `GET /projects/{project_id}` | One project with its linked source documents. |
| `GET /usage` | Month-to-date Tavily credits vs. the monthly limit. |

---

## Data model

SQLite, six tables (`src/ahsp/store/db.py`):

- **`scans`** — one row per scan run: `status` (`running`/`completed`/`failed`),
  timestamps, `cohort` (JSON), per-stage counters (`queries_run`, `pages_fetched`,
  `duplicates_skipped`, `findings_extracted`, `projects_created`, `projects_updated`),
  and `errors` (JSON array).
- **`documents`** — fetched pages: `url`, `url_hash` (unique), `content_hash` (dedupe
  key), `title`, `text`, `scan_id`.
- **`projects`** — the tracked project list: `agency`, `name`, `status`
  (`announced`/`planned`/`speculative`), `summary`, `timeline`, `budget_mentioned`,
  `needs_enrichment`, `confidence`, `first_seen`, `last_updated`.
- **`project_sources`** — many-to-many join between `projects` and `documents`.
- **`agency_scan_state`** — `last_scanned_at` per agency, drives cohort rotation.
- **`search_usage`** — Tavily credit ledger, one row per spent query.

## Sample result with formatting and consolidation

### Ministry of Education (MOE) — 8

| ID | Project | Status | Conf |
|----|---------|--------|------|
| 2 | Committee for AI in Higher Education | announced | 0.95 |
| 4 | Rapid Research Fund | announced | 0.95 |
| 8 | Student Learning Space (SLS) — AI features (Adaptive Learning, Authoring Copilot, Short Answer Feedback) | announced | 0.90 |
| 5 | AI Tools on SLS under EdTech Masterplan 2030 (w/ GovTech) | announced | 0.90 |
| 1 | Adaptive Learning System (EdTech Masterplan 2030) | announced | 0.85 |
| 6 | AI Integration in Primary Schools via SLS | announced | 0.85 |
| 7 | EdTech Masterplan 2030 | announced | 0.75 |
| 3 | Interactive Digital Textbook (IDT) & AI Essay Marking (AIMS) | announced | 0.70 |

### Ministry of Manpower (MOM) — 9

| ID | Project | Status | Conf |
|----|---------|--------|------|
| 14 | AI-Powered Employment Dispute Resolution Platform | announced | 0.95 |
| 12 | Analytics Competency Center for Labor Enforcement | announced | 0.85 |
| 17 | AI for Job Posting Classification & Document Insights (Analytics.gov / CStack) | announced | 0.85 |
| 10 | AI Solution Deployment (Job Posting Classifier & Sensemaker) via Analytics.Gov MLOps | announced | 0.85 |
| 11 | Artificial Intelligence and Data Office | announced | 0.8 |
| 16 | Singapore AI Adoption Report (May 2026) | announced | 0.75 |
| 13 | Co-Lab (Business Analytics) — DS & AI Capability Dev | announced | 0.75 |
| 9 | National AI Strategy — Workforce AI Literacy & Adoption | planned | 0.55 |
| 15 | Workplace Safety & Health (WSH) AI Adoption | announced | 0.50 |

### Home Team Science & Technology Agency (HTX) — 6

| ID | Project | Status | Conf |
|----|---------|--------|------|
| 33 | NGINE (Next Generation Infrastructure) | announced | 0.98 |
| 34 | Cisco–HTX MOU on 5G and AI for Homeland Security | announced | 0.95 |
| 31 | HTxAI movement | announced | 0.95 |
| 32 | Phoenix family of AI models (w/ Mistral AI) | announced | 0.95 |
| 29 | Home Team x AI (HTxAI) movement | announced | 0.9
| 30 | HTxAI Products — LLM/LMM Deployment (Q Team CoE) | announced | 0.70 |

### Defence Science & Technology Agency (DSTA) — 5 (+1 joint w/ RSAF)

| ID | Project | Status | Conf |
|----|---------|--------|------|
| 26 | Gaia (Generative AI Assistant) | announced | 0.95 |
| 24 | Oracle Cloud Isolated Region for MINDEF/SAF | announced | 0.90 |
| 25 | DSTA–Mistral AI Generative AI Collaboration | announced | 0.85 |
| 27 | DSTA–Thales AI Co-Lab | announced | 0.85 |
| 23 | Sovereign AI Pilots for Autonomous Flight (Hivemind Partnership) | announced | 0.85 |
| 28 | Hivemind AI Pilots for Autonomous Flight (RSAF / DSTA) | announced | 0.85 |

### Monetary Authority of Singapore (MAS) — 4

| ID | Project | Status | Conf |
|----|---------|--------|------|
| 21 | AI Model Risk Management Recommendation | announced | 0.95 |
| 20 | AI-based Pre-emptive Scam Detection Proof-of-Value | announced | 0.90 |
| 22 | AI Risk Management Guidelines for FIs | planned | 0.80 |
| 19 | Industry Framework for Safe AI Agents in Financial Services | announced | 0.60 |

### Government Technology Agency (GovTech) — 1

| ID | Project | Status | Conf |
|----|---------|--------|------|
| 18 | MAESTRO | announced | 0.90 |

---

## Running locally

Requires Python ≥ 3.12 and [uv](https://docs.astral.sh/uv/).

```bash
uv sync                       # install deps into .venv
cp .env.example .env          # then fill in TAVILY_API_KEY and ANTHROPIC_API_KEY
uv run uvicorn ahsp.main:app --reload
```

The SQLite database (`AHSP_DB_PATH`, default `ahsp.db`) is created on first run.

### Configuration

`AHSP_`-prefixed vars are read into `Settings`; the two unprefixed provider keys are
exported to the environment for the Tavily/Anthropic clients.

| Env var | Default | Meaning |
|---|---|---|
| `AHSP_MODEL` | `anthropic:claude-sonnet-5` | Base LLM for all nodes |
| `AHSP_MODEL_FILTER` | (falls back to `AHSP_MODEL`) | Cheaper model for relevance filtering |
| `AHSP_MODEL_DISTILL` | (falls back to `AHSP_MODEL`) | Model for distillation/merge |
| `AHSP_TAVILY_BUDGET_PER_SCAN` | `30` | Max search credits per scan |
| `AHSP_TAVILY_MONTHLY_LIMIT` | `970` | Monthly search-credit ceiling |
| `AHSP_DISTILL_MAX_FOLLOWUPS` | `1` | Follow-up searches allowed per finding |
| `AHSP_COHORT_SIZE` | `5` | Agencies scanned per run |
| `AHSP_DB_PATH` | `ahsp.db` | SQLite file path |
| `TAVILY_API_KEY` | — | Tavily search key |
| `ANTHROPIC_API_KEY` | — | Anthropic key |

---

## Tests

```bash
uv run pytest        # unit + API integration
uv run pyright       # static type checking
```
