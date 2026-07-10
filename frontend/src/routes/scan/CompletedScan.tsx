import type { Scan } from "../../api/hooks/useScan";
import { AgencyBadge } from "../../components/ui/AgencyBadge";
import { useAgencyResolver } from "../../lib/AgencyContext";
import { scanLabel, formatDuration } from "../../lib/scan";
import { formatTimeOfDay } from "../../lib/time";
import { ScanCardHeader } from "./ScanCardHeader";
import {
  ArrowRightIcon,
  CardFooter,
  PrimaryLink,
  RetryIcon,
  SecondaryButton,
  SectionLabel,
  Stat,
  NoticeBlock,
} from "./ScanShell";

/**
 * A finished run. The `completed` status splits on whether any agency errored:
 * with errors we show the amber notice + per-agency error list; clean we show
 * the same results with a green check and no error block. Both share the results
 * cluster and footer, so they live in one component keyed by `hasErrors`.
 */
export function CompletedScan({ scan, hasErrors, onRerun }: {
  scan: Scan;
  hasErrors: boolean;
  onRerun: () => void;
}) {
  const total = scan.cohort.length;
  const issues = scan.errors.length;
  const clean = Math.max(0, total - issues);
  const duration = scan.finishedAt ? formatDuration(scan.startedAt, scan.finishedAt) : "—";
  const finishedTime = scan.finishedAt ? formatTimeOfDay(scan.finishedAt) : "—";

  return (
    <>
      <ScanCardHeader
        glyph={hasErrors ? <CheckCircle stroke="#9A6B1E" /> : <CheckCircle stroke="#1F6F5C" />}
        title={hasErrors ? "Completed with errors" : "Scan complete"}
        subtitle={
          hasErrors
            ? `Finished in ${duration} · ${clean} of ${total} agencies scanned cleanly, ${issues} hit issues.`
            : `Finished in ${duration} · all ${total} agencies scanned cleanly.`
        }
        scanId={scanLabel(scan.id, scan.startedAt)}
        timeLine={`finished ${finishedTime}`}
      />

      {hasErrors && (
        <div className="px-[22px] pb-[18px]">
          <NoticeBlock tone="amber">
            <svg className="mt-[1px] flex-none" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9A6B1E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="9" />
              <line x1="12" y1="8" x2="12" y2="13" />
              <circle cx="12" cy="16.3" r="0.7" fill="#9A6B1E" stroke="none" />
            </svg>
            <div className="text-[12.5px] leading-[1.55] text-caveat-enrich-mid">
              Results were saved. The errors below affected individual agencies — every other agency
              completed, and no existing record was overwritten by a failed fetch.
            </div>
          </NoticeBlock>
        </div>
      )}

      <Results scan={scan} />

      {hasErrors && <ErrorList errors={scan.errors} total={total} />}

      <CardFooter>
        <PrimaryLink to="/">
          <span>
            View {scan.projectsCreated} new · {scan.projectsUpdated} updated
          </span>
          <ArrowRightIcon />
        </PrimaryLink>
        <SecondaryButton onClick={onRerun}>
          <RetryIcon />
          <span>Re-run</span>
        </SecondaryButton>
      </CardFooter>
    </>
  );
}

function Results({ scan }: { scan: Scan }) {
  return (
    <div className="border-t border-border-row px-[22px] py-[18px]">
      <div className="mb-[14px]">
        <SectionLabel>RESULTS</SectionLabel>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-[20px]">
        <div className="flex gap-[26px]">
          <BigStat value={scan.projectsCreated} caption="projects created" />
          <BigStat value={scan.projectsUpdated} caption="projects updated" />
        </div>
        <div className="flex gap-[22px]">
          <Stat value={scan.queriesRun.toLocaleString("en-US")} caption="queries run" align="right" />
          <Stat value={scan.pagesFetched.toLocaleString("en-US")} caption="pages fetched" align="right" />
          <Stat value={scan.duplicatesSkipped.toLocaleString("en-US")} caption="dupes skipped" align="right" />
          <Stat value={scan.findingsExtracted.toLocaleString("en-US")} caption="findings" align="right" />
        </div>
      </div>
    </div>
  );
}

function BigStat({ value, caption }: { value: number; caption: string }) {
  return (
    <div>
      <div className="font-plex-mono text-[30px] font-medium leading-none text-text-primary">
        {value.toLocaleString("en-US")}
      </div>
      <div className="mt-[5px] text-[11px] text-text-subtle">{caption}</div>
    </div>
  );
}

/**
 * The per-agency error rows. The API surfaces each error as a free-text string,
 * not a structured `{ agency, code }` — so we render the string as-is with a
 * warning treatment and only badge an agency when the string plainly names a
 * known one as its prefix. We never fabricate an error code or timestamp.
 */
function ErrorList({ errors, total }: { errors: string[]; total: number }) {
  return (
    <div className="border-t border-border-row px-[22px] pb-[4px] pt-[18px]">
      <div className="mb-[12px] flex items-center justify-between">
        <SectionLabel>ERRORS</SectionLabel>
        <span className="font-plex-mono text-[11px] text-caveat-enrich">
          {errors.length} of {total} agencies
        </span>
      </div>
      {errors.map((raw, index) => (
        <ErrorRow key={index} raw={raw} />
      ))}
    </div>
  );
}

function ErrorRow({ raw }: { raw: string }) {
  const { agencies, codeForAgency } = useAgencyResolver();
  const { agency, text } = parseErrorRow(raw, agencies);
  return (
    <div className="flex gap-[12px] border-b border-[#F1EEE8] py-[12px]">
      {agency ? (
        <span className="flex-none">
          <AgencyBadge code={codeForAgency(agency)} />
        </span>
      ) : (
        <svg className="mt-[1px] flex-none" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9A6B1E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3 L22 20 H2 Z" />
          <line x1="12" y1="10" x2="12" y2="14" />
          <circle cx="12" cy="17.4" r="0.7" fill="#9A6B1E" stroke="none" />
        </svg>
      )}
      <div className="min-w-0 flex-1">
        {agency && (
          <div className="mb-[2px] text-[13px] font-medium text-text-heading">{agency}</div>
        )}
        <div className="text-[12.5px] leading-[1.5] text-text-muted">{text}</div>
      </div>
    </div>
  );
}

/**
 * Split a free-text error into an optional leading agency and the explanation.
 * Only treats the prefix as an agency when it exactly matches a known one — so a
 * colon inside prose ("timeout: retry") won't be mistaken for an agency label.
 */
function parseErrorRow(
  raw: string,
  agencies: readonly { name: string; alias: string }[],
): { agency: string | null; text: string } {
  const colon = raw.indexOf(":");
  if (colon > 0) {
    const prefix = raw.slice(0, colon).trim().toLowerCase();
    // Scan errors name their agency by short code ("HTX: …"); match that against
    // either the canonical name or the alias, and label the row with the alias.
    const match = agencies.find(
      (agency) => agency.alias.toLowerCase() === prefix || agency.name.toLowerCase() === prefix,
    );
    if (match) return { agency: match.alias, text: raw.slice(colon + 1).trim() };
  }
  return { agency: null, text: raw };
}

function CheckCircle({ stroke }: { stroke: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.5 2.5L16 9" />
    </svg>
  );
}
