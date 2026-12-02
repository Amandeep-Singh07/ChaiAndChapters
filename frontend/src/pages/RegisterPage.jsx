import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { GoogleSignInButton } from "../components/GoogleSignInButton";
import { ChaiLogoIcon, SparklesIcon } from "../components/Icons";
import { PasswordInput } from "../components/PasswordInput";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { isValidEmail, validatePassword } from "../utils/validation";

export function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fromLocation = location.state?.from;
  const redirectTarget = fromLocation?.pathname
    ? `${fromLocation.pathname}${fromLocation.search || ""}${fromLocation.hash || ""}`
    : "/discover";

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register({ name, email, password });
      addToast("Account created! Welcome to ChaiAndChapters.", {
        type: "success",
      });
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setError(err?.message || "Could not create account. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl py-4">
      <div className="grid overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-[var(--shadow-md)] md:grid-cols-5">
        <div className="flex flex-col justify-between bg-[var(--accent-cardamom)] p-7 text-[var(--accent-cardamom-contrast)] md:col-span-2">
          <div>
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
              <ChaiLogoIcon className="w-6 h-6" />
            </div>
            <h1 className="font-serif-display mt-5 text-2xl font-bold">
              Join the reading table
            </h1>
            <p className="mt-2 text-sm opacity-90 leading-relaxed">
              Create your free account to save AI book recommendations, organize
              your reading shelves, and track progress.
            </p>
          </div>
          <div className="mt-8 flex items-center gap-2 text-xs opacity-85">
            <SparklesIcon className="w-4 h-4 shrink-0" />
            <span>Personalized picks &amp; private reading lists</span>
          </div>
        </div>

        <div className="p-6 sm:p-8 md:col-span-3">
          <h2 className="font-serif-display text-2xl font-bold text-[var(--text-primary)]">
            Create your account
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Start building your personal shelf in seconds.
          </p>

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
                htmlFor="register-name"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Name{" "}
                <span className="font-normal text-[var(--text-muted)]">
                  (optional)
                </span>
              </label>
              <input
                id="register-name"
                name="name"
                type="text"
                autoComplete="name"
                maxLength={150}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Maya Lin"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-chai)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="register-email"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Email address
              </label>
              <input
                id="register-email"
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
                htmlFor="register-password"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Password
              </label>
              <PasswordInput
                id="register-password"
                name="password"
                autoComplete="new-password"
                required
                minLength={8}
                ariaDescribedBy="register-password-help"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
              <p
                id="register-password-help"
                className="mt-1 text-xs text-[var(--text-muted)]"
              >
                Must be at least 8 characters long.
              </p>
            </div>

            <div>
              <label
                htmlFor="register-confirm-password"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Confirm password
              </label>
              <PasswordInput
                id="register-confirm-password"
                name="confirmPassword"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[var(--accent-cardamom)] px-5 py-2.5 text-sm font-semibold text-[var(--accent-cardamom-contrast)] hover:bg-[var(--accent-cardamom-hover)] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? "Creating account..." : "Create account"}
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
            mode="signup"
            disabled={submitting}
            onSuccess={() => {
              addToast("Welcome to ChaiAndChapters!", { type: "success" });
              navigate(redirectTarget, { replace: true });
            }}
            onError={(msg) => setError(msg)}
          />

          <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
            Already have an account?{" "}
            <Link
              to="/login"
              state={location.state}
              className="font-semibold text-[var(--accent-chai)] hover:underline"
            >
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
