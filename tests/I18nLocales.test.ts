import { describe, expect, it } from "vitest";
import { en } from "../src/i18n/locales/en";
import { es } from "../src/i18n/locales/es";
import { fr } from "../src/i18n/locales/fr";
import { ja } from "../src/i18n/locales/ja";
import { zhTW } from "../src/i18n/locales/zh-TW";

const dictionaries = [
  ["Spanish", es],
  ["Japanese", ja],
  ["French", fr],
  ["Traditional Chinese", zhTW],
] as const;

const PLACEHOLDER = /\{\w+\}/g;

// `{year}年{month}月计划` renders the localized month name, so it intentionally
// receives `{monthName}` instead of a numeric `{month}` in en/es/fr.
const extraPlaceholders = new Set(["monthName"]);
const missingPlaceholders: Record<string, string[]> = {
  "{year}年{month}月计划": ["{month}"],
};

describe("locale dictionaries", () => {
  it("cover exactly the same keys as English, in the same order", () => {
    const englishKeys = Object.keys(en);
    for (const [name, dictionary] of dictionaries) {
      expect(Object.keys(dictionary), name).toEqual(englishKeys);
    }
  });

  it("have no empty values", () => {
    for (const [name, dictionary] of dictionaries) {
      expect(Object.keys(dictionary), name).toHaveLength(Object.keys(en).length);
      for (const [key, value] of Object.entries(dictionary)) {
        expect(value.trim(), `${name}: ${key}`).not.toBe("");
      }
    }
  });

  it("keep the placeholders of their source keys", () => {
    for (const [name, dictionary] of dictionaries) {
      for (const [key, value] of Object.entries(dictionary)) {
        const keyPlaceholders: string[] = key.match(PLACEHOLDER) ?? [];
        const used: string[] = value.match(PLACEHOLDER) ?? [];
        for (const placeholder of used) {
          if (extraPlaceholders.has(placeholder.slice(1, -1))) continue;
          expect(keyPlaceholders, `${name}: ${key} -> ${value}`).toContain(placeholder);
        }
        const allowedMissing: string[] = missingPlaceholders[key] ?? [];
        const missing = keyPlaceholders.filter(
          (placeholder) => !used.includes(placeholder) && !allowedMissing.includes(placeholder),
        );
        expect(missing, `${name}: ${key} -> ${value}`).toEqual([]);
      }
    }
  });

  it("do not leave Chinese text in English, Spanish or French", () => {
    const han = /[\u3400-\u9fff]/;
    for (const [name, dictionary] of [
      ["Spanish", es],
      ["French", fr],
    ] as const) {
      for (const [key, value] of Object.entries(dictionary)) {
        expect(han.test(value), `${name}: ${key} -> ${value}`).toBe(false);
      }
    }
    for (const [key, value] of Object.entries(en)) {
      expect(han.test(value), `English: ${key} -> ${value}`).toBe(false);
    }
  });
});
