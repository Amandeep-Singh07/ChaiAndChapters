import { Link, useLocation } from "react-router-dom";
import { BookmarkIcon, CheckIcon } from "./Icons";

export function RecommendationCard({
  book,
  index,
  isAuthenticated,
  isSaved,
  isSaving,
  onSave,
}) {
  const location = useLocation();

  return (
    <article
      className="chai-card rounded-2xl p-5 sm:p-6 animate-fade-up transition-transform hover:-translate-y-0.5"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          {!book.isRawFallback && (
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-chai)] text-sm font-bold text-[var(--accent-chai-contrast)]"
            >
              {index + 1}
            </span>
          )}
          <div>
            <h3 className="font-serif-display text-xl font-bold text-[var(--text-primary)] leading-snug">
              {book.title}
            </h3>
            {book.author && (
              <p className="mt-0.5 text-sm font-medium text-[var(--text-secondary)]">
                by {book.author}
              </p>
            )}
          </div>
        </div>

        {!book.isRawFallback && (
          <div className="shrink-0">
            {isAuthenticated ? (
              <button
                type="button"
                disabled={isSaved || isSaving}
                onClick={() => onSave(book)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer disabled:cursor-default ${
                  isSaved
                    ? "bg-[var(--success-soft)] text-[var(--success)] border border-[var(--accent-cardamom)]/40"
                    : "bg-[var(--accent-cardamom)] text-[var(--accent-cardamom-contrast)] hover:bg-[var(--accent-cardamom-hover)] disabled:opacity-60"
                }`}
              >
                {isSaved ? (
                  <>
                    <CheckIcon className="w-3.5 h-3.5" />
                    <span>Saved to reading list</span>
                  </>
                ) : isSaving ? (
                  <span>Saving...</span>
                ) : (
                  <>
                    <BookmarkIcon className="w-3.5 h-3.5" />
                    <span>Save to reading list</span>
                  </>
                )}
              </button>
            ) : (
              <Link
                to="/login"
                state={{ from: location }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-chai)] hover:text-[var(--accent-chai)] transition-colors"
              >
                <BookmarkIcon className="w-3.5 h-3.5" />
                <span>Log in to save</span>
              </Link>
            )}
          </div>
        )}
      </div>

      {book.genres && book.genres.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {book.genres.map((genre) => (
            <span
              key={genre}
              className="rounded-full bg-[var(--bg-muted)] px-2.5 py-0.5 text-xs font-medium text-[var(--text-secondary)]"
            >
              {genre}
            </span>
          ))}
        </div>
      )}

      {book.description && (
        <p className="mt-3.5 whitespace-pre-line text-sm leading-relaxed text-[var(--text-primary)]">
          {book.description}
        </p>
      )}

      {book.why && (
        <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--accent-chai-soft)]/55 px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--accent-chai)]">
            Why you might enjoy it
          </p>
          <p className="mt-1 text-sm leading-relaxed text-[var(--text-primary)]">
            {book.why}
          </p>
        </div>
      )}
    </article>
  );
}
