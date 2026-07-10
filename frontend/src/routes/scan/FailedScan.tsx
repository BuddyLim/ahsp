import type { Scan } from "../../api/hooks/useScan";
import { scanLabel, formatDuration } from "../../lib/scan";
import { formatTimeOfDay } from "../../lib/time";
import { ScanCardHeader } from "./ScanCardHeader";
import {
  CardFooter,
  NoticeBlock,
  PrimaryButton,
  RetryIcon,
  SecondaryLink,
  SectionLabel,
  Stat,
} from "./ScanShell";

/**
 * A run that aborted. The reason comes straight from the scan's free-text
 * `errors[]` (no structured code on the wire), rendered static in a red notice —
 * DESIGN.md forbids animating failure states. The counters reached before the
 * abort are shown as reassurance that nothing partial was committed.
 */
export function FailedScan({ scan, onRetry }: { scan: Scan; onRetry: () => void }) {
  const duration = scan.finishedAt ? formatDuration(scan.startedAt, scan.finishedAt) : "—";
  const failedTime = scan.finishedAt ? formatTimeOfDay(scan.finishedAt) : "—";

  return (
    <>
      <ScanCardHeader
        glyph={
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#9A3B2E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M9 9l6 6" />
            <path d="M15 9l-6 6" />
          </svg>
        }
        title="Scan failed"
        subtitle={`Aborted after ${duration}. No projects were created or updated.`}
        scanId={scanLabel(scan.id, scan.startedAt)}
        timeLine={`failed ${failedTime}`}
      />

      <div className="px-[22px] pb-[18px]">
        <NoticeBlock tone="red">
          <svg className="mt-[1px] flex-none" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#9A3B2E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3 L22 20 H2 Z" />
            <line x1="12" y1="10" x2="12" y2="14" />
            <circle cx="12" cy="17.4" r="0.7" fill="#9A3B2E" stroke="none" />
          </svg>
          <div className="min-w-0 flex-1">
            {scan.errors.length > 0 ? (
              scan.errors.map((message, index) => (
                <div
                  key={index}
                  className={
                    index === 0
                      ? "mb-[3px] text-[12.5px] font-medium text-[#7C2E23]"
                      : "text-[12.5px] leading-[1.55] text-[#8A4438]"
                  }
                >
                  {message}
                </div>
              ))
            ) : (
              <div className="text-[12.5px] leading-[1.55] text-[#8A4438]">
                The run was stopped before it could complete. This is usually transient —
                retrying in a few minutes normally succeeds.
              </div>
            )}
          </div>
        </NoticeBlock>
      </div>

      <div className="border-t border-border-row px-[22px] py-[18px]">
        <div className="mb-[14px]">
          <SectionLabel>BEFORE ABORT</SectionLabel>
        </div>
        <div className="flex flex-wrap gap-[30px]">
          <Stat value={scan.queriesRun.toLocaleString("en-US")} caption="queries run" size={17} />
          <Stat value={scan.pagesFetched.toLocaleString("en-US")} caption="pages fetched" size={17} />
          <Stat value={scan.duplicatesSkipped.toLocaleString("en-US")} caption="dupes skipped" size={17} />
          <Stat value={scan.findingsExtracted.toLocaleString("en-US")} caption="findings" size={17} />
        </div>
        <div className="mt-[14px] text-[12px] leading-[1.55] text-text-subtle">
          All existing records are unchanged — nothing from this run was committed.
        </div>
      </div>

      <CardFooter>
        <PrimaryButton onClick={onRetry}>
          <RetryIcon />
          <span>Retry scan</span>
        </PrimaryButton>
        <SecondaryLink to="/">
          <span>Back to projects</span>
        </SecondaryLink>
      </CardFooter>
    </>
  );
}
