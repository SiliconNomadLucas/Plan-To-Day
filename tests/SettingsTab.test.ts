import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, ObsidianTodoSettingTab } from "../src/settings";
import { getLanguage, setLanguage, t } from "../src/i18n";
import { logger, LogLevel } from "../src/utils/logger";
import { Setting, TestElement } from "./mocks/obsidian";

function createTab() {
  const plugin = {
    settings: { ...DEFAULT_SETTINGS },
    saveSettings: vi.fn(async () => undefined),
    refreshLanguage: vi.fn(async () => undefined),
    refreshScheduleViews: vi.fn(),
    taskService: { getStats: () => ({ total: 0, active: 0, completed: 0, deleted: 0 }) },
    tagService: { getAll: () => [] },
  };
  const tab = new ObsidianTodoSettingTab({} as never, plugin as never);
  return { tab, plugin };
}

describe("settings tab compatibility", () => {
  afterEach(() => {
    setLanguage("zh");
    logger.setLevel(LogLevel.ERROR);
    vi.restoreAllMocks();
  });

  it("indexes the real settings in the same order as the legacy tab", () => {
    setLanguage("zh");
    const { tab } = createTab();
    const definitions = tab.getSettingDefinitions();
    const groups = definitions.filter((item) => "items" in item);

    expect(groups.map((group) => "heading" in group ? group.heading : undefined))
      .toEqual(["基本设置", "显示设置", "标签管理", "高级设置", "数据管理"]);
    const basic = groups[0];
    if (!("items" in basic)) throw new Error("Missing basic settings");
    expect(basic.items?.map((item) => "name" in item ? item.name : undefined))
      .toEqual(["数据存储文件夹", "默认列表名称", "启动时自动打开", "生日", "新手引导"]);
    const controls = groups.flatMap((group) => "items" in group ? group.items ?? [] : [])
      .filter((item) => "control" in item && item.control);
    for (const item of controls) {
      if ("control" in item && item.control) expect(tab.getControlValue(item.control.key)).not.toBeUndefined();
    }
  });

  it("persists declarative controls and refreshes after a language change", async () => {
    setLanguage("zh");
    const { tab, plugin } = createTab();
    const update = vi.spyOn(tab, "update").mockImplementation(() => undefined);

    expect(tab.getControlValue("todoFolder")).toBe("todo");
    expect(tab.getControlValue("autoOpenOnStartup")).toBe(false);
    await tab.setControlValue("autoOpenOnStartup", true);
    await tab.setControlValue("showLunarCalendar", false);
    await tab.setControlValue("logLevel", "WARN");
    await tab.setControlValue("language", "en");

    expect(plugin.settings.showLunarCalendar).toBe(false);
    expect(plugin.settings.autoOpenOnStartup).toBe(true);
    expect(plugin.settings.logLevel).toBe("WARN");
    expect(plugin.settings.language).toBe("en");
    expect(plugin.saveSettings).toHaveBeenCalledTimes(4);
    expect(plugin.refreshLanguage).toHaveBeenCalledOnce();
    // 农历开关改的是日程显示，必须立刻通知已打开的日程，不然要重载插件才生效。
    expect(plugin.refreshScheduleViews).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledOnce();
    expect(tab.getSettingDefinitions()[0]).toMatchObject({ heading: "Basic Settings" });
  });

  it("refreshes the open schedule after each daily-recurrence visibility toggle", async () => {
    setLanguage("zh");
    const { tab, plugin } = createTab();

    await tab.setControlValue("showDailyRecurringInDaySchedule", false);
    await tab.setControlValue("showDailyRecurringInWeekSchedule", false);
    await tab.setControlValue("showDailyRecurringInMonthSchedule", false);
    // 无关设置不应该触发日程重渲染。
    await tab.setControlValue("autoOpenOnStartup", true);

    expect(plugin.settings.showDailyRecurringInDaySchedule).toBe(false);
    expect(plugin.settings.showDailyRecurringInWeekSchedule).toBe(false);
    expect(plugin.settings.showDailyRecurringInMonthSchedule).toBe(false);
    expect(plugin.refreshScheduleViews).toHaveBeenCalledTimes(3);
    expect(plugin.saveSettings).toHaveBeenCalledTimes(4);
  });

  it("switches the data folder through the plugin instead of writing the path directly", async () => {
    setLanguage("zh");
    const { tab, plugin } = createTab();
    const changeDataFolder = vi.fn(async () => true);
    (plugin as unknown as { changeDataFolder: typeof changeDataFolder }).changeDataFolder = changeDataFolder;
    const update = vi.spyOn(tab, "update").mockImplementation(() => undefined);

    await tab.setControlValue("todoFolder", " 05-系统/01-plan to day ");

    expect(changeDataFolder).toHaveBeenCalledWith(" 05-系统/01-plan to day ");
    expect(plugin.saveSettings).not.toHaveBeenCalled();
    expect(update).toHaveBeenCalledOnce();
  });

  it("offers Spanish and switches between all three languages", async () => {
    const { tab, plugin } = createTab();
    vi.spyOn(tab, "update").mockImplementation(() => undefined);
    const display = tab.getSettingDefinitions()[1];
    expect(display).toMatchObject({ items: expect.arrayContaining([
      expect.objectContaining({ control: expect.objectContaining({
        key: "language", options: expect.objectContaining({ es: expect.any(String) }),
      }) }),
    ]) });

    for (const [language, label] of [["es", "Idioma"], ["en", "Language"], ["zh", "语言"]]) {
      await tab.setControlValue("language", language);
      expect(getLanguage()).toBe(language);
      expect(plugin.settings.language).toBe(language);
      expect(t("语言")).toBe(label);
    }
    expect(plugin.saveSettings).toHaveBeenCalledTimes(3);
    expect(plugin.refreshLanguage).toHaveBeenCalledTimes(3);
  });

  it("refreshes the imperative fallback when update is unavailable", async () => {
    const { tab } = createTab();
    Object.defineProperty(tab, "update", { value: undefined });
    const display = vi.spyOn(tab, "display").mockImplementation(() => undefined);

    await tab.setControlValue("language", "en");

    expect(display).toHaveBeenCalledOnce();
  });

  it("uses the available destructive button style on each supported host", () => {
    const { tab } = createTab();
    const data = tab.getSettingDefinitions()[4];
    if (!("items" in data)) throw new Error("Missing data settings");
    const clear = data.items?.[1];
    if (!clear || !("render" in clear) || typeof clear.render !== "function") throw new Error("Missing clear action");

    const modern = {
      setDestructive: vi.fn().mockReturnThis(),
      setWarning: vi.fn().mockReturnThis(),
      setButtonText: vi.fn().mockReturnThis(),
      onClick: vi.fn().mockReturnThis(),
    };
    const legacy = {
      setWarning: vi.fn().mockReturnThis(),
      setButtonText: vi.fn().mockReturnThis(),
      onClick: vi.fn().mockReturnThis(),
    };
    const settingFor = (button: unknown) => ({ addButton: (configure: (candidate: unknown) => void) => configure(button) });

    clear.render(settingFor(modern) as never, {} as never);
    clear.render(settingFor(legacy) as never, {} as never);

    expect(modern.setDestructive).toHaveBeenCalledOnce();
    expect(modern.setWarning).not.toHaveBeenCalled();
    expect(legacy.setWarning).toHaveBeenCalledOnce();
  });

  it("renders searchable tag definitions as full-width custom groups", () => {
    const { tab } = createTab();
    const tags = tab.getSettingDefinitions()[2];
    if (!("items" in tags)) throw new Error("Missing tag settings");
    const quadrant = tags.items?.[0];
    if (!quadrant || !("render" in quadrant) || typeof quadrant.render !== "function") throw new Error("Missing tag renderer");
    const setting = new Setting(new TestElement());

    quadrant.render(setting as never, {} as never);

    expect(setting.settingEl.className).toContain("todo-declarative-tag-setting");
    expect(setting.settingEl.find((element) => element.className.includes("todo-setting-tag-group-title"))?.textContent)
      .toBe("四象限标签");
  });
});
