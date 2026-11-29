import { apiFetch } from "./client";

export function getPopularBooks() {
  return apiFetch("/api/popular-books", {
    method: "GET",
    skipAuthRedirect: true,
  });
}

export function fetchRecommendations(prompt, { signal, timeoutMs = 75000 } = {}) {
  return apiFetch("/get-response", {
    method: "POST",
    body: { prompt },
    signal,
    timeoutMs,
    skipAuthRedirect: true,
  });
}

export function getReadingList() {
  return apiFetch("/api/books/reading-list", {
    method: "GET",
  });
}

export function addReadingListBook({ title, author = "", status = "wishlist", progress = 0 }) {
  return apiFetch("/api/books/reading-list", {
    method: "POST",
    body: {
      title: title.trim(),
      author: author.trim(),
      status,
      progress,
    },
  });
}

export function updateReadingListBook(id, updates) {
  return apiFetch(`/api/books/reading-list/${id}`, {
    method: "PATCH",
    body: updates,
  });
}

export function deleteReadingListBook(id) {
  return apiFetch(`/api/books/reading-list/${id}`, {
    method: "DELETE",
  });
}
