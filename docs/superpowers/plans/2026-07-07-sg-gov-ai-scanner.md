# SG Government AI Landscape Scanner — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A FastAPI server that scans the web (Tavily) for Singapore government AI projects, dedupes, stores in SQLite, and curates findings into structured project records via a LangGraph pipeline.

**Architecture:** Deterministic LangGraph `StateGraph` (plan_queries → search → fetch_extract → dedupe → relevance_filter → distill → merge_projects) where the LLM works inside nodes; the distill node contains a bounded ReAct sub-agent with one Tavily follow-up tool. SQLite sits behind repository classes so nothing outside `store/` sees SQL. Scans run as FastAPI background tasks triggered by `POST /scans`.

**Tech Stack:** Python 3.12, uv, FastAPI, LangGraph, LangChain (`init_chat_model`), langchain-tavily, httpx, trafilatura, pydantic-settings, PyYAML, SQLite (stdlib `sqlite3`), pytest.

**Spec:** `docs/superpowers/specs/2026-07-07-sg-gov-ai-scanner-design.md` — read it first; it is the source of truth for requirements.

## Global Constraints

- All env config uses the `AHSP_` prefix via pydantic-settings; `TAVILY_API_KEY` and LLM provider keys are read by their libraries directly from env.
- Tavily budget defaults: `AHSP_TAVILY_BUDGET_PER_SCAN=30`, `AHSP_TAVILY_MONTHLY_LIMIT=970`, basic searches only (1 credit each).
- Distill follow-up cap default: `AHSP_DISTILL_MAX_FOLLOWUPS=1`.
- Cohort size default 5; rotation picks the stalest agencies.
- Project status values are exactly: `announced`, `planned`, `speculative`.
- No SQL outside `src/ahsp/store/`. No live network/LLM calls in tests — everything faked/stubbed.
- Per-document failures append to the scan's error list and processing continues; only Tavily auth failure or DB unavailability fails a scan wholesale.
- Structured LLM outputs are retried once on failure (`invoke_structured` helper).
- Follow AGENTS.md naming rules (booleans read as assertions, no generic names).
- Run all tests with `uv run pytest` from the repo root. Commit after every green task.

---

### Task 1: Project scaffold + settings

**Files:**
- Create: `pyproject.toml`, `.env.example`, `.gitignore`, `src/ahsp/__init__.py`, `src/ahsp/settings.py`, `config/agencies.yaml`
- Test: `tests/test_settings.py`

**Interfaces:**
- Produces: `Settings` (pydantic-settings) with fields `model: str`, `model_filter: str`, `model_distill: str`, `tavily_budget_per_scan: int`, `tavily_monthly_limit: int`, `distill_max_followups: int`, `cohort_size: int`, `db_path: str`, `agencies_path: str`; properties `filter_model` and `distill_model` fall back to `model` when their override is empty.

- [ ] **Step 1: Initialize project and add dependencies**

```bash
cd /Users/limkuangtar/Code/ahsp
uv init --package --name ahsp --python 3.12
rm -f src/ahsp/py.typed main.py
uv add fastapi uvicorn langchain langgraph langchain-tavily httpx trafilatura pydantic-settings pyyaml
uv add --dev pytest
```

Then ensure `pyproject.toml` contains (add/merge these sections, keep uv's generated ones):

```toml
[tool.pytest.ini_options]
testpaths = ["tests"]

[tool.uv]
package = true
```

- [ ] **Step 2: Write `.gitignore` and `.env.example`**

`.gitignore`:
```
.venv/
__pycache__/
*.db
.env
.pytest_cache/
```

`.env.example`:
```
AHSP_MODEL=anthropic:claude-sonnet-5
# AHSP_MODEL_FILTER=anthropic:claude-haiku-4-5
# AHSP_MODEL_DISTILL=
AHSP_TAVILY_BUDGET_PER_SCAN=30
AHSP_TAVILY_MONTHLY_LIMIT=970
AHSP_DISTILL_MAX_FOLLOWUPS=1
AHSP_COHORT_SIZE=5
AHSP_DB_PATH=ahsp.db
TAVILY_API_KEY=
ANTHROPIC_API_KEY=
```

- [ ] **Step 3: Write `config/agencies.yaml`**

```yaml
agencies:
  - name: Prime Minister's Office
    aliases: [PMO]
    homepage: https://www.pmo.gov.sg
  - name: Smart Nation Group
    aliases: [SNG, Smart Nation]
    homepage: https://www.smartnation.gov.sg
  - name: Infocomm Media Development Authority
    aliases: [IMDA]
    homepage: https://www.imda.gov.sg
  - name: Government Technology Agency
    aliases: [GovTech]
    homepage: https://www.tech.gov.sg
  - name: Ministry of Health
    aliases: [MOH]
    homepage: https://www.moh.gov.sg
  - name: Ministry of Education
    aliases: [MOE]
    homepage: https://www.moe.gov.sg
  - name: Ministry of Manpower
    aliases: [MOM]
    homepage: https://www.mom.gov.sg
  - name: Monetary Authority of Singapore
    aliases: [MAS]
    homepage: https://www.mas.gov.sg
  - name: Defence Science and Technology Agency
    aliases: [DSTA, MINDEF]
    homepage: https://www.dsta.gov.sg
  - name: Home Team Science and Technology Agency
    aliases: [HTX]
    homepage: https://www.htx.gov.sg
  - name: Land Transport Authority
    aliases: [LTA]
    homepage: https://www.lta.gov.sg
  - name: National Environment Agency
    aliases: [NEA]
    homepage: https://www.nea.gov.sg
  - name: Inland Revenue Authority of Singapore
    aliases: [IRAS]
    homepage: https://www.iras.gov.sg
  - name: Central Provident Fund Board
    aliases: [CPF Board, CPF]
    homepage: https://www.cpf.gov.sg
  - name: Agency for Science, Technology and Research
    aliases: [A*STAR, ASTAR]
    homepage: https://www.a-star.edu.sg
```

- [ ] **Step 4: Write the failing test** — `tests/test_settings.py` (also create empty `tests/__init__.py`)

```python
from ahsp.settings import Settings


def test_defaults():
    s = Settings(_env_file=None)
    assert s.tavily_budget_per_scan == 30
    assert s.tavily_monthly_limit == 970
    assert s.distill_max_followups == 1
    assert s.cohort_size == 5


def test_model_fallbacks():
    s = Settings(_env_file=None, model="anthropic:claude-sonnet-5")
    assert s.filter_model == "anthropic:claude-sonnet-5"
    assert s.distill_model == "anthropic:claude-sonnet-5"
    s2 = Settings(_env_file=None, model="a:b", model_filter="a:cheap")
    assert s2.filter_model == "a:cheap"
```

- [ ] **Step 5: Run test to verify it fails**

Run: `uv run pytest tests/test_settings.py -v` — expected: FAIL (ModuleNotFoundError / ImportError).

- [ ] **Step 6: Write `src/ahsp/settings.py`**

```python
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="AHSP_", env_file=".env", extra="ignore")

    model: str = "anthropic:claude-sonnet-5"
    model_filter: str = ""
    model_distill: str = ""
    tavily_budget_per_scan: int = 30
    tavily_monthly_limit: int = 970
    distill_max_followups: int = 1
    cohort_size: int = 5
    db_path: str = "ahsp.db"
    agencies_path: str = "config/agencies.yaml"

    @property
    def filter_model(self) -> str:
        return self.model_filter or self.model

    @property
    def distill_model(self) -> str:
        return self.model_distill or self.model
```

- [ ] **Step 7: Run test to verify it passes**

Run: `uv run pytest tests/test_settings.py -v` — expected: 2 PASS.

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "scaffold uv project with settings and agency seed config"
```

---

### Task 2: Pydantic models

**Files:**
- Create: `src/ahsp/models.py`
- Test: `tests/test_models.py`

**Interfaces:**
- Produces:
  - `ProjectStatus = Literal["announced", "planned", "speculative"]`
  - `ProjectFinding(BaseModel)`: `agency: str`, `project_name: str`, `status: ProjectStatus`, `description: str`, `timeline: str | None = None`, `budget_mentioned: str | None = None`, `confidence: float` (0–1), `source_urls: list[str] = []`
  - `RelevanceVerdict(BaseModel)`: `is_relevant: bool`, `reason: str`
  - `MergeDecision(BaseModel)`: `action: Literal["create", "update"]`, `existing_project_id: int | None = None`
  - `QueryPlan(BaseModel)`: `queries: list[str]`

- [ ] **Step 1: Write the failing test** — `tests/test_models.py`

```python
import pytest
from pydantic import ValidationError

from ahsp.models import MergeDecision, ProjectFinding


def test_finding_validates_status_and_confidence():
    f = ProjectFinding(
        agency="IMDA", project_name="GenAI Sandbox", status="announced",
        description="Sandbox for SMEs", confidence=0.9,
    )
    assert f.timeline is None and f.source_urls == []
    with pytest.raises(ValidationError):
        ProjectFinding(agency="IMDA", project_name="x", status="rumoured",
                       description="x", confidence=0.5)
    with pytest.raises(ValidationError):
        ProjectFinding(agency="IMDA", project_name="x", status="planned",
                       description="x", confidence=1.5)


def test_merge_decision_defaults():
    assert MergeDecision(action="create").existing_project_id is None
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_models.py -v` — expected: FAIL (ImportError).

- [ ] **Step 3: Write `src/ahsp/models.py`**

```python
from typing import Literal

from pydantic import BaseModel, Field

ProjectStatus = Literal["announced", "planned", "speculative"]


class ProjectFinding(BaseModel):
    agency: str
    project_name: str
    status: ProjectStatus
    description: str
    timeline: str | None = None
    budget_mentioned: str | None = None
    confidence: float = Field(ge=0.0, le=1.0)
    source_urls: list[str] = Field(default_factory=list)


class RelevanceVerdict(BaseModel):
    is_relevant: bool
    reason: str


class MergeDecision(BaseModel):
    action: Literal["create", "update"]
    existing_project_id: int | None = None


class QueryPlan(BaseModel):
    queries: list[str]
```

- [ ] **Step 4: Run test to verify it passes**

Run: `uv run pytest tests/test_models.py -v` — expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "add pydantic schemas for findings and pipeline decisions"
```

---

### Task 3: SQLite schema + DocumentStore

**Files:**
- Create: `src/ahsp/store/__init__.py` (empty), `src/ahsp/store/db.py`, `src/ahsp/store/repos.py`, `tests/conftest.py`
- Test: `tests/test_documents.py`

**Interfaces:**
- Produces:
  - `db.connect(db_path: str) -> sqlite3.Connection` — row_factory=Row, foreign keys on, schema created idempotently.
  - `repos.DocumentStore(conn)`: `add(url: str, url_hash: str, content_hash: str, title: str, text: str, scan_id: int | None) -> int`; `has_url_hash(url_hash: str) -> bool`; `has_content_hash(content_hash: str) -> bool`
- Consumes: nothing.

- [ ] **Step 1: Write `tests/conftest.py`**

```python
import pytest

from ahsp.store.db import connect


@pytest.fixture
def conn(tmp_path):
    c = connect(str(tmp_path / "test.db"))
    yield c
    c.close()
```

- [ ] **Step 2: Write the failing test** — `tests/test_documents.py`

```python
from ahsp.store.repos import DocumentStore


def test_add_and_dedupe_lookups(conn):
    docs = DocumentStore(conn)
    doc_id = docs.add(url="https://a.gov.sg/x", url_hash="u1",
                      content_hash="c1", title="t", text="body", scan_id=None)
    assert isinstance(doc_id, int)
    assert docs.has_url_hash("u1") and not docs.has_url_hash("u2")
    assert docs.has_content_hash("c1") and not docs.has_content_hash("c2")
```

- [ ] **Step 3: Run test to verify it fails**

Run: `uv run pytest tests/test_documents.py -v` — expected: FAIL (ImportError).

- [ ] **Step 4: Write `src/ahsp/store/db.py`**

```python
import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS scans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    status TEXT NOT NULL DEFAULT 'running'
        CHECK (status IN ('running', 'completed', 'failed')),
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    finished_at TEXT,
    cohort TEXT NOT NULL,
    queries_run INTEGER NOT NULL DEFAULT 0,
    pages_fetched INTEGER NOT NULL DEFAULT 0,
    duplicates_skipped INTEGER NOT NULL DEFAULT 0,
    findings_extracted INTEGER NOT NULL DEFAULT 0,
    projects_created INTEGER NOT NULL DEFAULT 0,
    projects_updated INTEGER NOT NULL DEFAULT 0,
    errors TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT NOT NULL,
    url_hash TEXT NOT NULL UNIQUE,
    content_hash TEXT NOT NULL,
    title TEXT,
    text TEXT NOT NULL,
    fetched_at TEXT NOT NULL DEFAULT (datetime('now')),
    scan_id INTEGER REFERENCES scans(id)
);
CREATE INDEX IF NOT EXISTS idx_documents_content_hash ON documents(content_hash);

CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    agency TEXT NOT NULL,
    name TEXT NOT NULL,
    status TEXT NOT NULL
        CHECK (status IN ('announced', 'planned', 'speculative')),
    summary TEXT NOT NULL,
    timeline TEXT,
    budget_mentioned TEXT,
    needs_enrichment INTEGER NOT NULL DEFAULT 0,
    confidence REAL NOT NULL,
    first_seen TEXT NOT NULL DEFAULT (datetime('now')),
    last_updated TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS project_sources (
    project_id INTEGER NOT NULL REFERENCES projects(id),
    document_id INTEGER NOT NULL REFERENCES documents(id),
    PRIMARY KEY (project_id, document_id)
);

CREATE TABLE IF NOT EXISTS agency_scan_state (
    agency TEXT PRIMARY KEY,
    last_scanned_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS search_usage (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    scan_id INTEGER REFERENCES scans(id),
    query TEXT NOT NULL,
    credits INTEGER NOT NULL DEFAULT 1,
    used_at TEXT NOT NULL DEFAULT (datetime('now'))
);
"""


def connect(db_path: str) -> sqlite3.Connection:
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.executescript(SCHEMA)
    return conn
```

- [ ] **Step 5: Write `src/ahsp/store/repos.py`** (DocumentStore only for now; later tasks append classes to this file)

```python
import sqlite3


class DocumentStore:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def add(self, url: str, url_hash: str, content_hash: str,
            title: str, text: str, scan_id: int | None) -> int:
        cur = self._conn.execute(
            "INSERT INTO documents (url, url_hash, content_hash, title, text, scan_id) "
            "VALUES (?, ?, ?, ?, ?, ?)",
            (url, url_hash, content_hash, title, text, scan_id),
        )
        self._conn.commit()
        return cur.lastrowid

    def has_url_hash(self, url_hash: str) -> bool:
        row = self._conn.execute(
            "SELECT 1 FROM documents WHERE url_hash = ?", (url_hash,)).fetchone()
        return row is not None

    def has_content_hash(self, content_hash: str) -> bool:
        row = self._conn.execute(
            "SELECT 1 FROM documents WHERE content_hash = ?", (content_hash,)).fetchone()
        return row is not None
```

- [ ] **Step 6: Run test to verify it passes**

Run: `uv run pytest tests/test_documents.py -v` — expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "add sqlite schema and document store"
```

---

### Task 4: ProjectStore

**Files:**
- Modify: `src/ahsp/store/repos.py` (append class)
- Test: `tests/test_projects_store.py`

**Interfaces:**
- Consumes: `ProjectFinding` from Task 2, schema from Task 3.
- Produces: `ProjectStore(conn)` with:
  - `create(finding: ProjectFinding, needs_enrichment: bool = False) -> int`
  - `update(project_id: int, finding: ProjectFinding, needs_enrichment: bool = False) -> None` (bumps `last_updated`)
  - `link_source(project_id: int, document_id: int) -> None` (idempotent)
  - `candidates_for_agency(agency: str) -> list[dict]` — dicts with `id`, `name`, `status`, `summary`
  - `list(agency: str | None = None, status: str | None = None, q: str | None = None) -> list[dict]` (all project columns; `q` does LIKE match on name/summary)
  - `get(project_id: int) -> dict | None` — project columns plus `sources: list[dict]` (`id`, `url`, `title`)

- [ ] **Step 1: Write the failing test** — `tests/test_projects_store.py`

```python
from ahsp.models import ProjectFinding
from ahsp.store.repos import DocumentStore, ProjectStore


def finding(**overrides):
    base = dict(agency="IMDA", project_name="GenAI Sandbox", status="announced",
                description="Sandbox for SMEs", confidence=0.9)
    base.update(overrides)
    return ProjectFinding(**base)


def test_create_list_get_with_sources(conn):
    projects, docs = ProjectStore(conn), DocumentStore(conn)
    pid = projects.create(finding(), needs_enrichment=True)
    did = docs.add(url="https://x.sg/a", url_hash="u1", content_hash="c1",
                   title="t", text="b", scan_id=None)
    projects.link_source(pid, did)
    projects.link_source(pid, did)  # idempotent

    rows = projects.list(agency="IMDA")
    assert len(rows) == 1 and rows[0]["needs_enrichment"] == 1

    assert projects.list(status="planned") == []
    assert len(projects.list(q="Sandbox")) == 1

    got = projects.get(pid)
    assert got["name"] == "GenAI Sandbox"
    assert [s["url"] for s in got["sources"]] == ["https://x.sg/a"]
    assert projects.get(9999) is None


def test_update_and_candidates(conn):
    projects = ProjectStore(conn)
    pid = projects.create(finding())
    projects.update(pid, finding(description="Expanded sandbox", status="planned"))
    got = projects.get(pid)
    assert got["summary"] == "Expanded sandbox" and got["status"] == "planned"

    cands = projects.candidates_for_agency("IMDA")
    assert cands[0]["id"] == pid and set(cands[0]) == {"id", "name", "status", "summary"}
    assert projects.candidates_for_agency("MOH") == []
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_projects_store.py -v` — expected: FAIL (ImportError: ProjectStore).

- [ ] **Step 3: Append `ProjectStore` to `src/ahsp/store/repos.py`**

```python
from ahsp.models import ProjectFinding  # add at top of file


class ProjectStore:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def create(self, finding: ProjectFinding, needs_enrichment: bool = False) -> int:
        cur = self._conn.execute(
            "INSERT INTO projects (agency, name, status, summary, timeline, "
            "budget_mentioned, needs_enrichment, confidence) "
            "VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (finding.agency, finding.project_name, finding.status,
             finding.description, finding.timeline, finding.budget_mentioned,
             int(needs_enrichment), finding.confidence),
        )
        self._conn.commit()
        return cur.lastrowid

    def update(self, project_id: int, finding: ProjectFinding,
               needs_enrichment: bool = False) -> None:
        self._conn.execute(
            "UPDATE projects SET name = ?, status = ?, summary = ?, timeline = ?, "
            "budget_mentioned = ?, needs_enrichment = ?, confidence = ?, "
            "last_updated = datetime('now') WHERE id = ?",
            (finding.project_name, finding.status, finding.description,
             finding.timeline, finding.budget_mentioned, int(needs_enrichment),
             finding.confidence, project_id),
        )
        self._conn.commit()

    def link_source(self, project_id: int, document_id: int) -> None:
        self._conn.execute(
            "INSERT OR IGNORE INTO project_sources (project_id, document_id) VALUES (?, ?)",
            (project_id, document_id),
        )
        self._conn.commit()

    def candidates_for_agency(self, agency: str) -> list[dict]:
        rows = self._conn.execute(
            "SELECT id, name, status, summary FROM projects WHERE agency = ?",
            (agency,),
        ).fetchall()
        return [dict(r) for r in rows]

    def list(self, agency: str | None = None, status: str | None = None,
             q: str | None = None) -> list[dict]:
        clauses, params = [], []
        if agency:
            clauses.append("agency = ?"); params.append(agency)
        if status:
            clauses.append("status = ?"); params.append(status)
        if q:
            clauses.append("(name LIKE ? OR summary LIKE ?)")
            params.extend([f"%{q}%", f"%{q}%"])
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        rows = self._conn.execute(
            f"SELECT * FROM projects {where} ORDER BY last_updated DESC", params
        ).fetchall()
        return [dict(r) for r in rows]

    def get(self, project_id: int) -> dict | None:
        row = self._conn.execute(
            "SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
        if row is None:
            return None
        sources = self._conn.execute(
            "SELECT d.id, d.url, d.title FROM documents d "
            "JOIN project_sources ps ON ps.document_id = d.id "
            "WHERE ps.project_id = ?",
            (project_id,),
        ).fetchall()
        return {**dict(row), "sources": [dict(s) for s in sources]}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `uv run pytest tests/test_projects_store.py -v` — expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "add project store with entity merge support queries"
```

---

### Task 5: ScanStore, UsageLedger, AgencyScanState

**Files:**
- Modify: `src/ahsp/store/repos.py` (append classes)
- Test: `tests/test_scan_stores.py`

**Interfaces:**
- Produces:
  - `ScanStore(conn)`: `create(cohort: list[str]) -> int` (stores cohort as JSON, status `running`); `get(scan_id) -> dict | None` (`cohort` and `errors` JSON-decoded); `any_running() -> bool`; `increment(scan_id, counter: str)` (raises `ValueError` on unknown counter); `add_error(scan_id, message: str)`; `finish(scan_id, status: str)` (sets `finished_at`)
  - `UsageLedger(conn)`: `record(scan_id: int | None, query: str, credits: int = 1)`; `month_to_date() -> int`
  - `AgencyScanState(conn)`: `last_scanned() -> dict[str, str]`; `mark_scanned(agencies: list[str])` (upsert `datetime('now')`)

- [ ] **Step 1: Write the failing test** — `tests/test_scan_stores.py`

```python
import pytest

from ahsp.store.repos import AgencyScanState, ScanStore, UsageLedger


def test_scan_lifecycle(conn):
    scans = ScanStore(conn)
    sid = scans.create(["IMDA", "MOH"])
    assert scans.any_running()
    scans.increment(sid, "pages_fetched")
    scans.increment(sid, "pages_fetched")
    scans.add_error(sid, "fetch failed: https://x")
    scans.finish(sid, "completed")

    got = scans.get(sid)
    assert got["cohort"] == ["IMDA", "MOH"]
    assert got["pages_fetched"] == 2
    assert got["errors"] == ["fetch failed: https://x"]
    assert got["status"] == "completed" and got["finished_at"]
    assert not scans.any_running()
    with pytest.raises(ValueError):
        scans.increment(sid, "id")  # not a counter


def test_usage_ledger(conn):
    ledger = UsageLedger(conn)
    assert ledger.month_to_date() == 0
    ledger.record(None, "IMDA AI initiative")
    ledger.record(None, "MOH AI pilot", credits=2)
    assert ledger.month_to_date() == 3


def test_agency_state(conn):
    state = AgencyScanState(conn)
    assert state.last_scanned() == {}
    state.mark_scanned(["IMDA", "MOH"])
    assert set(state.last_scanned()) == {"IMDA", "MOH"}
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_scan_stores.py -v` — expected: FAIL (ImportError).

- [ ] **Step 3: Append to `src/ahsp/store/repos.py`** (add `import json` at top)

```python
SCAN_COUNTERS = {"queries_run", "pages_fetched", "duplicates_skipped",
                 "findings_extracted", "projects_created", "projects_updated"}


class ScanStore:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def create(self, cohort: list[str]) -> int:
        cur = self._conn.execute(
            "INSERT INTO scans (cohort) VALUES (?)", (json.dumps(cohort),))
        self._conn.commit()
        return cur.lastrowid

    def get(self, scan_id: int) -> dict | None:
        row = self._conn.execute(
            "SELECT * FROM scans WHERE id = ?", (scan_id,)).fetchone()
        if row is None:
            return None
        scan = dict(row)
        scan["cohort"] = json.loads(scan["cohort"])
        scan["errors"] = json.loads(scan["errors"])
        return scan

    def any_running(self) -> bool:
        row = self._conn.execute(
            "SELECT 1 FROM scans WHERE status = 'running' LIMIT 1").fetchone()
        return row is not None

    def increment(self, scan_id: int, counter: str) -> None:
        if counter not in SCAN_COUNTERS:
            raise ValueError(f"unknown scan counter: {counter}")
        self._conn.execute(
            f"UPDATE scans SET {counter} = {counter} + 1 WHERE id = ?", (scan_id,))
        self._conn.commit()

    def add_error(self, scan_id: int, message: str) -> None:
        self._conn.execute(
            "UPDATE scans SET errors = json_insert(errors, '$[#]', ?) WHERE id = ?",
            (message, scan_id),
        )
        self._conn.commit()

    def finish(self, scan_id: int, status: str) -> None:
        self._conn.execute(
            "UPDATE scans SET status = ?, finished_at = datetime('now') WHERE id = ?",
            (status, scan_id),
        )
        self._conn.commit()


class UsageLedger:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def record(self, scan_id: int | None, query: str, credits: int = 1) -> None:
        self._conn.execute(
            "INSERT INTO search_usage (scan_id, query, credits) VALUES (?, ?, ?)",
            (scan_id, query, credits),
        )
        self._conn.commit()

    def month_to_date(self) -> int:
        row = self._conn.execute(
            "SELECT COALESCE(SUM(credits), 0) AS total FROM search_usage "
            "WHERE strftime('%Y-%m', used_at) = strftime('%Y-%m', 'now')"
        ).fetchone()
        return row["total"]


class AgencyScanState:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def last_scanned(self) -> dict[str, str]:
        rows = self._conn.execute(
            "SELECT agency, last_scanned_at FROM agency_scan_state").fetchall()
        return {r["agency"]: r["last_scanned_at"] for r in rows}

    def mark_scanned(self, agencies: list[str]) -> None:
        for agency in agencies:
            self._conn.execute(
                "INSERT INTO agency_scan_state (agency, last_scanned_at) "
                "VALUES (?, datetime('now')) "
                "ON CONFLICT(agency) DO UPDATE SET last_scanned_at = datetime('now')",
                (agency,),
            )
        self._conn.commit()
```

- [ ] **Step 4: Run test to verify it passes**

Run: `uv run pytest tests/test_scan_stores.py -v` — expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "add scan store, usage ledger, and agency scan state"
```

---

### Task 6: Dedupe utilities (URL normalization + hashing)

**Files:**
- Create: `src/ahsp/pipeline/__init__.py` (empty), `src/ahsp/pipeline/dedupe.py`
- Test: `tests/test_dedupe.py`

**Interfaces:**
- Produces: `normalize_url(url: str) -> str`; `url_hash(url: str) -> str` (SHA-256 hex of normalized URL); `content_hash(text: str) -> str` (SHA-256 hex of whitespace-normalized text). (The dedupe *node* is added to this file in Task 11.)

- [ ] **Step 1: Write the failing test** — `tests/test_dedupe.py`

```python
from ahsp.pipeline.dedupe import content_hash, normalize_url, url_hash


def test_normalize_strips_tracking_and_case():
    assert normalize_url("HTTPS://WWW.Imda.Gov.SG/News/?utm_source=x&fbclid=1") == \
        "https://www.imda.gov.sg/News"
    assert normalize_url("https://a.sg/p?b=2&a=1#frag") == "https://a.sg/p?a=1&b=2"


def test_url_hash_matches_normalized_equivalents():
    assert url_hash("https://a.sg/p/?utm_medium=m") == url_hash("https://a.sg/p")


def test_content_hash_ignores_whitespace_differences():
    assert content_hash("hello  world\n") == content_hash("hello world")
    assert content_hash("hello world") != content_hash("hello mars")
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_dedupe.py -v` — expected: FAIL (ImportError).

- [ ] **Step 3: Write `src/ahsp/pipeline/dedupe.py`**

```python
import hashlib
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

TRACKING_PARAM_PREFIXES = ("utm_",)
TRACKING_PARAMS = {"fbclid", "gclid", "mc_cid", "mc_eid", "ref"}


def normalize_url(url: str) -> str:
    parts = urlsplit(url.strip())
    query_pairs = sorted(
        (k, v) for k, v in parse_qsl(parts.query)
        if k not in TRACKING_PARAMS and not k.startswith(TRACKING_PARAM_PREFIXES)
    )
    path = parts.path.rstrip("/")
    return urlunsplit((
        parts.scheme.lower(), parts.netloc.lower(), path,
        urlencode(query_pairs), "",
    ))


def url_hash(url: str) -> str:
    return hashlib.sha256(normalize_url(url).encode()).hexdigest()


def content_hash(text: str) -> str:
    normalized = " ".join(text.split())
    return hashlib.sha256(normalized.encode()).hexdigest()
```

- [ ] **Step 4: Run test to verify it passes**

Run: `uv run pytest tests/test_dedupe.py -v` — expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "add url normalization and content hashing for dedupe"
```

---

### Task 7: Search budget

**Files:**
- Create: `src/ahsp/search_budget.py`
- Test: `tests/test_search_budget.py`

**Interfaces:**
- Consumes: `UsageLedger` (Task 5).
- Produces: `SearchBudget(ledger: UsageLedger, scan_id: int, per_scan_limit: int)` with `spend(query: str, credits: int = 1) -> bool` (records in ledger only when allowed) and property `remaining -> int`.

- [ ] **Step 1: Write the failing test** — `tests/test_search_budget.py`

```python
from ahsp.search_budget import SearchBudget
from ahsp.store.repos import ScanStore, UsageLedger


def test_spend_enforces_limit_and_records(conn):
    ledger = UsageLedger(conn)
    sid = ScanStore(conn).create(["IMDA"])
    budget = SearchBudget(ledger, sid, per_scan_limit=2)

    assert budget.spend("q1") and budget.spend("q2")
    assert budget.remaining == 0
    assert not budget.spend("q3")
    assert ledger.month_to_date() == 2  # denied spend not recorded
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_search_budget.py -v` — expected: FAIL (ImportError).

- [ ] **Step 3: Write `src/ahsp/search_budget.py`**

```python
from ahsp.store.repos import UsageLedger


class SearchBudget:
    """Per-scan Tavily credit budget; every allowed spend is recorded in the ledger."""

    def __init__(self, ledger: UsageLedger, scan_id: int, per_scan_limit: int):
        self._ledger = ledger
        self._scan_id = scan_id
        self._limit = per_scan_limit
        self._spent = 0

    def spend(self, query: str, credits: int = 1) -> bool:
        if self._spent + credits > self._limit:
            return False
        self._ledger.record(self._scan_id, query, credits)
        self._spent += credits
        return True

    @property
    def remaining(self) -> int:
        return self._limit - self._spent
```

- [ ] **Step 4: Run test to verify it passes**

Run: `uv run pytest tests/test_search_budget.py -v` — expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "add per-scan search budget backed by usage ledger"
```

---

### Task 8: Agency config loader + cohort rotation

**Files:**
- Create: `src/ahsp/config.py`, `src/ahsp/rotation.py`
- Test: `tests/test_rotation.py`

**Interfaces:**
- Consumes: `AgencyScanState` (Task 5), `config/agencies.yaml` (Task 1).
- Produces:
  - `config.load_agencies(path: str) -> list[dict]` — each dict has `name`, `aliases`, `homepage`.
  - `rotation.pick_cohort(agencies: list[dict], state: AgencyScanState, size: int) -> list[dict]` — never-scanned agencies first (config order), then oldest `last_scanned_at`.

- [ ] **Step 1: Write the failing test** — `tests/test_rotation.py`

```python
from ahsp.config import load_agencies
from ahsp.rotation import pick_cohort
from ahsp.store.repos import AgencyScanState


def test_load_agencies_from_repo_config():
    agencies = load_agencies("config/agencies.yaml")
    assert len(agencies) == 15
    assert {"name", "aliases", "homepage"} <= set(agencies[0])


def test_pick_cohort_prefers_never_scanned_then_stalest(conn):
    agencies = [{"name": n, "aliases": [], "homepage": ""} for n in ["A", "B", "C", "D"]]
    state = AgencyScanState(conn)
    state.mark_scanned(["A"])
    conn.execute("UPDATE agency_scan_state SET last_scanned_at = '2026-01-01 00:00:00' "
                 "WHERE agency = 'A'")
    state.mark_scanned(["B"])

    cohort = pick_cohort(agencies, state, size=3)
    assert [a["name"] for a in cohort] == ["C", "D", "A"]
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_rotation.py -v` — expected: FAIL (ImportError).

- [ ] **Step 3: Write `src/ahsp/config.py`**

```python
import yaml


def load_agencies(path: str) -> list[dict]:
    with open(path) as f:
        return yaml.safe_load(f)["agencies"]
```

- [ ] **Step 4: Write `src/ahsp/rotation.py`**

```python
from ahsp.store.repos import AgencyScanState


def pick_cohort(agencies: list[dict], state: AgencyScanState, size: int) -> list[dict]:
    scanned_at = state.last_scanned()
    never_scanned = [a for a in agencies if a["name"] not in scanned_at]
    previously_scanned = sorted(
        (a for a in agencies if a["name"] in scanned_at),
        key=lambda a: scanned_at[a["name"]],
    )
    return (never_scanned + previously_scanned)[:size]
```

- [ ] **Step 5: Run test to verify it passes**

Run: `uv run pytest tests/test_rotation.py -v` — expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "add agency config loader and stalest-first cohort rotation"
```

---

### Task 9: Pipeline state, structured-output helper, plan_queries node

**Files:**
- Create: `src/ahsp/pipeline/state.py`, `src/ahsp/pipeline/structured.py`, `src/ahsp/pipeline/plan_queries.py`, `tests/fakes.py`
- Test: `tests/test_plan_queries.py`

**Interfaces:**
- Produces:
  - `state.ScanState(TypedDict, total=False)`: `scan_id: int`, `cohort: list[dict]`, `queries: list[str]`, `search_results: list[dict]`, `pages: list[dict]`, `documents: list[dict]`, `relevant: list[dict]`, `findings: list[dict]`
  - `structured.invoke_structured(runnable, prompt)` — invokes, retries once on any exception, re-raises the second failure.
  - `plan_queries.TOPIC_TEMPLATES: list[str]` (4 templates) and `plan_queries.plan_queries(state, llm) -> dict` returning `{"queries": [...]}`; falls back to deterministic template expansion when the LLM call fails; caps queries at `4 * len(cohort)`.
  - `tests/fakes.py`: `FakeStructuredLLM(responses)` — `.with_structured_output(schema)` returns self; `.invoke(prompt)` pops the next response, raising it if it's an Exception; records prompts in `.prompts`.

- [ ] **Step 1: Write `tests/fakes.py`**

```python
class FakeStructuredLLM:
    """Stands in for a LangChain chat model in structured-output calls."""

    def __init__(self, responses):
        self.responses = list(responses)
        self.prompts = []

    def with_structured_output(self, schema):
        return self

    def invoke(self, prompt):
        self.prompts.append(prompt)
        response = self.responses.pop(0)
        if isinstance(response, Exception):
            raise response
        return response
```

- [ ] **Step 2: Write the failing test** — `tests/test_plan_queries.py`

```python
import pytest

from ahsp.models import QueryPlan
from ahsp.pipeline.plan_queries import TOPIC_TEMPLATES, plan_queries
from ahsp.pipeline.structured import invoke_structured
from tests.fakes import FakeStructuredLLM

COHORT = [{"name": "IMDA", "aliases": ["IMDA"], "homepage": ""},
          {"name": "MOH", "aliases": ["MOH"], "homepage": ""}]


def test_uses_llm_query_plan():
    llm = FakeStructuredLLM([QueryPlan(queries=["IMDA generative AI pilot"])])
    out = plan_queries({"cohort": COHORT}, llm)
    assert out["queries"] == ["IMDA generative AI pilot"]


def test_falls_back_to_templates_when_llm_fails():
    llm = FakeStructuredLLM([RuntimeError("boom"), RuntimeError("boom")])
    out = plan_queries({"cohort": COHORT}, llm)
    assert len(out["queries"]) == len(COHORT) * len(TOPIC_TEMPLATES)
    assert any("IMDA" in q for q in out["queries"])


def test_invoke_structured_retries_once():
    llm = FakeStructuredLLM([RuntimeError("flaky"), QueryPlan(queries=["q"])])
    plan = invoke_structured(llm, "prompt")
    assert plan.queries == ["q"]
    llm2 = FakeStructuredLLM([RuntimeError("a"), RuntimeError("b")])
    with pytest.raises(RuntimeError):
        invoke_structured(llm2, "prompt")
```

- [ ] **Step 3: Run test to verify it fails**

Run: `uv run pytest tests/test_plan_queries.py -v` — expected: FAIL (ImportError).

- [ ] **Step 4: Write `src/ahsp/pipeline/state.py`**

```python
from typing import TypedDict


class ScanState(TypedDict, total=False):
    scan_id: int
    cohort: list[dict]
    queries: list[str]
    search_results: list[dict]
    pages: list[dict]
    documents: list[dict]
    relevant: list[dict]
    findings: list[dict]
```

- [ ] **Step 5: Write `src/ahsp/pipeline/structured.py`**

```python
def invoke_structured(runnable, prompt):
    """Invoke a structured-output runnable, retrying once on failure."""
    try:
        return runnable.invoke(prompt)
    except Exception:
        return runnable.invoke(prompt)
```

- [ ] **Step 6: Write `src/ahsp/pipeline/plan_queries.py`**

```python
from ahsp.models import QueryPlan
from ahsp.pipeline.state import ScanState
from ahsp.pipeline.structured import invoke_structured

TOPIC_TEMPLATES = [
    "AI initiative",
    "artificial intelligence project",
    "generative AI pilot",
    "machine learning deployment",
]

PLANNING_PROMPT = """You plan web searches to find AI projects by Singapore \
government agencies. For each agency below, produce search queries covering \
these topics: {templates}.
Use agency aliases where they make queries more natural. Include "Singapore" \
where the agency name alone is ambiguous. Return at most {max_queries} queries.

Agencies:
{agencies}
"""


def _template_queries(cohort: list[dict]) -> list[str]:
    return [f'"{agency["name"]}" {template} Singapore'
            for agency in cohort for template in TOPIC_TEMPLATES]


def plan_queries(state: ScanState, llm) -> dict:
    cohort = state["cohort"]
    max_queries = len(TOPIC_TEMPLATES) * len(cohort)
    agency_lines = "\n".join(
        f'- {a["name"]} (aliases: {", ".join(a["aliases"])})' for a in cohort)
    prompt = PLANNING_PROMPT.format(
        templates=", ".join(TOPIC_TEMPLATES),
        max_queries=max_queries, agencies=agency_lines)
    try:
        plan = invoke_structured(llm.with_structured_output(QueryPlan), prompt)
        queries = plan.queries[:max_queries]
    except Exception:
        queries = []
    return {"queries": queries or _template_queries(cohort)}
```

- [ ] **Step 7: Run test to verify it passes**

Run: `uv run pytest tests/test_plan_queries.py -v` — expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add -A && git commit -m "add pipeline state and llm query planning node"
```

---

### Task 10: Search node

**Files:**
- Create: `src/ahsp/pipeline/search.py`
- Test: `tests/test_search_node.py`

**Interfaces:**
- Consumes: `SearchBudget` (Task 7), `ScanStore` (Task 5).
- Produces: `search.search(state, tavily, budget, scans) -> dict` returning `{"search_results": [{"url", "title"}, ...]}`. `tavily` is `Callable[[str], list[dict]]` returning Tavily result dicts with at least `url` and `title`. Stops issuing queries when the budget denies a spend; skips (and logs) queries whose search call raises; dedupes result URLs within the scan.

- [ ] **Step 1: Write the failing test** — `tests/test_search_node.py`

```python
from ahsp.pipeline.search import search
from ahsp.search_budget import SearchBudget
from ahsp.store.repos import ScanStore, UsageLedger


def test_search_respects_budget_and_dedupes(conn):
    scans = ScanStore(conn)
    sid = scans.create(["IMDA"])
    budget = SearchBudget(UsageLedger(conn), sid, per_scan_limit=2)

    def fake_tavily(query):
        if query == "q2":
            raise RuntimeError("tavily 500")
        return [{"url": "https://a.sg/1", "title": "One"},
                {"url": "https://a.sg/1", "title": "Dup"}]

    out = search({"scan_id": sid, "queries": ["q1", "q2", "q3"]},
                 fake_tavily, budget, scans)

    assert out["search_results"] == [{"url": "https://a.sg/1", "title": "One"}]
    scan = scans.get(sid)
    assert scan["queries_run"] == 2          # q3 denied by budget
    assert any("q2" in e for e in scan["errors"])
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_search_node.py -v` — expected: FAIL (ImportError).

- [ ] **Step 3: Write `src/ahsp/pipeline/search.py`**

```python
from ahsp.pipeline.state import ScanState
from ahsp.search_budget import SearchBudget
from ahsp.store.repos import ScanStore


def search(state: ScanState, tavily, budget: SearchBudget, scans: ScanStore) -> dict:
    results, seen_urls = [], set()
    for query in state["queries"]:
        if not budget.spend(query):
            break
        scans.increment(state["scan_id"], "queries_run")
        try:
            hits = tavily(query)
        except Exception as exc:
            scans.add_error(state["scan_id"], f"search failed: {query}: {exc}")
            continue
        for hit in hits:
            if hit["url"] not in seen_urls:
                seen_urls.add(hit["url"])
                results.append({"url": hit["url"], "title": hit.get("title", "")})
    return {"search_results": results}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `uv run pytest tests/test_search_node.py -v` — expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "add budget-aware tavily search node"
```

---

### Task 11: fetch_extract node + dedupe node

**Files:**
- Create: `src/ahsp/pipeline/fetch_extract.py`
- Modify: `src/ahsp/pipeline/dedupe.py` (append node function)
- Test: `tests/test_fetch_and_dedupe_nodes.py`

**Interfaces:**
- Consumes: `DocumentStore`, `ScanStore`, dedupe utils.
- Produces:
  - `fetch_extract.fetch_extract(state, documents, scans, http) -> dict` returning `{"pages": [{"url", "url_hash", "title", "text"}, ...]}`. `http` is an `httpx.Client`-compatible object (`get(url, follow_redirects=True, timeout=15.0)`). Skips URLs whose `url_hash` is already stored (increments `duplicates_skipped`); logs and skips fetch/extract failures and empty extractions; increments `pages_fetched` per kept page. Uses `trafilatura.extract(resp.text)`.
  - `dedupe.dedupe(state, documents, scans) -> dict` returning `{"documents": [...]}` — for each page, skip if `content_hash` seen (increment `duplicates_skipped`), else store via `DocumentStore.add` and emit the page dict plus `id`.

- [ ] **Step 1: Write the failing test** — `tests/test_fetch_and_dedupe_nodes.py`

```python
from ahsp.pipeline.dedupe import dedupe, url_hash
from ahsp.pipeline.fetch_extract import fetch_extract
from ahsp.store.repos import DocumentStore, ScanStore

HTML = "<html><body><article><p>MOH launches an AI triage pilot at polyclinics. " \
       "The pilot starts in 2027 and covers ten clinics islandwide.</p></article></body></html>"


class FakeResponse:
    def __init__(self, text):
        self.text = text

    def raise_for_status(self):
        pass


class FakeHttp:
    def get(self, url, follow_redirects=True, timeout=15.0):
        if "boom" in url:
            raise RuntimeError("timeout")
        return FakeResponse(HTML)


def test_fetch_extract_skips_seen_urls_and_failures(conn):
    docs, scans = DocumentStore(conn), ScanStore(conn)
    sid = scans.create(["MOH"])
    docs.add(url="https://seen.sg/a", url_hash=url_hash("https://seen.sg/a"),
             content_hash="c0", title="t", text="b", scan_id=None)

    state = {"scan_id": sid, "search_results": [
        {"url": "https://seen.sg/a", "title": "Seen"},
        {"url": "https://boom.sg/x", "title": "Boom"},
        {"url": "https://new.sg/y", "title": "New"},
    ]}
    out = fetch_extract(state, docs, scans, FakeHttp())

    assert [p["url"] for p in out["pages"]] == ["https://new.sg/y"]
    scan = scans.get(sid)
    assert scan["duplicates_skipped"] == 1 and scan["pages_fetched"] == 1
    assert any("boom.sg" in e for e in scan["errors"])


def test_dedupe_stores_new_content_only(conn):
    docs, scans = DocumentStore(conn), ScanStore(conn)
    sid = scans.create(["MOH"])
    page = {"url": "https://new.sg/y", "url_hash": "u9", "title": "New",
            "text": "MOH launches an AI triage pilot."}
    twin = {"url": "https://mirror.sg/y", "url_hash": "u10", "title": "Mirror",
            "text": "MOH  launches an AI triage pilot."}  # same after normalization

    out = dedupe({"scan_id": sid, "pages": [page, twin]}, docs, scans)
    assert len(out["documents"]) == 1 and "id" in out["documents"][0]
    assert scans.get(sid)["duplicates_skipped"] == 1
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_fetch_and_dedupe_nodes.py -v` — expected: FAIL (ImportError).

- [ ] **Step 3: Write `src/ahsp/pipeline/fetch_extract.py`**

```python
import trafilatura

from ahsp.pipeline.dedupe import url_hash
from ahsp.pipeline.state import ScanState
from ahsp.store.repos import DocumentStore, ScanStore


def fetch_extract(state: ScanState, documents: DocumentStore,
                  scans: ScanStore, http) -> dict:
    pages = []
    for result in state["search_results"]:
        hashed = url_hash(result["url"])
        if documents.has_url_hash(hashed):
            scans.increment(state["scan_id"], "duplicates_skipped")
            continue
        try:
            resp = http.get(result["url"], follow_redirects=True, timeout=15.0)
            resp.raise_for_status()
            text = trafilatura.extract(resp.text)
        except Exception as exc:
            scans.add_error(state["scan_id"], f"fetch failed: {result['url']}: {exc}")
            continue
        if not text:
            scans.add_error(state["scan_id"], f"extraction empty: {result['url']}")
            continue
        scans.increment(state["scan_id"], "pages_fetched")
        pages.append({"url": result["url"], "url_hash": hashed,
                      "title": result["title"], "text": text})
    return {"pages": pages}
```

- [ ] **Step 4: Append the `dedupe` node to `src/ahsp/pipeline/dedupe.py`**

```python
def dedupe(state, documents, scans) -> dict:
    stored = []
    for page in state["pages"]:
        hashed = content_hash(page["text"])
        if documents.has_content_hash(hashed):
            scans.increment(state["scan_id"], "duplicates_skipped")
            continue
        doc_id = documents.add(
            url=page["url"], url_hash=page["url_hash"], content_hash=hashed,
            title=page["title"], text=page["text"], scan_id=state["scan_id"],
        )
        stored.append({**page, "id": doc_id})
    return {"documents": stored}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `uv run pytest tests/test_fetch_and_dedupe_nodes.py -v` — expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "add fetch-extract and content-dedupe pipeline nodes"
```

---

### Task 12: Relevance filter node

**Files:**
- Create: `src/ahsp/pipeline/relevance.py`
- Test: `tests/test_relevance.py`

**Interfaces:**
- Consumes: `RelevanceVerdict`, `invoke_structured`, `ScanStore`.
- Produces: `relevance.relevance_filter(state, llm, scans) -> dict` returning `{"relevant": [...]}` — subset of `state["documents"]`. Truncates document text to 4000 chars in the prompt; classification failure (after retry) logs an error and skips the doc.

- [ ] **Step 1: Write the failing test** — `tests/test_relevance.py`

```python
from ahsp.models import RelevanceVerdict
from ahsp.pipeline.relevance import relevance_filter
from ahsp.store.repos import ScanStore
from tests.fakes import FakeStructuredLLM


def docs(n):
    return [{"id": i, "url": f"https://x.sg/{i}", "title": f"d{i}", "text": "t" * 5000}
            for i in range(n)]


def test_keeps_only_relevant_documents(conn):
    scans = ScanStore(conn)
    sid = scans.create(["IMDA"])
    llm = FakeStructuredLLM([
        RelevanceVerdict(is_relevant=True, reason="AI project"),
        RelevanceVerdict(is_relevant=False, reason="unrelated"),
        RuntimeError("parse fail"), RuntimeError("parse fail"),  # doc 2: fails twice
    ])
    out = relevance_filter({"scan_id": sid, "documents": docs(3)}, llm, scans)

    assert [d["id"] for d in out["relevant"]] == [0]
    assert len(scans.get(sid)["errors"]) == 1
    assert len(llm.prompts[0]) < 4500  # text truncated
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_relevance.py -v` — expected: FAIL (ImportError).

- [ ] **Step 3: Write `src/ahsp/pipeline/relevance.py`**

```python
from ahsp.models import RelevanceVerdict
from ahsp.pipeline.state import ScanState
from ahsp.pipeline.structured import invoke_structured
from ahsp.store.repos import ScanStore

RELEVANCE_PROMPT = """Does this article describe an AI / machine learning \
project, pilot, initiative, or plan by a Singapore government ministry or \
agency? Announcements, planned projects, and credible reports of upcoming \
work all count. Generic AI commentary, private-sector-only news, and \
non-Singapore stories do not.

Title: {title}

Article:
{text}
"""


def relevance_filter(state: ScanState, llm, scans: ScanStore) -> dict:
    classifier = llm.with_structured_output(RelevanceVerdict)
    relevant = []
    for doc in state["documents"]:
        prompt = RELEVANCE_PROMPT.format(title=doc["title"], text=doc["text"][:4000])
        try:
            verdict = invoke_structured(classifier, prompt)
        except Exception as exc:
            scans.add_error(state["scan_id"],
                            f"relevance check failed: {doc['url']}: {exc}")
            continue
        if verdict.is_relevant:
            relevant.append(doc)
    return {"relevant": relevant}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `uv run pytest tests/test_relevance.py -v` — expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "add llm relevance filter node"
```

---

### Task 13: Distill node (bounded agentic extraction)

**Files:**
- Create: `src/ahsp/pipeline/distill.py`
- Test: `tests/test_distill.py`

**Interfaces:**
- Consumes: `ProjectFinding`, `SearchBudget`, `ScanStore`.
- Produces:
  - `FollowupSearch(tavily, budget: SearchBudget, max_followups: int)` — callable `(query: str) -> str`. Denies (returns the string `"Search budget exhausted. Answer with what you already have."` and sets `.denied = True`) when per-finding calls reach `max_followups` or `budget.spend` refuses; otherwise returns JSON-encoded results. `.reset()` zeroes the counter and flag.
  - `make_extractor(llm, followup: FollowupSearch) -> Callable[[dict], tuple[ProjectFinding, bool]]` — builds a `langgraph.prebuilt.create_react_agent` with one `search_web` tool wrapping `followup` and `response_format=ProjectFinding`; the callable resets `followup`, invokes the agent on the document, and returns `(finding, followup.denied)`.
  - `distill(state, extractor, scans) -> dict` returning `{"findings": [{"finding": ProjectFinding, "document_id": int, "needs_enrichment": bool}, ...]}`; increments `findings_extracted`; extraction failure logs and skips. Sets `finding.source_urls = [doc["url"]]`.

- [ ] **Step 1: Write the failing test** — `tests/test_distill.py`

```python
import json

from ahsp.models import ProjectFinding
from ahsp.pipeline.distill import FollowupSearch, distill
from ahsp.search_budget import SearchBudget
from ahsp.store.repos import ScanStore, UsageLedger


def make_finding():
    return ProjectFinding(agency="MOH", project_name="AI Triage",
                          status="planned", description="Triage pilot",
                          confidence=0.8)


def test_followup_enforces_per_finding_cap(conn):
    sid = ScanStore(conn).create(["MOH"])
    budget = SearchBudget(UsageLedger(conn), sid, per_scan_limit=10)
    followup = FollowupSearch(lambda q: [{"url": "u", "content": "c"}],
                              budget, max_followups=1)
    assert json.loads(followup("q1")) == [{"url": "u", "content": "c"}]
    assert "exhausted" in followup("q2") and followup.denied
    followup.reset()
    assert not followup.denied


def test_followup_denies_when_scan_budget_empty(conn):
    sid = ScanStore(conn).create(["MOH"])
    budget = SearchBudget(UsageLedger(conn), sid, per_scan_limit=0)
    followup = FollowupSearch(lambda q: [], budget, max_followups=3)
    assert "exhausted" in followup("q") and followup.denied


def test_distill_collects_findings_and_flags_enrichment(conn):
    scans = ScanStore(conn)
    sid = scans.create(["MOH"])
    docs = [{"id": 1, "url": "https://a.sg/1", "title": "t1", "text": "x"},
            {"id": 2, "url": "https://a.sg/2", "title": "t2", "text": "y"},
            {"id": 3, "url": "https://a.sg/3", "title": "t3", "text": "z"}]

    def fake_extractor(doc):
        if doc["id"] == 2:
            raise RuntimeError("llm refused")
        return make_finding(), doc["id"] == 3  # doc 3 hit the budget wall

    out = distill({"scan_id": sid, "relevant": docs}, fake_extractor, scans)

    assert len(out["findings"]) == 2
    assert out["findings"][0]["document_id"] == 1
    assert out["findings"][0]["finding"].source_urls == ["https://a.sg/1"]
    assert out["findings"][0]["needs_enrichment"] is False
    assert out["findings"][1]["needs_enrichment"] is True
    scan = scans.get(sid)
    assert scan["findings_extracted"] == 2 and len(scan["errors"]) == 1
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_distill.py -v` — expected: FAIL (ImportError).

- [ ] **Step 3: Write `src/ahsp/pipeline/distill.py`**

```python
import json

from langchain_core.tools import tool
from langgraph.prebuilt import create_react_agent

from ahsp.models import ProjectFinding
from ahsp.pipeline.state import ScanState
from ahsp.search_budget import SearchBudget
from ahsp.store.repos import ScanStore

BUDGET_EXHAUSTED_REPLY = "Search budget exhausted. Answer with what you already have."

DISTILL_PROMPT = """Extract the Singapore government AI project described in \
this article into the structured schema. Name the agency by its official name. \
Status: "announced" (officially launched/confirmed), "planned" (committed but \
not started), "speculative" (reported intent, unconfirmed). If key facts \
(agency, status, timeline) are missing, you may use the search_web tool to \
look them up — at most sparingly. Then produce the structured finding.

Title: {title}
URL: {url}

Article:
{text}
"""


class FollowupSearch:
    """Tavily follow-up tool for the distill agent, bounded per finding and per scan."""

    def __init__(self, tavily, budget: SearchBudget, max_followups: int):
        self._tavily = tavily
        self._budget = budget
        self._max_followups = max_followups
        self.calls = 0
        self.denied = False

    def reset(self) -> None:
        self.calls = 0
        self.denied = False

    def __call__(self, query: str) -> str:
        if self.calls >= self._max_followups or not self._budget.spend(query):
            self.denied = True
            return BUDGET_EXHAUSTED_REPLY
        self.calls += 1
        return json.dumps(self._tavily(query))


def make_extractor(llm, followup: FollowupSearch):
    @tool
    def search_web(query: str) -> str:
        """Search the web for missing details about a government AI project."""
        return followup(query)

    agent = create_react_agent(llm, tools=[search_web],
                               response_format=ProjectFinding)

    def extract(doc: dict) -> tuple[ProjectFinding, bool]:
        followup.reset()
        prompt = DISTILL_PROMPT.format(
            title=doc["title"], url=doc["url"], text=doc["text"][:8000])
        result = agent.invoke({"messages": [("user", prompt)]})
        return result["structured_response"], followup.denied

    return extract


def distill(state: ScanState, extractor, scans: ScanStore) -> dict:
    findings = []
    for doc in state["relevant"]:
        try:
            finding, needs_enrichment = extractor(doc)
        except Exception as exc:
            scans.add_error(state["scan_id"], f"distill failed: {doc['url']}: {exc}")
            continue
        finding.source_urls = [doc["url"]]
        findings.append({"finding": finding, "document_id": doc["id"],
                         "needs_enrichment": needs_enrichment})
        scans.increment(state["scan_id"], "findings_extracted")
    return {"findings": findings}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `uv run pytest tests/test_distill.py -v` — expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "add bounded agentic distill node with follow-up search tool"
```

---

### Task 14: merge_projects node

**Files:**
- Create: `src/ahsp/pipeline/merge.py`
- Test: `tests/test_merge.py`

**Interfaces:**
- Consumes: `MergeDecision`, `ProjectStore`, `ScanStore`, `invoke_structured`.
- Produces: `merge.merge_projects(state, llm, projects, scans) -> dict` (returns `{}`). Per finding: if no candidates exist for the agency, create without an LLM call; otherwise ask the LLM for a `MergeDecision`. `update` with a valid id → `ProjectStore.update` + increment `projects_updated`; anything else → create + increment `projects_created`. Always `link_source(project_id, document_id)`. Per-finding failures log and continue.

- [ ] **Step 1: Write the failing test** — `tests/test_merge.py`

```python
from ahsp.models import MergeDecision, ProjectFinding
from ahsp.pipeline.merge import merge_projects
from ahsp.store.repos import DocumentStore, ProjectStore, ScanStore
from tests.fakes import FakeStructuredLLM


def finding(name="AI Triage", desc="Pilot"):
    return ProjectFinding(agency="MOH", project_name=name, status="planned",
                          description=desc, confidence=0.8)


def add_doc(conn, n):
    return DocumentStore(conn).add(url=f"https://x.sg/{n}", url_hash=f"u{n}",
                                   content_hash=f"c{n}", title="t", text="b",
                                   scan_id=None)


def test_creates_without_llm_when_no_candidates(conn):
    projects, scans = ProjectStore(conn), ScanStore(conn)
    sid = scans.create(["MOH"])
    llm = FakeStructuredLLM([])  # must not be consulted
    state = {"scan_id": sid, "findings": [
        {"finding": finding(), "document_id": add_doc(conn, 1), "needs_enrichment": False}]}

    merge_projects(state, llm, projects, scans)

    assert scans.get(sid)["projects_created"] == 1
    assert len(projects.get(1)["sources"]) == 1


def test_updates_existing_project_on_merge_decision(conn):
    projects, scans = ProjectStore(conn), ScanStore(conn)
    sid = scans.create(["MOH"])
    pid = projects.create(finding())
    llm = FakeStructuredLLM([MergeDecision(action="update", existing_project_id=pid)])
    state = {"scan_id": sid, "findings": [
        {"finding": finding(desc="Expanded pilot"), "document_id": add_doc(conn, 2),
         "needs_enrichment": True}]}

    merge_projects(state, llm, projects, scans)

    got = projects.get(pid)
    assert got["summary"] == "Expanded pilot" and got["needs_enrichment"] == 1
    assert scans.get(sid)["projects_updated"] == 1
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_merge.py -v` — expected: FAIL (ImportError).

- [ ] **Step 3: Write `src/ahsp/pipeline/merge.py`**

```python
import json

from ahsp.models import MergeDecision
from ahsp.pipeline.state import ScanState
from ahsp.pipeline.structured import invoke_structured
from ahsp.store.repos import ProjectStore, ScanStore

MERGE_PROMPT = """A scanner found this Singapore government AI project:

{finding}

Existing tracked projects for the same agency:
{candidates}

Is the finding the SAME initiative as one of the existing projects (action \
"update" with its id), or a NEW one (action "create")? Different phases or \
announcements of one initiative are the same project.
"""


def merge_projects(state: ScanState, llm, projects: ProjectStore,
                   scans: ScanStore) -> dict:
    decider = llm.with_structured_output(MergeDecision)
    for item in state["findings"]:
        finding = item["finding"]
        try:
            candidates = projects.candidates_for_agency(finding.agency)
            if candidates:
                prompt = MERGE_PROMPT.format(
                    finding=finding.model_dump_json(),
                    candidates=json.dumps(candidates))
                decision = invoke_structured(decider, prompt)
            else:
                decision = MergeDecision(action="create")

            candidate_ids = {c["id"] for c in candidates}
            if (decision.action == "update"
                    and decision.existing_project_id in candidate_ids):
                project_id = decision.existing_project_id
                projects.update(project_id, finding,
                                needs_enrichment=item["needs_enrichment"])
                scans.increment(state["scan_id"], "projects_updated")
            else:
                project_id = projects.create(
                    finding, needs_enrichment=item["needs_enrichment"])
                scans.increment(state["scan_id"], "projects_created")
            projects.link_source(project_id, item["document_id"])
        except Exception as exc:
            scans.add_error(state["scan_id"],
                            f"merge failed: {finding.project_name}: {exc}")
    return {}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `uv run pytest tests/test_merge.py -v` — expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "add llm-assisted project merge node"
```

---

### Task 15: Graph assembly + scan execution

**Files:**
- Create: `src/ahsp/pipeline/graph.py`
- Test: `tests/test_graph.py`

**Interfaces:**
- Consumes: everything above.
- Produces:
  - `build_graph(nodes: dict) -> CompiledStateGraph` — `nodes` maps the seven node names (`plan_queries`, `search`, `fetch_extract`, `dedupe`, `relevance_filter`, `distill`, `merge_projects`) to single-argument callables `(state) -> dict`; wires them linearly START→…→END over `ScanState`.
  - `execute_scan(scan_id: int, cohort: list[dict], settings: Settings) -> None` — opens its OWN sqlite connection (background thread), builds real dependencies (`init_chat_model` for the three model roles, `TavilySearch`, `httpx.Client`, `SearchBudget`), binds them into node callables with `functools.partial`, invokes the graph, marks the cohort scanned, finishes the scan `completed`; on any exception adds the error and finishes `failed`.

- [ ] **Step 1: Write the failing test** — `tests/test_graph.py` (graph wiring only; `execute_scan` is covered by real use, its dependencies are all tested above)

```python
from ahsp.pipeline.graph import build_graph

NODE_NAMES = ["plan_queries", "search", "fetch_extract", "dedupe",
              "relevance_filter", "distill", "merge_projects"]


def test_graph_runs_nodes_in_order():
    calls = []

    def node(name):
        def run(state):
            calls.append(name)
            return {}
        return run

    graph = build_graph({name: node(name) for name in NODE_NAMES})
    graph.invoke({"scan_id": 1, "cohort": []})
    assert calls == NODE_NAMES
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_graph.py -v` — expected: FAIL (ImportError).

- [ ] **Step 3: Write `src/ahsp/pipeline/graph.py`**

```python
from functools import partial

import httpx
from langchain.chat_models import init_chat_model
from langchain_tavily import TavilySearch
from langgraph.graph import END, START, StateGraph

from ahsp.pipeline import dedupe as dedupe_mod
from ahsp.pipeline import fetch_extract as fetch_mod
from ahsp.pipeline import merge as merge_mod
from ahsp.pipeline import plan_queries as plan_mod
from ahsp.pipeline import relevance as relevance_mod
from ahsp.pipeline import search as search_mod
from ahsp.pipeline.distill import FollowupSearch, distill, make_extractor
from ahsp.pipeline.state import ScanState
from ahsp.search_budget import SearchBudget
from ahsp.settings import Settings
from ahsp.store.db import connect
from ahsp.store.repos import (AgencyScanState, DocumentStore, ProjectStore,
                              ScanStore, UsageLedger)

NODE_ORDER = ["plan_queries", "search", "fetch_extract", "dedupe",
              "relevance_filter", "distill", "merge_projects"]


def build_graph(nodes: dict):
    graph = StateGraph(ScanState)
    for name in NODE_ORDER:
        graph.add_node(name, nodes[name])
    graph.add_edge(START, NODE_ORDER[0])
    for current, following in zip(NODE_ORDER, NODE_ORDER[1:]):
        graph.add_edge(current, following)
    graph.add_edge(NODE_ORDER[-1], END)
    return graph.compile()


def execute_scan(scan_id: int, cohort: list[dict], settings: Settings) -> None:
    conn = connect(settings.db_path)
    scans = ScanStore(conn)
    try:
        documents = DocumentStore(conn)
        projects = ProjectStore(conn)
        budget = SearchBudget(UsageLedger(conn), scan_id,
                              settings.tavily_budget_per_scan)

        base_llm = init_chat_model(settings.model)
        filter_llm = init_chat_model(settings.filter_model)
        distill_llm = init_chat_model(settings.distill_model)

        tavily_client = TavilySearch(max_results=5, search_depth="basic")
        tavily = lambda query: tavily_client.invoke({"query": query})["results"]
        followup = FollowupSearch(tavily, budget, settings.distill_max_followups)
        http = httpx.Client()

        graph = build_graph({
            "plan_queries": partial(plan_mod.plan_queries, llm=base_llm),
            "search": partial(search_mod.search, tavily=tavily,
                              budget=budget, scans=scans),
            "fetch_extract": partial(fetch_mod.fetch_extract, documents=documents,
                                     scans=scans, http=http),
            "dedupe": partial(dedupe_mod.dedupe, documents=documents, scans=scans),
            "relevance_filter": partial(relevance_mod.relevance_filter,
                                        llm=filter_llm, scans=scans),
            "distill": partial(distill,
                               extractor=make_extractor(distill_llm, followup),
                               scans=scans),
            "merge_projects": partial(merge_mod.merge_projects, llm=distill_llm,
                                      projects=projects, scans=scans),
        })
        graph.invoke({"scan_id": scan_id, "cohort": cohort})
        AgencyScanState(conn).mark_scanned([a["name"] for a in cohort])
        scans.finish(scan_id, "completed")
    except Exception as exc:
        scans.add_error(scan_id, f"scan failed: {exc}")
        scans.finish(scan_id, "failed")
    finally:
        conn.close()
```

- [ ] **Step 4: Run test to verify it passes**

Run: `uv run pytest tests/test_graph.py -v` — expected: PASS. Also run the full suite: `uv run pytest` — all PASS.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "assemble langgraph scan pipeline and scan executor"
```

---

### Task 16: FastAPI app + end-to-end test

**Files:**
- Create: `src/ahsp/main.py`
- Test: `tests/test_api.py`

**Interfaces:**
- Consumes: all stores, `pick_cohort`, `load_agencies`, `execute_scan`, `Settings`.
- Produces: `create_app(settings: Settings | None = None) -> FastAPI` and module-level `app = create_app()`. The scan runner is injected via `app.state.scan_runner` (defaults to `execute_scan`) so tests can substitute a stub. Endpoints:
  - `POST /scans` → 202 `{"id", "status": "running", "cohort": [names]}`; 409 `{"detail": "a scan is already running"}` when one is running; 409 `{"detail": "monthly search budget exhausted"}` when `month_to_date() + tavily_budget_per_scan > tavily_monthly_limit`.
  - `GET /scans/{id}` → scan dict or 404.
  - `GET /projects?agency=&status=&q=` → list.
  - `GET /projects/{id}` → project with sources or 404.
  - `GET /usage` → `{"month_to_date", "monthly_limit", "budget_per_scan"}`.

- [ ] **Step 1: Write the failing test** — `tests/test_api.py`

```python
import pytest
from fastapi.testclient import TestClient

from ahsp.main import create_app
from ahsp.models import ProjectFinding
from ahsp.settings import Settings
from ahsp.store.db import connect
from ahsp.store.repos import DocumentStore, ProjectStore, ScanStore, UsageLedger


@pytest.fixture
def client(tmp_path):
    settings = Settings(_env_file=None, db_path=str(tmp_path / "api.db"),
                        agencies_path="config/agencies.yaml")

    def stub_runner(scan_id, cohort, run_settings):
        conn = connect(run_settings.db_path)
        projects = ProjectStore(conn)
        docs = DocumentStore(conn)
        pid = projects.create(ProjectFinding(
            agency=cohort[0]["name"], project_name="AI Triage", status="planned",
            description="Pilot", confidence=0.9))
        did = docs.add(url="https://x.sg/1", url_hash="u1", content_hash="c1",
                       title="t", text="b", scan_id=scan_id)
        projects.link_source(pid, did)
        ScanStore(conn).finish(scan_id, "completed")
        conn.close()

    app = create_app(settings)
    app.state.scan_runner = stub_runner
    return TestClient(app)


def test_scan_to_projects_flow(client):
    started = client.post("/scans")
    assert started.status_code == 202
    scan_id = started.json()["id"]
    assert len(started.json()["cohort"]) == 5

    scan = client.get(f"/scans/{scan_id}").json()
    assert scan["status"] == "completed"

    projects = client.get("/projects").json()
    assert len(projects) == 1 and projects[0]["name"] == "AI Triage"
    assert client.get("/projects", params={"status": "announced"}).json() == []

    detail = client.get(f"/projects/{projects[0]['id']}").json()
    assert detail["sources"][0]["url"] == "https://x.sg/1"

    usage = client.get("/usage").json()
    assert usage["monthly_limit"] == 970

    assert client.get("/scans/999").status_code == 404
    assert client.get("/projects/999").status_code == 404


def test_scan_refused_when_one_running(client):
    def hang_runner(scan_id, cohort, run_settings):
        pass  # leaves the scan in 'running'

    client.app.state.scan_runner = hang_runner
    assert client.post("/scans").status_code == 202
    refused = client.post("/scans")
    assert refused.status_code == 409
    assert refused.json()["detail"] == "a scan is already running"


def test_scan_refused_when_monthly_budget_exhausted(tmp_path):
    settings = Settings(_env_file=None, db_path=str(tmp_path / "b.db"),
                        agencies_path="config/agencies.yaml",
                        tavily_monthly_limit=10, tavily_budget_per_scan=30)
    app = create_app(settings)
    client = TestClient(app)
    refused = client.post("/scans")
    assert refused.status_code == 409
    assert refused.json()["detail"] == "monthly search budget exhausted"


def test_usage_reflects_ledger(tmp_path):
    settings = Settings(_env_file=None, db_path=str(tmp_path / "u.db"),
                        agencies_path="config/agencies.yaml")
    app = create_app(settings)
    client = TestClient(app)
    ledger_conn = connect(settings.db_path)
    UsageLedger(ledger_conn).record(None, "q", credits=7)
    assert client.get("/usage").json()["month_to_date"] == 7
```

- [ ] **Step 2: Run test to verify it fails**

Run: `uv run pytest tests/test_api.py -v` — expected: FAIL (ImportError).

- [ ] **Step 3: Write `src/ahsp/main.py`**

```python
from fastapi import BackgroundTasks, FastAPI, HTTPException

from ahsp.config import load_agencies
from ahsp.pipeline.graph import execute_scan
from ahsp.rotation import pick_cohort
from ahsp.settings import Settings
from ahsp.store.db import connect
from ahsp.store.repos import AgencyScanState, ProjectStore, ScanStore, UsageLedger


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or Settings()
    app = FastAPI(title="ahsp — SG government AI landscape scanner")
    app.state.scan_runner = execute_scan

    conn = connect(settings.db_path)
    scans = ScanStore(conn)
    projects = ProjectStore(conn)
    usage = UsageLedger(conn)
    agency_state = AgencyScanState(conn)

    @app.post("/scans", status_code=202)
    def start_scan(background_tasks: BackgroundTasks):
        if scans.any_running():
            raise HTTPException(409, "a scan is already running")
        if usage.month_to_date() + settings.tavily_budget_per_scan > settings.tavily_monthly_limit:
            raise HTTPException(409, "monthly search budget exhausted")
        cohort = pick_cohort(load_agencies(settings.agencies_path),
                             agency_state, settings.cohort_size)
        scan_id = scans.create([a["name"] for a in cohort])
        background_tasks.add_task(app.state.scan_runner, scan_id, cohort, settings)
        return {"id": scan_id, "status": "running",
                "cohort": [a["name"] for a in cohort]}

    @app.get("/scans/{scan_id}")
    def get_scan(scan_id: int):
        scan = scans.get(scan_id)
        if scan is None:
            raise HTTPException(404, "scan not found")
        return scan

    @app.get("/projects")
    def list_projects(agency: str | None = None, status: str | None = None,
                      q: str | None = None):
        return projects.list(agency=agency, status=status, q=q)

    @app.get("/projects/{project_id}")
    def get_project(project_id: int):
        project = projects.get(project_id)
        if project is None:
            raise HTTPException(404, "project not found")
        return project

    @app.get("/usage")
    def get_usage():
        return {"month_to_date": usage.month_to_date(),
                "monthly_limit": settings.tavily_monthly_limit,
                "budget_per_scan": settings.tavily_budget_per_scan}

    return app


app = create_app()
```

Note: the API's sqlite connection is used from TestClient/uvicorn worker threads; if sqlite raises `check_same_thread` errors, change `sqlite3.connect(db_path)` in `store/db.py` to `sqlite3.connect(db_path, check_same_thread=False)` — writes are already serialized per-request and the background scan uses its own connection.

- [ ] **Step 4: Run the full suite**

Run: `uv run pytest -v` — expected: ALL PASS.

- [ ] **Step 5: Smoke-run the server**

```bash
uv run uvicorn ahsp.main:app --port 8000 &
sleep 2
curl -s localhost:8000/usage
curl -s localhost:8000/projects
kill %1
```

Expected: `{"month_to_date":0,"monthly_limit":970,"budget_per_scan":30}` and `[]`.

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "add fastapi app with scan trigger and query endpoints"
```

---

## Done criteria

- `uv run pytest` fully green; no test touches the network or a real LLM.
- `uv run uvicorn ahsp.main:app` starts; `/usage`, `/projects`, `/scans/{id}` respond.
- A real scan (with `TAVILY_API_KEY` + provider key set) is triggered by `curl -X POST localhost:8000/scans` — not part of CI, manual verification only.
- Every spec requirement maps to a task: budget/ledger (7, 16), rotation (8), dedupe layers (6, 11, 14), agentic distill with cap + `needs_enrichment` (13), provider-agnostic models with filter/distill split (1, 15), error handling (10–14), single-flight scans (16).
