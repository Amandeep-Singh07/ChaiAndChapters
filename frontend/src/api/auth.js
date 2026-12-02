import { apiFetch } from "./client";

export function registerUser({ name, email, password }) {
  return apiFetch("/api/auth/register", {
    method: "POST",
    body: { name: name?.trim() || "", email: email.trim(), password },
    skipAuthRedirect: true,
  });
}

export function loginUser({ email, password }) {
  return apiFetch("/api/auth/login", {
    method: "POST",
    body: { email: email.trim(), password },
    skipAuthRedirect: true,
  });
}

export function getGoogleAuthConfig() {
  return apiFetch("/api/auth/google/config", {
    method: "GET",
    skipAuthRedirect: true,
  });
}

export function loginWithGoogleApi(credential) {
  return apiFetch("/api/auth/google", {
    method: "POST",
    body: { credential },
    skipAuthRedirect: true,
  });
}

export function logoutUser() {
  return apiFetch("/api/auth/logout", {
    method: "POST",
    skipAuthRedirect: true,
  });
}

export function getProfile({ skipAuthRedirect = false } = {}) {
  return apiFetch("/api/auth/profile", {
    method: "GET",
    skipAuthRedirect,
  });
}

export function updateProfile({ name, email }) {
  const payload = {};
  if (name !== undefined) payload.name = name.trim();
  if (email !== undefined) payload.email = email.trim();
  return apiFetch("/api/auth/profile", {
    method: "PUT",
    body: payload,
  });
}

export function changePassword({ currentPassword, newPassword }) {
  return apiFetch("/api/auth/change-password", {
    method: "POST",
    body: { currentPassword, newPassword },
  });
}
