import { useMutation, useQueryClient, type UseMutationResult } from "@tanstack/react-query";
import { apiClient } from "../client";
import type { components } from "../schema";

// The one write action the product has: POST /scans. Wrapped as a mutation so
// callers get pending/error state and the surrounding queries are invalidated
// on success. Components call this hook, never apiClient.

type ScanAccepted = components["schemas"]["ScanAccepted"];

/** The lighter object POST /scans returns on 202 — enough to route to the
 *  Running view, which then polls the full scan by id. */
export type StartedScan = {
  id: number;
  status: ScanAccepted["status"];
  cohort: string[];
};

/** Why a start request was refused. The two 409 reasons map to different UI:
 *  a busy pipeline (route to the running scan) vs. an exhausted budget. */
export type ScanBlockedReason = "running" | "budget";

/**
 * A 409 from POST /scans. The backend distinguishes the two refusals only by a
 * free-text `detail` ("a scan is already running" / "monthly search budget
 * exhausted"); we parse it once here into a typed `reason` so callers branch on
 * `reason`, not on string matching.
 */
export class ScanBlockedError extends Error {
  constructor(
    public readonly reason: ScanBlockedReason,
    detail: string,
  ) {
    super(detail);
    this.name = "ScanBlockedError";
  }
}

function blockedReasonFromDetail(detail: string): ScanBlockedReason {
  return detail.toLowerCase().includes("budget") ? "budget" : "running";
}

/**
 * Starts a discovery run. On 202 resolves to the accepted scan; on 409 rejects
 * with a `ScanBlockedError` carrying the distinct reason. On success invalidates
 * the running-scan probe, the project list and the usage meter, since a new run
 * changes all three.
 */
export function useStartScan(): UseMutationResult<StartedScan, Error, void> {
  const queryClient = useQueryClient();

  return useMutation<StartedScan, Error, void>({
    mutationFn: async () => {
      const { data, error, response } = await apiClient.POST("/scans");
      if (response.status === 409) {
        const detail = error?.detail ?? "a scan is already running";
        throw new ScanBlockedError(blockedReasonFromDetail(detail), detail);
      }
      if (error || !data) throw new Error("Failed to start scan");
      return { id: data.id, status: data.status, cohort: data.cohort };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["scans", "running"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["usage"] });
    },
  });
}
