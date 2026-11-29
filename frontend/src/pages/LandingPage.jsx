import { Link } from "react-router-dom";
import {
  BookmarkIcon,
  BookOpenIcon,
  ChaiLogoIcon,
  SparklesIcon,
  UserIcon,
} from "../components/Icons";
import { useAuth } from "../hooks/useAuth";

const FEATURES = [
  {
    step: "01",
    title: "Share your reading mood",
    description:
      "Add books you already love, tap a few mood genres, pick a reading pace, and add optional notes about tropes or settings.",
    icon: SparklesIcon,
    tone: "bg-[var(--accent-chai-soft)] text-[var(--accent-chai)]",
  },
  {
    step: "02",
    title: "Receive 5 tailored picks",
    description:
      "Our Gemini-powered matchmaker suggests five thoughtful books with descriptions, genre tags, and why each one fits your taste.",
    icon: BookOpenIcon,
    tone: "bg-[var(--accent-cardamom-soft)] text-[var(--accent-cardamom)]",
  },
  {
    step: "03",
    title: "Curate your personal shelf",
    description:
      "Create a free account to save recommendations, organize Want to Read, Reading, and Completed shelves, and track progress.",
    icon: BookmarkIcon,
    tone: "bg-[var(--accent-chai-soft)] text-[var(--accent-chai)]",
  },
];

export function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* Hero */}
      <section className="chai-card rounded-3xl p-6 sm:p-10 lg:p-12 overflow-hidden">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-[var(--accent-chai-soft)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-chai)]">
              <ChaiLogoIcon className="w-4 h-4" />
              Welcome to ChaiAndChapters
            </span>

            <h1 className="font-serif-display text-3xl sm:text-5xl font-bold text-[var(--text-primary)] leading-[1.12]">
              Where every warm cup of chai meets a story worth keeping.
            </h1>

            <p className="max-w-xl text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
              ChaiAndChapters is your cozy book discovery companion. Tell us the
              stories you love, get personalized AI book recommendations, and
              keep your reading list organized in one calm space.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/discover"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-chai)] px-5 py-3 text-sm font-semibold text-[var(--accent-chai-contrast)] shadow-sm hover:bg-[var(--accent-chai-hover)] transition-colors"
              >
                <SparklesIcon className="w-4 h-4" />
                <span>Explore Book Recommendations</span>
              </Link>

              {isAuthenticated ? (
                <Link
                  to="/profile"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-cardamom)] px-5 py-3 text-sm font-semibold text-[var(--accent-cardamom-contrast)] hover:bg-[var(--accent-cardamom-hover)] transition-colors"
                >
                  <UserIcon className="w-4 h-4" />
                  <span>
                    {user?.name
                      ? `${user.name.split(" ")[0]}'s Reading Room`
                      : "My Reading Room"}
                  </span>
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="inline-flex items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-chai)] hover:text-[var(--accent-chai)] transition-colors"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/register"
                    className="inline-flex items-center justify-center rounded-xl bg-[var(--accent-cardamom)] px-5 py-3 text-sm font-semibold text-[var(--accent-cardamom-contrast)] hover:bg-[var(--accent-cardamom-hover)] transition-colors"
                  >
                    Sign up free
                  </Link>
                </>
              )}
            </div>

            {!isAuthenticated && (
              <p className="text-xs text-[var(--text-muted)]">
                Browse recommendations anytime — sign up or log in to save books
                and track reading progress.
              </p>
            )}
          </div>

          {/* Cozy preview card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)]/75 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-chai)]">
                  Inside the Reading Room
                </span>
                <span className="rounded-full bg-[var(--success-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                  AI Curated
                </span>
              </div>

              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-4 space-y-2 shadow-[var(--shadow-sm)]">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="font-serif-display text-base font-bold text-[var(--text-primary)]">
                      Piranesi
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      by Susanna Clarke
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--accent-chai-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent-chai)]">
                    Reading · 65%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg-muted)]">
                  <div className="h-full w-[65%] rounded-full bg-[var(--accent-cardamom)]" />
                </div>
                <p className="text-xs text-[var(--text-muted)] pt-1">
                  &ldquo;Atmospheric, mysterious, and deeply comforting—perfect
                  for a quiet evening read.&rdquo;
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-2.5">
                  <p className="font-serif-display text-base font-bold text-[var(--text-primary)]">
                    5 Picks
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Per search
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-2.5">
                  <p className="font-serif-display text-base font-bold text-[var(--text-primary)]">
                    3 Shelves
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Track progress
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-2.5">
                  <p className="font-serif-display text-base font-bold text-[var(--text-primary)]">
                    Light/Dark
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Day or night
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About / How It Works */}
      <section aria-labelledby="how-it-works-heading" className="space-y-6">
        <div className="max-w-2xl">
          <h2
            id="how-it-works-heading"
            className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]"
          >
            How ChaiAndChapters works
          </h2>
          <p className="mt-1.5 text-sm sm:text-base text-[var(--text-secondary)]">
            Built to take the guesswork out of choosing your next book.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {FEATURES.map((item) => {
            const Icon = item.icon;
            return (
              <article
                key={item.step}
                className="chai-card rounded-2xl p-5 sm:p-6 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.tone}`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="font-serif-display text-sm font-bold text-[var(--text-muted)]">
                    {item.step}
                  </span>
                </div>
                <h3 className="font-serif-display text-xl font-bold text-[var(--text-primary)]">
                  {item.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {item.description}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="rounded-3xl border border-[var(--border)] bg-[var(--bg-surface)] px-6 py-8 sm:px-10 text-center shadow-[var(--shadow-sm)]">
        <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Ready to find your next favorite book?
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm sm:text-base text-[var(--text-secondary)]">
          Jump straight into the book recommender, or sign in to keep your
          personal reading shelves synced across visits.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/discover"
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-chai)] px-6 py-3 text-sm font-semibold text-[var(--accent-chai-contrast)] hover:bg-[var(--accent-chai-hover)] transition-colors"
          >
            <BookOpenIcon className="w-4 h-4" />
            <span>Go to Book Recommender</span>
          </Link>
          {!isAuthenticated && (
            <>
              <Link
                to="/login"
                className="inline-flex items-center rounded-xl border border-[var(--border-strong)] px-5 py-3 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-chai)] hover:text-[var(--accent-chai)] transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center rounded-xl bg-[var(--accent-cardamom)] px-5 py-3 text-sm font-semibold text-[var(--accent-cardamom-contrast)] hover:bg-[var(--accent-cardamom-hover)] transition-colors"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
