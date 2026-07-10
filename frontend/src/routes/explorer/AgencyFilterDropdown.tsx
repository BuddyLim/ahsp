import { useEffect, useMemo, useRef, useState } from "react";
import { AgencyBadge } from "../../components/ui/AgencyBadge";
import { useAgencyResolver } from "../../lib/AgencyContext";

// "All" is not a real agency, so it gets its own label/code rather than going
// through codeForAgency. Kept local — no other screen has an "all agencies"
// concept.
const ALL = "All";
const ALL_LABEL = "All agencies";

// Each option carries the canonical `value` sent to the filter alongside the
// display `label` and badge `code`. Agency options filter by the canonical full
// `name` (so they match live backend data); the sentinel ALL clears the filter.
type AgencyOption = { value: string; label: string; code: string };

type AgencyFilterDropdownProps = {
  /** Selected canonical agency name, or "All". */
  value: string;
  onChange: (agency: string) => void;
};

/**
 * A custom select for the agency filter: a badge + name trigger opening a
 * scrollable menu with a blue check on the active row. Built by hand (not a
 * native `<select>`) because each option pairs an AgencyBadge with the name.
 * Closes on outside mousedown.
 */
export function AgencyFilterDropdown({ value, onChange }: AgencyFilterDropdownProps) {
  const { agencies, codeForAgency } = useAgencyResolver();
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  // Options come from the live agency list (seed fallback), so the filter tracks
  // the canonical set the backend actually returns.
  const options = useMemo<AgencyOption[]>(
    () => [
      { value: ALL, label: ALL_LABEL, code: "ALL" },
      ...agencies.map(({ name }) => ({ value: name, label: name, code: codeForAgency(name) })),
    ],
    [agencies, codeForAgency],
  );

  useEffect(() => {
    if (!isOpen) return;
    function handleOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isOpen]);

  const triggerCode = value === ALL ? "ALL" : codeForAgency(value);
  const triggerLabel = value === ALL ? ALL_LABEL : value;

  function select(agency: string) {
    onChange(agency);
    setIsOpen(false);
  }

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center gap-2 rounded-control border border-border-control bg-surface-input font-plex-sans text-[12.5px] text-text-primary"
        style={{ padding: "5px 9px 5px 8px", minWidth: 172 }}
      >
        <AgencyBadge code={triggerCode} />
        <span className="flex-1 overflow-hidden text-ellipsis whitespace-nowrap text-left">
          {triggerLabel}
        </span>
        <svg
          className="flex-none"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#9A958B"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {isOpen && (
        <div
          className="absolute left-0 z-30 overflow-y-auto rounded-card border border-border-control bg-surface-input shadow-dropdown"
          style={{ top: "calc(100% + 5px)", width: 230, maxHeight: 320, padding: 4 }}
        >
          {options.map((option) => {
            const isActive = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => select(option.value)}
                className={`flex w-full items-center gap-[9px] rounded-seg text-left font-plex-sans text-[12.5px] text-text-primary hover:bg-[#F7F6F3] ${
                  isActive ? "bg-[#F2F1EC]" : "bg-transparent"
                }`}
                style={{ padding: "6px 8px" }}
              >
                <AgencyBadge code={option.code} />
                <span className="flex-1">{option.label}</span>
                {isActive && (
                  <svg
                    className="flex-none"
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="var(--ahsp-accent)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12.5l4.5 4.5L19 6.5" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
