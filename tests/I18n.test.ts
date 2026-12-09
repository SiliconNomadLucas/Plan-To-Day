import { afterEach, describe, expect, it } from "vitest";
import { localizedPeriodLabel, localizedSubGroupLabel } from "../src/utils/plan-labels";
import { formatRecurrenceDisplay } from "../src/utils/recurrence";
import { formatReviewTitle } from "../src/utils/review";
import { buildMonthlyReviewTrend, buildWeeklyReviewTrend } from "../src/utils/review-data";
import {
  formatMonthDay,
  formatMonthTitle,
  formatNumericDate,
  formatTaskDate,
  getLanguage,
  getLocale,
  isChinese,
  isTodoLanguage,
  languageLabel,
  message,
  pluralMessage,
  setLanguage,
  systemTagName,
  t,
  weekdayLabels,
} from "../src/i18n";

afterEach(() => setLanguage("zh"));

describe("language selection and fallbacks", () => {
  it("supports six languages and rejects unknown values", () => {
    for (const language of ["zh", "zh-TW", "en", "es", "ja", "fr"] as const) {
      setLanguage(language);
      expect(getLanguage()).toBe(language);
    }
    setLanguage("de" as never);
    expect(getLanguage()).toBe("zh");
    expect(isTodoLanguage("ja")).toBe(true);
    expect(isTodoLanguage("de")).toBe(false);
    expect(isTodoLanguage(undefined)).toBe(false);
    expect(languageLabel("zh")).toBe("简体中文");
    expect(languageLabel("zh-TW")).toBe("繁體中文");
    expect(languageLabel("es")).toBe("Español");
    expect(languageLabel("fr")).toBe("Français");
    setLanguage("zh-TW");
    expect(isChinese()).toBe(true);
    setLanguage("ja");
    expect(isChinese()).toBe(false);
    expect(getLocale()).toBe("ja-JP");
  });
});

describe("date formatting", () => {
  it("formats task dates with a localized weekday", () => {
    const iso = "2026-12-04T09:00:00";
    expect(formatTaskDate(iso, true)).toBe("2026年12月4日星期五 09:00");
    setLanguage("en");
    expect(formatTaskDate(iso, true)).toBe("Friday, December 4, 2026 09:00");
    setLanguage("es");
    expect(formatTaskDate(iso, true)).toBe("viernes, 4 de diciembre de 2026 09:00");
    setLanguage("ja");
    expect(formatTaskDate(iso, true)).toBe("2026年12月4日金曜日 09:00");
    setLanguage("fr");
    expect(formatTaskDate(iso, true)).toBe("vendredi 4 décembre 2026 09:00");
    expect(formatTaskDate("2026-12-04")).toBe("4 décembre 2026");
  });

  it("formats month titles, month days and numeric dates", () => {
    const december = new Date(2026, 11, 4);
    expect(formatMonthTitle(december)).toBe("2026年12月");
    expect(formatMonthDay(december)).toBe("12月4日");
    setLanguage("en");
    expect(formatMonthTitle(december)).toBe("December 2026");
    expect(formatMonthDay(december)).toBe("December 4");
    expect(formatNumericDate(december)).toBe("12/4");
    setLanguage("es");
    expect(formatMonthTitle(december)).toBe("diciembre de 2026");
    expect(formatMonthDay(december)).toBe("4 de diciembre");
    expect(formatNumericDate(december)).toBe("4/12");
    setLanguage("ja");
    expect(formatMonthTitle(december)).toBe("2026年12月");
    setLanguage("fr");
    expect(formatMonthTitle(december)).toBe("décembre 2026");
    expect(formatMonthDay(december)).toBe("4 décembre");
  });

  it("builds weekday headers for Monday-first calendars", () => {
    expect(weekdayLabels(1, "narrow")).toEqual(["一", "二", "三", "四", "五", "六", "日"]);
    setLanguage("en");
    expect(weekdayLabels(1, "narrow")).toEqual(["M", "T", "W", "T", "F", "S", "S"]);
    setLanguage("es");
    expect(weekdayLabels(1, "narrow")).toEqual(["L", "M", "X", "J", "V", "S", "D"]);
    setLanguage("ja");
    expect(weekdayLabels(1, "narrow")).toEqual(["月", "火", "水", "木", "金", "土", "日"]);
    setLanguage("fr");
    expect(weekdayLabels(1, "narrow")).toEqual(["L", "M", "M", "J", "V", "S", "D"]);
  });
});

describe("translations", () => {
  it("translates in every language", () => {
    expect(t("任务")).toBe("任务");
    setLanguage("zh-TW");
    expect(t("回收站")).toBe("垃圾桶");
    setLanguage("en");
    expect(t("全部重置")).toBe("Reset Everything");
    setLanguage("es");
    expect(t("我的一天")).toBe("Mi día");
    setLanguage("ja");
    expect(t("全部重置")).toBe("すべてリセット");
    setLanguage("fr");
    expect(t("全部重置")).toBe("Tout réinitialiser");
    expect(t("My list")).toBe("My list");
  });
});

describe("messages and plural forms", () => {
  it("fills placeholders and keeps user content untouched", () => {
    setLanguage("es");
    expect(message("已保存重复任务，最近一次：{date}", { date: "2026-12-04" })).toBe(
      "Tarea recurrente guardada. Próxima: 2026-12-04",
    );
    expect(
      message("确定删除「{name}」吗？列表中的任务也会被删除。", { name: "今天 $& {name}" }),
    ).toBe('¿Eliminar "今天 $& {name}"? También se eliminarán las tareas de esta lista.');
    expect(t("创建于 ")).toBe("Creada el ");
  });

  it("selects singular and plural templates", () => {
    setLanguage("es");
    expect(pluralMessage(1, "完成 1 个任务", "完成 {count} 个任务", { count: 1 })).toBe("Completada 1 tarea");
    expect(pluralMessage(3, "完成 1 个任务", "完成 {count} 个任务", { count: 3 })).toBe("Completadas 3 tareas");
    setLanguage("en");
    expect(
      pluralMessage(5, "将删除 1 个未完成实例，已完成的保留。确定继续？", "将删除 {count} 个未完成实例，已完成的保留。确定继续？", {
        count: 5,
      }),
    ).toBe("Delete 5 unfinished instances? Completed ones are kept.");
    setLanguage("ja");
    expect(
      pluralMessage(2, "将删除 1 个未完成实例，已完成的保留。确定继续？", "将删除 {count} 个未完成实例，已完成的保留。确定继续？", {
        count: 2,
      }),
    ).toBe("未完了のインスタンスを2件削除します。完了済みは保持されます。続行しますか？");
    setLanguage("fr");
    expect(
      pluralMessage(2, "将删除 1 个未完成实例，已完成的保留。确定继续？", "将删除 {count} 个未完成实例，已完成的保留。确定继续？", {
        count: 2,
      }),
    ).toBe("2 instances non terminées seront supprimées, les instances terminées sont conservées. Continuer ?");
    setLanguage("zh");
    expect(
      pluralMessage(1, "将删除 1 个未完成实例，已完成的保留。确定继续？", "将删除 {count} 个未完成实例，已完成的保留。确定继续？", {
        count: 1,
      }),
    ).toBe("将删除 1 个未完成实例，已完成的保留。确定继续？");
  });
});

describe("plans, reviews and recurrence labels", () => {
  it("localizes period and sub-group labels", () => {
    expect(localizedPeriodLabel("quarter", "2026-Q2")).toBe("2026 Q2 计划");
    expect(localizedPeriodLabel("month", "2026-12")).toBe("2026年12月计划");
    expect(localizedPeriodLabel("year", "2026")).toBe("2026年计划");
    expect(localizedSubGroupLabel("week", "2026-W09")).toBe("W09 周计划");
    setLanguage("en");
    expect(localizedPeriodLabel("month", "2026-11")).toBe("November 2026 Month Plan");
    expect(localizedSubGroupLabel("quarter", "2026-Q2")).toBe("Q2 Quarter Plan");
    expect(localizedPeriodLabel("year", "2026")).toBe("2026 Year Plan");
    setLanguage("es");
    expect(localizedPeriodLabel("month", "2026-12")).toBe("Plan mensual de diciembre de 2026");
    expect(localizedSubGroupLabel("week", "2026-W09")).toBe("Plan de la semana 09");
    expect(localizedPeriodLabel("quarter", "2026-Q2")).toBe("Plan del trimestre 2 de 2026");
    setLanguage("fr");
    expect(localizedPeriodLabel("month", "2026-12")).toBe("Plan mensuel de décembre 2026");
    setLanguage("ja");
    expect(localizedSubGroupLabel("week", "2026-W09")).toBe("W09 週計画");
    setLanguage("zh-TW");
    expect(localizedSubGroupLabel("week", "2026-W09")).toBe("W09 週計畫");
  });

  it("localizes review titles and trends", () => {
    expect(formatReviewTitle({ year: 2021, month: 0, date: 1 }, "week")).toBe("2020年第53周 (12.28 - 1.3)");
    setLanguage("en");
    expect(formatReviewTitle({ year: 2021, month: 0, date: 1 }, "week")).toBe("2020 Week 53 (12/28 - 1/3)");
    setLanguage("es");
    expect(formatReviewTitle({ year: 2021, month: 0, date: 1 }, "week")).toBe("2020 Semana 53 (28/12 - 3/1)");
    setLanguage("zh");
    expect(formatReviewTitle({ year: 2026, month: 11, date: 4 }, "month")).toBe("2026年12月");
    expect(formatReviewTitle({ year: 2026, month: 11, date: 4 }, "day")).toBe("2026年12月4日星期五");
    expect(buildWeeklyReviewTrend([{ date: "2026-03-02", count: 1, uncompleted: 0 }])[0].label).toBe("第10周");
    expect(buildMonthlyReviewTrend([], 2026)[0].label).toBe("1月");
    setLanguage("es");
    expect(buildWeeklyReviewTrend([{ date: "2026-03-02", count: 1, uncompleted: 0 }])[0].label).toBe("Semana 10");
    expect(buildMonthlyReviewTrend([], 2026)[0].label).toMatch(/^ene/);
  });

  it("localizes recurrence descriptions", () => {
    expect(formatRecurrenceDisplay("weekly")).toBe("每周");
    expect(formatRecurrenceDisplay("custom:3:month")).toBe("每3月");
    setLanguage("es");
    expect(formatRecurrenceDisplay("weekly")).toBe("Cada semana");
    expect(formatRecurrenceDisplay("custom:3:month")).toBe("Cada 3 meses");
    setLanguage("en");
    expect(formatRecurrenceDisplay("custom:2:day")).toBe("Every 2 days");
  });
});

describe("system strings", () => {
  it("localizes default tags and surrounding text", () => {
    setLanguage("es");
    expect(systemTagName({ name: "健康", isDefault: true })).toBe("Salud");
    expect(systemTagName({ name: "健康", isDefault: false })).toBe("健康");
    setLanguage("en");
    expect(t("子任务")).toBe("Subtasks");
    expect(t("创建于 ")).toBe("Created ");
    expect(t("岁")).toBe("y.o.");
    expect(message("目标年龄：{age} 岁", { age: 30 })).toBe("Target age: 30");
    expect(t("已取消重复，删除了 {count} 个未来任务")).toBe("Repeating stopped; {count} future tasks deleted");
  });
});
