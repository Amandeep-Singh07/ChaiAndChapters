import { createContext, useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  getProfile,
  loginUser,
  loginWithGoogleApi,
  logoutUser,
  registerUser,
} from "../api/auth";
import { setUnauthorizedHandler } from "../api/client";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();
  const locationRef = useRef(location);
  locationRef.current = location;

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      const current = locationRef.current;
      if (current.pathname !== "/login" && current.pathname !== "/register") {
        navigate("/login", {
          replace: true,
          state: { from: current, reason: "session-expired" },
        });
      }
    });
    return () => setUnauthorizedHandler(null);
  }, [navigate]);

  const refreshProfile = useCallback(async ({ silent = false } = {}) => {
    try {
      const data = await getProfile({ skipAuthRedirect: silent });
      setUser(data?.user || null);
      return data?.user || null;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await getProfile({ skipAuthRedirect: true });
        if (active) {
          setUser(data?.user || null);
        }
      } catch {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await loginUser({ email, password });
    setUser(data.user);
    return data.user;
  }, []);

  const loginWithGoogle = useCallback(async (credential) => {
    const data = await loginWithGoogleApi(credential);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    await registerUser({ name, email, password });
    // Register endpoint does not set the httpOnly cookie, so log in automatically.
    const loginData = await loginUser({ email, password });
    setUser(loginData.user);
    return loginData.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        isAuthenticated: Boolean(user),
        login,
        loginWithGoogle,
        register,
        logout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
