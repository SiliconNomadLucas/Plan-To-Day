import { normalizePath, Notice, Plugin } from "obsidian";

import {
  ObsidianTodoSettings,
  ObsidianTodoSettingTab,
  DEFAULT_SETTINGS,
} from "./src/settings";

import { logger, LogLevel } from "./src/utils/logger";

import { TaskService } from "./src/services/TaskService";
import { ListService } from "./src/services/ListService";
import { TagService } from "./src/services/TagService";
import { GroupService } from "./src/services/GroupService";
import { RecurrenceSeriesService } from "./src/services/RecurrenceSeriesService";
import { DataSyncCoordinator } from "./src/services/DataSyncCoordinator";
import type { DataSyncReloadResult } from "./src/models/DataSyncReloadResult";
import type { SyncDataFile } from "./src/models/SyncDataFile";

import { TodoView, VIEW_TYPE_TODO } from "./src/views/TodoView";
import { TodoNavView, VIEW_TYPE_TODO_NAV } from "./src/views/TodoNavView";
import { TodoDetailSidebarView, VIEW_TYPE_TODO_DETAIL } from "./src/views/TodoDetailSidebarView";
import { StatsService } from "./src/services/StatsService";
import { isTodoLanguage, setLanguage, t } from "./src/i18n";
import type { ViewNav } from "./src/views/TodoView";
import type { PlanKind } from "./src/models/Task";
import { OnboardingModal } from "./src/ui/OnboardingModal";
import { ConfirmModal } from "./src/ui/TaskEditModals";
import { inspectDataFolderSwitch, migrateDataFolder } from "./src/services/DataFolderMigration";
import { loadLegacySettings } from "./src/utils/legacy-settings";
import { isRecord } from "./src/utils/validation";
import { openPluginSettings } from "./src/utils/obsidian-settings";

export default class ObsidianTodoPlugin extends Plugin {
  settings: ObsidianTodoSettings;

  taskService!: TaskService;
  listService!: ListService;
  tagService!: TagService;
  groupService!: GroupService;
  recurrenceSeriesService!: RecurrenceSeriesService;
  statsService!: StatsService;
  todoView?: TodoView;
  activateNav?: (nav: ViewNav) => Promise<void>;
  activateList?: (listId: string) => Promise<void>;
  activatePlan?: (kind: PlanKind) => Promise<void>;
  showMobilePanel?: (panel: "nav" | "main" | "detail") => void;
  private recurrenceRefreshInFlight = false;
  private freshInstall = false;
  private onboardingModal: OnboardingModal | null = null;
  private dataSyncCoordinator?: DataSyncCoordinator;
  /** Folder the services actually read and write; settings.todoFolder only mirrors it. */
  private dataFolder = "";
  private unloading = false;

  async onload(): Promise<void> {
    await this.loadSettings();
    setLanguage(this.settings.language);
    this.dataFolder = normalizePath(this.settings.todoFolder.trim()) || DEFAULT_SETTINGS.todoFolder;
    if (this.settings.todoFolder !== this.dataFolder) {
      this.settings.todoFolder = this.dataFolder;
      await this.saveSettings();
    }
    logger.info("Plan to Day loaded");

    this.listService = new ListService(this.app.vault, this.dataFolder, this.settings.defaultListName);
    this.recurrenceSeriesService = new RecurrenceSeriesService(this.app.vault, this.dataFolder);
    await this.recurrenceSeriesService.init();
    this.tagService = new TagService(this.app.vault, this.dataFolder);
    await this.tagService.init();
    this.taskService = new TaskService(
      this.app.vault,
      this.dataFolder,
      this.recurrenceSeriesService,
      () => new Notice(t("任务备份失败，本次保存仍会继续")),
      (tagId) => {
        const tag = this.tagService.getById(tagId);
        return !!tag?.isDefault && tag.sortOrder < 2;
      },
    );
    await this.taskService.init();
    this.registerInterval(window.setInterval(() => {
      if (this.recurrenceRefreshInFlight) return;
      this.recurrenceRefreshInFlight = true;
      void this.taskService.refreshRecurrenceInstances()
        .then(async (created) => {
          if (created > 0) await this.refreshView();
        })
        .catch((error) => console.error("Failed to refresh recurring tasks:", error))
        .finally(() => { this.recurrenceRefreshInFlight = false; });
    }, 60 * 60 * 1000));
    await this.listService.init();
    this.groupService = new GroupService(this.app.vault, this.dataFolder);
    await this.groupService.init();
    this.statsService = new StatsService(this.taskService, this.tagService, this.listService);
    this.dataSyncCoordinator = new DataSyncCoordinator(
      this.app.vault,
      this.dataFolder,
      (files) => this.reloadSyncedData(files),
      () => this.refreshSyncedViews(),
      () => this.canRefreshSyncedViews(),
    );

    this.addSettingTab(new ObsidianTodoSettingTab(this.app, this));
    this.registerView(VIEW_TYPE_TODO, (leaf) => new TodoView(leaf, this));
    this.registerView(VIEW_TYPE_TODO_NAV, (leaf) => new TodoNavView(leaf, this));
    this.registerView(VIEW_TYPE_TODO_DETAIL, (leaf) => new TodoDetailSidebarView(leaf, this));

    this.addRibbonIcon("check-square", "Plan to Day", async () => {
      await this.activateView();
    });

    this.addCommand({
      id: "open-todo-tab",
      name: "Open task view",
      callback: async () => {
        await this.activateView();
      },
    });

    this.addCommand({
      id: "quick-add-task",
      name: "Quick add task",
      callback: async () => {
        await this.activateView();
        const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_TODO);
        const view = leaves[0]?.view;
        if (view instanceof TodoView) {
          await view.promptQuickCreate();
        }
      },
    });

    // Wire up sidebar nav callbacks
    this.activateNav = async (nav: ViewNav) => { if (this.todoView) await this.todoView.activateNavFromExternal(nav); };
    this.activateList = async (listId: string) => { if (this.todoView) await this.todoView.activateListFromExternal(listId); };
    this.activatePlan = async (kind: PlanKind) => { if (this.todoView) await this.todoView.activatePlanFromExternal(kind); };
    this.showMobilePanel = (panel) => { if (this.todoView) this.todoView.showMobilePanelFromExternal(panel); };

    this.app.workspace.onLayoutReady(async () => {
      if (this.unloading) return;
      if (this.dataSyncCoordinator) this.addChild(this.dataSyncCoordinator);
      await this.openStartupViews();
      // The guide now opens with the main view instead of on install, so a missing
      // data folder can be reported right away.
      void this.warnMissingDataFolder();
    });
  }

  /**
   * A data folder that was moved by hand (or configured to a path that never existed) would only
   * fail on the first write. Point the user at the settings tab instead.
   */
  private async warnMissingDataFolder(): Promise<void> {
    if (this.freshInstall || this.settings.todoFolder === DEFAULT_SETTINGS.todoFolder) return;
    if (this.app.vault.getAbstractFileByPath(this.dataFolder)) return;
    try {
      const openSettings = await new ConfirmModal(
        this.app,
        t(`数据文件夹「${this.dataFolder}」不存在。若已手动迁移，请在设置中重新选择数据文件夹，否则新建任务会失败。`),
        t("打开设置"),
        t("稍后"),
        false,
      ).openAndConfirm();
      if (openSettings) openPluginSettings(this.app, this.manifest.id);
    } catch (error) {
      logger.error("Failed to warn about the missing data folder:", error);
    }
  }

  private async openStartupViews(): Promise<void> {
    // The desktop view already contains its own navigation; the side navigation is mobile-only.
    const isMobile = window.innerWidth <= 600 || document.body.hasClass("is-mobile");
    if (isMobile) {
      const navLeaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_TODO_NAV);
      if (!navLeaves.length) {
        const navLeaf = await this.app.workspace.ensureSideLeaf(VIEW_TYPE_TODO_NAV, "left", { active: false, reveal: false });
        if (navLeaf) {
          await navLeaf.setViewState({ type: VIEW_TYPE_TODO_NAV, active: false });
        }
      }
    } else {
      for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TODO_NAV)) {
        leaf.detach();
      }
    }
    if (!this.settings.autoOpenOnStartup) return;
    await this.activateView();
  }

  onunload(): void {
    this.unloading = true;
    logger.info("Plan to Day unloaded");
  }

  /** 全部重置：清空内存数据 → 删除磁盘文件（绕过 Vault 缓存）→ 重新初始化 → 刷新视图 */
  async resetAllData(): Promise<void> {
    await this.dataSyncCoordinator?.pause();
    try {
      await this.resetAllDataWhileSyncPaused();
    } finally {
      this.dataSyncCoordinator?.resume();
    }
  }

  private async resetAllDataWhileSyncPaused(): Promise<void> {
    const folder = this.dataFolder;
    const dataFiles = ["database.json", "lists.json", "tags.json", "groups.json", "recurrence-series.json"];

    // 1. 清空所有服务的文件缓存，防止后续 init() 读到缓存中的旧数据
    this.taskService.clearCache();
    this.listService.clearCache();
    this.tagService.clearCache();
    this.groupService.clearCache();
    this.recurrenceSeriesService.clearCache();

    // 2. 用 adapter.remove() 删除磁盘文件（绕过 Vault 的 TFile 元数据和事件系统）
    for (const f of dataFiles) {
      const path = folder + "/" + f;
      try {
        if (await this.app.vault.adapter.exists(path)) {
          await this.app.vault.adapter.remove(path);
        }
      } catch (e) {
        console.error("resetAllData: failed to remove", path, e);
      }
    }

    // 3. 重新初始化所有服务（文件已删 → read 返回 null → 创建默认数据）
    await this.recurrenceSeriesService.init();
    await this.taskService.init();
    await this.listService.init();
    await this.tagService.init();
    await this.groupService.init();

    // 4. 重置视图相关设置到默认值
    this.settings.activeViewNav = DEFAULT_SETTINGS.activeViewNav;
    this.settings.selectedListId = DEFAULT_SETTINGS.selectedListId;
    this.settings.selectedTaskId = DEFAULT_SETTINGS.selectedTaskId;
    this.settings.selectedQuadrant = DEFAULT_SETTINGS.selectedQuadrant;
    this.settings.activePlanKind = DEFAULT_SETTINGS.activePlanKind;
    await this.saveSettings();

    new Notice(t("所有数据已重置"));

    // 5. 重建主视图
    await this.refreshView();
  }
  /** 刷新主视图：在已有视图上调 refreshAll，不销毁叶子 */
  /**
   * Switches the data folder at runtime. Views hold service references, so the services are
   * re-pointed and re-initialized instead of being recreated.
   */
  async changeDataFolder(target: string): Promise<boolean> {
    const raw = typeof target === "string" ? target.trim() : "";
    if (!raw) {
      new Notice(t("数据文件夹路径不能为空。"));
      return false;
    }
    const next = normalizePath(raw);
    const current = this.dataFolder;
    if (next === current) {
      this.settings.todoFolder = current;
      return true;
    }
    if (next.startsWith(current + "/") || current.startsWith(next + "/")) {
      new Notice(t("新文件夹不能与当前数据文件夹互相嵌套。"));
      return false;
    }

    const decision = await inspectDataFolderSwitch(this.app.vault, current, next);
    if (decision.kind === "migrate") {
      const confirmed = await new ConfirmModal(
        this.app,
        "将把「" + current + "」的数据迁移到「" + next + "」，原文件夹会保留。确认继续？",
      ).openAndConfirm();
      if (!confirmed) return false;
      try {
        await migrateDataFolder(this.app.vault, current, next);
      } catch (error) {
        logger.error("Data folder migration failed:", error);
        new Notice(t("数据迁移失败，已保留原文件夹。"));
        return false;
      }
    } else if (decision.kind === "confirm") {
      const confirmed = await new ConfirmModal(this.app, decision.message).openAndConfirm();
      if (!confirmed) return false;
    }

    if (!(await this.applyDataFolder(next))) {
      new Notice(t("数据文件夹切换失败，已恢复原路径。"));
      return false;
    }
    if (decision.kind === "switch") {
      if (decision.notice === "both-have-data") new Notice(t("新文件夹已有数据，原文件夹保留但不再写入。"));
      else if (decision.notice === "unrelated-files") new Notice(t("该文件夹中还有其它文件，插件只会写入自己的数据文件。"));
    }
    new Notice(t("数据文件夹已切换：" + next));
    return true;
  }

  /** Re-points every service at the new folder and reloads from disk, rolling back on failure. */
  private async applyDataFolder(next: string): Promise<boolean> {
    const previous = this.dataFolder;
    const currentExists = await this.app.vault.adapter.exists(previous).catch(() => false);
    if (currentExists && this.taskService.hasUnsavedChanges()) {
      try {
        await this.taskService.retrySave();
      } catch (error) {
        logger.error("Failed to flush tasks before switching data folder:", error);
        new Notice(t("有未保存的改动未能写入原文件夹，已取消切换。"));
        return false;
      }
    }
    // Writes against a folder that no longer exists would recreate it in the vault root, and
    // the pending edits could not be stored anywhere anyway; switching keeps disk as truth.
    if (!currentExists && this.taskService.hasUnsavedChanges()) {
      const confirmed = await new ConfirmModal(
        this.app,
        "原数据文件夹已不存在，还有未保存的改动。切换后将以目标文件夹的数据为准，这些改动会丢失。确认继续？",
      ).openAndConfirm();
      if (!confirmed) return false;
    }

    await this.dataSyncCoordinator?.pause();
    try {
      this.dataFolder = next;
      this.repointServices(next);
      await this.initializeDataServices();
      this.settings.todoFolder = next;
      await this.saveSettings();
    } catch (error) {
      logger.error("Failed to switch data folder:", error);
      this.dataFolder = previous;
      try {
        this.repointServices(previous);
        await this.initializeDataServices();
      } catch (restoreError) {
        logger.error("Failed to restore the previous data folder:", restoreError);
        this.settings.todoFolder = previous;
        this.dataSyncCoordinator?.resume();
        return false;
      }
      this.settings.todoFolder = previous;
      this.dataSyncCoordinator?.resume();
      return false;
    }
    this.dataSyncCoordinator?.resume();
    await this.refreshView();
    return true;
  }

  private repointServices(folder: string): void {
    this.taskService.setFolder(folder);
    this.listService.setFolder(folder);
    this.tagService.setFolder(folder);
    this.groupService.setFolder(folder);
    this.recurrenceSeriesService.setFolder(folder);
    this.dataSyncCoordinator?.setFolder(folder);
  }

  /** Same order as onload: recurrence series and tags are read by task initialization. */
  private async initializeDataServices(): Promise<void> {
    await this.recurrenceSeriesService.init();
    await this.tagService.init();
    await this.taskService.init();
    await this.listService.init();
    await this.groupService.init();
  }

  async refreshView(): Promise<void> {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_TODO);
    for (const leaf of leaves) {
      const view = leaf.view;
      if (view instanceof TodoView && typeof view.refreshAll === "function") {
        if (typeof view.refreshLanguageLabels === "function") view.refreshLanguageLabels();
        await view.refreshAll();
        return;
      }
    }
  }

  /**
   * 刷新已打开的日程视图（设置页切换「显示农历 / 每日重复任务」后调用）。
   * 没有打开日程时什么也不做，因此不会影响其它视图。
   */
  refreshScheduleViews(): void {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TODO)) {
      if (leaf.view instanceof TodoView) leaf.view.refreshScheduleIfActive();
    }
  }

  private canRefreshSyncedViews(): boolean {
    const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_TODO);
    return !document.querySelector(".modal-container") && leaves.every((leaf) =>
      !(leaf.view instanceof TodoView) || leaf.view.canRefreshFromExternalChange(),
    );
  }

  private async reloadSyncedData(files: readonly SyncDataFile[]): Promise<DataSyncReloadResult> {
    const reloaders = [
      ["recurrence-series.json", () => this.recurrenceSeriesService.reloadFromDisk()],
      ["tags.json", () => this.tagService.reloadFromDisk()],
      ["groups.json", () => this.groupService.reloadFromDisk()],
      ["lists.json", () => this.listService.reloadFromDisk()],
      ["database.json", () => this.taskService.reloadFromDisk()],
    ] as const satisfies readonly [SyncDataFile, () => Promise<{ status: string }>][];
    const requested = new Set(files);
    const retryFiles: SyncDataFile[] = [];
    let changed = false;

    for (const [file, reload] of reloaders) {
      if (!requested.has(file)) continue;
      try {
        const result = await reload();
        if (result.status === "reloaded") changed = true;
        else if (result.status === "missing" || result.status === "deferred") retryFiles.push(file);
      } catch (error) {
        logger.warn("Failed to reload synced data file:", file, error);
        retryFiles.push(file);
      }
    }

    return {
      status: changed ? "reloaded" : retryFiles.length > 0 ? "deferred" : "unchanged",
      retryFiles,
    };
  }

  private async refreshSyncedViews(): Promise<boolean> {
    if (this.unloading) return true;
    if (!this.canRefreshSyncedViews()) return false;
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TODO)) {
      if (leaf.view instanceof TodoView && !(await leaf.view.refreshFromExternalChange())) return false;
    }
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_TODO_NAV)) {
      if (leaf.view instanceof TodoNavView) {
        const scroll = leaf.view.contentEl.scrollTop;
        await leaf.view.renderNav();
        leaf.view.contentEl.scrollTop = scroll;
      }
    }
    return true;
  }

  async refreshLanguage(): Promise<void> {
    setLanguage(this.settings.language);
    await this.refreshView();
    if (window.innerWidth <= 600 || document.body.hasClass("is-mobile")) {
      const navLeaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_TODO_NAV);
      for (const leaf of navLeaves) {
        const view = leaf.view;
        if (view instanceof TodoNavView) await view.renderNav();
      }
    }
  }

  async activateView(): Promise<void> {
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE_TODO);
    if (existing.length) {
      await this.app.workspace.revealLeaf(existing[0]);
      return;
    }

    const leaf = this.app.workspace.getLeaf("tab");
    if (!leaf) {
      return;
    }

    await leaf.setViewState({ type: VIEW_TYPE_TODO, active: true });
    await this.app.workspace.revealLeaf(leaf);
  }

  async loadSettings(): Promise<void> {
    const rawSettings: unknown = await this.loadData();
    if (rawSettings !== null && rawSettings !== undefined && !isRecord(rawSettings)) {
      throw new Error("Invalid plugin settings: expected an object");
    }
    const savedSettings = isRecord(rawSettings) ? rawSettings : null;
    const hasSavedSettings = savedSettings && Object.keys(savedSettings).length > 0;
    const legacySettings = hasSavedSettings
      ? null
      : await loadLegacySettings(this.app.vault.adapter, this.app.vault.configDir);
    this.freshInstall = !hasSavedSettings && !legacySettings;
    this.settings = Object.assign({}, DEFAULT_SETTINGS, legacySettings, savedSettings);
    if (!isTodoLanguage(this.settings.language)) this.settings.language = DEFAULT_SETTINGS.language;
    if (legacySettings) await this.saveSettings();

    if (this.settings.sortConfig && (this.settings.sortConfig.primary.field as string) === "manual") {
      this.settings.sortConfig = {
        primary: { field: "importance", direction: "desc" },
        secondary: { field: "createdAt", direction: "desc" },
      };
      await this.saveSettings();
    }
    const levels: Record<string, LogLevel> = { DEBUG: LogLevel.DEBUG, INFO: LogLevel.INFO, WARN: LogLevel.WARN, ERROR: LogLevel.ERROR };
    logger.setLevel(levels[this.settings.logLevel] ?? LogLevel.ERROR);
  }

  async saveSettings(): Promise<void> {
    await this.saveData(this.settings);
  }

  async onExternalSettingsChange(): Promise<void> {
    const savedSettings: unknown = await this.loadData();
    if (this.unloading || !isRecord(savedSettings)) return;
    // Only reconcile list selection here; other navigation keeps its existing behavior.
    const currentListId = this.settings.selectedListId;
    if (currentListId && this.listService.getById(currentListId)) return;
    const syncedListId = savedSettings.selectedListId;
    if (typeof syncedListId === "string" && this.listService.getById(syncedListId)) {
      this.settings.selectedListId = syncedListId;
      this.settings.activeViewNav = "all";
      await this.refreshView();
    } else if (currentListId) {
      this.settings.selectedListId = null;
      this.settings.activeViewNav = "all";
      await this.refreshView();
    }
  }

  /**
   * Shows the quick guide the first time the main view opens. Called by the view
   * itself instead of by onLayoutReady: the guide should accompany the interface it
   * explains, not appear the moment the plugin is enabled.
   */
  maybeShowOnboarding(): void {
    if (this.settings.onboardingCompleted || this.onboardingModal) return;
    this.openOnboarding();
  }

  openOnboarding(): void {
    if (this.onboardingModal) return;
    const modal = new OnboardingModal(
      this.app,
      {
        getDataFolder: () => this.dataFolder,
        getBirthday: () => this.settings.birthday,
        getAutoOpenOnStartup: () => this.settings.autoOpenOnStartup,
        saveBasics: async ({ birthday, autoOpenOnStartup }) => {
          this.settings.birthday = birthday;
          this.settings.autoOpenOnStartup = autoOpenOnStartup;
          await this.saveSettings();
        },
        changeDataFolder: (folder) => this.changeDataFolder(folder),
      },
      async () => {
        this.onboardingModal = null;
        this.settings.onboardingCompleted = true;
        await this.saveSettings();
      },
    );
    this.onboardingModal = modal;
    modal.open();
  }
}
