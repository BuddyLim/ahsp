import { http, HttpResponse } from "msw";
import type { components } from "../api/schema";
import {
  projectDetail,
  projects,
  RUNNING_SCAN_ID,
  scans,
  usage,
} from "./data";

type ProjectStatus = components["schemas"]["ProjectStatus"];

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
  // Mirrors POST /scans success: returns the lighter accepted object for the
  // in-progress run. (Budget/busy 409s aren't modelled in the happy-path mock.)
  http.post("/api/scans", () => {
    const running = scans[RUNNING_SCAN_ID];
    return HttpResponse.json(
      { id: running.id, status: "running" as const, cohort: running.cohort },
      { status: 202 },
    );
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
];
