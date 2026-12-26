"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  THEME_STORAGE_KEY,
  isThemeId,
  parseThemePreference,
  preferenceLabel,
  resolveActiveTheme,
  type ThemeId,
  type ThemePreference,
} from "@/lib/theme";

type ThemeContextValue = {
  preference: ThemePreference;
  active: ThemeId;
  label: string;
  ready: boolean;
  setPreference: (next: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredPreference(): ThemePreference {
  try {
    return parseThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "auto";
  }
}

function applyTheme(preference: ThemePreference, active: ThemeId) {
  const root = document.documentElement;
  root.setAttribute("data-theme", active);
  root.setAttribute("data-theme-mode", preference === "auto" ? "auto" : "manual");
}

function readDomTheme(): ThemeId {
  if (typeof document === "undefined") return "christmas";
  const value = document.documentElement.getAttribute("data-theme");
  return isThemeId(value) ? value : resolveActiveTheme(readStoredPreference());
}

function subscribeNoop() {
  return () => undefined;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() =>
    typeof window === "undefined" ? "auto" : readStoredPreference(),
  );
  const [active, setActive] = useState<ThemeId>(() =>
    typeof window === "undefined" ? "christmas" : readDomTheme(),
  );
  const ready = useSyncExternalStore(subscribeNoop, () => true, () => false);

  useLayoutEffect(() => {
    applyTheme(preference, resolveActiveTheme(preference));
  }, [preference]);

  useLayoutEffect(() => {
    const tick = () => {
      if (readStoredPreference() !== "auto") return;
      const autoTheme = resolveActiveTheme("auto");
      setActive((current) => {
        if (current === autoTheme) return current;
        applyTheme("auto", autoTheme);
        return autoTheme;
      });
    };
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    const parsed = parseThemePreference(next);
    const nextActive = resolveActiveTheme(parsed);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, parsed);
    } catch {
      // Private mode can block storage; the pick still applies for this visit.
    }
    setPreferenceState(parsed);
    setActive(nextActive);
    applyTheme(parsed, nextActive);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      preference,
      active,
      label: preferenceLabel(preference, active),
      ready,
      setPreference,
    }),
    [preference, active, ready, setPreference],
  );

  return (
    <ThemeContext.Provider value={value}>
      <span className="sr-only" aria-live="polite">
        {ready ? `Theme ${value.label}` : ""}
      </span>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error("useTheme must be used within ThemeProvider.");
  }
  return value;
}
