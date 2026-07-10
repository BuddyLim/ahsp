import { Link } from "react-router-dom";

/**
 * The "record isn't here" state, shown when the detail query 404s. Reassures the
 * analyst that a miss is expected (records get merged during de-duplication or a
 * source can go dead) and routes them back to the list / search. The id is shown
 * in mono so a support conversation can reference the exact record that missed.
 */
export function ProjectNotFound({ projectId }: { projectId: number }) {
  return (
    <div className="mx-auto flex max-w-[560px] flex-col items-center px-[26px] py-[64px] text-center">
      <div className="mb-5 flex h-[60px] w-[60px] items-center justify-center rounded-tile-lg border border-border-divider bg-surface-raised">
        <svg
          width="26"
          height="26"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#A29D93"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 3H7a1 1 0 00-1 1v7" />
          <path d="M6 13v7a1 1 0 001 1h10a1 1 0 001-1V8z" />
          <path d="M14 3v5h5" />
          <path d="M6 11l3 1.5L6 14" />
        </svg>
      </div>

      <div className="mb-3 font-plex-mono text-[11px] tracking-[.03em] text-text-subtle">
        PROJECT #{projectId}
      </div>

      <h1 className="m-0 mb-4 font-plex-sans text-[23px] font-bold leading-[1.2] tracking-[-.015em] text-text-heading">
        This project record isn't here
      </h1>

      <p className="m-0 mb-3 text-[13.5px] leading-[1.6] text-text-muted">
        It may have been merged into another entry during de-duplication, or the source it was
        built from has since gone dead. Nothing you did caused this.
      </p>
      <p className="m-0 mb-6 text-[13.5px] leading-[1.6] text-text-muted">
        Head back to the full list, or search by name to find where the record landed.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center rounded-control border border-accent bg-accent px-[13px] py-[6px] font-plex-sans text-[12.5px] font-medium text-white no-underline hover:brightness-[1.08]"
        >
          Back to all projects
        </Link>
        <Link
          to="/"
          className="inline-flex items-center rounded-control border border-border-control bg-surface-input px-3 py-[5px] font-plex-sans text-[12.5px] text-text-primary no-underline hover:bg-[#F7F6F3]"
        >
          Search by name instead
        </Link>
      </div>
    </div>
  );
}
