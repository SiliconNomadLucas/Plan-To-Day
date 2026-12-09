import { en } from "./locales/en";
import { es } from "./locales/es";
import { fr } from "./locales/fr";
import { ja } from "./locales/ja";
import { zhTW } from "./locales/zh-TW";

export type TodoLanguage = "zh" | "zh-TW" | "en" | "es" | "ja" | "fr";

/** Languages offered in the settings dropdown, in display order. */
export const SUPPORTED_LANGUAGES: readonly TodoLanguage[] = ["zh", "zh-TW", "en", "es", "ja", "fr"];

const LANGUAGE_LABELS: Record<TodoLanguage, string> = {
  zh: "简体中文",
  "zh-TW": "繁體中文",
  en: "English",
  es: "Español",
  ja: "日本語",
  fr: "Français",
};

/** BCP 47 locale used for Intl date/number formatting. */
const INTL_LOCALES: Record<TodoLanguage, string> = {
  zh: "zh-CN",
  "zh-TW": "zh-TW",
  en: "en-US",
  es: "es-ES",
  ja: "ja-JP",
  fr: "fr-FR",
};

/** Dictionaries keyed by the Simplified Chinese source string. `zh` needs no entry (identity). */
const DICTIONARIES: Partial<Record<TodoLanguage, Record<string, string>>> = {
  "zh-TW": zhTW,
  en,
  es,
  ja,
  fr,
};

export function languageLabel(language: TodoLanguage): string {
  return LANGUAGE_LABELS[language];
}

export function isTodoLanguage(value: unknown): value is TodoLanguage {
  return typeof value === "string" && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);
}

let currentLanguage: TodoLanguage = "zh";

export function setLanguage(language: TodoLanguage): void {
  currentLanguage = isTodoLanguage(language) ? language : "zh";
}

export function getLanguage(): TodoLanguage {
  return currentLanguage;
}

/** True for both Simplified and Traditional Chinese. */
export function isChinese(): boolean {
  return currentLanguage === "zh" || currentLanguage === "zh-TW";
}

/** BCP 47 locale tag for the current language. */
export function getLocale(): string {
  return INTL_LOCALES[currentLanguage];
}

/** Translates a Chinese source string into the current language. */
export function t(text: string): string {
  const dictionary = DICTIONARIES[currentLanguage];
  if (!dictionary) return text;
  const translated = dictionary[text];
  return translated === undefined ? text : translated;
}

/** Translates a template key and fills in its {placeholders}. */
export function message(key: string, values: Record<string, string | number>): string {
  return t(key).replace(/\{(\w+)\}/g, (placeholder: string, name: string) =>
    Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : placeholder);
}

/** Picks the singular/plural template for `count` and fills in its {placeholders}. */
export function pluralMessage(
  count: number,
  singularKey: string,
  pluralKey: string,
  values: Record<string, string | number> = {},
): string {
  return message(count === 1 ? singularKey : pluralKey, { ...values, count });
}

function toLocalDate(value: string | Date): Date | null {
  // Date-only task values refer to a local calendar day.
  const date = value instanceof Date ? value : new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? value + "T00:00:00" : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(date: Date, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(getLocale(), options).format(date);
}

/** Formats a task date (date-only shows no time; date-time appends HH:mm). */
export function formatTaskDate(iso: string, includeWeekday = false): string {
  const date = toLocalDate(iso);
  if (!date) return "";
  const label = formatDate(date, {
    year: "numeric",
    month: "long",
    day: "numeric",
    ...(includeWeekday ? { weekday: "long" as const } : {}),
  });
  if (!includeWeekday || !(date.getHours() || date.getMinutes())) return label;
  return label + " " + formatTime(date);
}

export function formatTime(date: Date): string {
  return formatDate(date, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
}

/** "12月4日" / "December 4" / "4 décembre" style short date. */
export function formatMonthDay(date: Date): string {
  return formatDate(date, { month: "long", day: "numeric" });
}

export function formatMonthShort(date: Date): string {
  return formatDate(date, { month: "short" });
}

export function formatMonthLong(date: Date): string {
  return formatDate(date, { month: "long" });
}

/** "2026年12月" / "December 2026" style month title. */
export function formatMonthTitle(date: Date): string {
  return formatDate(date, { year: "numeric", month: "long" });
}

/** Numeric short date used in ranges, e.g. "12/1" / "1/12". */
export function formatNumericDate(date: Date): string {
  return formatDate(date, { month: "numeric", day: "numeric" });
}

/** Localized weekday names, starting on Sunday (0) or Monday (1). */
export function weekdayLabels(firstDay: 0 | 1, width: "short" | "narrow" | "long" = "short"): string[] {
  // January 7, 2024 was a Sunday.
  return Array.from({ length: 7 }, (_, index) => formatDate(new Date(2024, 0, 7 + firstDay + index), { weekday: width }));
}

/** Width that stays compact for CJK weekday headers. */
export function weekdayHeaderWidth(): "short" | "narrow" {
  return isChinese() || currentLanguage === "ja" ? "narrow" : "short";
}

export function systemTagName(tag: { name: string; isDefault?: boolean }): string {
  return tag.isDefault ? t(tag.name) : tag.name;
}

/**
 * Translates static text already written into the DOM. Used by views that build markup from
 * plain Chinese templates, so a new language only needs dictionary entries.
 */
export function localizeDom(root: HTMLElement): void {
  const dictionary = DICTIONARIES[currentLanguage];
  if (!dictionary) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  let node: Node | null;
  while ((node = walker.nextNode())) nodes.push(node as Text);
  for (const textNode of nodes) {
    const value = textNode.nodeValue?.trim();
    if (!value) continue;
    let translated = dictionary[value];
    if (!translated && value.startsWith("+ ")) {
      const tail = dictionary[value.slice(2)];
      if (tail) translated = "+ " + tail;
    }
    if (translated && textNode.nodeValue !== translated) textNode.nodeValue = textNode.nodeValue!.replace(value, translated);
  }
  root.querySelectorAll<HTMLElement>("[title], [aria-label], input[placeholder]").forEach((el) => {
    for (const attr of ["title", "aria-label", "placeholder"]) {
      const value = el.getAttribute(attr);
      if (value && dictionary[value]) el.setAttribute(attr, dictionary[value]);
    }
  });
}
