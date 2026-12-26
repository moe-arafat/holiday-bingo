export const THEME_TIME_ZONE = "America/Toronto";
export const THEME_STORAGE_KEY = "holiday-bingo-theme";

export const THEME_IDS = [
  "winter",
  "spring",
  "summer",
  "fall",
  "new-year",
  "valentines",
  "halloween",
  "christmas",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];
export type ThemePreference = "auto" | ThemeId;

export const THEME_LABELS: Record<ThemeId, string> = {
  winter: "Winter",
  spring: "Spring",
  summer: "Summer",
  fall: "Fall",
  "new-year": "New Year's",
  valentines: "Valentine's",
  halloween: "Halloween",
  christmas: "Christmas",
};

export type TorontoDate = {
  year: number;
  month: number;
  day: number;
};

const THEME_ID_SET = new Set<string>(THEME_IDS);

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && THEME_ID_SET.has(value);
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "auto" || isThemeId(value);
}

export function parseThemePreference(value: unknown): ThemePreference {
  return isThemePreference(value) ? value : "auto";
}

export function torontoDate(now: Date = new Date()): TorontoDate {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: THEME_TIME_ZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);

  const read = (type: Intl.DateTimeFormatPartTypes): number => {
    const part = parts.find((item) => item.type === type);
    return Number(part?.value);
  };

  return {
    year: read("year"),
    month: read("month"),
    day: read("day"),
  };
}

function inMonthDayRange(
  month: number,
  day: number,
  startMonth: number,
  startDay: number,
  endMonth: number,
  endDay: number,
): boolean {
  const value = month * 100 + day;
  const start = startMonth * 100 + startDay;
  const end = endMonth * 100 + endDay;
  if (start <= end) return value >= start && value <= end;
  return value >= start || value <= end;
}

export function resolveThemeForDate(date: TorontoDate): ThemeId {
  const { month, day } = date;

  if (inMonthDayRange(month, day, 12, 31, 1, 2)) return "new-year";
  if (inMonthDayRange(month, day, 2, 13, 2, 15)) return "valentines";
  if (inMonthDayRange(month, day, 10, 25, 10, 31)) return "halloween";
  if (inMonthDayRange(month, day, 12, 15, 12, 26)) return "christmas";

  if (month === 12 || month <= 2) return "winter";
  if (month <= 5) return "spring";
  if (month <= 8) return "summer";
  return "fall";
}

export function resolveAutoTheme(now: Date = new Date()): ThemeId {
  return resolveThemeForDate(torontoDate(now));
}

export function resolveActiveTheme(
  preference: ThemePreference,
  now: Date = new Date(),
): ThemeId {
  return preference === "auto" ? resolveAutoTheme(now) : preference;
}

export function themeLabel(theme: ThemeId): string {
  return THEME_LABELS[theme];
}

export function preferenceLabel(
  preference: ThemePreference,
  active: ThemeId,
): string {
  if (preference === "auto") return `Auto · ${THEME_LABELS[active]}`;
  return THEME_LABELS[preference];
}

/** Runs in <head> before first paint so Auto and a saved pick do not flash. */
export const THEME_BOOT_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var ids=${JSON.stringify(THEME_IDS)};var stored=null;try{stored=localStorage.getItem(k)}catch(e){}var theme=ids.indexOf(stored)>=0?stored:null;var mode=theme?"manual":"auto";if(!theme){var parts=new Intl.DateTimeFormat("en-US",{timeZone:${JSON.stringify(THEME_TIME_ZONE)},month:"numeric",day:"numeric"}).formatToParts(new Date());var month=0,day=0;for(var i=0;i<parts.length;i++){if(parts[i].type==="month")month=Number(parts[i].value);if(parts[i].type==="day")day=Number(parts[i].value)}var md=month*100+day;if(md>=1231||md<=102)theme="new-year";else if(md>=213&&md<=215)theme="valentines";else if(md>=1025&&md<=1031)theme="halloween";else if(md>=1215&&md<=1226)theme="christmas";else if(month===12||month<=2)theme="winter";else if(month<=5)theme="spring";else if(month<=8)theme="summer";else theme="fall"}var root=document.documentElement;root.setAttribute("data-theme",theme);root.setAttribute("data-theme-mode",mode)}catch(e){}})();`;
