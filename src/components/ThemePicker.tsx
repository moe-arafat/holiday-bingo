"use client";

import { THEME_IDS, THEME_LABELS, parseThemePreference } from "@/lib/theme";
import { useTheme } from "./ThemeProvider";

export function ThemePicker() {
  const { preference, active, label, ready, setPreference } = useTheme();

  return (
    <label className="theme-picker">
      <span className="theme-picker-kicker">Theme</span>
      <select
        className="theme-picker-select"
        aria-label={`Theme, ${label}`}
        value={preference}
        suppressHydrationWarning
        onChange={(event) => setPreference(parseThemePreference(event.target.value))}
      >
        <option value="auto">
          {ready ? `Auto · ${THEME_LABELS[active]}` : "Auto"}
        </option>
        {THEME_IDS.map((theme) => (
          <option key={theme} value={theme}>
            {THEME_LABELS[theme]}
          </option>
        ))}
      </select>
    </label>
  );
}
