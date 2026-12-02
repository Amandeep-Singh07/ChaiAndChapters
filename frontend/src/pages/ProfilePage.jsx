import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { changePassword, updateProfile } from "../api/auth";
import {
  addReadingListBook,
  deleteReadingListBook,
  getReadingList,
  updateReadingListBook,
} from "../api/books";
import {
  BookOpenIcon,
  PlusIcon,
  SearchIcon,
  UserIcon,
} from "../components/Icons";
import { PasswordInput } from "../components/PasswordInput";
import { ReadingListCard } from "../components/ReadingListCard";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import { isValidEmail, validatePassword } from "../utils/validation";

const SHELF_TABS = [
  { id: "wishlist", label: "Want to Read" },
  { id: "reading", label: "Reading" },
  { id: "completed", label: "Completed" },
];

function formatDateTime(isoString) {
  if (!isoString) return "Not available";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ProfilePage() {
  const { user, setUser, refreshProfile } = useAuth();
  const { addToast } = useToast();

  // Edit profile state
  const [nameInput, setNameInput] = useState(user?.name || "");
  const [emailInput, setEmailInput] = useState(user?.email || "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState({ type: "", text: "" });

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState({ type: "", text: "" });

  // Reading list state
  const [books, setBooks] = useState([]);
  const [booksLoading, setBooksLoading] = useState(true);
  const [booksError, setBooksError] = useState("");
  const [activeShelf, setActiveShelf] = useState("wishlist");
  const [searchQuery, setSearchQuery] = useState("");

  // Add book form state
  const [showAddBook, setShowAddBook] = useState(false);
  const [newBookTitle, setNewBookTitle] = useState("");
  const [newBookAuthor, setNewBookAuthor] = useState("");
  const [newBookStatus, setNewBookStatus] = useState("wishlist");
  const [addBookError, setAddBookError] = useState("");
  const [addingBook, setAddingBook] = useState(false);

  useEffect(() => {
    setNameInput(user?.name || "");
    setEmailInput(user?.email || "");
  }, [user?.name, user?.email]);

  useEffect(() => {
    let active = true;
    (async () => {
      setBooksLoading(true);
      setBooksError("");
      try {
        const data = await getReadingList();
        if (active) {
          setBooks(Array.isArray(data?.books) ? data.books : []);
        }
      } catch (err) {
        if (active) {
          setBooksError(
            err?.message || "Could not load your reading list right now."
          );
        }
      } finally {
        if (active) setBooksLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const countsByShelf = useMemo(() => {
    const counts = { wishlist: 0, reading: 0, completed: 0 };
    for (const book of books) {
      if (counts[book.status] !== undefined) {
        counts[book.status] += 1;
      }
    }
    return counts;
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((book) => {
      if (book.status !== activeShelf) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        (book.author || "").toLowerCase().includes(q)
      );
    });
  }, [books, activeShelf, searchQuery]);

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileMsg({ type: "", text: "" });

    if (!isValidEmail(emailInput)) {
      setProfileMsg({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }

    setProfileSaving(true);
    try {
      const data = await updateProfile({ name: nameInput, email: emailInput });
      if (data?.user) {
        setUser(data.user);
      }
      setProfileMsg({
        type: "success",
        text: "Profile details updated.",
      });
      addToast("Profile updated!", { type: "success" });
    } catch (err) {
      const msg = err?.message || "Could not update profile.";
      setProfileMsg({ type: "error", text: msg });
      addToast(msg, { type: "error" });
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPasswordMsg({ type: "", text: "" });

    const requiresCurrent = user?.hasPassword !== false;
    if (requiresCurrent && !currentPassword) {
      setPasswordMsg({
        type: "error",
        text: "Please enter your current password.",
      });
      return;
    }

    const pwError = validatePassword(newPassword);
    if (pwError) {
      setPasswordMsg({ type: "error", text: pwError });
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordMsg({
        type: "error",
        text: "New passwords do not match.",
      });
      return;
    }

    setPasswordSaving(true);
    try {
      await changePassword({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setUser((prev) => (prev ? { ...prev, hasPassword: true } : prev));
      setPasswordMsg({
        type: "success",
        text: requiresCurrent
          ? "Password updated successfully."
          : "Local password set successfully.",
      });
      addToast(requiresCurrent ? "Password changed!" : "Password set!", {
        type: "success",
      });
    } catch (err) {
      const msg = err?.message || "Could not change password.";
      setPasswordMsg({ type: "error", text: msg });
      addToast(msg, { type: "error" });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleAddBook = async (event) => {
    event.preventDefault();
    setAddBookError("");

    const trimmedTitle = newBookTitle.trim();
    if (!trimmedTitle) {
      setAddBookError("Book title is required.");
      return;
    }

    const defaultProgress =
      newBookStatus === "completed" ? 100 : newBookStatus === "reading" ? 10 : 0;

    setAddingBook(true);
    try {
      const data = await addReadingListBook({
        title: trimmedTitle,
        author: newBookAuthor.trim(),
        status: newBookStatus,
        progress: defaultProgress,
      });
      if (data?.book) {
        setBooks((prev) => [data.book, ...prev]);
        setActiveShelf(data.book.status || newBookStatus);
      }
      setNewBookTitle("");
      setNewBookAuthor("");
      setShowAddBook(false);
      refreshProfile({ silent: true });
      addToast(`Added "${trimmedTitle}" to your shelf.`, { type: "success" });
    } catch (err) {
      setAddBookError(err?.message || "Could not add book.");
    } finally {
      setAddingBook(false);
    }
  };

  const handleStatusChange = async (bookId, nextStatus) => {
    const previousBooks = books;
    const target = books.find((b) => b.id === bookId);
    if (!target) return;

    let nextProgress = target.progress;
    if (nextStatus === "completed") nextProgress = 100;
    else if (nextStatus === "wishlist" && target.progress === 100) nextProgress = 0;
    else if (nextStatus === "reading" && target.progress === 0) nextProgress = 10;

    // Optimistic update
    setBooks((prev) =>
      prev.map((b) =>
        b.id === bookId
          ? { ...b, status: nextStatus, progress: nextProgress }
          : b
      )
    );

    try {
      const data = await updateReadingListBook(bookId, {
        status: nextStatus,
        progress: nextProgress,
      });
      if (data?.book) {
        setBooks((prev) =>
          prev.map((b) => (b.id === bookId ? data.book : b))
        );
      }
      addToast(`Moved "${target.title}" to ${SHELF_TABS.find((t) => t.id === nextStatus)?.label || nextStatus}.`, {
        type: "success",
      });
    } catch (err) {
      setBooks(previousBooks);
      addToast(err?.message || "Could not update book status. Reverted.", {
        type: "error",
      });
    }
  };

  const handleProgressChange = async (bookId, nextProgress) => {
    const previousBooks = books;
    setBooks((prev) =>
      prev.map((b) => (b.id === bookId ? { ...b, progress: nextProgress } : b))
    );

    try {
      const data = await updateReadingListBook(bookId, {
        progress: nextProgress,
      });
      if (data?.book) {
        setBooks((prev) =>
          prev.map((b) => (b.id === bookId ? data.book : b))
        );
      }
    } catch (err) {
      setBooks(previousBooks);
      addToast(err?.message || "Could not save progress. Reverted.", {
        type: "error",
      });
    }
  };

  const handleDeleteBook = async (bookId) => {
    const previousBooks = books;
    const target = books.find((b) => b.id === bookId);

    setBooks((prev) => prev.filter((b) => b.id !== bookId));

    try {
      await deleteReadingListBook(bookId);
      refreshProfile({ silent: true });
      addToast(
        target
          ? `Removed "${target.title}" from your reading list.`
          : "Book removed.",
        { type: "info" }
      );
    } catch (err) {
      setBooks(previousBooks);
      addToast(err?.message || "Could not remove book. Restored.", {
        type: "error",
      });
    }
  };

  return (
    <div className="space-y-8">
      {/* Header banner */}
      <section className="chai-card rounded-3xl p-6 sm:p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-chai-soft)] text-[var(--accent-chai)]">
            <UserIcon className="w-7 h-7" />
          </div>
          <div>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              {user?.name ? `${user.name}'s Reading Room` : "Your Reading Room"}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              {user?.email}
            </p>
          </div>
        </div>
        <Link
          to="/discover"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-chai)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-chai-contrast)] hover:bg-[var(--accent-chai-hover)] transition-colors"
        >
          <BookOpenIcon className="w-4 h-4" />
          <span>Get New Recommendations</span>
        </Link>
      </section>

      {/* Reading List Section */}
      <section aria-labelledby="reading-list-heading" className="space-y-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="reading-list-heading"
              className="font-serif-display text-2xl font-bold text-[var(--text-primary)]"
            >
              My Reading List
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Organize your shelves and track how far you are in each chapter.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddBook((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-cardamom)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-cardamom-contrast)] hover:bg-[var(--accent-cardamom-hover)] transition-colors cursor-pointer"
          >
            <PlusIcon className="w-4 h-4" />
            <span>{showAddBook ? "Close Form" : "Add Book"}</span>
          </button>
        </div>

        {/* Add Book Form */}
        {showAddBook && (
          <form
            onSubmit={handleAddBook}
            className="chai-card rounded-2xl p-5 sm:p-6 animate-fade-up space-y-4"
          >
            <h3 className="font-serif-display text-lg font-bold text-[var(--text-primary)]">
              Add a book manually
            </h3>
            {addBookError && (
              <p
                role="alert"
                className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs font-medium text-[var(--danger)]"
              >
                {addBookError}
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="add-book-title"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                >
                  Book title
                </label>
                <input
                  id="add-book-title"
                  type="text"
                  required
                  maxLength={255}
                  value={newBookTitle}
                  onChange={(e) => setNewBookTitle(e.target.value)}
                  placeholder="e.g., Piranesi"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-chai)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="add-book-author"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                >
                  Author
                </label>
                <input
                  id="add-book-author"
                  type="text"
                  maxLength={255}
                  value={newBookAuthor}
                  onChange={(e) => setNewBookAuthor(e.target.value)}
                  placeholder="e.g., Susanna Clarke"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-chai)] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="add-book-status"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                >
                  Shelf
                </label>
                <select
                  id="add-book-status"
                  value={newBookStatus}
                  onChange={(e) => setNewBookStatus(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-chai)] focus:outline-none"
                >
                  {SHELF_TABS.map((tab) => (
                    <option key={tab.id} value={tab.id}>
                      {tab.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddBook(false)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addingBook}
                className="rounded-xl bg-[var(--accent-cardamom)] px-4 py-2 text-xs font-semibold text-[var(--accent-cardamom-contrast)] hover:bg-[var(--accent-cardamom-hover)] cursor-pointer disabled:opacity-60"
              >
                {addingBook ? "Saving..." : "Save to shelf"}
              </button>
            </div>
          </form>
        )}

        {/* Shelf Tabs + Search */}
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div
            role="tablist"
            aria-label="Reading shelves"
            className="flex flex-wrap gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)] p-1.5"
          >
            {SHELF_TABS.map((tab) => {
              const selected = activeShelf === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveShelf(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    selected
                      ? "bg-[var(--bg-surface)] text-[var(--accent-chai)] shadow-sm border border-[var(--border)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      selected
                        ? "bg-[var(--accent-chai-soft)] text-[var(--accent-chai)]"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {countsByShelf[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
            <input
              type="search"
              aria-label="Search your reading list"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or author..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] pl-9 pr-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-chai)] focus:outline-none"
            />
          </div>
        </div>

        {/* Shelf Content */}
        {booksLoading ? (
          <div className="grid gap-4 md:grid-cols-2" aria-busy="true">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="chai-card rounded-2xl p-5 h-40 animate-shimmer"
              />
            ))}
          </div>
        ) : booksError ? (
          <div
            role="alert"
            className="chai-card rounded-2xl border-[var(--danger)]/40 bg-[var(--danger-soft)] p-6 text-center text-sm font-medium text-[var(--danger)]"
          >
            {booksError}
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="chai-card rounded-2xl p-8 text-center">
            <BookOpenIcon className="mx-auto w-8 h-8 text-[var(--text-muted)] opacity-70" />
            <h3 className="font-serif-display mt-3 text-lg font-bold text-[var(--text-primary)]">
              {searchQuery.trim()
                ? "No matching books on this shelf"
                : `No books in "${SHELF_TABS.find((t) => t.id === activeShelf)?.label}" yet`}
            </h3>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {searchQuery.trim()
                ? "Try clearing your search or checking another shelf."
                : "Add a book above or save AI recommendations from the Discover page."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredBooks.map((book) => (
              <ReadingListCard
                key={book.id}
                book={book}
                onStatusChange={handleStatusChange}
                onProgressChange={handleProgressChange}
                onDelete={handleDeleteBook}
              />
            ))}
          </div>
        )}
      </section>

      {/* Account & Security Section */}
      <section aria-label="Account settings" className="grid gap-6 lg:grid-cols-3">
        {/* Account Info Card */}
        <div className="chai-card rounded-2xl p-5 sm:p-6">
          <h2 className="font-serif-display text-xl font-bold text-[var(--text-primary)] mb-4">
            Account Info
          </h2>
          <dl className="space-y-3.5 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Name
              </dt>
              <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                {user?.name || "Not set"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Email
              </dt>
              <dd className="mt-0.5 font-medium text-[var(--text-primary)] break-all">
                {user?.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Saved Books
              </dt>
              <dd className="mt-0.5 font-medium text-[var(--text-primary)]">
                {booksLoading ? user?.booksCount ?? 0 : books.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Member Since
              </dt>
              <dd className="mt-0.5 text-[var(--text-secondary)]">
                {formatDateTime(user?.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Last Login
              </dt>
              <dd className="mt-0.5 text-[var(--text-secondary)]">
                {formatDateTime(user?.lastLogin)}
              </dd>
            </div>
          </dl>
        </div>

        {/* Edit Profile Form */}
        <div className="chai-card rounded-2xl p-5 sm:p-6">
          <h2 className="font-serif-display text-xl font-bold text-[var(--text-primary)] mb-4">
            Edit Profile
          </h2>
          <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                Display name
              </label>
              <input
                id="profile-name"
                type="text"
                maxLength={150}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-chai)] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="profile-email"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                Email address
              </label>
              <input
                id="profile-email"
                type="email"
                required
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-chai)] focus:outline-none"
              />
            </div>

            {profileMsg.text && (
              <p
                role="status"
                aria-live="polite"
                className={`rounded-xl px-3 py-2 text-xs font-medium ${
                  profileMsg.type === "error"
                    ? "bg-[var(--danger-soft)] text-[var(--danger)]"
                    : "bg-[var(--success-soft)] text-[var(--success)]"
                }`}
              >
                {profileMsg.text}
              </p>
            )}

            <button
              type="submit"
              disabled={profileSaving}
              className="w-full rounded-xl bg-[var(--accent-chai)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-chai-contrast)] hover:bg-[var(--accent-chai-hover)] transition-colors cursor-pointer disabled:opacity-60"
            >
              {profileSaving ? "Saving..." : "Save Profile"}
            </button>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="chai-card rounded-2xl p-5 sm:p-6">
          <h2 className="font-serif-display text-xl font-bold text-[var(--text-primary)] mb-4">
            {user?.hasPassword === false
              ? "Set Local Password"
              : "Change Password"}
          </h2>
          {user?.hasPassword === false && (
            <p className="mb-3 text-xs text-[var(--text-secondary)]">
              You signed in with Google. You can optionally set a local password
              to log in with email as well.
            </p>
          )}
          <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
            {user?.hasPassword !== false && (
              <div>
                <label
                  htmlFor="current-password"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                >
                  Current password
                </label>
                <PasswordInput
                  id="current-password"
                  name="currentPassword"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="new-password"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                New password
              </label>
              <PasswordInput
                id="new-password"
                name="newPassword"
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </div>

            <div>
              <label
                htmlFor="confirm-new-password"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                Confirm new password
              </label>
              <PasswordInput
                id="confirm-new-password"
                name="confirmNewPassword"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Re-enter new password"
              />
            </div>

            {passwordMsg.text && (
              <p
                role="status"
                aria-live="polite"
                className={`rounded-xl px-3 py-2 text-xs font-medium ${
                  passwordMsg.type === "error"
                    ? "bg-[var(--danger-soft)] text-[var(--danger)]"
                    : "bg-[var(--success-soft)] text-[var(--success)]"
                }`}
              >
                {passwordMsg.text}
              </p>
            )}

            <button
              type="submit"
              disabled={passwordSaving}
              className="w-full rounded-xl bg-[var(--accent-cardamom)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-cardamom-contrast)] hover:bg-[var(--accent-cardamom-hover)] transition-colors cursor-pointer disabled:opacity-60"
            >
              {passwordSaving ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
