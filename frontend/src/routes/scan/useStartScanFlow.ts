import { useNavigate } from "react-router-dom";
import { ScanBlockedError, useStartScan } from "../../api/hooks/useStartScan";

/**
 * The Start-scan action wired to navigation, shared by every entry point (the
 * Explorer button, the first-run hero, and the re-run/retry actions on terminal
 * scans). A 202 routes to the new run's Monitor (which then polls); a 409 routes
 * to the matching blocked state by its typed reason. Callers get a single
 * `start()` plus `isPending` for button/label state.
 */
export function useStartScanFlow(): { start: () => void; isPending: boolean } {
  const navigate = useNavigate();
  const mutation = useStartScan();

  const start = () =>
    mutation.mutate(undefined, {
      onSuccess: (scan) => navigate(`/scans/${scan.id}`),
      onError: (error) => {
        if (error instanceof ScanBlockedError) navigate(`/scan/blocked/${error.reason}`);
      },
    });

  return { start, isPending: mutation.isPending };
}
