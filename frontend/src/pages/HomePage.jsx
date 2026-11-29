import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addReadingListBook,
  fetchRecommendations,
  getPopularBooks,
  getReadingList,
} from "../api/books";
import { GenreChips } from "../components/GenreChips";
import {
  ClockIcon,
  RefreshIcon,
  SparklesIcon,
  TrashIcon,
} from "../components/Icons";
import { PopularBooksSection } from "../components/PopularBooksSection";
import { RecommendationCard } from "../components/RecommendationCard";
import { SegmentedControl } from "../components/SegmentedControl";
import { SkeletonCards } from "../components/SkeletonCards";
import { TagInput } from "../components/TagInput";
import { useAuth } from "../hooks/useAuth";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { useToast } from "../hooks/useToast";
import {
  buildRecommendationPrompt,
  GENRE_OPTIONS,
  MAX_NOTES_LENGTH,
  parseRecommendations,
} from "../utils/recommendations";

const GENRE_LABEL_BY_VALUE = new Map(
  GENRE_OPTIONS.map((g) => [g.value, g.label])
);

function normalizeBookKey(title, author = "") {
  return `${String(title || "").trim().toLowerCase()}::${String(author || "").trim().toLowerCase()}`;
}

function normalizeRecentQuery(entry) {
  if (!entry || typeof entry !== "object") return null;
  const books = Array.isArray(entry.favoriteBooks)
    ? entry.favoriteBooks
    : typeof entry.favoriteBooks === "string"
    ? entry.favoriteBooks
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const genres = Array.isArray(entry.genres)
    ? entry.genres
    : typeof entry.genres === "string"
    ? entry.genres
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  return {
    id: entry.id || entry.timestamp || String(Math.random()),
    favoriteBooks: books,
    genres,
    readingLevel: entry.readingLevel || "any",
    notes: entry.notes || entry.additionalPreferences || "",
    timestamp: entry.timestamp || new Date().toISOString(),
  };
}

export function HomePage() {
  const { isAuthenticated } = useAuth();
  const { addToast } = useToast();

  const [favoriteBooks, setFavoriteBooks] = useState([]);
  const [selectedGenres, setSelectedGenres] = useState([]);
  const [readingLevel, setReadingLevel] = useState("any");
  const [notes, setNotes] = useState("");

  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [wakingServer, setWakingServer] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const [popularBooks, setPopularBooks] = useState([]);
  const [loadingPopular, setLoadingPopular] = useState(true);

  const [savedKeys, setSavedKeys] = useState(() => new Set());
  const [savingKey, setSavingKey] = useState("");

  const [rawRecentQueries, setRawRecentQueries] = useLocalStorage(
    "recentQueries",
    []
  );
  const recentQueries = useMemo(
    () =>
      (Array.isArray(rawRecentQueries) ? rawRecentQueries : [])
        .map(normalizeRecentQuery)
        .filter(Boolean)
        .slice(0, 5),
    [rawRecentQueries]
  );

  const formRef = useRef(null);
  const lastSearchPayloadRef = useRef(null);
  const abortControllerRef = useRef(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getPopularBooks();
        if (active && Array.isArray(data)) {
          setPopularBooks(data);
        }
      } catch {
        // Popular books are non-critical; fail silently
      } finally {
        if (active) setLoadingPopular(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setSavedKeys(new Set());
      return;
    }
    let active = true;
    (async () => {
      try {
        const data = await getReadingList();
        if (active && Array.isArray(data?.books)) {
          setSavedKeys(
            new Set(
              data.books.map((b) => normalizeBookKey(b.title, b.author))
            )
          );
        }
      } catch {
        // Ignore silent reading list sync errors
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const toggleGenre = (genreValue) => {
    setSelectedGenres((prev) =>
      prev.includes(genreValue)
        ? prev.filter((g) => g !== genreValue)
        : [...prev, genreValue]
    );
  };

  const runSearch = useCallback(
    async (payload, { saveToHistory = true } = {}) => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const controller = new AbortController();
      abortControllerRef.current = controller;

      lastSearchPayloadRef.current = payload;
      setHasSearched(true);
      setLoading(true);
      setWakingServer(false);
      setError("");

      if (saveToHistory) {
        const entry = {
          id: `${Date.now()}`,
          favoriteBooks: payload.favoriteBooks,
          genres: payload.genres,
          readingLevel: payload.readingLevel,
          notes: payload.notes,
          timestamp: new Date().toISOString(),
        };
        setRawRecentQueries((prev) => {
          const list = Array.isArray(prev) ? prev : [];
          return [entry, ...list].slice(0, 5);
        });
      }

      const wakeTimer = setTimeout(() => {
        setWakingServer(true);
      }, 5000);

      try {
        const prompt = buildRecommendationPrompt(payload);
        const data = await fetchRecommendations(prompt, {
          signal: controller.signal,
          timeoutMs: 75000,
        });

        const parsed = parseRecommendations(data?.response || "");
        if (parsed.length === 0) {
          setRecommendations([]);
          setError(
            "We received an empty response. Please try adjusting your preferences or retrying."
          );
        } else {
          setRecommendations(parsed);
        }
      } catch (err) {
        if (err?.isAborted) return;
        setRecommendations([]);
        setError(
          err?.message ||
            "Could not fetch recommendations right now. Please try again."
        );
      } finally {
        clearTimeout(wakeTimer);
        if (abortControllerRef.current === controller) {
          setLoading(false);
          setWakingServer(false);
        }
      }
    },
    [setRawRecentQueries]
  );

  const handleSubmit = (event) => {
    event.preventDefault();
    runSearch({
      favoriteBooks,
      genres: selectedGenres,
      readingLevel,
      notes,
    });
  };

  const handleRetry = () => {
    if (lastSearchPayloadRef.current) {
      runSearch(lastSearchPayloadRef.current, { saveToHistory: false });
    }
  };

  const handleReuseQuery = (query) => {
    setFavoriteBooks(query.favoriteBooks || []);
    setSelectedGenres(query.genres || []);
    setReadingLevel(query.readingLevel || "any");
    setNotes(query.notes || "");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleClearRecent = () => {
    setRawRecentQueries([]);
    addToast("Recent searches cleared.", { type: "info" });
  };

  const handleUseAsInspiration = (title) => {
    setFavoriteBooks((prev) => {
      if (prev.some((b) => b.toLowerCase() === title.toLowerCase())) {
        return prev;
      }
      if (prev.length >= 8) {
        addToast("Favorite books list is full (max 8).", { type: "info" });
        return prev;
      }
      return [...prev, title];
    });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSaveBook = async (book) => {
    const key = normalizeBookKey(book.title, book.author);
    if (savedKeys.has(key)) {
      addToast(`"${book.title}" is already in your reading list.`, {
        type: "info",
      });
      return;
    }

    setSavingKey(key);
    try {
      await addReadingListBook({
        title: book.title,
        author: book.author || "",
        status: "wishlist",
        progress: 0,
      });
      setSavedKeys((prev) => {
        const next = new Set(prev);
        next.add(key);
        return next;
      });
      addToast(`Saved "${book.title}" to your reading list!`, {
        type: "success",
      });
    } catch (err) {
      addToast(err?.message || "Could not save book right now.", {
        type: "error",
      });
    } finally {
      setSavingKey("");
    }
  };

  const showRecommendationsSection =
    hasSearched || loading || Boolean(error) || recommendations.length > 0;

  return (
    <div className="space-y-8">
      {/* Hero banner */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--bg-surface)] px-5 py-7 sm:px-8 sm:py-9 shadow-[var(--shadow-sm)]">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-chai-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-chai)]">
            <SparklesIcon className="w-3.5 h-3.5" />
            AI-Curated Book Matchmaker
          </span>
          <h1 className="font-serif-display mt-3 text-3xl sm:text-4xl font-bold text-[var(--text-primary)] leading-tight">
            Pour a warm cup of chai, find your next favorite chapter.
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Share a few books you loved, pick your mood genres, and let Gemini
            curate five thoughtful reads tailored to you.
          </p>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left column: Preferences + Recent Queries */}
        <div className="space-y-6 lg:col-span-5">
          <section
            ref={formRef}
            aria-labelledby="preferences-heading"
            className="chai-card rounded-2xl p-5 sm:p-6"
          >
            <h2
              id="preferences-heading"
              className="font-serif-display text-xl font-bold text-[var(--text-primary)] mb-5"
            >
              Tell us what you like
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              <TagInput
                tags={favoriteBooks}
                onChange={setFavoriteBooks}
                disabled={loading}
              />

              <GenreChips
                selectedGenres={selectedGenres}
                onToggle={toggleGenre}
                disabled={loading}
              />

              <SegmentedControl
                value={readingLevel}
                onChange={setReadingLevel}
                disabled={loading}
              />

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="additional-notes"
                    className="text-sm font-semibold text-[var(--text-primary)]"
                  >
                    Additional notes{" "}
                    <span className="font-normal text-[var(--text-muted)]">
                      (optional)
                    </span>
                  </label>
                  <span
                    className={`text-xs ${
                      notes.length >= MAX_NOTES_LENGTH
                        ? "font-semibold text-[var(--warning)]"
                        : "text-[var(--text-muted)]"
                    }`}
                  >
                    {notes.length}/{MAX_NOTES_LENGTH}
                  </span>
                </div>
                <textarea
                  id="additional-notes"
                  rows={3}
                  maxLength={MAX_NOTES_LENGTH}
                  disabled={loading}
                  value={notes}
                  onChange={(e) =>
                    setNotes(e.target.value.slice(0, MAX_NOTES_LENGTH))
                  }
                  placeholder="e.g., Cozy mystery set in a coastal town, strong friendships, atmospheric prose..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-chai)] focus:outline-none disabled:opacity-60 resize-y"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-chai)] px-5 py-3 text-sm font-semibold text-[var(--accent-chai-contrast)] shadow-sm hover:bg-[var(--accent-chai-hover)] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                <SparklesIcon className="w-4 h-4" />
                <span>
                  {loading ? "Brewing recommendations..." : "Get Recommendations"}
                </span>
              </button>

              <p className="text-center text-xs text-[var(--text-muted)]">
                Powered by Gemini AI — suggestions are AI-generated.
              </p>
            </form>
          </section>

          {/* Recent Queries — hidden until there is content */}
          {recentQueries.length > 0 && (
            <section
              aria-labelledby="recent-queries-heading"
              className="chai-card rounded-2xl p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <ClockIcon className="w-4 h-4 text-[var(--accent-chai)]" />
                  <h2
                    id="recent-queries-heading"
                    className="font-serif-display text-lg font-bold text-[var(--text-primary)]"
                  >
                    Recent Queries
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleClearRecent}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)] transition-colors cursor-pointer"
                >
                  <TrashIcon className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>

              <ul className="space-y-2.5">
                {recentQueries.map((query) => {
                  const genreLabels = query.genres
                    .map((g) => GENRE_LABEL_BY_VALUE.get(g) || g)
                    .join(", ");
                  const summaryParts = [];
                  if (query.favoriteBooks.length > 0) {
                    summaryParts.push(
                      `Books: ${query.favoriteBooks.slice(0, 2).join(", ")}${
                        query.favoriteBooks.length > 2 ? "…" : ""
                      }`
                    );
                  }
                  if (genreLabels) {
                    summaryParts.push(`Genres: ${genreLabels}`);
                  }
                  summaryParts.push(`Level: ${query.readingLevel}`);

                  return (
                    <li key={query.id}>
                      <button
                        type="button"
                        onClick={() => handleReuseQuery(query)}
                        className="w-full text-left rounded-xl border border-[var(--border)] bg-[var(--bg-muted)]/60 px-3.5 py-2.5 hover:border-[var(--accent-chai)] hover:bg-[var(--accent-chai-soft)]/50 transition-colors cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-[var(--text-primary)] line-clamp-2">
                          {summaryParts.join(" · ")}
                        </p>
                        <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                          Click to load preferences
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {/* Right column: Popular books before first search, or Recommendations */}
        <div className="space-y-6 lg:col-span-7">
          {!showRecommendationsSection && (
            <PopularBooksSection
              books={popularBooks}
              loading={loadingPopular}
              isAuthenticated={isAuthenticated}
              savedKeys={savedKeys}
              savingKey={savingKey}
              onSaveBook={handleSaveBook}
              onUseAsInspiration={handleUseAsInspiration}
            />
          )}

          {showRecommendationsSection && (
            <section aria-labelledby="recommendations-heading" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2
                    id="recommendations-heading"
                    className="font-serif-display text-2xl font-bold text-[var(--text-primary)]"
                  >
                    Your Recommendations
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    AI-generated book suggestions based on your tastes
                  </p>
                </div>
                {recommendations.length > 0 && !loading && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-chai)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <RefreshIcon className="w-3.5 h-3.5" />
                    Refresh picks
                  </button>
                )}
              </div>

              {loading && (
                <div aria-live="polite" className="space-y-4">
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--accent-chai-soft)]/60 px-4 py-3 text-sm font-medium text-[var(--accent-chai)]">
                    <p>Steeping personalized recommendations for you...</p>
                    {wakingServer && (
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        Waking up the server, this can take up to a minute...
                      </p>
                    )}
                  </div>
                  <SkeletonCards count={3} />
                </div>
              )}

              {!loading && error && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="chai-card rounded-2xl border-[var(--danger)]/40 bg-[var(--danger-soft)] p-6 text-center"
                >
                  <p className="text-sm font-semibold text-[var(--danger)]">
                    {error}
                  </p>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-chai)] px-4 py-2 text-xs font-semibold text-[var(--accent-chai-contrast)] hover:bg-[var(--accent-chai-hover)] transition-colors cursor-pointer"
                  >
                    <RefreshIcon className="w-3.5 h-3.5" />
                    Try again
                  </button>
                </div>
              )}

              {!loading && !error && recommendations.length > 0 && (
                <div className="space-y-4">
                  {recommendations.map((book, idx) => {
                    const key = normalizeBookKey(book.title, book.author);
                    return (
                      <RecommendationCard
                        key={`${key}-${idx}`}
                        book={book}
                        index={idx}
                        isAuthenticated={isAuthenticated}
                        isSaved={savedKeys.has(key)}
                        isSaving={savingKey === key}
                        onSave={handleSaveBook}
                      />
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
