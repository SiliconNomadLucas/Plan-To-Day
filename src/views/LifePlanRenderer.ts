import { setIcon } from "obsidian";
import type { Task } from "../models/Task";
import type { DomainTag } from "../models/Tag";
import { message, systemTagName, t } from "../i18n";
import { ageFromDueDate, currentAge } from "../utils/period";
import { runAsyncAction } from "../utils/async-action";
import { dueDateForLifeAge, insertionIndexAtY, lifeDragAutoScrollDelta, nearestLifeAgeAt, reorderGoalIds } from "../utils/life-plan";

interface LifePlanCallbacks {
  getTasks(): Task[];
  getTags(): Array<Pick<DomainTag, "id" | "name" | "icon" | "isDefault">>;
  toggleCompletion(task: Task): Promise<void>;
  openTask(taskId: string): Promise<void>;
  updateTasks(updates: Array<{ id: string; changes: Partial<Task> }>): Promise<void>;
}

interface LifeAgeNode {
  el: HTMLElement;
  age: number;
  top: number;
  bottom: number;
}

interface LifeDragSession {
  task: Task;
  card: HTMLElement;
  timeline: HTMLElement;
  root: HTMLDivElement;
  birthday: string;
  birthYear: number;
  sourceAge: number;
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  grabOffsetX: number;
  grabOffsetY: number;
  moved: boolean;
  ghost: HTMLElement | null;
  guide: HTMLElement | null;
  badge: HTMLElement | null;
  targetAge: number | null;
  targetIndex: number | null;
  targetNode: HTMLElement | null;
  scrollRAF: number | null;
}

/** 未设定年龄的分组用 -1 表示，拖入时间轴后即可获得年龄。 */
const NO_AGE_GROUP = -1;
const DRAG_THRESHOLD = 5;
const EDGE_SCROLL = 56;
const MAX_SCROLL_SPEED = 18;

export class LifePlanRenderer {
  private dragSession: LifeDragSession | null = null;
  private suppressClick = false;

  constructor(private readonly callbacks: LifePlanCallbacks) {}

  async render(root: HTMLDivElement, birthday: string, preserveScrollPosition = false): Promise<void> {
    if (this.dragSession) this.cleanupDrag(this.dragSession);

    const previousTimeline = preserveScrollPosition ? root.querySelector<HTMLElement>(".todo-life-timeline") : null;
    const previousScrollTop = previousTimeline ? previousTimeline.scrollTop : 0;

    root.empty();
    root.removeClass("todo-goal-active");
    root.addClass("todo-life-active");
    if (!birthday) {
      const hint = root.createDiv({ cls: "todo-life-empty" });
      hint.createSpan({ text: t("请先在设置中填写生日，才能使用人生计划视图。") });
      return;
    }

    const lifeTasks = this.callbacks.getTasks().filter((task) => task.planKind === "life");
    const tags = this.callbacks.getTags();
    const withAge: Array<{ task: Task; age: number }> = [];
    const noAge: Task[] = [];
    for (const task of lifeTasks) {
      if (task.planPeriodKey) {
        withAge.push({ task, age: parseInt(task.planPeriodKey, 10) });
      } else if (task.dueDate) {
        withAge.push({ task, age: ageFromDueDate(birthday, task.dueDate) });
      } else {
        noAge.push(task);
      }
    }
    const orderIndex = new Map<string, number>();
    lifeTasks.forEach((task, index) => orderIndex.set(task.id, index));
    const compareGoals = (a: Task, b: Task): number => {
      const ao = a.sortOrder;
      const bo = b.sortOrder;
      if (ao !== undefined && bo !== undefined && ao !== bo) return ao - bo;
      if (ao !== undefined && bo === undefined) return -1;
      if (ao === undefined && bo !== undefined) return 1;
      return (orderIndex.get(a.id) ?? 0) - (orderIndex.get(b.id) ?? 0);
    };
    withAge.sort((a, b) => a.age - b.age || compareGoals(a.task, b.task));
    noAge.sort(compareGoals);
    const groups = new Map<number, Task[]>();
    for (const { task, age } of withAge) {
      if (!groups.has(age)) groups.set(age, []);
      groups.get(age)!.push(task);
    }

    const ageNow = currentAge(birthday);
    const birthYear = new Date(birthday).getFullYear();
    const timeline = root.createDiv({ cls: "todo-life-timeline" });
    for (const [age, tasks] of groups) {
      const isCurrent = age === ageNow;
      const state = age < ageNow ? "past" : age > ageNow ? "future" : "current";
      const node = timeline.createDiv({ cls: "todo-life-node is-" + state });
      node.setAttribute("data-age-key", String(age));
      const ageColumn = node.createDiv({ cls: "todo-life-age-col" });
      const ageMain = ageColumn.createDiv({ cls: "todo-life-age-main" });
      ageMain.createSpan({ cls: "todo-life-age-num", text: String(age) });
      ageMain.createSpan({ cls: "todo-life-age-label", text: t("岁") });
      ageColumn.createDiv({ cls: "todo-life-age-year", text: message("{year}年", { year: birthYear + age }) });
      const lineColumn = node.createDiv({ cls: "todo-life-line-col" });
      lineColumn.createDiv({ cls: "todo-life-dot" + (isCurrent ? " todo-life-dot-current" : "") });
      const content = node.createDiv({ cls: "todo-life-content-col" });
      for (const task of tasks) this.renderCard(content, task, tags, root, birthday, timeline, age);
    }

    if (noAge.length > 0) {
      timeline.createDiv({ cls: "todo-life-divider" });
      const node = timeline.createDiv({ cls: "todo-life-node", attr: { "data-no-age": "true" } });
      const ageColumn = node.createDiv({ cls: "todo-life-age-col" });
      ageColumn.createDiv({ cls: "todo-life-age-na", text: t("未设定年龄") });
      const lineColumn = node.createDiv({ cls: "todo-life-line-col" });
      lineColumn.createDiv({ cls: "todo-life-dot" });
      const content = node.createDiv({ cls: "todo-life-content-col" });
      for (const task of noAge) this.renderCard(content, task, tags, root, birthday, timeline, NO_AGE_GROUP);
    }

    if (preserveScrollPosition && previousScrollTop > 0) {
      timeline.scrollTop = previousScrollTop;
    } else if (!preserveScrollPosition && groups.has(ageNow)) {
      timeline.querySelector(".todo-life-node.is-current")?.scrollIntoView({ block: "center" });
    }
  }

  private renderCard(
    container: HTMLElement,
    task: Task,
    tags: Array<Pick<DomainTag, "id" | "name" | "icon" | "isDefault">>,
    root: HTMLDivElement,
    birthday: string,
    timeline: HTMLElement,
    sourceAge: number,
  ): void {
    const card = container.createDiv({
      cls: "todo-life-card",
      attr: { "data-task-id": task.id, title: t("拖动以调整年龄或顺序") },
    });
    const checkbox = card.createDiv({
      cls: "todo-checkbox" + (task.isCompleted ? " checked" : ""),
      text: task.isCompleted ? "\u2713" : "",
    });
    checkbox.addEventListener("click", (event) => { runAsyncAction((async () => {
      event.stopPropagation();
      await this.callbacks.toggleCompletion(task);
      await this.render(root, birthday);
    })(), "LifePlanRenderer interaction"); });
    card.createSpan({
      cls: "todo-life-card-title" + (task.isCompleted ? " completed" : ""),
      text: task.title,
    });
    const cardTags = (task.tags || [])
      .map((id) => tags.find((tag) => tag.id === id))
      .filter((tag): tag is NonNullable<typeof tag> => !!tag);
    if (cardTags.length > 0) {
      const tagRow = card.createDiv({ cls: "todo-life-card-tags" });
      for (const tag of cardTags) {
        const chip = tagRow.createSpan({ cls: "todo-life-card-tag" });
        const icon = chip.createSpan({ cls: "todo-life-card-tag-icon" });
        setIcon(icon, tag.icon);
        chip.createSpan({ text: systemTagName(tag) });
      }
    }
    card.addEventListener("pointerdown", (event) => {
      this.beginCardDrag(event, task, card, timeline, root, birthday, sourceAge);
    });
    card.addEventListener("click", () => {
      if (this.suppressClick) return;
      void this.callbacks.openTask(task.id);
    });
  }

  private beginCardDrag(
    event: PointerEvent,
    task: Task,
    card: HTMLElement,
    timeline: HTMLElement,
    root: HTMLDivElement,
    birthday: string,
    sourceAge: number,
  ): void {
    if (this.dragSession || event.pointerType === "touch") return;
    if (event.button !== 0) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest(".todo-checkbox")) return;

    const rect = card.getBoundingClientRect();
    const session: LifeDragSession = {
      task,
      card,
      timeline,
      root,
      birthday,
      birthYear: new Date(birthday).getFullYear(),
      sourceAge,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      grabOffsetX: event.clientX - rect.left,
      grabOffsetY: event.clientY - rect.top,
      moved: false,
      ghost: null,
      guide: null,
      badge: null,
      targetAge: null,
      targetIndex: null,
      targetNode: null,
      scrollRAF: null,
    };
    this.dragSession = session;
    document.addEventListener("pointermove", this.handlePointerMove);
    document.addEventListener("pointerup", this.handlePointerUp);
    document.addEventListener("pointercancel", this.handlePointerCancel);
    document.addEventListener("keydown", this.handleKeyDown);
    document.addEventListener("selectstart", this.handleSelectStart);
  }

  private handlePointerMove = (event: PointerEvent): void => {
    const session = this.dragSession;
    if (!session || event.pointerId !== session.pointerId) return;
    session.lastX = event.clientX;
    session.lastY = event.clientY;
    if (!session.moved) {
      const distance = Math.hypot(event.clientX - session.startX, event.clientY - session.startY);
      if (distance < DRAG_THRESHOLD) return;
      this.activateDrag(session);
    }
    this.updateDragFeedback(session);
  };

  private handlePointerUp = (event: PointerEvent): void => {
    const session = this.dragSession;
    if (!session || event.pointerId !== session.pointerId) return;
    const { task, root, birthday, sourceAge, moved, targetAge, targetIndex } = session;
    this.cleanupDrag(session);
    if (!moved) return;
    this.suppressClick = true;
    window.setTimeout(() => { this.suppressClick = false; }, 0);
    if (targetAge === null || targetIndex === null) return;
    void this.commitDrop(task, root, birthday, sourceAge, targetAge, targetIndex);
  };

  private handlePointerCancel = (event: PointerEvent): void => {
    const session = this.dragSession;
    if (!session || event.pointerId !== session.pointerId) return;
    this.cleanupDrag(session);
  };

  private handleSelectStart = (event: Event): void => {
    if (this.dragSession?.moved) event.preventDefault();
  };

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return;
    const session = this.dragSession;
    if (session) this.cleanupDrag(session);
  };

  private activateDrag(session: LifeDragSession): void {
    session.moved = true;
    const cardRect = session.card.getBoundingClientRect();

    const ghost = session.card.cloneNode(true) as HTMLElement;
    ghost.addClass("todo-life-card-ghost");
    ghost.style.width = cardRect.width + "px";
    ghost.style.left = cardRect.left + "px";
    ghost.style.top = cardRect.top + "px";
    document.body.appendChild(ghost);

    const guide = session.timeline.createDiv({ cls: "todo-life-drop-guide" });
    const axis = session.timeline.querySelector<HTMLElement>(".todo-life-line-col");
    if (axis) {
      const axisRect = axis.getBoundingClientRect();
      const timelineRect = session.timeline.getBoundingClientRect();
      guide.style.left = axisRect.left + axisRect.width / 2 - timelineRect.left + "px";
    }
    guide.addClass("todo-is-hidden");

    const badge = document.body.createDiv({ cls: "todo-life-drop-badge todo-is-hidden" });

    session.card.addClass("is-drag-source");
    session.timeline.addClass("todo-life-dragging");
    document.body.addClass("todo-life-drag-lock");
    session.ghost = ghost;
    session.guide = guide;
    session.badge = badge;
  }

  private updateDragFeedback(session: LifeDragSession): void {
    const ghost = session.ghost;
    if (!ghost) return;

    ghost.style.left = session.lastX - session.grabOffsetX + "px";
    ghost.style.top = session.lastY - session.grabOffsetY + "px";

    const timelineRect = session.timeline.getBoundingClientRect();
    const nodes = this.collectAgeNodes(session.timeline);
    const noAgeNode = session.timeline.querySelector<HTMLElement>(".todo-life-node[data-no-age]");
    const noAgeRect = noAgeNode ? noAgeNode.getBoundingClientRect() : null;
    const overNoAge = !!noAgeRect && session.lastY >= noAgeRect.top && session.lastY <= noAgeRect.bottom;

    let targetAge: number | null = null;
    let targetEl: HTMLElement | null = null;
    if (overNoAge) {
      // 未设定年龄的分组只接受同组内排序，避免把有年龄的目标改成无年龄。
      if (session.sourceAge === NO_AGE_GROUP && noAgeNode) {
        targetAge = NO_AGE_GROUP;
        targetEl = noAgeNode;
      }
    } else {
      const age = nearestLifeAgeAt(nodes, session.lastY);
      const node = age === null ? null : nodes.find((item) => item.age === age) ?? null;
      if (node) {
        targetAge = node.age;
        targetEl = node.el;
      }
    }
    this.setTargetNode(session, targetEl, targetAge);

    let indicatorTop: number | null = null;
    if (targetEl) {
      const content = targetEl.querySelector<HTMLElement>(".todo-life-content-col");
      const cards = content
        ? Array.from(content.querySelectorAll<HTMLElement>(".todo-life-card"))
          .filter((card) => card.dataset.taskId !== session.task.id)
          .map((card) => {
            const rect = card.getBoundingClientRect();
            return { top: rect.top, bottom: rect.bottom };
          })
        : [];
      const index = insertionIndexAtY(cards, session.lastY);
      session.targetIndex = index;
      if (cards.length === 0) {
        indicatorTop = targetEl.getBoundingClientRect().top + 12;
      } else if (index < cards.length) {
        indicatorTop = cards[index].top - 5;
      } else {
        indicatorTop = cards[cards.length - 1].bottom + 5;
      }
    } else {
      session.targetIndex = null;
    }

    const guide = session.guide;
    if (guide) {
      if (targetAge === null || indicatorTop === null) {
        guide.addClass("todo-is-hidden");
      } else {
        guide.removeClass("todo-is-hidden");
        const visibleTop = session.timeline.scrollTop;
        const visibleBottom = visibleTop + session.timeline.clientHeight;
        const top = indicatorTop - timelineRect.top + session.timeline.scrollTop;
        guide.style.top = Math.max(visibleTop, Math.min(visibleBottom, top)) + "px";
      }
    }

    const badge = session.badge;
    if (badge) {
      if (targetAge === null) {
        badge.addClass("todo-is-hidden");
      } else {
        badge.removeClass("todo-is-hidden");
        badge.setText(this.formatTargetLabel(session, targetAge));
        const width = badge.offsetWidth;
        let left = session.lastX + 18;
        if (left + width > window.innerWidth - 8) left = session.lastX - width - 18;
        let top = session.lastY - 34;
        if (top < 8) top = session.lastY + 22;
        badge.style.left = left + "px";
        badge.style.top = top + "px";
      }
    }

    this.scheduleAutoScroll(session);
  }

  private formatTargetLabel(session: LifeDragSession, age: number): string {
    if (age === NO_AGE_GROUP) return t("未设定年龄");
    const ageLabel = age + " " + t("岁");
    if (!Number.isFinite(session.birthYear)) return ageLabel;
    return ageLabel + " · " + message("{year}年", { year: session.birthYear + age });
  }

  private setTargetNode(session: LifeDragSession, element: HTMLElement | null, age: number | null): void {
    if (session.targetNode === element && session.targetAge === age) return;
    session.targetNode?.removeClass("is-drop-target");
    element?.addClass("is-drop-target");
    session.targetNode = element;
    session.targetAge = age;
  }

  private collectAgeNodes(timeline: HTMLElement): LifeAgeNode[] {
    const nodes: LifeAgeNode[] = [];
    timeline.querySelectorAll<HTMLElement>(".todo-life-node[data-age-key]").forEach((el) => {
      const age = Number(el.dataset.ageKey);
      if (!Number.isFinite(age)) return;
      const rect = el.getBoundingClientRect();
      nodes.push({ el, age, top: rect.top, bottom: rect.bottom });
    });
    return nodes;
  }

  private scheduleAutoScroll(session: LifeDragSession): void {
    if (session.scrollRAF !== null) return;
    const rect = session.timeline.getBoundingClientRect();
    if (lifeDragAutoScrollDelta(session.lastY, rect.top, rect.bottom, MAX_SCROLL_SPEED, EDGE_SCROLL) === 0) return;

    const tick = () => {
      const current = this.dragSession;
      if (!current) return;
      const currentRect = current.timeline.getBoundingClientRect();
      const delta = lifeDragAutoScrollDelta(current.lastY, currentRect.top, currentRect.bottom, MAX_SCROLL_SPEED, EDGE_SCROLL);
      if (delta === 0) {
        current.scrollRAF = null;
        return;
      }
      const before = current.timeline.scrollTop;
      current.timeline.scrollTop = before + delta;
      if (current.timeline.scrollTop === before) {
        current.scrollRAF = null;
        return;
      }
      this.updateDragFeedback(current);
      current.scrollRAF = window.requestAnimationFrame(tick);
    };
    session.scrollRAF = window.requestAnimationFrame(tick);
  }

  private cleanupDrag(session: LifeDragSession): void {
    document.removeEventListener("pointermove", this.handlePointerMove);
    document.removeEventListener("pointerup", this.handlePointerUp);
    document.removeEventListener("pointercancel", this.handlePointerCancel);
    document.removeEventListener("keydown", this.handleKeyDown);
    document.removeEventListener("selectstart", this.handleSelectStart);
    if (session.scrollRAF !== null) window.cancelAnimationFrame(session.scrollRAF);
    session.ghost?.remove();
    session.badge?.remove();
    session.guide?.remove();
    session.card.removeClass("is-drag-source");
    session.timeline.removeClass("todo-life-dragging");
    session.targetNode?.removeClass("is-drop-target");
    document.body.removeClass("todo-life-drag-lock");
    this.dragSession = null;
  }

  private async commitDrop(
    task: Task,
    root: HTMLDivElement,
    birthday: string,
    sourceAge: number,
    targetAge: number,
    targetIndex: number,
  ): Promise<void> {
    const allLife = this.callbacks.getTasks().filter((item) => item.planKind === "life");
    const currentOrder = this.tasksInAgeGroup(allLife, birthday, targetAge).map((item) => item.id);
    const orderedIds = reorderGoalIds(currentOrder, task.id, targetIndex);
    if (orderedIds.join("\u0000") === currentOrder.join("\u0000")) return;

    const changes: Partial<Task> = {};
    if (targetAge !== sourceAge) {
      changes.planPeriodKey = targetAge === NO_AGE_GROUP ? undefined : String(targetAge);
      const nextDueDate = targetAge === NO_AGE_GROUP
        ? null
        : dueDateForLifeAge(birthday, targetAge, task.dueDate ?? null);
      if (nextDueDate !== task.dueDate) changes.dueDate = nextDueDate;
    }

    const updates: Array<{ id: string; changes: Partial<Task> }> = [];
    orderedIds.forEach((id, index) => {
      if (id === task.id) {
        changes.sortOrder = index;
        return;
      }
      const current = allLife.find((item) => item.id === id);
      if (current && current.sortOrder !== index) {
        updates.push({ id, changes: { sortOrder: index } });
      }
    });
    updates.push({ id: task.id, changes });
    await this.callbacks.updateTasks(updates);
    if (!root.isConnected) return;
    await this.render(root, birthday, true);
  }

  private tasksInAgeGroup(tasks: Task[], birthday: string, age: number): Task[] {
    const index = new Map<string, number>();
    tasks.forEach((task, position) => index.set(task.id, position));
    return tasks
      .filter((task) => this.ageGroupOf(task, birthday) === age)
      .sort((a, b) => {
        const ao = a.sortOrder;
        const bo = b.sortOrder;
        if (ao !== undefined && bo !== undefined && ao !== bo) return ao - bo;
        if (ao !== undefined && bo === undefined) return -1;
        if (ao === undefined && bo !== undefined) return 1;
        return (index.get(a.id) ?? 0) - (index.get(b.id) ?? 0);
      });
  }

  private ageGroupOf(task: Task, birthday: string): number {
    if (task.planPeriodKey) {
      const age = parseInt(task.planPeriodKey, 10);
      return Number.isFinite(age) ? age : Number.NaN;
    }
    if (task.dueDate) return ageFromDueDate(birthday, task.dueDate);
    return NO_AGE_GROUP;
  }
}
