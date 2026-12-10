import { Menu, Notice, setIcon } from "obsidian";
import type { Task, PlanKind } from "../models/Task";
import type { TodoPluginLike } from "./TodoView";
import { PlanGroupRenderer } from "./PlanGroupRenderer";
import { extractLocalDate } from "../utils/recurrence";
import { currentPeriodKey, getParentPeriodKey, getSubPeriodKeysForParent, localTodayStr } from "../utils/period";
import { shiftGoalPeriodKey, summarizeGoalPeriod, getLifeGoalsForYear } from "../utils/goal-dashboard";
import { localizedPeriodLabel, localizedSubGroupLabel } from "../utils/plan-labels";
import { formatMonthLong, localizeDom, message, systemTagName, t } from "../i18n";
import { runAsyncAction } from "../utils/async-action";
import { goalCardScrollDelta, orderGoalCards, reorderGoalCardIds } from "../utils/goal-cards";

interface GoalDashboardHost {
  getTaskListEl(): HTMLDivElement;
  getQuickContainerEl(): HTMLDivElement;
  getActivePlanKind(): PlanKind | null;
  isMobile(): boolean;
  openTask(taskId: string): Promise<void>;
  promptPlanCreate(kind: PlanKind, periodKey: string, parentId?: string, tags?: string[]): Promise<void>;
  getWeekPlanMoveOptions(goal: Task): string[];
  refreshLists(): Promise<void>;
  confirmQuarterGoal(): Promise<boolean>;
  confirmAnnualGoal(): Promise<boolean>;
}

/** 可拖拽来源目标区配置：月度=季度目标，年度=当年人生目标。 */
interface GoalLinkSource {
  parentKind: "quarter" | "life";
  childKind: "month" | "year";
  periodKey: string;
  label: string;
  emptyText: string;
  alreadyLinkedText: string;
  dropText: string;
  confirm: () => Promise<boolean>;
  tasks: Task[];
}

export class GoalDashboardRenderer {
  periodKey: string | null = null;
  private expandedGoalIds = new Set<string>();
  private goalRenderToken = 0;
  // Drag state for manual card ordering. Kept on the instance so it survives the
  // re-render that follows a drop (and so a source-goal drag never starts one).
  private draggingSourceGoal = false;
  private draggingGoalCardId: string | null = null;
  private goalDragPointerY: number | null = null;
  private goalAutoScrollFrame: number | null = null;

  constructor(
    private readonly plugin: TodoPluginLike,
    private readonly planGroupRenderer: PlanGroupRenderer,
    private readonly host: GoalDashboardHost,
  ) {}

  private get taskListEl(): HTMLDivElement { return this.host.getTaskListEl(); }
  private get quickContainerEl(): HTMLDivElement { return this.host.getQuickContainerEl(); }
  private get activePlanKind(): PlanKind | null { return this.host.getActivePlanKind(); }
  private isMobile(): boolean { return this.host.isMobile(); }
  private promptPlanCreate(kind: PlanKind, periodKey: string, parentId?: string, tags?: string[]): Promise<void> {
    return this.host.promptPlanCreate(kind, periodKey, parentId, tags);
  }
  private localizedSubGroupLabel(kind: PlanKind, key: string): string {
    return localizedSubGroupLabel(kind, key);
  }

  private periodNavLabel(kind: "year" | "month", key: string): string {
    if (kind === "year") return message("{year}年", { year: key });
    const [year, month] = key.split("-").map(Number);
    return message("{year}年{month}月", {
      year,
      month,
      monthName: formatMonthLong(new Date(year, month - 1, 1)),
    });
  }

  dispose(): void {
    this.goalRenderToken++;
  }

  async renderGoalDashboard(kind: "year"|"month", preserveScrollPosition = false): Promise<void> {
    const renderToken = ++this.goalRenderToken;
    const previousScrollTop = preserveScrollPosition
      ? this.taskListEl.querySelector<HTMLElement>(".todo-goal-scroll-content")?.scrollTop ?? 0
      : 0;
    this.taskListEl.removeClass("todo-life-active");
    this.taskListEl.empty();
    this.taskListEl.addClass("todo-goal-active");
    const curNow = currentPeriodKey(kind);
    if (!this.periodKey || (kind === "year" && this.periodKey.length !== 4) || (kind === "month" && this.periodKey.length !== 7)) {
      this.periodKey = curNow;
    }
    const periodKey = this.periodKey;
    const isCurrentRender = () => this.goalRenderToken === renderToken && this.periodKey === periodKey;
    this.quickContainerEl.toggleClass("todo-is-hidden", this.plugin.settings.goalViewMode === "list");

    const stickyHeader = this.taskListEl.createDiv({ cls: "todo-goal-sticky-header" });
    const goalContent = this.taskListEl.createDiv({ cls: "todo-goal-scroll-content" });
    const nav = stickyHeader.createDiv({ cls: "todo-goal-nav" });
    const prevBtn = nav.createEl("button", { cls: "todo-goal-nav-btn", text: "◀" });
    prevBtn.setAttribute("aria-label", t("上一周期"));
    const labelEl = nav.createSpan({ cls: "todo-goal-nav-label", text: this.periodNavLabel(kind, periodKey) });
    const nextBtn = nav.createEl("button", { cls: "todo-goal-nav-btn", text: "▶" });
    nextBtn.setAttribute("aria-label", t("下一周期"));
    const backBtn = nav.createEl("button", { cls: "todo-goal-nav-btn todo-goal-nav-back", text: kind === "year" ? t("回到今年") : t("回到本月") });
    backBtn.setAttribute("aria-label", t("回到当前"));

    const updateLabel = () => {
      labelEl.setText(this.periodNavLabel(kind, this.periodKey ?? ""));
      localizeDom(nav);
    };
    const shift = (delta: number) => {
      this.periodKey = shiftGoalPeriodKey(kind, this.periodKey!, delta);
      updateLabel();
      runAsyncAction(this.renderGoalDashboard(kind), "navigate goal period");
    };

    prevBtn.addEventListener("click", () => shift(-1));
    nextBtn.addEventListener("click", () => shift(1));
    backBtn.addEventListener("click", () => {
      this.periodKey = curNow;
      updateLabel();
      runAsyncAction(this.renderGoalDashboard(kind), "return to current goal period");
    });

    const goalAllTasks = this.plugin.taskService.getAll();
    const periodTasks = goalAllTasks.filter((t) => t.planKind === kind && t.planPeriodKey === periodKey && !t.isDeleted && !t.isRecurrenceTemplate);
    const todayStr = localTodayStr();
    const summary = summarizeGoalPeriod(goalAllTasks, kind, periodKey, todayStr);

    const statsRow = stickyHeader.createDiv({ cls: "todo-goal-stats-row" });
    const addStatCard = (label: string, value: string, icon: string, extraCls?: string) => {
      const card = statsRow.createDiv({ cls: "todo-goal-stat-card" + (extraCls ? " " + extraCls : "") });
      const top = card.createDiv({ cls: "todo-goal-stat-top" });
      const iconEl = top.createSpan({ cls: "todo-goal-stat-icon" });
      setIcon(iconEl, icon);
      top.createSpan({ cls: "todo-goal-stat-value", text: value });
      card.createDiv({ cls: "todo-goal-stat-label", text: t(label) });
    };
    addStatCard("目标数", String(summary.total), "list-checks", "todo-goal-stat-total");
    addStatCard("已完成", String(summary.completed), "check-circle-2", "todo-goal-stat-completed");
    addStatCard("进行中", String(summary.inProgress), "timer", "todo-goal-stat-inprogress");
    addStatCard("已搁置", String(summary.shelved), "pause-circle", "todo-goal-stat-shelved");
    addStatCard("已放弃", String(summary.abandoned), "x-circle", "todo-goal-stat-abandoned");
    addStatCard("逾期", String(summary.overdue), "alert-triangle", summary.overdue > 0 ? "todo-goal-stat-overdue" : "todo-goal-stat-overdue-empty");
    addStatCard("完成率", summary.completionRate + "%", "pie-chart", summary.completionRate >= 100 ? "todo-goal-stat-rate-full" : undefined);
    localizeDom(this.taskListEl);

    const isCardMode = this.plugin.settings.goalViewMode !== "list";
    let linkSource: GoalLinkSource | null = null;
    if (kind === "month") {
      const quarterKey = getParentPeriodKey("month", periodKey);
      if (quarterKey) {
        linkSource = {
          parentKind: "quarter",
          childKind: "month",
          periodKey,
          label: message("{label} 目标", { label: this.localizedSubGroupLabel("quarter", quarterKey) }),
          emptyText: t("暂无季度目标"),
          alreadyLinkedText: t("该季度目标已关联当前月份目标"),
          dropText: t("释放以创建同名月度目标"),
          confirm: () => this.host.confirmQuarterGoal(),
          tasks: this.plugin.taskService.getByPlanKindAndPeriod("quarter", quarterKey),
        };
      }
    } else if (kind === "year") {
      linkSource = {
        parentKind: "life",
        childKind: "year",
        periodKey,
        label: message("{year} 年人生目标", { year: periodKey }),
        emptyText: t("暂无人生目标"),
        alreadyLinkedText: t("该人生目标已关联当前年度目标"),
        dropText: t("释放以创建同名年度目标"),
        confirm: () => this.host.confirmAnnualGoal(),
        tasks: getLifeGoalsForYear(goalAllTasks, this.plugin.settings.birthday, periodKey),
      };
    }

    let linkDropZone: HTMLDivElement | null = null;
    // 来源目标卡片区（月度=季度目标 / 年度=当年人生目标），拖拽卡片到下方投放区创建同名子目标
    if (linkSource && isCardMode) {
      const source = linkSource;
      goalContent.addEventListener("dragover", (ev) => {
        if (!this.draggingSourceGoal) return;
        const rect = goalContent.getBoundingClientRect();
        const edge = 56;
        let delta = 0;
        if (ev.clientY < rect.top + edge) {
          delta = -Math.ceil(((rect.top + edge - ev.clientY) / edge) * 24);
        } else if (ev.clientY > rect.bottom - edge) {
          delta = Math.ceil(((ev.clientY - (rect.bottom - edge)) / edge) * 24);
        }
        if (delta !== 0) goalContent.scrollTop += delta;
      });
      const sourceSection = goalContent.createDiv({ cls: "todo-goal-quarter-section" });
      sourceSection.createDiv({ cls: "todo-goal-quarter-label", text: source.label });
      const sourceScroll = sourceSection.createDiv({ cls: "todo-goal-quarter-scroll" });
      for (const sourceGoal of source.tasks) {
        const sourceCard = sourceScroll.createDiv({ cls: "todo-goal-quarter-card", attr: { "data-task-id": sourceGoal.id, draggable: "true" } });
        sourceCard.createSpan({ cls: "todo-goal-quarter-card-title", text: sourceGoal.title });
        const sourceChildren = this.plugin.taskService.getChildrenOf(sourceGoal.id);
        const sourceDone = sourceChildren.filter((child) => child.isCompleted).length;
        if (sourceChildren.length > 0) {
          sourceCard.createSpan({ cls: "todo-goal-quarter-card-meta", text: sourceDone + "/" + sourceChildren.length });
        }
        sourceCard.addEventListener("dragstart", (ev) => {
          ev.dataTransfer!.setData("text/plain", sourceGoal.id);
          this.draggingSourceGoal = true;
          sourceCard.addClass("dragging");
          linkDropZone?.addClass("is-active");
        });
        sourceCard.addEventListener("dragend", () => {
          this.draggingSourceGoal = false;
          sourceCard.removeClass("dragging");
          linkDropZone?.removeClass("is-active");
        });
      }
      if (source.tasks.length === 0) {
        sourceScroll.createDiv({ cls: "todo-goal-quarter-empty", text: source.emptyText });
      }
    }

    if (linkSource) {
      const source = linkSource;
      linkDropZone = goalContent.createDiv({ cls: "todo-quarter-goal-drop-zone", text: source.dropText });
      const dropZone = linkDropZone;
      dropZone.addEventListener("dragover", (ev) => {
        ev.preventDefault();
        if (ev.dataTransfer) ev.dataTransfer.dropEffect = "copy";
      });
      dropZone.addEventListener("drop", (ev) => { runAsyncAction((async () => {
        ev.preventDefault();
        ev.stopPropagation();
        dropZone.removeClass("is-active");
        const dragId = ev.dataTransfer?.getData("text/plain");
        const parent = this.plugin.taskService.getAll().find((task) => task.id === dragId && task.planKind === source.parentKind);
        if (!parent || !isCurrentRender()) return;

        const linked = await this.linkGoalFromSource(parent, source, isCurrentRender);
        if (!linked) return;
        await this.renderGoalDashboard(kind);
      })(), "GoalDashboardRenderer interaction"); });
    }


    const modeSwitch = nav.createDiv({ cls: "todo-goal-mode-switch" });
    const cardModeBtn = modeSwitch.createSpan({ cls: "todo-goal-mode-btn" + (this.plugin.settings.goalViewMode !== "list" ? " active" : ""), text: t("卡片") });
    const listModeBtn = modeSwitch.createSpan({ cls: "todo-goal-mode-btn" + (this.plugin.settings.goalViewMode === "list" ? " active" : ""), text: t("列表") });
    cardModeBtn.addEventListener("click", () => { runAsyncAction((async () => {
      if (this.plugin.settings.goalViewMode !== "card") {
        this.plugin.settings.goalViewMode = "card";
        await this.plugin.saveSettings();
        cardModeBtn.addClass("active"); listModeBtn.removeClass("active");
        await this.renderGoalDashboard(kind);
      }
    })(), "GoalDashboardRenderer interaction"); });
    listModeBtn.addEventListener("click", () => { runAsyncAction((async () => {
      if (this.plugin.settings.goalViewMode !== "list") {
        this.plugin.settings.goalViewMode = "list";
        await this.plugin.saveSettings();
        listModeBtn.addClass("active"); cardModeBtn.removeClass("active");
        await this.renderGoalDashboard(kind);
      }
    })(), "GoalDashboardRenderer interaction"); });

    const goalAllTags = this.plugin.tagService.getAll();
    const sorted = orderGoalCards(periodTasks);

    if (this.plugin.settings.goalViewMode === "list") {
      const contentEl = goalContent.createDiv({ cls: "todo-goal-list-content" });
      this.planGroupRenderer.renderGoalList(contentEl, kind, periodKey);
    } else {
    const cards = goalContent.createDiv({ cls: "todo-goal-cards" });
    cards.createDiv({ cls: "todo-goal-scroll-target" });

    // Dropping into the gap below the last card appends the dragged card.
    cards.addEventListener("dragover", (ev) => {
      if (!this.draggingGoalCardId) return;
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = "move";
      this.goalDragPointerY = ev.clientY;
    });
    cards.addEventListener("drop", (ev) => { runAsyncAction((async () => {
      const movedId = this.draggingGoalCardId;
      if (!movedId) return;
      ev.preventDefault();
      this.clearGoalDropHints();
      await this.commitGoalReorder(kind, movedId, null, false);
    })(), "GoalDashboardRenderer interaction"); });

    if (sorted.length === 0) {
      const guide = cards.createDiv({ cls: "todo-goal-guide" });
      guide.createDiv({ text: t(kind === "year" ? "暂无年度目标" : "暂无月度目标") });
    }

    const BATCH = 40;
    let goalIdx = 0;
    const renderGoal = (goal: Task) => {
      const children = this.plugin.taskService.getChildrenOf(goal.id);
      const total = children.length;
      const done = children.filter((c) => c.isCompleted).length;
      const rate = total === 0 ? null : done / total;
      const overdue = !goal.isCompleted && !!goal.dueDate && extractLocalDate(goal.dueDate) < todayStr;
      // Find parent plan based on period hierarchy (month→quarter, quarter→year)
      let parent: Task | undefined;
      // Use explicit parentId first; fall back to period-based lookup
      parent = this.plugin.taskService.getParentOf(goal.id);
      if (!parent && (goal.planKind === "month" || goal.planKind === "quarter")) {
        const parentKey = getParentPeriodKey(goal.planKind, goal.planPeriodKey ?? "");
        if (parentKey) {
          const parentKind: PlanKind = goal.planKind === "month" ? "quarter" : "year";
          parent = this.plugin.taskService.getByPlanKindAndPeriod(parentKind, parentKey)[0];
        }
      }
      const goalTags = (goal.tags || []).map((id) => goalAllTags.find((t) => t.id === id)).filter((t): t is NonNullable<typeof t> => !!t);

      const statusClass = goal.status === "shelved" ? " todo-goal-card-shelved" : goal.status === "abandoned" ? " todo-goal-card-abandoned" : "";
      const card = cards.createDiv({ cls: "todo-goal-card" + (overdue ? " todo-goal-card-overdue" : "") + statusClass });
      card.setAttribute("data-goal-id", goal.id);
      card.tabIndex = 0;
      card.setAttribute("role", "button");

      // Drop handler: associate dragged source goal (quarter for month view / life for year view) with this goal
      if ((kind === "month" && goal.planKind === "month") || (kind === "year" && goal.planKind === "year")) {
        const acceptKind: PlanKind = kind === "month" ? "quarter" : "life";
        card.addEventListener("dragover", (ev) => {
          if (!this.draggingSourceGoal) return;
          ev.preventDefault();
          card.addClass("todo-goal-card-drop-hover");
        });
        card.addEventListener("dragleave", () => { card.removeClass("todo-goal-card-drop-hover"); });
        card.addEventListener("drop", (ev) => { runAsyncAction((async () => {
          if (!this.draggingSourceGoal) return;
          ev.preventDefault();
          card.removeClass("todo-goal-card-drop-hover");
          const dragId = ev.dataTransfer?.getData("text/plain");
          const dragged = this.plugin.taskService.getAll().find((task) => task.id === dragId && task.planKind === acceptKind);
          if (dragged && dragged.id !== goal.id) {
            await this.plugin.taskService.update(goal.id, { parentId: dragged.id });
            await this.renderGoalDashboard(kind);
          }
        })(), "GoalDashboardRenderer interaction"); });
      }

      // Manual order: dragging one of these cards before/after another card moves
      // it in the list and persists the new order as sortOrder. Dragging a parent
      // goal from the source section is handled above and never reaches this.
      card.setAttribute("draggable", "true");
      card.addEventListener("dragstart", (ev) => {
        if (this.draggingSourceGoal) {
          ev.preventDefault();
          return;
        }
        this.draggingGoalCardId = goal.id;
        this.goalDragPointerY = ev.clientY;
        if (ev.dataTransfer) {
          ev.dataTransfer.setData("text/plain", goal.id);
          ev.dataTransfer.effectAllowed = "move";
        }
        card.addClass("todo-goal-card-dragging");
        this.startGoalCardAutoScroll();
      });
      card.addEventListener("dragend", () => {
        this.draggingGoalCardId = null;
        card.removeClass("todo-goal-card-dragging");
        this.clearGoalDropHints();
        this.stopGoalCardAutoScroll();
      });
      card.addEventListener("dragover", (ev) => {
        if (!this.draggingGoalCardId || this.draggingGoalCardId === goal.id) return;
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.dataTransfer) ev.dataTransfer.dropEffect = "move";
        this.goalDragPointerY = ev.clientY;
        const rect = card.getBoundingClientRect();
        const before = ev.clientY < rect.top + rect.height / 2;
        this.clearGoalDropHints(card);
        card.addClass(before ? "drop-before" : "drop-after");
      });
      card.addEventListener("dragleave", () => {
        card.removeClass("drop-before");
        card.removeClass("drop-after");
      });
      card.addEventListener("drop", (ev) => { runAsyncAction((async () => {
        const movedId = this.draggingGoalCardId;
        if (!movedId || movedId === goal.id) return;
        ev.preventDefault();
        ev.stopPropagation();
        const rect = card.getBoundingClientRect();
        const before = ev.clientY < rect.top + rect.height / 2;
        this.clearGoalDropHints();
        await this.commitGoalReorder(kind, movedId, goal.id, before);
      })(), "GoalDashboardRenderer interaction"); });

            // row1: checkbox + title + right-aligned parent/tags
      const row1 = card.createDiv({ cls: "todo-goal-card-row" });
      const checkbox = row1.createDiv({ cls: "todo-checkbox" + (goal.isCompleted ? " checked" : ""), text: goal.isCompleted ? "✓" : "" });
      checkbox.addEventListener("click", (ev) => { runAsyncAction((async () => {
        ev.stopPropagation();
        const cur = this.plugin.taskService.getAll().find((t) => t.id === goal.id); if (cur && cur.isCompleted) { await this.plugin.taskService.uncomplete(goal.id); }
        else { await this.plugin.taskService.complete(goal.id); }
        this.refreshGoalCardAndStats(goal.id, kind);
      })(), "GoalDashboardRenderer interaction"); });
      row1.createSpan({ cls: "todo-goal-card-title", text: goal.title, attr: { "data-overdue": " (" + t("逾期") + ")" } });
      if (!goal.isCompleted && goal.status !== "active") {
        const statusEl = row1.createSpan({ cls: "todo-goal-status-badge" + (goal.status === "shelved" ? " is-shelved" : " is-abandoned") });
        statusEl.setText(goal.status === "shelved" ? t("已搁置") : t("已放弃"));
        const restoreBtn = row1.createEl("button", { cls: "todo-goal-restore-btn" });
        setIcon(restoreBtn, "play-circle");
        restoreBtn.setAttribute("aria-label", t("恢复为进行中"));
        restoreBtn.setAttribute("title", t("恢复为进行中"));
        restoreBtn.addEventListener("click", (ev) => { runAsyncAction((async () => {
          ev.stopPropagation();
          await this.plugin.taskService.update(goal.id, { status: "active" });
          await this.renderGoalDashboard(kind);
        })(), "GoalDashboardRenderer interaction"); });
      }
      if (parent || goalTags.length > 0) {
        const right = row1.createDiv({ cls: "todo-goal-card-right" });
        if (parent) {
          const parentLabelMap: Record<string, string> = { life: "人生目标", year: "年度目标", quarter: "季度目标", month: "月度目标" };
          const parentLabel = parentLabelMap[parent.planKind ?? ""] ?? "上级目标";
          right.createSpan({ cls: "todo-goal-card-parent-label", text: t(parentLabel) + t("：") + parent.title });
        }
        if (goalTags.length > 0) {
          goalTags.forEach((tag, i) => {
            if (parent && i === 0) {
              right.createSpan({ cls: "todo-goal-card-dot", text: " · " });
            } else if (i > 0) {
              right.createSpan({ cls: "todo-goal-card-dot", text: " · " });
            }
            const tagEl = right.createSpan({ cls: "todo-task-tag-label" });
            const tagIcon = tagEl.createSpan({ cls: "todo-task-tag-icon" });
            setIcon(tagIcon, tag.icon);
            tagEl.createSpan({ text: systemTagName(tag) });
          });
        }
      }

      // row2: progress bar + KR count
      const row2 = card.createDiv({ cls: "todo-goal-card-metrics" });
      if (rate !== null) {
        const pct = Math.round(rate * 100);
        const barWrap = row2.createDiv({ cls: "todo-goal-progress" });
        const barFill = barWrap.createDiv({ cls: "todo-goal-progress-fill" });
        barFill.style.width = pct + "%";
        barWrap.createSpan({ cls: "todo-goal-progress-text", text: pct + "%" });
      }
      row2.createSpan({ cls: "todo-goal-metric-item", text: total === 0 ? "KR 0/0" : "KR " + done + "/" + total });
      if (overdue) row2.createSpan({ cls: "todo-goal-overdue-badge", text: t("逾期") });

      // expand button (centered, full width)
      const expandBtn = card.createDiv({ cls: "todo-goal-expand-btn" });
      expandBtn.createSpan({ cls: "todo-goal-expand-text", text: t("展开 ▾") });

      // expand body
      const body = card.createDiv({ cls: "todo-goal-card-body todo-goal-card-body-collapsed" });
      let bodyRendered = false;
      const openGoal = () => this.host.openTask(goal.id);
      expandBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const collapsed = body.classList.contains("todo-goal-card-body-collapsed");
        if (collapsed && !bodyRendered) {
          bodyRendered = true;
          const subKind = kind === "year" ? "quarter" : "week";
          const subKeys = getSubPeriodKeysForParent(kind, periodKey);
          const grouped = new Map<string, { task: Task; completed: boolean }[]>();
          for (const sk of subKeys) grouped.set(sk, []);
          for (const c of children) {
            const key = c.planPeriodKey && grouped.has(c.planPeriodKey) ? c.planPeriodKey : null;
            if (key) grouped.get(key)!.push({ task: c, completed: c.isCompleted });
          }
          const renderKRItem = (sk: string, it: { task: Task; completed: boolean }, goalId: string, k: "year" | "month") => {
            const krOverdue = !it.completed && !!it.task.dueDate && extractLocalDate(it.task.dueDate) < todayStr;
            const row = body.createDiv({ cls: "todo-goal-kr-item" + (it.completed ? " todo-goal-kr-done" : "") + (krOverdue ? " todo-goal-kr-overdue" : "") });
            const krCheck = row.createDiv({ cls: "todo-checkbox" + (it.completed ? " checked" : ""), text: it.completed ? "✓" : "" });
            krCheck.addEventListener("click", (ev) => { runAsyncAction((async () => {
              ev.stopPropagation();
              if (it.completed) { await this.plugin.taskService.uncomplete(it.task.id); }
              else { await this.plugin.taskService.complete(it.task.id); }
              it.completed = !it.completed;
              krCheck.setText(it.completed ? "✓" : ""); krCheck.toggleClass("checked", it.completed);
              row.toggleClass("todo-goal-kr-done", it.completed);
              this.refreshGoalCardAndStats(goalId, k);
            })(), "GoalDashboardRenderer interaction"); });
            row.createSpan({ cls: "todo-goal-kr-title", text: it.task.title });
            row.addEventListener("click", (ev) => { runAsyncAction((async () => {
              ev.stopPropagation();
              await this.host.openTask(it.task.id);
            })(), "GoalDashboardRenderer interaction"); });
          };
          for (const [sk, items] of grouped) {
            const title = this.localizedSubGroupLabel(subKind, sk);
            const sgHeader = body.createDiv({ cls: "todo-goal-subgroup-title" });
            sgHeader.createSpan({ text: title });
            const addBtn = sgHeader.createSpan({ cls: "todo-goal-subgroup-add", text: " ＋" });
            addBtn.addEventListener("click", (ev) => {
              ev.stopPropagation();
              if (this.isMobile()) {
                void this.promptPlanCreate(subKind, sk, goal.id, goal.tags ? [...goal.tags] : []);
                return;
              }
              if (sgHeader.dataset.addOpen === "1") return;
              sgHeader.dataset.addOpen = "1";
              const inputWrap = sgHeader.createDiv({ cls: "todo-goal-subgroup-inline-input" });
              sgHeader.after(inputWrap);
              const input = inputWrap.createEl("input", { type: "text", placeholder: t("输入KR标题...") });
              input.focus();
              let saved = false;
              const save = async () => {
                if (saved || !input.value.trim()) { if (inputWrap.isConnected) inputWrap.remove(); sgHeader.dataset.addOpen = "0"; return; }
                saved = true;
                try {
                  await this.plugin.taskService.create({
                    title: input.value.trim(),
                    planKind: subKind,
                    planPeriodKey: sk,
                    parentId: goal.id,
                    tags: goal.tags ? [...goal.tags] : [],
                  });
                  // Re-render the dashboard (preserves expanded state via expandedGoalIds)
                  window.setTimeout(() => { void this.renderGoalDashboard(kind, true); }, 0);
                } catch (e) {
                  console.error("[PlanToDay] Failed to create KR:", e);
                }
              };
              input.addEventListener("keydown", (e) => {
                e.stopPropagation();
                if (e.key === "Enter") { e.preventDefault(); void save(); }
                if (e.key === "Escape") { inputWrap.remove(); sgHeader.dataset.addOpen = "0"; }
              });
              input.addEventListener("blur", () => { void save(); });
            });
            for (const it of items) {
              renderKRItem(sk, it, goal.id, kind);
            }
          }
        }
        body.classList.toggle("todo-goal-card-body-collapsed", !collapsed);
        if (collapsed) this.expandedGoalIds.add(goal.id); else this.expandedGoalIds.delete(goal.id);
        const et = expandBtn.querySelector(".todo-goal-expand-text") as HTMLElement; if (et) et.setText(collapsed ? t("收起 ▴") : t("展开 ▾"));
      });

      // Auto-expand previously expanded cards
      if (this.expandedGoalIds.has(goal.id)) expandBtn.click();

      card.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        const menu = new Menu();

        // Toggle complete
        menu.addItem((item) =>
          item
            .setTitle(goal.isCompleted ? t("标记为未完成") : t("标记为已完成"))
            .setIcon(goal.isCompleted ? "circle" : "check-circle")
            .onClick(async () => {
              if (goal.isCompleted) { await this.plugin.taskService.uncomplete(goal.id); }
              else { await this.plugin.taskService.complete(goal.id); }
              this.refreshGoalCardAndStats(goal.id, kind);
            }),
        );



        menu.addSeparator();

        if (goal.planKind === "month" || (goal.planKind === "week" && kind === "month")) {
          menu.addItem((item) =>
            item
              .setTitle(t("移动到周期..."))
              .setIcon("calendar-range")
              .onClick(() => this.showGoalPeriodMoveMenu(goal, kind)),
          );
          menu.addSeparator();
        }

        // Status actions follow the current state.
        if (goal.status === "active") {
          menu.addItem((item) =>
            item
              .setTitle(t("搁置目标"))
              .setIcon("pause-circle")
              .onClick(async () => {
                await this.plugin.taskService.update(goal.id, { status: "shelved" });
                await this.renderGoalDashboard(kind);
              }),
          );
          menu.addItem((item) =>
            item
              .setTitle(t("放弃目标"))
              .setIcon("x-circle")
              .onClick(async () => {
                await this.plugin.taskService.update(goal.id, { status: "abandoned" });
                await this.renderGoalDashboard(kind);
              }),
          );
        } else if (goal.status === "shelved") {
          menu.addItem((item) =>
            item
              .setTitle(t("恢复为进行中"))
              .setIcon("play-circle")
              .onClick(async () => {
                await this.plugin.taskService.update(goal.id, { status: "active" });
                await this.renderGoalDashboard(kind);
              }),
          );
          menu.addItem((item) =>
            item
              .setTitle(t("放弃目标"))
              .setIcon("x-circle")
              .onClick(async () => {
                await this.plugin.taskService.update(goal.id, { status: "abandoned" });
                await this.renderGoalDashboard(kind);
              }),
          );
        } else if (goal.status === "abandoned") {
          menu.addItem((item) =>
            item
              .setTitle(t("恢复为进行中"))
              .setIcon("play-circle")
              .onClick(async () => {
                await this.plugin.taskService.update(goal.id, { status: "active" });
                await this.renderGoalDashboard(kind);
              }),
          );
        }

        menu.addSeparator();

        // Delete
        menu.addItem((item) =>
          item
            .setTitle(t("删除目标"))
            .setIcon("trash")
            .onClick(async () => {
              await this.plugin.taskService.delete(goal.id);
              await this.renderGoalDashboard(kind, true);
            }),
        );

        menu.showAtPosition({ x: ev.clientX, y: ev.clientY });
      });
      card.addEventListener("click", () => { void openGoal(); });
    };

    const appendBatch = () => {
      const end = Math.min(sorted.length, goalIdx + BATCH);
      for (; goalIdx < end; goalIdx++) renderGoal(sorted[goalIdx]);
    };
    appendBatch();
    if (goalIdx < sorted.length) {
      const sentinel = cards.createDiv({ cls: "todo-goal-sentinel" });
      const obs = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.isIntersecting)) { appendBatch(); if (goalIdx >= sorted.length) { obs.disconnect(); sentinel.remove(); } }
        }, { root: goalContent });
      obs.observe(sentinel);
    }

    const firstCard = cards.querySelector<HTMLElement>(".todo-goal-card");
    const targetEl = firstCard ?? statsRow;
    if (preserveScrollPosition) {
      goalContent.scrollTop = previousScrollTop;
    } else if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    }
  }

  /**
   * 把来源目标（季度/人生）关联到当前周期的同名子目标；没有同名目标时创建。
   * 已关联则提示并返回 false。返回 true 表示调用方需要重渲染。
   */
  private async linkGoalFromSource(parent: Task, source: GoalLinkSource, isCurrent: () => boolean): Promise<boolean> {
    const alreadyLinked = this.plugin.taskService.getChildrenOf(parent.id)
      .find((task) => task.planKind === source.childKind && task.planPeriodKey === source.periodKey);
    if (alreadyLinked) {
      new Notice(source.alreadyLinkedText);
      return false;
    }

    const confirmed = await source.confirm();
    if (!confirmed || !isCurrent()) return false;

    const sameTitleGoal = this.plugin.taskService.getByPlanKindAndPeriod(source.childKind, source.periodKey)
      .find((task) => task.title.trim().toLocaleLowerCase() === parent.title.trim().toLocaleLowerCase());
    if (sameTitleGoal) {
      await this.plugin.taskService.update(sameTitleGoal.id, { parentId: parent.id });
    } else {
      await this.plugin.taskService.create({
        title: parent.title,
        planKind: source.childKind,
        planPeriodKey: source.periodKey,
        parentId: parent.id,
        tags: [...parent.tags],
        isImportant: parent.isImportant,
      });
    }
    return true;
  }

  /** Goals of the dashboard period in display order (manual order first). */
  private orderedPeriodGoals(kind: "year" | "month"): Task[] {
    const periodKey = this.periodKey ?? "";
    return orderGoalCards(
      this.plugin.taskService.getAll().filter((task) =>
        task.planKind === kind && task.planPeriodKey === periodKey && !task.isDeleted && !task.isRecurrenceTemplate
      ),
    );
  }

  /** Persists the dragged card's new position as sortOrder and re-renders in place. */
  private async commitGoalReorder(
    kind: "year" | "month",
    movedId: string,
    targetId: string | null,
    before: boolean,
  ): Promise<void> {
    // The drop re-renders the list, so the dragged element is detached and its
    // dragend may never fire: clear the drag state here instead of relying on it.
    this.draggingGoalCardId = null;
    this.stopGoalCardAutoScroll();
    const ordered = this.orderedPeriodGoals(kind);
    const ids = ordered.map((goal) => goal.id);
    const nextIds = reorderGoalCardIds(ids, movedId, targetId, before);
    if (nextIds.join("\u0000") === ids.join("\u0000")) return;

    const updates: Array<{ id: string; changes: Partial<Task> }> = [];
    nextIds.forEach((id, index) => {
      const goal = ordered.find((item) => item.id === id);
      if (goal && goal.sortOrder !== index) updates.push({ id, changes: { sortOrder: index } });
    });
    if (updates.length === 0) return;
    await this.plugin.taskService.updateMany(updates);
    await this.renderGoalDashboard(kind, true);
  }

  private clearGoalDropHints(keep?: HTMLElement): void {
    this.taskListEl.querySelectorAll<HTMLElement>(".todo-goal-card").forEach((card) => {
      if (keep && card === keep) return;
      card.removeClass("drop-before");
      card.removeClass("drop-after");
    });
  }

  private startGoalCardAutoScroll(): void {
    if (this.goalAutoScrollFrame !== null) return;
    const tick = () => {
      this.goalAutoScrollFrame = window.requestAnimationFrame(tick);
      const pointerY = this.goalDragPointerY;
      const scroller = this.taskListEl.querySelector<HTMLElement>(".todo-goal-scroll-content");
      if (pointerY === null || !scroller) return;
      const rect = scroller.getBoundingClientRect();
      const delta = goalCardScrollDelta(pointerY, rect.top, rect.bottom);
      if (delta !== 0) scroller.scrollTop += delta;
    };
    this.goalAutoScrollFrame = window.requestAnimationFrame(tick);
  }

  private stopGoalCardAutoScroll(): void {
    if (this.goalAutoScrollFrame !== null) {
      window.cancelAnimationFrame(this.goalAutoScrollFrame);
      this.goalAutoScrollFrame = null;
    }
    this.goalDragPointerY = null;
  }

  private refreshGoalCardAndStats(goalId: string, kind: "year" | "month"): void {
    const card = this.taskListEl.querySelector<HTMLElement>(`[data-goal-id="${goalId}"]`);
    if (!card) return;
    const goal = this.plugin.taskService.getAll().find((t) => t.id === goalId);
    if (!goal) return;

    // update check symbol
    const checkEl = card.querySelector<HTMLElement>(".todo-checkbox");
    if (checkEl) { checkEl.setText(goal.isCompleted ? "✓" : ""); checkEl.toggleClass("checked", goal.isCompleted); }

    // update title completed style
    const titleEl = card.querySelector<HTMLElement>(".todo-goal-card-title");
    if (titleEl) titleEl.toggleClass("completed", goal.isCompleted);

    // recalculate KR progress
    const children = this.plugin.taskService.getChildrenOf(goalId);
    const total = children.length;
    const done = children.filter((c) => c.isCompleted).length;
    const rate = total === 0 ? null : done / total;

    // update KR label (second metric-item)
    const metricsRow = card.querySelector(".todo-goal-card-metrics");
    if (metricsRow) {
      const items = metricsRow.querySelectorAll(".todo-goal-metric-item");
      for (const el of Array.from(items)) {
        if (el.textContent && el.textContent.startsWith("KR")) {
          (el as HTMLElement).setText(total === 0 ? "KR 0/0" : "KR " + done + "/" + total);
        }
      }
    }

    // update progress bar (create if missing)
    let barFill = card.querySelector<HTMLElement>(".todo-goal-progress-fill");
    let barText = card.querySelector<HTMLElement>(".todo-goal-progress-text");
    if (rate !== null && !barFill && metricsRow) {
      const barWrap = metricsRow.createDiv({ cls: "todo-goal-progress" });
      barFill = barWrap.createDiv({ cls: "todo-goal-progress-fill" });
      barText = barWrap.createSpan({ cls: "todo-goal-progress-text" });
    }
    if (rate !== null) {
      const pct = Math.round(rate * 100);
      if (barFill) barFill.style.width = pct + "%";
      if (barText) barText.setText(pct + "%");
    }

    // update overdue state
    const todayStr = localTodayStr();
    const overdue = !goal.isCompleted && !!goal.dueDate && extractLocalDate(goal.dueDate) < todayStr;
    card.toggleClass("todo-goal-card-overdue", overdue);
    let overdueBadge = card.querySelector<HTMLElement>(".todo-goal-overdue-badge");
    if (overdue && !overdueBadge) {
      const r2 = card.querySelector(".todo-goal-card-metrics");
      if (r2) r2.createSpan({ cls: "todo-goal-overdue-badge", text: t("逾期") });
    } else if (!overdue && overdueBadge) {
      overdueBadge.remove();
    }

    // update stats row
    const goalAllTasks = this.plugin.taskService.getAll();
    const summary = summarizeGoalPeriod(goalAllTasks, kind, this.periodKey ?? "", todayStr);

    const statsRow = this.taskListEl.querySelector<HTMLElement>(".todo-goal-stats-row");
    if (statsRow) {
      const values = statsRow.querySelectorAll(".todo-goal-stat-value");
      if (values[0]) values[0].setText(String(summary.total));
      if (values[1]) values[1].setText(String(summary.completed));
      if (values[2]) values[2].setText(String(summary.inProgress));
      if (values[3]) {
        values[3].setText(String(summary.shelved));
      }
      if (values[4]) {
        values[4].setText(String(summary.abandoned));
      }
      if (values[5]) {
        values[5].setText(String(summary.overdue));
    const oc = values[5].closest<HTMLElement>(".todo-goal-stat-card");
        if (oc) { oc.removeClass("todo-goal-stat-overdue"); oc.removeClass("todo-goal-stat-overdue-empty"); oc.addClass(summary.overdue > 0 ? "todo-goal-stat-overdue" : "todo-goal-stat-overdue-empty"); }
      }
      if (values[6]) {
        values[6].setText(summary.completionRate + "%");
    const rc = values[6].closest<HTMLElement>(".todo-goal-stat-card");
        if (rc) { rc.removeClass("todo-goal-stat-rate-full"); if (summary.completionRate >= 100) rc.addClass("todo-goal-stat-rate-full"); }
      }
    }
  }

  private getGoalPeriodMoveOptions(goal: Task): string[] {
    if (goal.planKind === "month") {
      const parent = this.plugin.taskService.getParentOf(goal.id);
      const quarterKey = parent?.planKind === "quarter" && parent.planPeriodKey
        ? parent.planPeriodKey
        : getParentPeriodKey("month", goal.planPeriodKey ?? "");
      if (!quarterKey) return [];
      const [yearPart, quarterPart] = quarterKey.split("-Q");
      const year = Number(yearPart);
      const quarter = Number(quarterPart);
      if (!Number.isInteger(year) || !Number.isInteger(quarter) || quarter < 1 || quarter > 4) return [];
      return [0, 1, 2].map((offset) => {
        const month = (quarter - 1) * 3 + offset + 1;
        return `${year}-${String(month).padStart(2, "0")}`;
      });
    }
    if (goal.planKind === "week") return this.host.getWeekPlanMoveOptions(goal);
    return [];
  }

  private async moveGoalToPeriod(goal: Task, targetKey: string, dashboardKind: "year" | "month"): Promise<void> {
    if (goal.planKind !== "month" && goal.planKind !== "week") return;
    await this.plugin.taskService.update(goal.id, { planPeriodKey: targetKey });
    await this.host.refreshLists();
    await this.renderGoalDashboard(dashboardKind);
  }

  private showGoalPeriodMoveMenu(goal: Task, dashboardKind: "year" | "month"): void {
    if (goal.planKind !== "month" && goal.planKind !== "week") return;
    const submenu = new Menu();
    for (const key of this.getGoalPeriodMoveOptions(goal)) {
      submenu.addItem((item) => item
        .setTitle(goal.planKind === "month"
          ? localizedPeriodLabel("month", key)
          : this.localizedSubGroupLabel("week", key))
        .setIcon(goal.planKind === "month" ? "calendar-days" : "calendar-range")
        .setChecked(goal.planPeriodKey === key)
        .onClick(() => { void this.moveGoalToPeriod(goal, key, dashboardKind); }));
    }
    submenu.showAtPosition({ x: Math.round(window.innerWidth / 2), y: Math.round(window.innerHeight / 2) });
  }
}
