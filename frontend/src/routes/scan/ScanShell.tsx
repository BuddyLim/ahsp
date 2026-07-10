import { Link } from "react-router-dom";
import { AppShell } from "../../components/layout/AppShell";
import { BackToProjectsLink } from "../detail/DetailTopBar";

/**
 * The Scan Monitor's shared chrome and card atoms. Every scan state (the four
 * status views plus the two blocked outcomes, loading and not-found) renders
 * inside the same shell — the app top bar with a back link, a "SCAN MONITOR ·
 * progress polled, not streamed" page label, and a single white card — so the
 * frame stays identical while only the card body changes.
 *
 * The small presentational atoms below (section labels, stats, footer buttons,
 * notice blocks) live here because they're used across several state views and
 * nowhere else; co-locating them keeps each view declarative.
 */
export function ScanShell({ children }: { children: React.ReactNode }) {
  return (
    <AppShell
      topBarLeading={<BackToProjectsLink />}
      topBarActions={
        <span className="text-[11px] tracking-[.02em] text-[#9A958B]">Discovery run</span>
      }
    >
      <div className="mx-auto max-w-[820px] px-[26px] pb-[72px] pt-[30px]">
        <div className="mb-[18px] flex items-center gap-[14px]">
          <span className="font-plex-mono text-[11px] font-medium tracking-[.12em] text-text-label">
            SCAN MONITOR
          </span>
          <div className="h-px flex-1 bg-border-divider" />
          <span className="font-plex-mono text-[11px] text-[#9A958B]">
            progress polled, not streamed
          </span>
        </div>

        <div className="overflow-hidden rounded-card-lg border border-border-divider bg-surface-input shadow-card">
          {children}
        </div>
      </div>
    </AppShell>
  );
}

/** An uppercase section label ("PIPELINE", "RESULTS", "ERRORS", "BEFORE ABORT"). */
export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[10px] font-medium uppercase tracking-[.11em] text-text-label">
      {children}
    </div>
  );
}

/**
 * A mono numeral over a caption — the small secondary readouts in the results
 * and before-abort clusters. `size` matches the handoff's 15px / 17px variants.
 */
export function Stat({
  value,
  caption,
  size = 15,
  align = "left",
}: {
  value: string;
  caption: string;
  size?: number;
  align?: "left" | "right";
}) {
  return (
    <div className={align === "right" ? "text-right" : ""}>
      <div className="font-plex-mono text-text-secondary" style={{ fontSize: size, lineHeight: 1 }}>
        {value}
      </div>
      <div className="mt-[3px] text-[10.5px] text-[#9A958B]">{caption}</div>
    </div>
  );
}

const primaryClasses =
  "inline-flex items-center gap-[7px] rounded-control border border-accent bg-accent px-[14px] py-[7px] font-plex-sans text-[12.5px] font-medium text-white no-underline hover:brightness-[1.08]";
const secondaryClasses =
  "inline-flex items-center gap-[6px] rounded-control border border-border-control bg-surface-input px-[13px] py-[7px] font-plex-sans text-[12px] text-text-primary no-underline hover:bg-[#F7F6F3]";

/** The card footer bar (sunken, top divider) that holds the state's actions. */
export function CardFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-[10px] border-t border-border-row bg-surface-sunken px-[22px] py-[14px]">
      {children}
    </div>
  );
}

export function PrimaryLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link to={to} className={primaryClasses}>
      {children}
    </Link>
  );
}

export function PrimaryButton({
  onClick,
  disabled,
  title,
  children,
}: {
  onClick?: () => void;
  disabled?: boolean;
  title?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={
        disabled
          ? "inline-flex cursor-default items-center gap-[7px] rounded-control border border-text-muted bg-text-muted px-[14px] py-[7px] font-plex-sans text-[12.5px] font-medium text-white opacity-[.85]"
          : primaryClasses
      }
    >
      {children}
    </button>
  );
}

export function SecondaryLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link to={to} className={secondaryClasses}>
      {children}
    </Link>
  );
}

export function SecondaryButton({
  onClick,
  children,
}: {
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button type="button" onClick={onClick} className={secondaryClasses}>
      {children}
    </button>
  );
}

/**
 * A left-ruled notice block. `tone` picks the amber (caveat) or red (failure)
 * palette from the handoff. Deliberately static — DESIGN.md forbids animating
 * error/caveat states.
 */
export function NoticeBlock({
  tone,
  children,
}: {
  tone: "amber" | "red";
  children: React.ReactNode;
}) {
  const palette =
    tone === "amber"
      ? { bg: "#FBF6EC", border: "#EADFC6", rule: "#C79A4A" }
      : { bg: "#F8ECE9", border: "#E6C9C3", rule: "#9A3B2E" };
  return (
    <div
      className="flex items-start gap-[11px] rounded-notice px-[14px] py-[12px]"
      style={{
        background: palette.bg,
        border: `1px solid ${palette.border}`,
        borderLeft: `3px solid ${palette.rule}`,
      }}
    >
      {children}
    </div>
  );
}

/** The arrow glyph shared by primary "continue" actions. */
export function ArrowRightIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}

/** The retry/refresh glyph shared by "Retry scan" / "Re-run" actions. */
export function RetryIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12a9 9 0 11-3-6.7" />
      <path d="M21 4v5h-5" />
    </svg>
  );
}
