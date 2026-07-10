import { useNavigate, useParams } from "react-router-dom";
import { useRunningScan } from "../../api/hooks/useRunningScan";
import { useUsage, type Usage } from "../../api/hooks/useUsage";
import type { Scan } from "../../api/hooks/useScan";
import { daysUntil, formatDuration, formatResetDay, nextBudgetReset, scanLabel } from "../../lib/scan";
import { formatTimeOfDay } from "../../lib/time";
import {
  ArrowRightIcon,
  CardFooter,
  PrimaryButton,
  PrimaryLink,
  ScanShell,
  SecondaryButton,
  SecondaryLink,
  SectionLabel,
} from "./ScanShell";

/**
 * The two outcomes of a refused start (`POST /scans` → 409), reached by
 * `/scan/blocked/:reason`. `running` shows the in-progress run that holds the
 * lock; `budget` shows the exhausted monthly allocation. Both are static states
 * (no animation on the blocked/failure surfaces) with a clear way forward.
 */
export function ScanBlockedPage() {
  const { reason } = useParams<{ reason: string }>();
  return <ScanShell>{reason === "budget" ? <BudgetStatus /> : <ScanAlreadyRunning />}</ScanShell>;
}

function ScanAlreadyRunning() {
  const { data: runningScan } = useRunningScan();

  return (
    <>
      <div className="px-[22px] pb-[16px] pt-[20px]">
        <div className="mb-[5px] flex items-center gap-[9px]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#57534B" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="9" />
            <line x1="12" y1="11" x2="12" y2="16.5" />
            <circle cx="12" cy="7.7" r="0.8" fill="#57534B" stroke="none" />
          </svg>
          <span className="text-[16px] font-bold tracking-[-.01em] text-text-heading">
            A scan is already running
          </span>
        </div>
        <div className="max-w-[560px] text-[12.5px] leading-[1.55] text-text-muted">
          Only one scan can run at a time. Your request wasn't started — nothing was lost.{" "}
          {runningScan
            ? "Watch the current run below, or wait for it to finish and start a new one then."
            : "Wait for the current run to finish, then start a new one."}
        </div>
      </div>

      {runningScan ? <RunningMiniCard scan={runningScan} /> : null}

      <CardFooter>
        {runningScan ? (
          <PrimaryLink to={`/scans/${runningScan.id}`}>
            <span>Open running scan</span>
            <ArrowRightIcon />
          </PrimaryLink>
        ) : (
          <PrimaryLink to="/">
            <span>Back to projects</span>
          </PrimaryLink>
        )}
        <DismissButton />
      </CardFooter>
    </>
  );
}

/**
 * A compact echo of the in-progress run. Progress is expressed as elapsed time
 * and the agency cohort size — the API exposes no per-agency completion count,
 * so we deliberately don't fabricate an "X of N agencies" bar.
 */
function RunningMiniCard({ scan }: { scan: Scan }) {
  const elapsed = formatDuration(scan.startedAt, new Date());
  return (
    <div className="px-[22px] pb-[20px]">
      <div className="overflow-hidden rounded-card-lg border border-border-divider">
        <div className="flex items-center justify-between gap-[12px] bg-surface-raised px-[16px] py-[14px]">
          <div className="flex min-w-0 items-center gap-[9px]">
            <span className="animate-ahsp-breathe rounded-full bg-accent" style={{ width: 8, height: 8 }} />
            <span className="text-[13px] font-bold text-text-heading">
              {scanLabel(scan.id, scan.startedAt)}
            </span>
            <span className="font-plex-mono text-[11px] text-text-subtle">in progress</span>
          </div>
          <span className="font-plex-mono text-[11px] text-[#9A958B]">
            started {formatTimeOfDay(scan.startedAt)} · {elapsed}
          </span>
        </div>
        <div className="border-t border-border-row px-[16px] pb-[16px] pt-[14px]">
          <div className="mb-[7px] flex items-center justify-between">
            <SectionLabel>COHORT</SectionLabel>
            <span className="font-plex-mono text-[11.5px] text-text-secondary">
              {scan.cohort.length} agencies
            </span>
          </div>
          <div className="text-[12px] leading-[1.5] text-text-muted">
            {scan.cohort.join(" · ")}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * The monthly search-budget state. Reached via `/scan/blocked/budget` after a
 * `POST /scans` → 409, but the framing derives from live usage rather than a
 * hard-coded "exhausted": the budget is exhausted only when `remaining` can't
 * cover another run (`remaining < budget_per_scan`). If usage still has headroom
 * (e.g. direct navigation), the heading and meter present the real balance
 * instead of contradicting it. Static either way — no motion on this surface.
 */
function BudgetStatus() {
  const { data: usage } = useUsage();
  const now = new Date();
  const monthLabel = now.toLocaleString("en-US", { month: "long", timeZone: "UTC" }).toUpperCase();
  const monthTitle = monthLabel.charAt(0) + monthLabel.slice(1).toLowerCase();

  // Until usage loads we can't claim exhaustion, so default to the neutral
  // framing and only escalate once the numbers confirm there's no headroom.
  const isExhausted = usage !== undefined && usage.remaining < usage.budgetPerScan;

  return (
    <>
      <div className="px-[22px] pb-[16px] pt-[20px]">
        <div className="mb-[5px] flex items-center gap-[9px]">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={isExhausted ? "#9A6B1E" : "#57534B"} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2.5" y="7" width="16" height="10" rx="2" />
            <path d="M21.5 10.5v3" />
          </svg>
          <span className="text-[16px] font-bold tracking-[-.01em] text-text-heading">
            {isExhausted ? "Monthly search budget exhausted" : "Monthly search budget"}
          </span>
        </div>
        <div className="max-w-[580px] text-[12.5px] leading-[1.55] text-text-muted">
          {isExhausted ? (
            <>
              New scans are paused for {monthTitle}. Each scan spends credits on the searches and
              page fetches it runs, and this month's allocation can't cover another run.
            </>
          ) : (
            <>
              {monthTitle} still has room to scan. Each scan spends credits on the searches and page
              fetches it runs; here's what's left of this month's allocation.
            </>
          )}
        </div>
      </div>

      {usage ? <BudgetCard usage={usage} monthLabel={monthLabel} isExhausted={isExhausted} /> : null}

      <div className="flex items-center gap-[12px] border-t border-border-row px-[22px] py-[16px]">
        <svg className="flex-none" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8A857C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7.5v5l3 2" />
        </svg>
        <div className="text-[13px] text-[#34322C]">
          Resets <span className="font-bold">{formatResetDay(now)}</span>{" "}
          <span className="text-text-subtle">— in {daysUntil(nextBudgetReset(now), now)} days.</span>{" "}
          The full {usage?.monthlyLimit ?? 970}-credit allocation returns automatically then.
        </div>
      </div>

      <CardFooter>
        <PrimaryButton disabled title="Requesting a higher limit isn't available in this build">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14" />
            <path d="M5 12h14" />
          </svg>
          <span>Request a higher limit</span>
        </PrimaryButton>
        <SecondaryLink to="/">
          <span>Back to projects</span>
        </SecondaryLink>
      </CardFooter>
    </>
  );
}

function BudgetCard({ usage, monthLabel, isExhausted }: { usage: Usage; monthLabel: string; isExhausted: boolean }) {
  const fillPct = usage.monthlyLimit === 0 ? 100 : Math.min(100, (usage.monthToDate / usage.monthlyLimit) * 100);
  return (
    <div className="px-[22px] pb-[18px]">
      <div className="rounded-card-lg border border-border-divider bg-surface-raised px-[18px] py-[16px]">
        <div className="mb-[9px] flex items-center justify-between">
          <SectionLabel>SEARCH BUDGET · {monthLabel}</SectionLabel>
          <span className={`font-plex-mono text-[11.5px] ${isExhausted ? "text-negative-fail" : "text-text-secondary"}`}>
            {usage.remaining} remaining
          </span>
        </div>
        <div className="mb-[10px] h-[7px] overflow-hidden rounded-[4px] bg-confidence-track">
          <div
            className={`h-full rounded-[4px] ${isExhausted ? "bg-negative-fail" : "bg-confidence-medium"}`}
            style={{ width: `${fillPct.toFixed(1)}%` }}
          />
        </div>
        <div className="flex items-center justify-between">
          <span className="font-plex-mono text-[12px] text-text-secondary">
            <span className="font-medium text-text-primary">{usage.monthToDate}</span> /{" "}
            {usage.monthlyLimit} credits
          </span>
          <span className="text-[11px] text-[#9A958B]">≈ {usage.budgetPerScan} credits per scan</span>
        </div>
      </div>
    </div>
  );
}

function DismissButton() {
  const navigate = useNavigate();
  return <SecondaryButton onClick={() => navigate("/")}>Dismiss</SecondaryButton>;
}
