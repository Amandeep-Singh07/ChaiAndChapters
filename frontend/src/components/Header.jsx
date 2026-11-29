import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";
import { useToast } from "../hooks/useToast";
import {
  ChaiLogoIcon,
  CloseIcon,
  MenuIcon,
  MoonIcon,
  SunIcon,
  UserIcon,
} from "./Icons";

export function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    addToast("Signed out. Come back with a fresh cup soon!", { type: "info" });
    navigate("/");
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? "bg-[var(--accent-chai-soft)] text-[var(--accent-chai)] font-semibold"
        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg-surface)]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-[var(--text-primary)] no-underline group"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-chai-soft)] text-[var(--accent-chai)] transition-transform group-hover:scale-105">
            <ChaiLogoIcon className="w-6 h-6" />
          </span>
          <div>
            <span className="font-serif-display block text-lg font-bold leading-tight text-[var(--text-primary)]">
              ChaiAndChapters
            </span>
            <span className="hidden sm:block text-xs text-[var(--text-muted)]">
              Warm brews &amp; thoughtful reads
            </span>
          </div>
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-2"
        >
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/discover" className={navLinkClass}>
            Recommender
          </NavLink>

          {isAuthenticated ? (
            <>
              <NavLink to="/profile" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <UserIcon className="w-4 h-4" />
                  {user?.name ? user.name.split(" ")[0] : "Profile"}
                </span>
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="ml-1 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] hover:border-[var(--danger)] hover:text-[var(--danger)] transition-colors cursor-pointer"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navLinkClass}>
                Log in
              </NavLink>
              <Link
                to="/register"
                className="ml-1 rounded-lg bg-[var(--accent-chai)] px-3.5 py-1.5 text-sm font-semibold text-[var(--accent-chai-contrast)] hover:bg-[var(--accent-chai-hover)] transition-colors"
              >
                Create account
              </Link>
            </>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="ml-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {theme === "dark" ? (
              <>
                <SunIcon className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                <span>Light</span>
              </>
            ) : (
              <>
                <MoonIcon className="w-3.5 h-3.5 text-[var(--accent-chai)]" />
                <span>Dark</span>
              </>
            )}
          </button>
        </nav>

        {/* Mobile controls */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
            }
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-muted)] text-[var(--text-primary)] cursor-pointer"
          >
            {theme === "dark" ? (
              <SunIcon className="w-4 h-4 text-[var(--accent-amber)]" />
            ) : (
              <MoonIcon className="w-4 h-4 text-[var(--accent-chai)]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-menu"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-primary)] cursor-pointer"
          >
            {mobileOpen ? (
              <CloseIcon className="w-5 h-5" />
            ) : (
              <MenuIcon className="w-5 h-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[var(--border)] bg-[var(--bg-surface)] px-4 py-3 space-y-1.5"
        >
          <NavLink
            to="/"
            end
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `block rounded-lg px-3 py-2 text-sm font-medium ${
                isActive
                  ? "bg-[var(--accent-chai-soft)] text-[var(--accent-chai)] font-semibold"
                  : "text-[var(--text-secondary)]"
              }`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/discover"
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `block rounded-lg px-3 py-2 text-sm font-medium ${
                isActive
                  ? "bg-[var(--accent-chai-soft)] text-[var(--accent-chai)] font-semibold"
                  : "text-[var(--text-secondary)]"
              }`
            }
          >
            Book Recommender
          </NavLink>

          {isAuthenticated ? (
            <>
              <NavLink
                to="/profile"
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2 text-sm font-medium ${
                    isActive
                      ? "bg-[var(--accent-chai-soft)] text-[var(--accent-chai)] font-semibold"
                      : "text-[var(--text-secondary)]"
                  }`
                }
              >
                My Profile &amp; Reading List
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left rounded-lg px-3 py-2 text-sm font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
              >
                Log out
              </button>
            </>
          ) : (
            <div className="flex gap-2 pt-1">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-lg border border-[var(--border)] px-3 py-2 text-center text-sm font-semibold text-[var(--text-primary)]"
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-lg bg-[var(--accent-chai)] px-3 py-2 text-center text-sm font-semibold text-[var(--accent-chai-contrast)]"
              >
                Create account
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
