import type { components } from "../api/schema";

type Project = components["schemas"]["Project"];
type ProjectDetail = components["schemas"]["ProjectDetail"];
type Scan = components["schemas"]["Scan"];
type Usage = components["schemas"]["Usage"];

/**
 * Fixtures seeded from the design handoff's sample datasets (the
 * `<script data-dc-script>` blocks in Project Explorer.dc.html and
 * Project Detail.dc.html). They mirror the slim-spec shapes exactly so the
 * mock boundary and the live boundary are interchangeable.
 */

// Fixed "now" so relative ages line up with the mockups (GovTech "2h ago" →
// 9 Jul, MOH "1d ago" → 8 Jul). Datetimes are emitted in the backend's
// tz-less "YYYY-MM-DD HH:MM:SS" format.
const NOW = new Date("2026-07-09T14:00:00Z");

function stamp(date: Date): string {
  return date.toISOString().slice(0, 19).replace("T", " ");
}

function hoursAgo(hours: number): string {
  return stamp(new Date(NOW.getTime() - hours * 3_600_000));
}

// first_seen is illustrative; the mockups only fix last_updated recency.
const SEEN_LONG_AGO = "2025-01-15 09:30:00";

type Seed = Omit<Project, "first_seen" | "last_updated"> & { hoursSince: number };

const SEEDS: Seed[] = [
  {
    id: 1,
    agency: "Government Technology Agency",
    name: "Pair — Whole-of-Government Assistant",
    status: "announced",
    confidence: 0.95,
    hoursSince: 2,
    summary:
      "Generative assistant available to over 100,000 public officers for drafting, summarisation and code.",
    timeline: "Live since 2023 · continuously updated",
    budget_mentioned: "Funded under the Digital Government Blueprint",
    needs_enrichment: 0,
  },
  {
    id: 2,
    agency: "Infocomm Media Development Authority",
    name: "AI Verify + Project Moonshot",
    status: "announced",
    confidence: 0.91,
    hoursSince: 6,
    summary:
      "Open-source testing toolkit and LLM benchmarking suite for enterprise AI governance.",
    timeline: null,
    budget_mentioned: null,
    needs_enrichment: 0,
  },
  {
    id: 3,
    agency: "Inland Revenue Authority of Singapore",
    name: "GST Return Anomaly Scoring",
    status: "announced",
    confidence: 0.79,
    hoursSince: 5,
    summary:
      "Anomaly scoring on GST filings to prioritise audit cases and detect refund fraud.",
    timeline: null,
    budget_mentioned: null,
    needs_enrichment: 0,
  },
  {
    id: 4,
    agency: "Monetary Authority of Singapore",
    name: "GenAI Risk Framework for Finance",
    status: "announced",
    confidence: 0.88,
    hoursSince: 72,
    summary:
      "Guidelines and a shared risk taxonomy for generative AI adoption across financial institutions.",
    timeline: null,
    budget_mentioned: null,
    needs_enrichment: 0,
  },
  {
    id: 5,
    agency: "Smart Nation Group",
    name: "ScamShield Call Classifier",
    status: "announced",
    confidence: 0.84,
    hoursSince: 20,
    summary:
      "Real-time scam-call pattern classifier feeding the national ScamShield digital service.",
    timeline: null,
    budget_mentioned: null,
    needs_enrichment: 0,
  },
  {
    id: 6,
    agency: "Ministry of Health",
    name: "Clinical Note Summarisation Pilot",
    status: "planned",
    confidence: 0.72,
    hoursSince: 24,
    summary:
      "Documentation summarisation pilot with Synapxe across three restructured hospitals.",
    timeline: "Pilot phase Q3 2025 – Q1 2026",
    budget_mentioned: null,
    needs_enrichment: 1,
  },
  {
    id: 7,
    agency: "National Environment Agency",
    name: "Dengue Cluster Forecasting",
    status: "planned",
    confidence: 0.71,
    hoursSince: 70,
    summary:
      "Outbreak forecasting combining weather, breeding-habitat surveys and case-cluster data.",
    timeline: null,
    budget_mentioned: null,
    needs_enrichment: 0,
  },
  {
    id: 8,
    agency: "Land Transport Authority",
    name: "Predictive Rail Fault Detection",
    status: "planned",
    confidence: 0.67,
    hoursSince: 48,
    summary:
      "Predictive maintenance on rail assets using sensor telemetry to pre-empt faults.",
    timeline: null,
    budget_mentioned: null,
    needs_enrichment: 0,
  },
  {
    id: 9,
    agency: "Home Team Science and Technology Agency",
    name: "Checkpoint Biometric Anomaly Detection",
    status: "planned",
    confidence: 0.63,
    hoursSince: 96,
    summary:
      "Anomaly detection at border checkpoints to flag identity spoofing and document fraud.",
    timeline: null,
    budget_mentioned: null,
    needs_enrichment: 0,
  },
  {
    id: 10,
    agency: "Central Provident Fund Board",
    name: "Member Enquiry Chat Automation",
    status: "planned",
    confidence: 0.58,
    hoursSince: 50,
    summary:
      "Chatbot automation for routine account, contribution and withdrawal enquiries.",
    timeline: null,
    budget_mentioned: null,
    needs_enrichment: 0,
  },
  {
    id: 11,
    agency: "Defence Science and Technology Agency",
    name: "Multilingual OSINT Translation Engine",
    status: "speculative",
    confidence: 0.52,
    hoursSince: 140,
    summary:
      "Translation and entity-extraction engine for open-source intelligence; capability unverified.",
    timeline: null,
    budget_mentioned: null,
    needs_enrichment: 1,
  },
  {
    id: 12,
    agency: "Defence Science and Technology Agency",
    name: "Autonomous Signal Triage",
    status: "speculative",
    confidence: 0.41,
    hoursSince: 120,
    summary:
      "Signals-triage model inferred from a defence procurement notice; scope and vendor unconfirmed.",
    timeline: null,
    budget_mentioned: null,
    needs_enrichment: 1,
  },
  {
    id: 13,
    agency: "Agency for Science, Technology and Research",
    name: "Urban Systems Simulation Copilot",
    status: "speculative",
    confidence: 0.38,
    hoursSince: 168,
    // missingData in the mockup → both timeline and budget absent.
    summary: "Generative massing-and-density simulation copilot for urban-systems research; scope unconfirmed.",
    timeline: null,
    budget_mentioned: null,
    needs_enrichment: 1,
  },
  {
    id: 14,
    agency: "Prime Minister's Office",
    name: "National AI Strategy 2.0 Sensemaking",
    status: "speculative",
    confidence: 0.35,
    hoursSince: 160,
    summary:
      "Horizon-scanning sensemaking workspace supporting the next National AI Strategy refresh.",
    timeline: null,
    budget_mentioned: null,
    needs_enrichment: 0,
  },
];

export const projects: Project[] = SEEDS.map(({ hoursSince, ...rest }) => ({
  ...rest,
  first_seen: SEEN_LONG_AGO,
  last_updated: hoursAgo(hoursSince),
}));

// Detail records carry sources. Source `kind`/`retrieved` from the mockup are
// intentionally dropped — the slim spec only exposes {id, url, title}, and kind
// is a client-side hostname heuristic (see API_GAPS.md). A null title is a
// real case the UI must handle (falls back to the URL/host).
const DETAIL_SOURCES: Record<number, components["schemas"]["Source"][]> = {
  6: [
    {
      id: 1,
      url: "https://www.moh.gov.sg/newsroom/harnessing-ai-to-support-our-healthcare-workforce",
      title: "Harnessing AI to support our healthcare workforce",
    },
    {
      id: 2,
      url: "https://www.synapxe.sg/media/generative-ai-clinical-documentation-trial",
      title: "Synapxe trials generative AI for clinical documentation",
    },
    {
      id: 3,
      url: "https://www.channelnewsasia.com/singapore/hospitals-ai-clinical-notes-pilot-4291006",
      title: "Three hospitals to trial AI for clinical note-taking",
    },
    {
      id: 4,
      url: "https://register.ai-in-health-asia.org/2025/sessions/keynote-day2-documentation-load",
      title: null,
    },
  ],
  1: [
    {
      id: 5,
      url: "https://www.tech.gov.sg/products-and-services/pair/",
      title: "Pair — AI assistant for public officers",
    },
    {
      id: 6,
      url: "https://www.smartnation.gov.sg/media/press-releases/genai-tools-for-public-service",
      title: "GenAI tools rolled out across the public service",
    },
    {
      id: 7,
      url: "https://www.tech.gov.sg/media/technews/pair-adoption-milestone",
      title: "Pair crosses 100,000 users",
    },
    {
      id: 8,
      url: "https://www.straitstimes.com/tech/how-singapore-public-servants-use-ai-assistant-pair",
      title: "How Singapore public servants use AI assistant Pair",
    },
  ],
};

export function projectDetail(id: number): ProjectDetail | undefined {
  const project = projects.find((p) => p.id === id);
  if (!project) return undefined;
  return { ...project, sources: DETAIL_SOURCES[id] ?? [] };
}

// A representative cohort (5 agencies, matching AHSP_COHORT_SIZE).
const COHORT = ["MOH", "LTA", "IRAS", "MOE", "CPF"];

/**
 * Three scan states keyed by id — running, completed-with-errors, and failed —
 * covering the terminal + live cases the Scan Monitor must render. POST /scans
 * hands back the running one.
 */
export const RUNNING_SCAN_ID = 101;

export const scans: Record<number, Scan> = {
  101: {
    id: 101,
    status: "running",
    started_at: hoursAgo(0.07),
    finished_at: null,
    cohort: COHORT,
    queries_run: 1240,
    pages_fetched: 806,
    duplicates_skipped: 372,
    findings_extracted: 51,
    projects_created: 8,
    projects_updated: 13,
    errors: [],
  },
  102: {
    id: 102,
    status: "completed",
    started_at: hoursAgo(1),
    finished_at: hoursAgo(0.9),
    cohort: COHORT,
    queries_run: 1420,
    pages_fetched: 903,
    duplicates_skipped: 418,
    findings_extracted: 64,
    projects_created: 9,
    projects_updated: 14,
    // `completed` with a non-empty errors list is a real state: partial
    // failures that didn't abort the run.
    errors: [
      "HTX: fetch timed out after 3 retries (FETCH_TIMEOUT)",
      "MAS: search provider returned 429 (RATE_LIMITED)",
      "MOE: could not parse response body (PARSE_ERROR)",
    ],
  },
  103: {
    id: 103,
    status: "failed",
    started_at: hoursAgo(2),
    finished_at: hoursAgo(1.98),
    cohort: COHORT,
    queries_run: 88,
    pages_fetched: 54,
    duplicates_skipped: 6,
    findings_extracted: 3,
    projects_created: 0,
    projects_updated: 0,
    errors: [
      "Search provider unavailable: repeated HTTP 503 from search backend",
      "Aborted to avoid burning credits",
    ],
  },
};

export const usage: Usage = {
  month_to_date: 240,
  monthly_limit: 970,
  budget_per_scan: 30,
};

// The canonical 15-agency seed served by GET /agencies. Mirrors
// config/agencies.yaml verbatim (order, names, aliases, homepages) so the mock
// and live boundaries agree — the frontend resolver treats either as source of
// truth for names/aliases.
type Agency = components["schemas"]["Agency"];

export const agencies: Agency[] = [
  { name: "Prime Minister's Office", aliases: ["PMO"], homepage: "https://www.pmo.gov.sg" },
  { name: "Smart Nation Group", aliases: ["SNG", "Smart Nation"], homepage: "https://www.smartnation.gov.sg" },
  { name: "Infocomm Media Development Authority", aliases: ["IMDA"], homepage: "https://www.imda.gov.sg" },
  { name: "Government Technology Agency", aliases: ["GovTech"], homepage: "https://www.tech.gov.sg" },
  { name: "Ministry of Health", aliases: ["MOH"], homepage: "https://www.moh.gov.sg" },
  { name: "Ministry of Education", aliases: ["MOE"], homepage: "https://www.moe.gov.sg" },
  { name: "Ministry of Manpower", aliases: ["MOM"], homepage: "https://www.mom.gov.sg" },
  { name: "Monetary Authority of Singapore", aliases: ["MAS"], homepage: "https://www.mas.gov.sg" },
  { name: "Defence Science and Technology Agency", aliases: ["DSTA", "MINDEF"], homepage: "https://www.dsta.gov.sg" },
  { name: "Home Team Science and Technology Agency", aliases: ["HTX"], homepage: "https://www.htx.gov.sg" },
  { name: "Land Transport Authority", aliases: ["LTA"], homepage: "https://www.lta.gov.sg" },
  { name: "National Environment Agency", aliases: ["NEA"], homepage: "https://www.nea.gov.sg" },
  { name: "Inland Revenue Authority of Singapore", aliases: ["IRAS"], homepage: "https://www.iras.gov.sg" },
  { name: "Central Provident Fund Board", aliases: ["CPF Board", "CPF"], homepage: "https://www.cpf.gov.sg" },
  { name: "Agency for Science, Technology and Research", aliases: ["A*STAR", "ASTAR"], homepage: "https://www.a-star.edu.sg" },
];
