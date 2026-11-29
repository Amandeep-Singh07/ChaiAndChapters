import { GENRE_OPTIONS } from "../utils/recommendations";
import { CheckIcon } from "./Icons";

export function GenreChips({ selectedGenres, onToggle, disabled = false }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-semibold text-[var(--text-primary)] mb-2">
        Preferred genres
      </legend>
      <div className="flex flex-wrap gap-2">
        {GENRE_OPTIONS.map((genre) => {
          const isSelected = selectedGenres.includes(genre.value);
          return (
            <button
              key={genre.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggle(genre.value)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                isSelected
                  ? "border-[var(--accent-cardamom)] bg-[var(--accent-cardamom)] text-[var(--accent-cardamom-contrast)] shadow-xs"
                  : "border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-cardamom)] hover:text-[var(--text-primary)]"
              }`}
            >
              {isSelected && <CheckIcon className="w-3.5 h-3.5" />}
              <span>{genre.label}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
