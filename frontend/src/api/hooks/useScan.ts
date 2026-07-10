import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { apiClient } from "../client";
import type { components } from "../schema";
import { parseBackendDate } from "../../lib/time";

// The scan query hook. Like useProjects/useProject it maps the wire DTO to a
// domain shape once, at this typed edge: tz-less datetime strings become `Date`s
// and snake_case counters become camelCase. Components consume `Scan`, never the
// raw `components["schemas"]["Scan"]`.

type ScanDto = components["schemas"]["Scan"];
export type ScanStatus = components["schemas"]["ScanStatus"];

/** A discovery run: its status, the agency cohort it swept, the pipeline
 *  counters it reached, and any per-agency errors (free-text strings from the
 *  API — the wire gives no structured `{ agency, code }`; see the Scan Monitor). */
export type Scan = {
  id: number;
  status: ScanStatus;
  startedAt: Date;
  finishedAt: Date | null;
  cohort: string[];
  queriesRun: number;
  pagesFetched: number;
  duplicatesSkipped: number;
  findingsExtracted: number;
  projectsCreated: number;
  projectsUpdated: number;
  errors: string[];
};

/** DTO→domain, shared with useRunningScan so both speak the same `Scan`. */
export function toScan(dto: ScanDto): Scan {
  return {
    id: dto.id,
    status: dto.status,
    startedAt: parseBackendDate(dto.started_at),
    finishedAt: dto.finished_at === null ? null : parseBackendDate(dto.finished_at),
    cohort: dto.cohort,
    queriesRun: dto.queries_run,
    pagesFetched: dto.pages_fetched,
    duplicatesSkipped: dto.duplicates_skipped,
    findingsExtracted: dto.findings_extracted,
    projectsCreated: dto.projects_created,
    projectsUpdated: dto.projects_updated,
    errors: dto.errors,
  };
}

/**
 * Raised when `GET /scans/{id}` 404s, so the Monitor can render its "scan not
 * found" state instead of a generic error — mirroring `ProjectNotFoundError`.
 */
export class ScanNotFoundError extends Error {
  constructor(public readonly scanId: number) {
    super(`Scan ${scanId} not found`);
    this.name = "ScanNotFoundError";
  }
}

/**
 * One scan, polled. The design polls progress every 5s rather than streaming
 * (see the handoff's "progress polled, not streamed"), so we refetch on a 5s
 * interval *while running* and stop the moment the run reaches a terminal state
 * (completed/failed) — returning `false` from the interval callback. A genuine
 * 404 isn't retried.
 */
export function useScan(id: number): UseQueryResult<Scan> {
  return useQuery({
    queryKey: ["scan", id],
    queryFn: async () => {
      const { data, error, response } = await apiClient.GET("/scans/{id}", {
        params: { path: { id } },
      });
      if (response.status === 404) throw new ScanNotFoundError(id);
      if (error || !data) throw new Error("Failed to load scan");
      return toScan(data);
    },
    refetchInterval: (query) =>
      query.state.data?.status === "running" ? 5000 : false,
    retry: (failureCount, error) =>
      !(error instanceof ScanNotFoundError) && failureCount < 3,
  });
}
