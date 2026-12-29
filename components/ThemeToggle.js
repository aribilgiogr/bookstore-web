"use client";

import { useEffect, useRef } from "react";

const STORAGE_KEY = "color-scheme";

function getSystemScheme() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function readStoredScheme(fallbackValue) {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return fallbackValue;
  }
}

function applyMetaScheme(value) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.content = value === "light" || value === "dark" ? value : "light dark";
  }
}

export default function ThemeToggle() {
  const memoryOverrideRef = useRef(null);

  useEffect(() => {
    const stored = readStoredScheme(null);
    memoryOverrideRef.current = stored;
    applyMetaScheme(stored);

    const handleStorage = (event) => {
      if (event.key !== STORAGE_KEY) return;
      const next =
        event.newValue === "light" || event.newValue === "dark"
          ? event.newValue
          : null;
      memoryOverrideRef.current = next;
      applyMetaScheme(next);
    };

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = () => {
      // Keep any explicit stored override intact; CSS automatically updates when following system
      const current = readStoredScheme(memoryOverrideRef.current);
      if (!current) {
        applyMetaScheme(null);
      }
    };

    window.addEventListener("storage", handleStorage);
    mediaQuery.addEventListener("change", handleSystemChange);

    return () => {
      window.removeEventListener("storage", handleStorage);
      mediaQuery.removeEventListener("change", handleSystemChange);
    };
  }, []);

  const handleToggle = () => {
    const systemPref = getSystemScheme();
    const currentStored = readStoredScheme(memoryOverrideRef.current);
    const rendered = currentStored ?? systemPref;
    const target = rendered === "dark" ? "light" : "dark";

    const nextStored = target === systemPref ? null : target;
    memoryOverrideRef.current = nextStored;

    try {
      if (nextStored) {
        localStorage.setItem(STORAGE_KEY, nextStored);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Storage blocked; still apply theme to the active document
    }

    applyMetaScheme(nextStored);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface-muted cursor-pointer"
      title="Gündüz / Gece temasını değiştir"
    >
      <span className="theme-show-when-light items-center gap-1.5">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          className="h-4 w-4 text-accent-ink"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.5 11.8A6.5 6.5 0 0 1 8.2 3.5a6.5 6.5 0 1 0 8.3 8.3Z"
          />
        </svg>
        <span>Gece</span>
        <span className="sr-only">moduna geç</span>
      </span>

      <span className="theme-show-when-dark items-center gap-1.5">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          className="h-4 w-4 text-amber-ink"
        >
          <circle cx="10" cy="10" r="3.5" />
          <path
            strokeLinecap="round"
            d="M10 2.5v2m0 11v2m7.5-7.5h-2m-11 0h-2m12.8-5.3-1.4 1.4m-7.8 7.8-1.4 1.4m0-10.6 1.4 1.4m7.8 7.8 1.4 1.4"
          />
        </svg>
        <span>Gündüz</span>
        <span className="sr-only">moduna geç</span>
      </span>
    </button>
  );
}
