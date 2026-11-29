import { useState } from "react";
import {
  MAX_BOOK_TAG_LENGTH,
  MAX_FAVORITE_BOOKS,
} from "../utils/recommendations";
import { CloseIcon, PlusIcon } from "./Icons";

export function TagInput({ tags, onChange, disabled = false }) {
  const [inputValue, setInputValue] = useState("");
  const [limitHint, setLimitHint] = useState("");

  const addTag = (raw) => {
    const cleaned = raw.replace(/,/g, "").trim().slice(0, MAX_BOOK_TAG_LENGTH);
    if (!cleaned) return false;

    if (tags.length >= MAX_FAVORITE_BOOKS) {
      setLimitHint(`You can add up to ${MAX_FAVORITE_BOOKS} favorite books.`);
      return false;
    }

    const exists = tags.some(
      (tag) => tag.toLowerCase() === cleaned.toLowerCase()
    );
    if (exists) {
      setInputValue("");
      setLimitHint("");
      return true;
    }

    onChange([...tags, cleaned]);
    setInputValue("");
    setLimitHint("");
    return true;
  };

  const removeTag = (indexToRemove) => {
    setLimitHint("");
    onChange(tags.filter((_, idx) => idx !== indexToRemove));
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag(inputValue);
    } else if (
      event.key === "Backspace" &&
      inputValue === "" &&
      tags.length > 0
    ) {
      event.preventDefault();
      removeTag(tags.length - 1);
    }
  };

  const handleChange = (event) => {
    const val = event.target.value;
    if (val.includes(",")) {
      const parts = val.split(",");
      const last = parts.pop() || "";
      let nextTags = [...tags];
      for (const part of parts) {
        const cleaned = part.trim().slice(0, MAX_BOOK_TAG_LENGTH);
        if (
          cleaned &&
          nextTags.length < MAX_FAVORITE_BOOKS &&
          !nextTags.some((t) => t.toLowerCase() === cleaned.toLowerCase())
        ) {
          nextTags.push(cleaned);
        }
      }
      if (nextTags.length !== tags.length) {
        onChange(nextTags);
      }
      setInputValue(last.slice(0, MAX_BOOK_TAG_LENGTH));
      return;
    }
    setLimitHint("");
    setInputValue(val.slice(0, MAX_BOOK_TAG_LENGTH));
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label
          htmlFor="favorite-books-input"
          className="text-sm font-semibold text-[var(--text-primary)]"
        >
          Favorite books
        </label>
        <span className="text-xs text-[var(--text-muted)]">
          {tags.length}/{MAX_FAVORITE_BOOKS}
        </span>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] p-2 focus-within:border-[var(--accent-chai)] transition-colors">
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {tags.map((tag, index) => (
              <span
                key={`${tag}-${index}`}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-chai-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent-chai)]"
              >
                <span className="max-w-[14rem] truncate">{tag}</span>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => removeTag(index)}
                  aria-label={`Remove ${tag}`}
                  className="rounded-full p-0.5 hover:bg-[var(--accent-chai)] hover:text-[var(--accent-chai-contrast)] transition-colors cursor-pointer disabled:opacity-50"
                >
                  <CloseIcon className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            id="favorite-books-input"
            type="text"
            value={inputValue}
            disabled={disabled || tags.length >= MAX_FAVORITE_BOOKS}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onBlur={() => {
              if (inputValue.trim()) addTag(inputValue);
            }}
            placeholder={
              tags.length >= MAX_FAVORITE_BOOKS
                ? "Maximum books added"
                : "Type a title and press Enter or comma..."
            }
            className="flex-1 bg-transparent px-1.5 py-1 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none disabled:opacity-60"
          />
          {inputValue.trim() && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => addTag(inputValue)}
              aria-label="Add book tag"
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--bg-muted)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              Add
            </button>
          )}
        </div>
      </div>

      <p className="mt-1.5 text-xs text-[var(--text-muted)]">
        {limitHint || "Press Enter or comma to add. Backspace removes the last book."}
      </p>
    </div>
  );
}
