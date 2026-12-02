import { useEffect, useRef, useState } from "react";
import { getGoogleAuthConfig } from "../api/auth";
import { useAuth } from "../hooks/useAuth";
import { useTheme } from "../hooks/useTheme";

let cachedConfigPromise = null;
let gsiScriptPromise = null;

function fetchCachedGoogleConfig() {
  if (!cachedConfigPromise) {
    cachedConfigPromise = getGoogleAuthConfig().catch(() => ({
      enabled: false,
      clientId: "",
    }));
  }
  return cachedConfigPromise;
}

function loadGoogleIdentityScript() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser environment required"));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google);
  }
  if (!gsiScriptPromise) {
    gsiScriptPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector(
        'script[src="https://accounts.google.com/gsi/client"]'
      );
      if (existing) {
        existing.addEventListener("load", () => resolve(window.google), {
          once: true,
        });
        existing.addEventListener("error", reject, { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () => resolve(window.google);
      script.onerror = () => {
        gsiScriptPromise = null;
        reject(new Error("Failed to load Google Sign-In"));
      };
      document.head.appendChild(script);
    });
  }
  return gsiScriptPromise;
}

function GoogleMarkIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function GoogleSignInButton({
  mode = "signin",
  disabled = false,
  onSuccess,
  onError,
}) {
  const { loginWithGoogle } = useAuth();
  const { theme } = useTheme();

  const [config, setConfig] = useState({
    loading: true,
    enabled: false,
    clientId: "",
  });
  const [scriptError, setScriptError] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const containerRef = useRef(null);
  const callbacksRef = useRef({ loginWithGoogle, onSuccess, onError });
  callbacksRef.current = { loginWithGoogle, onSuccess, onError };

  useEffect(() => {
    let active = true;
    fetchCachedGoogleConfig().then((data) => {
      if (!active) return;
      setConfig({
        loading: false,
        enabled: Boolean(data?.enabled && data?.clientId),
        clientId: data?.clientId || "",
      });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!config.enabled || !config.clientId) return;

    let cancelled = false;
    loadGoogleIdentityScript()
      .then((google) => {
        if (cancelled || !containerRef.current || !google?.accounts?.id) return;

        google.accounts.id.initialize({
          client_id: config.clientId,
          callback: async (response) => {
            if (!response?.credential) {
              callbacksRef.current.onError?.(
                "Google Sign-In did not return a credential."
              );
              return;
            }
            setVerifying(true);
            try {
              const user = await callbacksRef.current.loginWithGoogle(
                response.credential
              );
              callbacksRef.current.onSuccess?.(user);
            } catch (err) {
              callbacksRef.current.onError?.(
                err?.message || "Google sign-in failed. Please try again."
              );
            } finally {
              setVerifying(false);
            }
          },
        });

        const host = containerRef.current;
        host.innerHTML = "";
        const availableWidth = Math.min(360, host.offsetWidth || 320);

        google.accounts.id.renderButton(host, {
          theme: theme === "dark" ? "filled_black" : "outline",
          size: "large",
          type: "standard",
          shape: "pill",
          text: mode === "signup" ? "signup_with" : "continue_with",
          width: availableWidth,
          logo_alignment: "left",
        });
      })
      .catch(() => {
        if (!cancelled) setScriptError(true);
      });

    return () => {
      cancelled = true;
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
    };
  }, [config.enabled, config.clientId, mode, theme]);

  if (config.loading) {
    return (
      <div
        aria-hidden="true"
        className="h-10 w-full rounded-full bg-[var(--bg-muted)] animate-shimmer"
      />
    );
  }

  if (!config.enabled || scriptError) {
    const label =
      mode === "signup" ? "Sign up with Google" : "Continue with Google";
    return (
      <div className="space-y-1.5">
        <button
          type="button"
          disabled
          className="w-full inline-flex items-center justify-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--bg-muted)] px-4 py-2.5 text-sm font-semibold text-[var(--text-muted)] opacity-75 cursor-not-allowed"
        >
          <GoogleMarkIcon />
          <span>{label}</span>
        </button>
        <p className="text-center text-[11px] text-[var(--text-muted)]">
          {scriptError
            ? "Could not load Google Sign-In script."
            : "Google OAuth activates once GOOGLE_CLIENT_ID is configured."}
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center">
      <div
        ref={containerRef}
        className={`w-full flex justify-center min-h-[44px] ${
          disabled || verifying ? "pointer-events-none opacity-60" : ""
        }`}
      />
      {verifying && (
        <p
          role="status"
          aria-live="polite"
          className="mt-2 text-xs font-medium text-[var(--text-secondary)]"
        >
          Verifying Google account...
        </p>
      )}
    </div>
  );
}
