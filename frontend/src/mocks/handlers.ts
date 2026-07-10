import { http, HttpResponse } from "msw";
import type { components } from "../api/schema";
import {
  agencies,
  projectDetail,
  projects,
  RUNNING_SCAN_ID,
  scans,
  usage,
} from "./data";

type ProjectStatus = components["schemas"]["ProjectStatus"];
type ScanStatus = components["schemas"]["ScanStatus"];

// The mock tracks whether a scan is in flight so the running/blocked flows are
// exercisable end-to-end: the first POST starts the running fixture; a second
// POST while it's live returns the busy 409 (routing the UI to the blocked-
// running state). A page reload resets this — there's no persistence.
let runningScanId: number | null = null;

// Newest-first, matching the backend's list_recent ordering (started_at desc).
const scansNewestFirst = Object.values(scans).sort(
  (a, b) => b.started_at.localeCompare(a.started_at),
);

// All handlers answer under the client's `/api` base; responses are shaped to
// the slim spec so the mock and live boundaries stay interchangeable. Error
// bodies use the FastAPI `{ detail }` shape with the matching status.

const PROJECT_STATUSES: readonly ProjectStatus[] = [
  "announced",
  "planned",
  "speculative",
];

function isProjectStatus(value: string | null): value is ProjectStatus {
  return value !== null && (PROJECT_STATUSES as readonly string[]).includes(value);
}

export const handlers = [
  // Start a scan. Refused with the busy 409 when one is already running (the
  // distinct "budget" 409 is exercised by the /scan/blocked/budget route and the
  // client-side pre-empt gate; the seeded usage has ample credits). On success
  // the running fixture becomes the in-flight run.
  http.post("/api/scans", () => {
    if (runningScanId !== null) {
      return HttpResponse.json({ detail: "a scan is already running" }, { status: 409 });
    }
    runningScanId = RUNNING_SCAN_ID;
    const running = scans[RUNNING_SCAN_ID];
    return HttpResponse.json(
      { id: running.id, status: "running" as const, cohort: running.cohort },
      { status: 202 },
    );
  }),

  // The scan index (resolved API_GAPS #2), newest-first. `?status=running`
  // reflects the tracked in-flight run so the Explorer and blocked-running state
  // can discover it; other statuses filter the seeded terminal scans.
  http.get("/api/scans", ({ request }) => {
    const url = new URL(request.url);
    const status = url.searchParams.get("status") as ScanStatus | null;
    const limitParam = url.searchParams.get("limit");
    const limit = limitParam ? Number(limitParam) : 20;

    let matches = scansNewestFirst;
    if (status === "running") {
      matches = runningScanId !== null ? [scans[runningScanId]] : [];
    } else if (status !== null) {
      matches = scansNewestFirst.filter((scan) => scan.status === status);
    }

    return HttpResponse.json(matches.slice(0, limit));
  }),

  http.get("/api/scans/:id", ({ params }) => {
    const scan = scans[Number(params.id)];
    if (!scan) {
      return HttpResponse.json({ detail: "scan not found" }, { status: 404 });
    }
    return HttpResponse.json(scan);
  }),

  // Applies the same optional, combinable filters the backend supports:
  // exact agency, exact status, and case-insensitive substring over name +
  // summary. Sorting/pagination stay client-side (none here).
  http.get("/api/projects", ({ request }) => {
    const url = new URL(request.url);
    const agency = url.searchParams.get("agency");
    const status = url.searchParams.get("status");
    const q = url.searchParams.get("q")?.trim().toLowerCase();

    const matches = projects.filter((project) => {
      if (agency && project.agency !== agency) return false;
      if (isProjectStatus(status) && project.status !== status) return false;
      if (
        q &&
        !(`${project.name} ${project.summary}`.toLowerCase().includes(q))
      ) {
        return false;
      }
      return true;
    });

    return HttpResponse.json(matches);
  }),

  http.get("/api/projects/:id", ({ params }) => {
    const detail = projectDetail(Number(params.id));
    if (!detail) {
      return HttpResponse.json({ detail: "project not found" }, { status: 404 });
    }
    return HttpResponse.json(detail);
  }),

  http.get("/api/usage", () => HttpResponse.json(usage)),

  // The canonical agency list (resolved API_GAPS #1), in config order. The
  // frontend seeds the same 15 as an offline fallback and refreshes from here.
  http.get("/api/agencies", () => HttpResponse.json(agencies)),
];
