import { afterEach, describe, expect, it } from "vitest";
import { localizedPeriodLabel, localizedSubGroupLabel } from "../src/utils/plan-labels";
import { formatRecurrenceDisplay } from "../src/utils/recurrence";
import { formatReviewTitle } from "../src/utils/review";
import { buildMonthlyReviewTrend, buildWeeklyReviewTrend } from "../src/utils/review-data";
import { formatSpanishTaskDate, message, setLanguage, systemTagName, t } from "../src/i18n";

describe("Spanish translations", () => {
  afterEach(() => setLanguage("zh"));

  it("names the three languages in the current interface language", () => {
    setLanguage("zh");
    expect([t("中文"), t("英文"), t("西班牙语")]).toEqual(["中文", "英文", "西班牙语"]);
    setLanguage("en");
    expect([t("中文"), t("英文"), t("西班牙语")]).toEqual(["Chinese", "English", "Spanish"]);
    setLanguage("es");
    expect([t("中文"), t("英文"), t("西班牙语")]).toEqual(["Chino", "Inglés", "Español"]);
  });

  it("keeps Chinese unchanged and also translates text added for Spanish into English", () => {
    setLanguage("zh");
    expect(t("已在“我的一天”中")).toBe("已在“我的一天”中");
    setLanguage("en");
    expect(t("已在“我的一天”中")).toBe("In My Day");
    expect(t("我的一天")).toBe("My Day");
    setLanguage("es");
    expect(t("已在“我的一天”中")).toBe("Ya está en Mi día");
    expect(t("我的一天")).toBe("Mi día");
  });

  it("localizes task details and preserves local dates and times", () => {
    setLanguage("es");
    expect(t("开始时间：") + formatSpanishTaskDate("2026-12-04T09:00:00", true))
      .toBe("Inicio: viernes, 4 de diciembre de 2026 09:00");
    expect(t("创建于 ") + formatSpanishTaskDate("2026-12-04")).toBe("Creada el 4 de diciembre de 2026");
    expect(formatSpanishTaskDate("invalid")).toBe("");
  });

  it("localizes plans, review periods and recurrence intervals", () => {
    setLanguage("es");
    expect(localizedPeriodLabel("month", "2026-12", false)).toBe("Plan de diciembre de 2026");
    expect(localizedSubGroupLabel("week", "2026-W09", false)).toBe("Plan de la semana 09");
    expect(formatReviewTitle({ year: 2021, month: 0, date: 1 }, "week", false)).toBe("2020 Semana 53 (28/12 - 3/1)");
    expect(buildWeeklyReviewTrend([{ date: "2026-03-02", count: 1, uncompleted: 0 }], false)[0].label).toBe("Semana 10");
    expect(buildMonthlyReviewTrend([], 2026, false)[0].label).toMatch(/^ene/);
    expect(formatRecurrenceDisplay("weekly")).toBe("Cada semana");
    expect(formatRecurrenceDisplay("custom:1:week")).toBe("Cada semana");
    expect(formatRecurrenceDisplay("custom:3:month")).toBe("Cada 3 meses");
  });

  it("uses distinct labels for time of day and for tomorrow", () => {
    setLanguage("es");
    expect(t("明天")).toBe("Mañana");
    expect(t("早上")).toBe("Por la mañana");
    expect(t("下午")).toBe("Por la tarde");
    expect(t("晚上")).toBe("Por la noche");
  });

  it("keeps interpolated names intact even when they contain placeholders", () => {
    setLanguage("es");
    expect(message("添加任务到「{name}」...", { name: "今天 $& {name}" }))
      .toBe("Agregar tarea a \"今天 $& {name}\"...");
  });

  it("translates system tags but keeps user-defined text", () => {
    setLanguage("es");
    expect(t("Personal list")).toBe("Personal list");
    expect(systemTagName({ name: "健康", isDefault: true })).toBe("Salud");
    expect(systemTagName({ name: "健康" })).toBe("健康");
  });

  it("localizes task detail properties and life plan labels", () => {
    setLanguage("en");
    expect(t("子任务")).toBe("Subtasks");
    expect(t("关联文件")).toBe("Linked files");
    expect(t("创建于 ")).toBe("Created ");
    expect(t("岁")).toBe("y.o.");
    expect(message("目标年龄：{age} 岁", { age: 30 })).toBe("Target age: 30");
    expect(t("添加截止时间")).toBe("Add due date");
    expect(t("已取消重复，删除了 {count} 个未来任务")).toBe("Repeating stopped; {count} future tasks deleted");
  });

  it("writes counts naturally in confirmations", () => {
    setLanguage("es");
    expect(t("即将删除 5 个任务，此操作不可撤销。确认清空吗？"))
      .toBe("Se eliminarán 5 tareas. Esta acción no se puede deshacer. ¿Eliminar todas las tareas?");
    expect(t("即将删除 1 个任务，此操作不可撤销。确认清空吗？"))
      .toBe("Se eliminará 1 tarea. Esta acción no se puede deshacer. ¿Eliminar todas las tareas?");
    expect(t("任务『Entrega $5』有 12 个子任务，删除后子任务也将被删除。确定继续？"))
      .toBe('La tarea "Entrega $5" tiene 12 subtareas, que también se eliminarán. ¿Continuar?');
    expect(t("确定删除列表「Sprint 2」？")).toBe('¿Eliminar la lista "Sprint 2"?');
  });
});
