import { useParams } from "react-router-dom";
import { ScanNotFoundError, useScan, type Scan } from "../../api/hooks/useScan";
import { toScanView } from "./scanView";
import { ScanShell } from "./ScanShell";
import { RunningScan } from "./RunningScan";
import { CompletedScan } from "./CompletedScan";
import { FailedScan } from "./FailedScan";
import { useStartScanFlow } from "./useStartScanFlow";

/**
 * The Scan Monitor screen (`/scans/:id`). Owns the fetch and the
 * loading / not-found / loaded branch; the loaded card is one of the four
 * mutually-exclusive views derived from the run's real status via `toScanView`.
 * `useScan` polls every 5s while the run is live and stops on a terminal state.
 */
export function ScanMonitorPage() {
  const { id } = useParams<{ id: string }>();
  const scanId = Number(id);
  const { data: scan, error, isLoading, dataUpdatedAt } = useScan(scanId);
  const { start } = useStartScanFlow();

  const notFound = error instanceof ScanNotFoundError;

  return (
    <ScanShell>
      {notFound ? (
        <ScanNotFound scanId={scanId} />
      ) : isLoading || !scan ? (
        error ? (
          <CardMessage tone="error">Couldn't load this scan. Try again shortly.</CardMessage>
        ) : (
          <CardMessage tone="muted">Loading scan…</CardMessage>
        )
      ) : (
        <ScanStateView scan={scan} dataUpdatedAt={dataUpdatedAt} onRerun={start} />
      )}
    </ScanShell>
  );
}

function ScanStateView({
  scan,
  dataUpdatedAt,
  onRerun,
}: {
  scan: Scan;
  dataUpdatedAt: number;
  onRerun: () => void;
}) {
  const view = toScanView(scan);
  switch (view.kind) {
    case "running":
      return <RunningScan scan={view.scan} dataUpdatedAt={dataUpdatedAt} />;
    case "completedWithErrors":
      return <CompletedScan scan={view.scan} hasErrors onRerun={onRerun} />;
    case "completedClean":
      return <CompletedScan scan={view.scan} hasErrors={false} onRerun={onRerun} />;
    case "failed":
      return <FailedScan scan={view.scan} onRetry={onRerun} />;
  }
}

function CardMessage({ tone, children }: { tone: "muted" | "error"; children: React.ReactNode }) {
  return (
    <div
      className={`px-[22px] py-[56px] text-center text-[13px] ${
        tone === "error" ? "text-negative-fail" : "text-text-label"
      }`}
    >
      {children}
    </div>
  );
}

/** The "scan not found" state, reusing the record-not-found pattern: a mono id so
 *  a support conversation can reference the exact run that missed. */
function ScanNotFound({ scanId }: { scanId: number }) {
  return (
    <div className="flex flex-col items-center px-[22px] py-[56px] text-center">
      <div className="mb-[10px] font-plex-mono text-[11px] tracking-[.03em] text-text-subtle">
        SCAN #{scanId}
      </div>
      <h1 className="m-0 mb-[10px] font-plex-sans text-[17px] font-bold tracking-[-.01em] text-text-heading">
        This scan isn't here
      </h1>
      <p className="m-0 max-w-[420px] text-[13px] leading-[1.6] text-text-muted">
        The run may have been cleared, or the link points to an id that never existed. Head back to
        projects and start a fresh scan.
      </p>
    </div>
  );
}
