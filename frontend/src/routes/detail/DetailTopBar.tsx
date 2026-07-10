import { Link } from "react-router-dom";

/**
 * The Detail view's top-bar pieces, split to match the handoff layout: a
 * "‹ All projects" back link sits by the wordmark (AppShell's `topBarLeading`),
 * while Share / Add-to-watchlist sit on the right (`topBarActions`).
 *
 * Share and Add-to-watchlist are placeholders: the read-only backend exposes no
 * endpoint for either, so they are rendered disabled with an explanatory title
 * rather than wired to an invented API call.
 */
export function BackToProjectsLink() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-[6px] text-[12px] text-text-subtle no-underline hover:text-text-secondary"
    >
      <svg
        width="13"
        height="13"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M15 6l-6 6 6 6" />
      </svg>
      <span>All projects</span>
    </Link>
  );
}

function PlaceholderButton({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled
      title={title}
      className="inline-flex cursor-default items-center gap-[6px] rounded-control border border-border-control bg-surface-input px-[11px] py-[5px] font-plex-sans text-[12px] text-text-primary opacity-60"
    >
      {children}
      <span>{label}</span>
    </button>
  );
}

export function DetailTopBarActions() {
  return (
    <div className="flex items-center gap-2">
      <PlaceholderButton label="Share" title="Sharing isn't available in this build">
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#9A958B"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7" />
          <path d="M12 3v13" />
          <path d="M8 8l4-4 4 4" />
        </svg>
      </PlaceholderButton>
      <PlaceholderButton
        label="Add to watchlist"
        title="Watchlists aren't available in this build"
      >
        <svg
          width="13"
          height="13"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#9A958B"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12h14" />
          <path d="M12 5v14" />
        </svg>
      </PlaceholderButton>
    </div>
  );
}
