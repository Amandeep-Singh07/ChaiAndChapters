import { Link } from "react-router-dom";
import { ChaiLogoIcon } from "../components/Icons";

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <div className="chai-card rounded-3xl p-8 sm:p-10">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-chai-soft)] text-[var(--accent-chai)]">
          <ChaiLogoIcon className="w-7 h-7" />
        </span>
        <p className="mt-4 text-xs font-bold uppercase tracking-widest text-[var(--accent-chai)]">
          Page 404
        </p>
        <h1 className="font-serif-display mt-2 text-3xl font-bold text-[var(--text-primary)]">
          This chapter is missing
        </h1>
        <p className="mt-2.5 text-sm text-[var(--text-secondary)]">
          We looked through the shelves, but that page does not exist. Let&apos;s
          bring you back to the reading table.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-xl bg-[var(--accent-chai)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-chai-contrast)] hover:bg-[var(--accent-chai-hover)] transition-colors"
          >
            Back to Home
          </Link>
          <Link
            to="/discover"
            className="inline-flex items-center justify-center rounded-xl border border-[var(--border-strong)] px-5 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-chai)] transition-colors"
          >
            Book Recommender
          </Link>
        </div>
      </div>
    </div>
  );
}
