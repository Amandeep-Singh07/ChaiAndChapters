import { READING_LEVELS } from "../utils/recommendations";

export function SegmentedControl({ value, onChange, disabled = false }) {
  return (
    <div>
      <span
        id="reading-level-label"
        className="block text-sm font-semibold text-[var(--text-primary)] mb-2"
      >
        Reading level
      </span>
      <div
        role="radiogroup"
        aria-labelledby="reading-level-label"
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-muted)] p-1"
      >
        {READING_LEVELS.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => onChange(option.value)}
              className={`rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                selected
                  ? "bg-[var(--bg-surface)] text-[var(--accent-chai)] shadow-sm border border-[var(--border)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
