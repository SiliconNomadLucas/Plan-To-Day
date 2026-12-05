import { App, ItemView, Modal, setIcon, WorkspaceLeaf } from "obsidian";
import type ObsidianTodoPlugin from "../../main";
import type { ViewNav } from "./TodoView";
import type { PlanKind } from "../models/Task";
import { isSpanish, localizeDom, t } from "../i18n";
import { openPluginSettings } from "../utils/obsidian-settings";
import { runAsyncAction } from "../utils/async-action";

export const VIEW_TYPE_TODO_NAV = "plan-to-day-nav";

export class TodoNavView extends ItemView {
  private plugin: ObsidianTodoPlugin;

  constructor(leaf: WorkspaceLeaf, plugin: ObsidianTodoPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string { return VIEW_TYPE_TODO_NAV; }
  getDisplayText(): string { return isSpanish() ? t("任务导航") : "Todo"; }
  getIcon(): string { return "check-square"; }

  async onOpen(): Promise<void> {
    await this.renderNav();
  }

  async onClose(): Promise<void> {
    this.contentEl.empty();
  }

  private collapseSidebar(): void {
    // On mobile, collapse the left sidebar after nav action
    if (window.innerWidth <= 600) {
      this.app.workspace.leftSplit.collapse();
    }
  }

  async renderNav(): Promise<void> {
    this.contentEl.empty();
    this.contentEl.addClass("todo-sidebar-nav");

    const activeNav = this.plugin.settings.activeViewNav;
    const selectedListId = this.plugin.settings.selectedListId;

    const views: { key: ViewNav; label: string; icon: string }[] = [
      { key: "myday", label: "\u6211\u7684\u4e00\u5929", icon: "sun" },
      { key: "all", label: "\u6240\u6709\u4efb\u52a1", icon: "list-checks" },
      { key: "inbox", label: "\u4efb\u52a1", icon: "inbox" },
      { key: "schedule", label: "\u6211\u7684\u65e5\u7a0b", icon: "calendar" },
    ];
    for (const v of views) {
      const item = this.contentEl.createDiv({ cls: "todo-nav-item" + (!selectedListId && activeNav === v.key ? " active" : "") });
      const iconEl = item.createSpan({ cls: "todo-nav-icon" });
      setIcon(iconEl, v.icon);
      item.createSpan({ text: t(v.label) });
      item.addEventListener("click", () => { runAsyncAction((async () => {
        if (this.plugin.activateNav) await this.plugin.activateNav(v.key);
        this.collapseSidebar();
        await this.renderNav();
      })(), "TodoNavView interaction"); });
    }

    // Plan group
    const planGroup = this.contentEl.createDiv({ cls: "todo-nav-group" });
    const planHeader = planGroup.createDiv({ cls: "todo-nav-group-header" });
    const planIcon = planHeader.createSpan();
    setIcon(planIcon, "calendar-days");
    planHeader.createSpan({ cls: "todo-nav-group-name", text: t("我的计划") });
    const planList = planGroup.createDiv({ cls: "todo-nav-group-list" });
    planList.toggleClass("todo-is-hidden", this.plugin.settings.planGroupCollapsed);

    const planItems: { name: string; kind: PlanKind; icon: string }[] = [
      { name: "\u4eba\u751f\u8ba1\u5212", kind: "life", icon: "globe" },
      { name: "\u5e74\u5ea6\u8ba1\u5212", kind: "year", icon: "calendar-check" },
      { name: "\u6708\u5ea6\u8ba1\u5212", kind: "month", icon: "timer" },
    ];
    for (const pi of planItems) {
      const item = planList.createDiv({ cls: "todo-nav-item todo-plan-item" });
      const piIcon = item.createSpan({ cls: "todo-nav-icon" });
      setIcon(piIcon, pi.icon);
      item.createSpan({ text: t(pi.name) });
      item.addEventListener("click", () => { runAsyncAction((async () => {
        if (this.plugin.activatePlan) await this.plugin.activatePlan(pi.kind);
        this.collapseSidebar();
        await this.renderNav();
      })(), "TodoNavView interaction"); });
    }
    planHeader.addEventListener("click", () => {
      this.plugin.settings.planGroupCollapsed = !this.plugin.settings.planGroupCollapsed;
      planList.toggleClass("todo-is-hidden", this.plugin.settings.planGroupCollapsed);
      void this.plugin.saveSettings();
    });

    // Quadrant group
    const qGroup = this.contentEl.createDiv({ cls: "todo-nav-group" });
    const qHeader = qGroup.createDiv({ cls: "todo-nav-group-header" });
    const qIcon = qHeader.createSpan();
    setIcon(qIcon, "layout-grid");
    qHeader.createSpan({ cls: "todo-nav-group-name", text: t("四象限") });
    const qList = qGroup.createDiv({ cls: "todo-nav-group-list" });
    qList.toggleClass("todo-is-hidden", this.plugin.settings.quadrantGroupCollapsed);

    const quadrantDefs = [
      { key: "\u91cd\u8981\u7d27\u6025", icon: "alarm-clock" },
      { key: "\u91cd\u8981\u4e0d\u7d27\u6025", icon: "calendar-check" },
      { key: "\u4e0d\u91cd\u8981\u7d27\u6025", icon: "bell" },
      { key: "\u4e0d\u91cd\u8981\u4e0d\u7d27\u6025", icon: "coffee" },
    ];
    for (const qd of quadrantDefs) {
      const qItem = qList.createDiv({ cls: "todo-nav-item todo-quadrant-item" + (this.plugin.settings.selectedQuadrant === qd.key ? " active" : "") });
      const qdIcon = qItem.createSpan({ cls: "todo-nav-icon" });
      setIcon(qdIcon, qd.icon);
      qItem.createSpan({ text: t(qd.key) });
      qItem.addEventListener("click", () => { runAsyncAction((async () => {
        this.plugin.settings.selectedQuadrant = qd.key;
        this.plugin.settings.activeViewNav = "all";
        this.plugin.settings.selectedListId = null;
        await this.plugin.saveSettings();
        if (this.plugin.activateNav) await this.plugin.activateNav("all");
        this.collapseSidebar();
        await this.renderNav();
      })(), "TodoNavView interaction"); });
    }
    qHeader.addEventListener("click", () => {
      this.plugin.settings.quadrantGroupCollapsed = !this.plugin.settings.quadrantGroupCollapsed;
      qList.toggleClass("todo-is-hidden", this.plugin.settings.quadrantGroupCollapsed);
      void this.plugin.saveSettings();
    });

    // Lists separator
    this.contentEl.createDiv({ cls: "todo-sidebar-nav-sep" });
    // Lists
    const listSection = this.contentEl.createDiv({ cls: "todo-nav-section todo-sidebar-nav-list-section" });
    const lists = this.plugin.listService.getActive().filter((list) => !list.isDefault);
    const groups = this.plugin.groupService.getAll();
    const ungrouped = lists.filter((list) => !list.groupId);
    const grouped = new Map<string, typeof lists>();
    for (const l of lists) {
      if (l.groupId) {
        if (!grouped.has(l.groupId)) grouped.set(l.groupId, []);
        grouped.get(l.groupId)!.push(l);
      }
    }
    for (const g of groups) {
      const gLists = grouped.get(g.id) || [];
      if (gLists.length === 0) continue;
      const gEl = listSection.createDiv({ cls: "todo-nav-group" });
      const gHeader = gEl.createDiv({ cls: "todo-nav-group-header" });
      const arrow = gHeader.createSpan({ cls: "todo-nav-group-arrow" + (g.isCollapsed ? " collapsed" : ""), text: "\u25bc" });
      gHeader.createSpan({ cls: "todo-nav-group-name", text: g.name });
      const gList = gEl.createDiv({ cls: "todo-nav-group-list" });
      gList.toggleClass("todo-is-hidden", g.isCollapsed);
      for (const l of gLists) {
        const lItem = gList.createDiv({ cls: "todo-nav-item" + (selectedListId === l.id ? " active" : ""), attr: { "data-list-id": l.id } });
        const lIcon = lItem.createSpan({ cls: "todo-nav-icon" });
        setIcon(lIcon, l.icon || "list");
        lItem.createSpan({ text: l.name });
        lItem.addEventListener("click", () => { runAsyncAction((async () => {
          if (this.plugin.activateList) await this.plugin.activateList(l.id);
          await this.renderNav();
        })(), "TodoNavView interaction"); });
      }
      gHeader.addEventListener("click", () => { runAsyncAction((async () => {
        await this.plugin.groupService.toggleCollapse(g.id);
        g.isCollapsed = !g.isCollapsed;
        gList.toggleClass("todo-is-hidden", g.isCollapsed);
        arrow.toggleClass("collapsed", g.isCollapsed);
      })(), "TodoNavView interaction"); });
    }
    for (const l of ungrouped) {
      const lItem = listSection.createDiv({ cls: "todo-nav-item" + (selectedListId === l.id ? " active" : ""), attr: { "data-list-id": l.id } });
      const lIcon = lItem.createSpan({ cls: "todo-nav-icon" });
      setIcon(lIcon, l.icon || "list");
      lItem.createSpan({ text: l.name });
      lItem.addEventListener("click", () => { runAsyncAction((async () => {
        if (this.plugin.activateList) await this.plugin.activateList(l.id);
        this.collapseSidebar();
        await this.renderNav();
      })(), "TodoNavView interaction"); });
    }

    // Add list button
    const addBtn = listSection.createDiv({ cls: "todo-nav-item todo-nav-add" });
    addBtn.createSpan({ text: "+ " + t("新建列表") });
    addBtn.addEventListener("click", () => { runAsyncAction((async () => {
      const prompt = new PromptModal(this.app, "\u8f93\u5165\u5217\u8868\u540d\u79f0");
      const name = await prompt.openAndGetValue();
      if (name) {
        await this.plugin.listService.create({ name });
        await this.renderNav();
      }
    })(), "TodoNavView interaction"); });

    // Bottom actions shared with the desktop navigation.
    const settingsContainer = this.contentEl.createDiv({ cls: "todo-nav-settings" });
    const settingsBtn = settingsContainer.createDiv({ cls: "todo-nav-settings-btn" });
    setIcon(settingsBtn, "settings");
    settingsBtn.title = t("设置");
    settingsBtn.addEventListener("click", () => {
      openPluginSettings(this.app, "plan-to-day");
    });

    const reviewBtn = settingsContainer.createDiv({ cls: "todo-nav-settings-btn" });
    setIcon(reviewBtn, "bar-chart-2");
    reviewBtn.title = t("统计");
    reviewBtn.addEventListener("click", () => { runAsyncAction((async () => {
      if (this.plugin.activateNav) await this.plugin.activateNav("review");
      this.collapseSidebar();
      await this.renderNav();
    })(), "TodoNavView interaction"); });

    const trashBtn = settingsContainer.createDiv({ cls: "todo-nav-settings-btn" });
    setIcon(trashBtn, "trash-2");
    trashBtn.title = t("回收站");
    trashBtn.addEventListener("click", () => { runAsyncAction((async () => {
      if (this.plugin.activateNav) await this.plugin.activateNav("trash");
      this.collapseSidebar();
      await this.renderNav();
    })(), "TodoNavView interaction"); });

    const addGroupBtn = settingsContainer.createDiv({ cls: "todo-nav-settings-btn" });
    setIcon(addGroupBtn, "folder-plus");
    addGroupBtn.title = t("新建分组");
    addGroupBtn.addEventListener("click", () => { runAsyncAction((async () => {
      const prompt = new PromptModal(this.app, "输入分组名称");
      const name = await prompt.openAndGetValue();
      if (name) {
        await this.plugin.groupService.create({ name });
        await this.renderNav();
      }
    })(), "TodoNavView interaction"); });
    localizeDom(this.contentEl);
  }
}

class PromptModal extends Modal {
  private promptText: string;
  private resolve!: (value: string | null) => void;
  private value = "";
  constructor(app: App, promptText: string) { super(app); this.promptText = t(promptText); }
  onOpen(): void {
    this.contentEl.createEl("p", { text: this.promptText });
    const input = this.contentEl.createEl("input");
    input.placeholder = this.promptText;
    input.addEventListener("input", () => { this.value = input.value; });
    input.addEventListener("keydown", (ev) => { if (ev.key === "Enter") { this.resolve(input.value.trim()); this.close(); } });
    const actions = this.contentEl.createDiv({ cls: "todo-prompt-actions" });
    actions.createEl("button", { text: t("\u53d6\u6d88") }).addEventListener("click", () => { this.resolve(null); this.close(); });
    actions.createEl("button", { text: t("\u786e\u8ba4"), cls: "mod-cta" }).addEventListener("click", () => { this.resolve(input.value.trim()); this.close(); });
    window.setTimeout(() => input.focus(), 30);
  }
  onClose(): void { this.contentEl.empty(); }
  async openAndGetValue(): Promise<string | null> { return new Promise<string | null>((resolve) => { this.resolve = resolve; this.open(); }); }
}
