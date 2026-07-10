/**
 * A labelled segmented control (STATUS, SORT). The active segment takes the
 * themeable accent fill; the rest are quiet. `boxed` toggles the enclosing
 * pill — STATUS sits in a bordered container, SORT is bare (per the handoff).
 */
type Option<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  boxed?: boolean;
};

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  boxed = false,
}: SegmentedControlProps<T>) {
  return (
    <div
      className={
        boxed
          ? "flex items-center gap-[2px] rounded-notice border border-border-subtle bg-[#EFEDE7] p-[2px]"
          : "flex items-center gap-[2px]"
      }
    >
      <span
        className="text-[9.5px] font-medium tracking-[.09em] text-text-label"
        style={{ padding: boxed ? "0 8px 0 6px" : "0 2px 0 0" }}
      >
        {label}
      </span>
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className={`rounded-seg border font-plex-sans text-[11.5px] font-medium tracking-[.01em] capitalize transition-all duration-[120ms] ${
              isActive
                ? "border-accent bg-accent text-white"
                : "border-transparent bg-transparent text-text-muted"
            }`}
            style={{ padding: "4px 10px" }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
