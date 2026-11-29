import { useEffect, useRef, useState } from "react";
import { TrashIcon } from "./Icons";

const STATUS_OPTIONS = [
  { value: "wishlist", label: "Want to Read" },
  { value: "reading", label: "Reading" },
  { value: "completed", label: "Completed" },
];

const STATUS_BADGE_MAP = {
  wishlist: {
    label: "Want to Read",
    classes: "bg-[var(--warning-soft)] text-[var(--warning)]",
  },
  reading: {
    label: "Reading",
    classes: "bg-[var(--accent-chai-soft)] text-[var(--accent-chai)]",
  },
  completed: {
    label: "Completed",
    classes: "bg-[var(--success-soft)] text-[var(--success)]",
  },
};

export function ReadingListCard({
  book,
  onStatusChange,
  onProgressChange,
  onDelete,
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [sliderValue, setSliderValue] = useState(book.progress ?? 0);
  const debounceRef = useRef(null);

  useEffect(() => {
    setSliderValue(book.progress ?? 0);
  }, [book.progress]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const badge = STATUS_BADGE_MAP[book.status] || STATUS_BADGE_MAP.wishlist;
  const addedDate = book.addedAt
    ? new Date(book.addedAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";

  const handleSliderInput = (event) => {
    const nextVal = Number(event.target.value);
    setSliderValue(nextVal);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      onProgressChange(book.id, nextVal);
    }, 300);
  };

  return (
    <article className="chai-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h4 className="font-serif-display text-lg font-bold text-[var(--text-primary)] break-words">
              {book.title}
            </h4>
            <p className="text-sm text-[var(--text-secondary)]">
              {book.author ? `by ${book.author}` : "Author not listed"}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${badge.classes}`}
          >
            {badge.label}
          </span>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <div className="flex items-center justify-between text-xs font-medium mb-1">
              <label
                htmlFor={`progress-${book.id}`}
                className="text-[var(--text-secondary)]"
              >
                Reading progress
              </label>
              <span className="font-semibold text-[var(--text-primary)]">
                {sliderValue}%
              </span>
            </div>
            <input
              id={`progress-${book.id}`}
              type="range"
              min="0"
              max="100"
              value={sliderValue}
              onChange={handleSliderInput}
              className="chai-slider w-full cursor-pointer"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]">
            <div className="flex items-center gap-2">
              <label
                htmlFor={`status-${book.id}`}
                className="text-xs font-medium text-[var(--text-muted)]"
              >
                Shelf:
              </label>
              <select
                id={`status-${book.id}`}
                value={book.status}
                onChange={(e) => onStatusChange(book.id, e.target.value)}
                className="rounded-lg border border-[var(--border)] bg-[var(--bg-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-chai)] focus:outline-none cursor-pointer"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              {addedDate && (
                <span className="text-xs text-[var(--text-muted)]">
                  Added {addedDate}
                </span>
              )}
              {!confirmingDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  aria-label={`Remove ${book.title} from reading list`}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] transition-colors cursor-pointer"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {confirmingDelete && (
        <div
          role="alertdialog"
          aria-label={`Confirm removing ${book.title}`}
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-3 py-2 text-xs"
        >
          <span className="font-medium text-[var(--danger)]">
            Remove from reading list?
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmingDelete(false)}
              className="rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1 font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onDelete(book.id)}
              className="rounded-lg bg-[var(--danger)] px-2.5 py-1 font-semibold text-white cursor-pointer"
            >
              Confirm
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
