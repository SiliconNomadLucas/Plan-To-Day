import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTask, type Task } from "../src/models/Task";
import { createTag, type DomainTag } from "../src/models/Tag";
import { ScheduleRenderer } from "../src/views/ScheduleRenderer";
import { TestElement } from "./mocks/obsidian";

function byClass(root: TestElement, name: string): TestElement | undefined {
  return root.find((element) => element.className.split(/\s+/).includes(name));
}

function collectByClass(root: TestElement, name: string): TestElement[] {
  const found: TestElement[] = [];
  const visit = (element: TestElement) => {
    for (const child of element.children) {
      if (child.className.split(/\s+/).includes(name)) found.push(child);
      visit(child);
    }
  };
  visit(root);
  return found;
}

function rendererFor(tasks: Task[], tags: DomainTag[] = []) {
  const openTask = vi.fn();
  const callbacks = {
    getTaskBlockColor: () => "#3b82f6",
    getContrastColor: () => "#ffffff",
    isVisibleInSchedule: () => true,
    isAllDayTask: () => false,
    openTask,
    renderTimedTaskCard: vi.fn(),
    startAllDayDrag: vi.fn(),
    startWeekAllDayDrag: vi.fn(),
    isDragging: () => false,
    wasLastDragMoved: () => false,
    promptTitle: vi.fn(async () => null),
    createTask: vi.fn(async () => undefined),
    rerender: vi.fn(),
    renderTimeline: vi.fn(),
    snapMinute: () => 0,
    minuteToIso: () => "",
    getScrollTarget: () => "preserve",
    consumeScrollTarget: vi.fn(),
  };
  const plugin = {
    taskService: { getAll: () => tasks },
    tagService: { getAll: () => tags, getById: (id: string) => tags.find((tag) => tag.id === id) },
    listService: { getDefault: () => ({ id: "inbox" }) },
    settings: { showLunarCalendar: false },
  };
  return { renderer: new ScheduleRenderer(plugin as never, callbacks as never), openTask };
}

function cellFor(container: TestElement, dateStr: string): TestElement {
  const cell = container.find((element) => element.getAttribute("data-date-str") === dateStr);
  if (!cell) throw new Error(`Missing cell ${dateStr}`);
  return cell;
}

function gridFor(container: TestElement): TestElement {
  const grid = byClass(container, "todo-schedule-grid");
  if (!grid) throw new Error("Missing grid");
  return grid;
}

/** 给单元格和网格补上真实布局尺寸：单元格是第 2 行第 1 列。 */
function layout(container: TestElement, dateStr: string): TestElement {
  const grid = gridFor(container);
  grid.clientWidth = 700;
  grid.clientHeight = 500;
  const cell = cellFor(container, dateStr);
  cell.offsetLeft = 0;
  cell.offsetTop = 46;
  cell.offsetWidth = 100;
  cell.offsetHeight = 46;
  return cell;
}

function crowdedDay(count: number): Task[] {
  return Array.from({ length: count }, (_, index) => createTask({
    id: `task-${index}`,
    title: `Task ${index}`,
    dueDate: `2026-12-10T0${index + 1}:00:00`,
  }));
}

describe("schedule month view expanded day cell", () => {
  beforeEach(() => {
    vi.stubGlobal("HTMLElement", TestElement);
    vi.stubGlobal("window", {
      innerWidth: 1200,
      innerHeight: 800,
      setTimeout: vi.fn(() => 0),
      clearTimeout: vi.fn(),
      requestAnimationFrame: vi.fn(() => 0),
      cancelAnimationFrame: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("expands the crowded day in place and lists every task", () => {
    const tasks = crowdedDay(6);
    const { renderer, openTask } = rendererFor(tasks);
    const container = new TestElement();
    renderer.renderMonth(container as unknown as HTMLDivElement, { year: 2026, month: 11, date: 10 });

    const cell = layout(container, "2026-12-10");
    cell.clientHeight = 46;
    cell.scrollHeight = 240;
    cell.trigger("mouseenter");

    // 面板长在网格里（跟着网格滚动），不是挂在 document.body 上的浮层。
    const grid = gridFor(container);
    const panel = byClass(grid, "todo-month-day-panel");
    expect(panel).toBeDefined();
    expect(collectByClass(panel!, "todo-month-task-title").map((title) => title.textContent))
      .toEqual(tasks.map((task) => task.title));

    collectByClass(panel!, "todo-month-day-panel-card")[0].trigger("click");
    expect(openTask).toHaveBeenCalledWith("task-0");
    expect(byClass(grid, "todo-month-day-panel")).toBeUndefined();
  });

  it("covers the cell and grows to the right and down", () => {
    const { renderer } = rendererFor(crowdedDay(6));
    const container = new TestElement();
    renderer.renderMonth(container as unknown as HTMLDivElement, { year: 2026, month: 11, date: 10 });

    const cell = layout(container, "2026-12-10");
    cell.clientHeight = 46;
    cell.scrollHeight = 240;
    cell.trigger("mouseenter");

    const panel = byClass(gridFor(container), "todo-month-day-panel")!;
    expect(panel.style.left).toBe("0px");
    expect(panel.style.top).toBe("46px");
    expect(panel.style.width).toBe("220px");
    expect(panel.style.height).toBe("46px");
    // 日期数字停在单元格原位置，所以内边距是 0
    expect(byClass(panel, "todo-month-day-panel-head")!.style.paddingLeft).toBe("0px");
  });

  it("keeps the date pinned when the panel opens leftwards", () => {
    const { renderer } = rendererFor(crowdedDay(6));
    const container = new TestElement();
    renderer.renderMonth(container as unknown as HTMLDivElement, { year: 2026, month: 11, date: 10 });

    const cell = layout(container, "2026-12-10");
    cell.offsetLeft = 580;
    cell.clientHeight = 46;
    cell.scrollHeight = 240;
    cell.trigger("mouseenter");

    const panel = byClass(gridFor(container), "todo-month-day-panel")!;
    expect(panel.style.left).toBe("460px");
    // 580 - 460 = 120，日期仍出现在原来的横坐标上
    expect(byClass(panel, "todo-month-day-panel-head")!.style.paddingLeft).toBe("120px");
  });

  it("stays out of the way when the day fits inside the cell", () => {
    const { renderer } = rendererFor(crowdedDay(2));
    const container = new TestElement();
    renderer.renderMonth(container as unknown as HTMLDivElement, { year: 2026, month: 11, date: 10 });

    const cell = layout(container, "2026-12-10");
    cell.clientHeight = 46;
    cell.scrollHeight = 46;
    cell.trigger("mouseenter");

    expect(byClass(gridFor(container), "todo-month-day-panel")).toBeUndefined();
  });

  it("orders a day's tasks by tag on both the cell and the expanded panel", () => {
    const tags = [
      createTag({ id: "tag-ent", name: "娱乐", sortOrder: 12 }),
      createTag({ id: "tag-career", name: "事业", sortOrder: 4 }),
      createTag({ id: "tag-study", name: "学习", sortOrder: 8 }),
      createTag({ id: "tag-family", name: "家庭", sortOrder: 9 }),
    ];
    const tasks = [
      createTask({ id: "ent", title: "Movie", dueDate: "2026-12-10T20:00:00", tags: ["tag-ent"] }),
      createTask({ id: "none", title: "No tag", dueDate: "2026-12-10T21:00:00" }),
      createTask({ id: "study", title: "Read", dueDate: "2026-12-10T19:00:00", tags: ["tag-study"] }),
      createTask({ id: "career", title: "Ship", dueDate: "2026-12-10T09:00:00", tags: ["tag-career"] }),
      createTask({ id: "family", title: "Dinner", dueDate: "2026-12-10T18:00:00", tags: ["tag-family"] }),
      createTask({ id: "mixed", title: "Mixed", dueDate: "2026-12-10T07:00:00", tags: ["tag-ent", "tag-career"] }),
    ];
    const { renderer } = rendererFor(tasks, tags);
    const container = new TestElement();
    renderer.renderMonth(container as unknown as HTMLDivElement, { year: 2026, month: 11, date: 10 });

    const cell = layout(container, "2026-12-10");
    const expected = ["Ship", "Mixed", "Dinner", "Read", "Movie", "No tag"];
    expect(collectByClass(cell, "todo-month-task-title").map((title) => title.textContent)).toEqual(expected);

    cell.clientHeight = 46;
    cell.scrollHeight = 240;
    cell.trigger("mouseenter");
    const panel = byClass(gridFor(container), "todo-month-day-panel")!;
    expect(collectByClass(panel, "todo-month-task-title").map((title) => title.textContent)).toEqual(expected);
  });

  it("removes the panel when the month is rendered again", () => {
    const { renderer } = rendererFor(crowdedDay(5));
    const first = new TestElement();
    renderer.renderMonth(first as unknown as HTMLDivElement, { year: 2026, month: 11, date: 10 });

    const cell = layout(first, "2026-12-10");
    cell.clientHeight = 46;
    cell.scrollHeight = 240;
    cell.trigger("mouseenter");
    expect(byClass(gridFor(first), "todo-month-day-panel")).toBeDefined();

    renderer.renderMonth(new TestElement() as unknown as HTMLDivElement, { year: 2027, month: 0, date: 1 });
    expect(byClass(gridFor(first), "todo-month-day-panel")).toBeUndefined();
  });
});
