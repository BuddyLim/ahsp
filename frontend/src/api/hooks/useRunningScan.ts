import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { apiClient } from "../client";
import { toScan, type Scan } from "./useScan";

/**
 * The in-progress scan, if any — `GET /scans?status=running&limit=1` (the index
 * that resolved API_GAPS #2). Returns the running run or `null` when the pipeline
 * is idle. The Explorer reads this to reflect an actually-running scan in its
 * progress strip and to gate the Start-scan button, and the blocked-running
 * state uses it to show the mini-card of the run that refused the request.
 */
export function useRunningScan(): UseQueryResult<Scan | null> {
  return useQuery({
    queryKey: ["scans", "running"],
    queryFn: async () => {
      const { data, error } = await apiClient.GET("/scans", {
        params: { query: { status: "running", limit: 1 } },
      });
      if (error) throw new Error("Failed to load running scan");
      return data.length > 0 ? toScan(data[0]) : null;
    },
  });
}
