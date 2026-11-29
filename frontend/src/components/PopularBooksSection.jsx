import { Link, useLocation } from "react-router-dom";
import { BookmarkIcon, BookOpenIcon, CheckIcon, PlusIcon } from "./Icons";

export function PopularBooksSection({
  books,
  loading,
  isAuthenticated,
  savedKeys,
  savingKey,
  onSaveBook,
  onUseAsInspiration,
}) {
  const location = useLocation();

  if (loading) {
    return (
      <div className="chai-card rounded-2xl p-6 animate-shimmer">
        <div className="h-6 w-48 rounded bg-[var(--bg-subtle)] mb-4" />
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="h-36 rounded-xl bg-[var(--bg-muted)]" />
          <div className="h-36 rounded-xl bg-[var(--bg-muted)]" />
        </div>
      </div>
    );
  }

  if (!books || books.length === 0) return null;

  return (
    <section
      aria-labelledby="popular-books-heading"
      className="chai-card rounded-2xl p-5 sm:p-6"
    >
      <div className="flex items-center gap-2.5 mb-1">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-cardamom-soft)] text-[var(--accent-cardamom)]">
          <BookOpenIcon className="w-4 h-4" />
        </span>
        <h2
          id="popular-books-heading"
          className="font-serif-display text-xl font-bold text-[var(--text-primary)]"
        >
          Popular on the Shelf
        </h2>
      </div>
      <p className="text-sm text-[var(--text-secondary)] mb-5">
        Not sure where to start? Explore reader favorites or add one to your
        tastes to spark tailored picks.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        {books.map((book) => {
          const bookKey = `${book.title.toLowerCase()}::${(book.author || "").toLowerCase()}`;
          const isSaved = savedKeys.has(bookKey);
          const isSaving = savingKey === bookKey;

          return (
            <article
              key={bookKey}
              className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--bg-muted)]/60 p-4"
            >
              <div>
                <h3 className="font-serif-display text-lg font-bold text-[var(--text-primary)]">
                  {book.title}
                </h3>
                <p className="text-xs font-medium text-[var(--text-secondary)]">
                  by {book.author}
                </p>

                {book.genres && book.genres.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {book.genres.map((genre) => (
                      <span
                        key={genre}
                        className="rounded-full bg-[var(--bg-surface)] border border-[var(--border)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
                      >
                        {genre}
                      </span>
                    ))}
                  </div>
                )}

                <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {book.description}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => onUseAsInspiration(book.title)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-chai)] hover:text-[var(--accent-chai)] transition-colors cursor-pointer"
                >
                  <PlusIcon className="w-3.5 h-3.5" />
                  Use as inspiration
                </button>

                {isAuthenticated ? (
                  <button
                    type="button"
                    disabled={isSaved || isSaving}
                    onClick={() => onSaveBook(book)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-default ${
                      isSaved
                        ? "bg-[var(--success-soft)] text-[var(--success)]"
                        : "bg-[var(--accent-cardamom)] text-[var(--accent-cardamom-contrast)] hover:bg-[var(--accent-cardamom-hover)]"
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <CheckIcon className="w-3.5 h-3.5" />
                        Saved
                      </>
                    ) : isSaving ? (
                      "Saving..."
                    ) : (
                      <>
                        <BookmarkIcon className="w-3.5 h-3.5" />
                        Save
                      </>
                    )}
                  </button>
                ) : (
                  <Link
                    to="/login"
                    state={{ from: location }}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--accent-cardamom)] hover:underline"
                  >
                    Log in to save
                  </Link>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
