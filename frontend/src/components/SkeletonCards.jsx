export function SkeletonCards({ count = 3 }) {
  return (
    <div className="space-y-4" aria-hidden="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="chai-card rounded-2xl p-5 sm:p-6 animate-shimmer"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 flex-1">
              <div className="h-8 w-8 rounded-full bg-[var(--bg-subtle)] shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-5 w-2/3 rounded-md bg-[var(--bg-subtle)]" />
                <div className="h-3.5 w-1/3 rounded-md bg-[var(--bg-muted)]" />
              </div>
            </div>
            <div className="h-8 w-28 rounded-xl bg-[var(--bg-muted)] shrink-0" />
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-3.5 w-full rounded bg-[var(--bg-muted)]" />
            <div className="h-3.5 w-5/6 rounded bg-[var(--bg-muted)]" />
          </div>
          <div className="mt-4 h-16 rounded-xl bg-[var(--bg-muted)]" />
        </div>
      ))}
    </div>
  );
}
