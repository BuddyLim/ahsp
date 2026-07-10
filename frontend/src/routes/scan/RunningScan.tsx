import { useEffect, useState } from "react";
import type { Scan } from "../../api/hooks/useScan";
import { scanLabel } from "../../lib/scan";
import { formatElapsed, formatTimeOfDay } from "../../lib/time";
import { ScanCardHeader } from "./ScanCardHeader";
import { SectionLabel } from "./ScanShell";

/**
 * The live view of an in-progress run. Progress is polled by `useScan` every 5s;
 * this component owns only the once-a-second "wall clock" that drives the
 * elapsed readout, the "last polled Ns ago" line, and the accent that walks
 * across the pipeline — all derived from a single `now` tick so they stay in
 * sync and the interval is cleaned up on unmount.
 */
export function RunningScan({ scan, dataUpdatedAt }: { scan: Scan; dataUpdatedAt: number }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const elapsedSeconds = Math.floor((now - scan.startedAt.getTime()) / 1000);
  const sincePolled = Math.max(0, Math.floor((now - dataUpdatedAt) / 1000));
  const agencyCount = scan.cohort.length;

  return (
    <>
      <ScanCardHeader
        glyph={
          <span
            className="animate-ahsp-breathe rounded-full bg-accent"
            style={{ width: 8, height: 8 }}
          />
        }
        title="Scan running"
        subtitle={`Sweeping ${agencyCount} agencies for new and updated AI projects.`}
        scanId={scanLabel(scan.id, scan.startedAt)}
        timeLine={`started ${formatTimeOfDay(scan.startedAt)} · elapsed ${formatElapsed(elapsedSeconds)}`}
      />

      <Pipeline scan={scan} activeIndex={elapsedSeconds % 5} />

      <div className="flex items-center gap-[12px] border-t border-border-row bg-surface-sunken px-[22px] py-[12px]">
        <span className="inline-flex items-center gap-[7px] font-plex-mono text-[11px] text-text-subtle">
          <span
            className="animate-ahsp-poll rounded-full bg-positive-live"
            style={{ width: 6, height: 6 }}
          />
          last polled {sincePolled}s ago · polls every 5s
        </span>
      </div>
    </>
  );
}

type Stage = { label: string; value: number; second?: number };

function Pipeline({ scan, activeIndex }: { scan: Scan; activeIndex: number }) {
  const stages: Stage[] = [
    { label: "Queries run", value: scan.queriesRun },
    { label: "Pages fetched", value: scan.pagesFetched },
    { label: "Duplicates skipped", value: scan.duplicatesSkipped },
    { label: "Findings extracted", value: scan.findingsExtracted },
    {
      label: "Projects created / updated",
      value: scan.projectsCreated,
      second: scan.projectsUpdated,
    },
  ];

  return (
    <div className="border-t border-border-row px-[22px] pb-[20px] pt-[18px]">
      <div className="mb-[16px]">
        <SectionLabel>PIPELINE</SectionLabel>
      </div>
      <div className="flex items-start">
        {stages.map((stage, index) => (
          <div key={stage.label} className="flex min-w-0 flex-1 items-start gap-[6px]">
            {index > 0 && (
              <svg
                className="mt-[22px] flex-none"
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#D3CEC5"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9 6l6 6-6 6" />
              </svg>
            )}
            <div className="min-w-0 flex-1">
              <div className="min-h-[26px] text-[9.5px] font-medium uppercase leading-[1.35] tracking-[.03em] text-text-label">
                {stage.label}
              </div>
              <div className="flex items-baseline gap-[4px]">
                <span
                  className="font-plex-mono font-medium leading-none transition-colors duration-[400ms]"
                  style={{
                    fontSize: 22,
                    color: index === activeIndex ? "var(--ahsp-accent)" : "#26251F",
                  }}
                >
                  {stage.value.toLocaleString("en-US")}
                </span>
                {stage.second !== undefined && (
                  <span className="font-plex-mono text-[14px] text-text-faint">
                    / {stage.second.toLocaleString("en-US")}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
