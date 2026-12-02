import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { GoogleSignInButton } from "../components/GoogleSignInButton";
import { BookOpenIcon, ChaiLogoIcon } from "../components/Icons";
import { PasswordInput } from "../components/PasswordInput";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { isValidEmail } from "../utils/validation";

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fromLocation = location.state?.from;
  const redirectTarget = fromLocation?.pathname
    ? `${fromLocation.pathname}${fromLocation.search || ""}${fromLocation.hash || ""}`
    : "/discover";

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const sessionExpired = location.state?.reason === "session-expired";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setSubmitting(true);
    try {
      await login({ email, password });
      addToast("Welcome back to ChaiAndChapters!", { type: "success" });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(err?.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl py-4">
      <div className="grid overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-[var(--shadow-md)] md:grid-cols-5">
        <div className="flex flex-col justify-between bg-[var(--accent-chai)] p-7 text-[var(--accent-chai-contrast)] md:col-span-2">
          <div>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
              <ChaiLogoIcon className="w-6 h-6" />
            </div>
            <h1 className="font-serif-display mt-5 text-2xl font-bold">
              Welcome back
            </h1>
            <p className="mt-2 text-sm opacity-90 leading-relaxed">
              Sign in to access your saved reading shelves, track page progress,
              and discover your next favorite read.
            </p>
          </div>
          <div className="mt-8 flex items-center gap-2 text-xs opacity-85">
            <BookOpenIcon className="w-4 h-4 shrink-0" />
            <span>Your personal reading corner awaits</span>
          </div>
        </div>

        <div className="p-6 sm:p-8 md:col-span-3">
          <h2 className="font-serif-display text-2xl font-bold text-[var(--text-primary)]">
            Log in to your account
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Enter your email and password to continue.
          </p>

          {sessionExpired && !error && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] px-4 py-3 text-xs font-medium text-[var(--warning)]"
            >
              Please log in to continue.
            </div>
          )}

          {error && (
            <div
              role="alert"
              aria-live="polite"
              className="mt-4 rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-4 py-3 text-sm font-medium text-[var(--danger)]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Email address
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-chai)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Password
              </label>
              <PasswordInput
                id="login-password"
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[var(--accent-chai)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-chai-contrast)] hover:bg-[var(--accent-chai-hover)] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? "Signing in..." : "Log in"}
            </button>
          </form>

          <div className="relative my-5 flex items-center">
            <div className="flex-grow border-t border-[var(--border)]" />
            <span className="mx-3 text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              or
            </span>
            <div className="flex-grow border-t border-[var(--border)]" />
          </div>

          <GoogleSignInButton
            mode="signin"
            disabled={submitting}
            onSuccess={() => {
              addToast("Signed in with Google!", { type: "success" });
              navigate(redirectTarget, { replace: true });
            }}
            onError={(msg) => setError(msg)}
          />

          <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
            New to ChaiAndChapters?{" "}
            <Link
              to="/register"
              state={location.state}
              className="font-semibold text-[var(--accent-chai)] hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
