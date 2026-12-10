import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createTask, type Task } from "../src/models/Task";
import type { TodoPluginLike } from "../src/views/TodoView";
import { GoalDashboardRenderer } from "../src/views/GoalDashboardRenderer";
import { LifePlanRenderer } from "../src/views/LifePlanRenderer";
import { PlanGroupRenderer } from "../src/views/PlanGroupRenderer";
import { Menu, TestElement } from "./mocks/obsidian";
import { getSubPeriodKeysForParent } from "../src/utils/period";

function byClass(root: TestElement, name: string): TestElement {
  const match = root.find((element) => element.className.split(/\s+/).includes(name));
  if (!match) throw new Error(`Missing ${name}`);
  return match;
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

type CommitDrop = (
  task: Task,
  root: HTMLDivElement,
  birthday: string,
  sourceAge: number,
  targetAge: number,
  targetIndex: number,
) => Promise<void>;

/** 直接调用私有的落点提交，绕开需要真实布局的 pointer 拖拽流程。 */
async function dropLifeGoal(
  renderer: LifePlanRenderer,
  task: Task,
  root: TestElement,
  birthday: string,
  sourceAge: number,
  targetAge: number,
  targetIndex: number,
): Promise<void> {
  const commitDrop = Reflect.get(renderer, "commitDrop") as CommitDrop;
  await commitDrop.call(renderer, task, root as unknown as HTMLDivElement, birthday, sourceAge, targetAge, targetIndex);
}

describe("plan renderers", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 10, 11, 12));
    vi.stubGlobal("HTMLElement", TestElement);
    vi.stubGlobal("document", {
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    });
    vi.stubGlobal("window", {
      innerWidth: 1200,
      innerHeight: 800,
      setTimeout: vi.fn(),
      requestAnimationFrame: vi.fn(() => 0),
      cancelAnimationFrame: vi.fn(),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("keeps life goals in age and unassigned groups with working card actions", async () => {
    const goal = createTask({ id: "age-goal", planKind: "life", planPeriodKey: "26", title: "Learn" });
    const undated = createTask({ id: "undated", planKind: "life", title: "Explore" });
    const openTask = vi.fn(async () => undefined);
    const toggleCompletion = vi.fn(async (task) => { task.isCompleted = !task.isCompleted; });
    const renderer = new LifePlanRenderer({
      getTasks: () => [goal, undated],
      getTags: () => [],
      toggleCompletion,
      openTask,
      updateTasks: vi.fn(async () => undefined),
    });
    const root = new TestElement();

    await renderer.render(root as unknown as HTMLDivElement, "2000-01-01");

    expect(root.className.split(/\s+/)).toContain("todo-life-active");
    expect(root.find((element) => element.getAttribute("data-age-key") === "26")).toBeDefined();
    expect(byClass(root, "todo-life-age-na").textContent).toBe("未设定年龄");
    const card = root.find((element) => element.getAttribute("data-task-id") === "age-goal")!;
    await byClass(card, "todo-checkbox").triggerAsync("click");
    expect(toggleCompletion).toHaveBeenCalledWith(goal);
    expect(byClass(root.find((element) => element.getAttribute("data-task-id") === "age-goal")!, "todo-checkbox")
      .className.split(/\s+/)).toContain("checked");

    await root.find((element) => element.getAttribute("data-task-id") === "undated")!.triggerAsync("click");
    expect(openTask).toHaveBeenCalledWith("undated");
  });

  it("orders life goals within the same age group by sortOrder", async () => {
    const first = createTask({ id: "goal-first", planKind: "life", planPeriodKey: "26", sortOrder: 1, title: "First" });
    const second = createTask({ id: "goal-second", planKind: "life", planPeriodKey: "26", sortOrder: 0, title: "Second" });
    const renderer = new LifePlanRenderer({
      getTasks: () => [first, second],
      getTags: () => [],
      toggleCompletion: vi.fn(async () => undefined),
      openTask: vi.fn(async () => undefined),
      updateTasks: vi.fn(async () => undefined),
    });
    const root = new TestElement();

    await renderer.render(root as unknown as HTMLDivElement, "2000-01-01");

    const node = root.find((element) => element.getAttribute("data-age-key") === "26")!;
    const order = collectByClass(node, "todo-life-card").map((card) => card.getAttribute("data-task-id"));
    expect(order).toEqual(["goal-second", "goal-first"]);
  });

  it("writes a due date when an unassigned life goal is dropped onto an age", async () => {
    const undated = createTask({ id: "undated", planKind: "life", title: "Explore" });
    const aged = createTask({ id: "aged", planKind: "life", planPeriodKey: "26", title: "Learn" });
    const captured: Array<Array<{ id: string; changes: Partial<Task> }>> = [];
    const updateTasks = vi.fn(async (list: Array<{ id: string; changes: Partial<Task> }>) => { captured.push(list); });
    const renderer = new LifePlanRenderer({
      getTasks: () => [aged, undated],
      getTags: () => [],
      toggleCompletion: vi.fn(async () => undefined),
      openTask: vi.fn(async () => undefined),
      updateTasks,
    });
    const root = new TestElement();
    await renderer.render(root as unknown as HTMLDivElement, "2000-01-01");

    // NO_AGE_GROUP = -1：从「未设定年龄」拖到 26 岁那一组。
    await dropLifeGoal(renderer, undated, root, "2000-01-01", -1, 26, 0);

    expect(captured.length).toBe(1);
    expect(captured[0].find((item) => item.id === "undated")?.changes).toStrictEqual({
      planPeriodKey: "26",
      // 详情栏的「目标年龄」由截止日期折算，拖拽必须补出这个日期，否则会显示为空。
      dueDate: "2026-01-01",
      sortOrder: 0,
    });
  });

  it("clears the due date when a life goal is dropped back onto the unassigned group", async () => {
    const aged = createTask({
      id: "aged",
      planKind: "life",
      planPeriodKey: "26",
      dueDate: "2026-01-01",
      title: "Learn",
    });
    const captured: Array<Array<{ id: string; changes: Partial<Task> }>> = [];
    const updateTasks = vi.fn(async (list: Array<{ id: string; changes: Partial<Task> }>) => { captured.push(list); });
    const renderer = new LifePlanRenderer({
      getTasks: () => [aged],
      getTags: () => [],
      toggleCompletion: vi.fn(async () => undefined),
      openTask: vi.fn(async () => undefined),
      updateTasks,
    });
    const root = new TestElement();
    await renderer.render(root as unknown as HTMLDivElement, "2000-01-01");

    await dropLifeGoal(renderer, aged, root, "2000-01-01", 26, -1, 0);

    expect(captured.length).toBe(1);
    expect(captured[0].find((item) => item.id === "aged")?.changes).toStrictEqual({
      planPeriodKey: undefined,
      dueDate: null,
      sortOrder: 0,
    });
  });

  it("renders year goal cards, lazily expands KR rows, and cleans up keyboard navigation", async () => {
    const goal = createTask({
      id: "year-goal",
      title: "Ship",
      planKind: "year",
      planPeriodKey: "2026",
    });
    const child = createTask({
      id: "kr",
      title: "Milestone",
      parentId: goal.id,
      planKind: "quarter",
      planPeriodKey: "2026-Q4",
    });
    const tasks = [goal, child];
    const service = {
      getAll: () => tasks,
      getChildrenOf: (parentId: string) => tasks.filter((task) => task.parentId === parentId),
      getParentOf: () => undefined,
      getByPlanKindAndPeriod: (kind: string, periodKey: string) =>
        tasks.filter((task) => task.planKind === kind && task.planPeriodKey === periodKey),
      create: vi.fn(async (fields: Partial<Task>) => createTask(fields)),
      complete: vi.fn(async (id: string) => {
        const task = tasks.find((item) => item.id === id)!;
        task.isCompleted = true;
        return task;
      }),
      uncomplete: vi.fn(async (id: string) => {
        const task = tasks.find((item) => item.id === id)!;
        task.isCompleted = false;
        return task;
      }),
    };
    const plugin = {
      taskService: service,
      tagService: { getAll: () => [] },
      settings: { activeViewNav: "plan", goalViewMode: "card" },
      saveSettings: vi.fn(async () => undefined),
    } as unknown as TodoPluginLike;
    const root = new TestElement();
    const quick = new TestElement();
    const openTask = vi.fn(async () => undefined);
    const addListener = vi.fn();
    const removeListener = vi.fn();
    vi.stubGlobal("document", { addEventListener: addListener, removeEventListener: removeListener });
    const planGroups = new PlanGroupRenderer(service, {
      renderTaskRow: () => undefined,
      isMobile: () => false,
      promptPlanCreate: async () => undefined,
      onTaskCreated: async () => undefined,
    });
    const renderer = new GoalDashboardRenderer(plugin, planGroups, {
      getTaskListEl: () => root as unknown as HTMLDivElement,
      getQuickContainerEl: () => quick as unknown as HTMLDivElement,
      getActivePlanKind: () => "year",
      isMobile: () => false,
      openTask,
      promptPlanCreate: async () => undefined,
      getWeekPlanMoveOptions: () => [],
      refreshLists: async () => undefined,
      confirmQuarterGoal: async () => true,
      confirmAnnualGoal: async () => true,
    });

    await renderer.renderGoalDashboard("year");

    expect(renderer.periodKey).toBe("2026");
    const card = root.find((element) => element.getAttribute("data-goal-id") === goal.id)!;
    byClass(card, "todo-goal-expand-btn").trigger("click");
    const kr = byClass(card, "todo-goal-kr-item");
    expect(byClass(kr, "todo-goal-kr-title").textContent).toBe("Milestone");
    await byClass(kr, "todo-checkbox").triggerAsync("click");
    expect(child.isCompleted).toBe(true);
    expect(byClass(card, "todo-goal-metric-item").textContent).toBe("KR 1/1");
    await card.triggerAsync("click");
    expect(openTask).toHaveBeenCalledWith("year-goal");

    renderer.dispose();
    expect(addListener).not.toHaveBeenCalled();
    expect(removeListener).not.toHaveBeenCalled();
  });

  it("creates a linked monthly goal when a quarter goal is dropped on the drop zone", async () => {
    const quarterGoal = createTask({
      id: "quarter-goal",
      title: "Improve health",
      planKind: "quarter",
      planPeriodKey: "2026-Q4",
      tags: ["health"],
      isImportant: true,
    });
    const tasks = [quarterGoal];
    const created: Array<Partial<Task>> = [];
    const service = {
      getAll: () => tasks,
      getChildrenOf: (parentId: string) => tasks.filter((task) => task.parentId === parentId),
      getParentOf: () => undefined,
      getByPlanKindAndPeriod: (kind: string, periodKey: string) =>
        tasks.filter((task) => task.planKind === kind && task.planPeriodKey === periodKey),
      create: vi.fn(async (fields: Partial<Task>) => {
        created.push(fields);
        return createTask(fields);
      }),
      update: vi.fn(async () => undefined),
    };
    const plugin = {
      taskService: service,
      tagService: { getAll: () => [] },
      settings: { activeViewNav: "plan", goalViewMode: "card" },
      saveSettings: vi.fn(async () => undefined),
    } as unknown as TodoPluginLike;
    const root = new TestElement();
    const renderer = new GoalDashboardRenderer(plugin, new PlanGroupRenderer(service, {
      renderTaskRow: () => undefined,
      isMobile: () => false,
      promptPlanCreate: async () => undefined,
      onTaskCreated: async () => undefined,
    }), {
      getTaskListEl: () => root as unknown as HTMLDivElement,
      getQuickContainerEl: () => new TestElement() as unknown as HTMLDivElement,
      getActivePlanKind: () => "month",
      isMobile: () => false,
      openTask: async () => undefined,
      promptPlanCreate: async () => undefined,
      getWeekPlanMoveOptions: () => [],
      refreshLists: async () => undefined,
      confirmQuarterGoal: async () => true,
      confirmAnnualGoal: async () => true,
    });
    const getData = vi.fn((key: string) => key === "text/plain" ? "quarter-goal" : "");
    const preventDefault = vi.fn();
    const stopPropagation = vi.fn();
    const currentMonth = new Date().getMonth() + 1;
    const currentKey = `2026-${String(currentMonth).padStart(2, "0")}`;

    await renderer.renderGoalDashboard("month");

    const dropZone = root.find((element) => element.className.includes("todo-quarter-goal-drop-zone"))!;
    await dropZone.triggerAsync("drop", {
      target: dropZone,
      dataTransfer: { getData: getData, dropEffect: "" },
      preventDefault,
      stopPropagation,
    });
    expect(getData).toHaveBeenCalledWith("text/plain");
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(stopPropagation).toHaveBeenCalledOnce();
    expect(created).toEqual([{
      title: "Improve health",
      planKind: "month",
      planPeriodKey: currentKey,
      parentId: "quarter-goal",
      tags: ["health"],
      isImportant: true,
    }]);
  });

  it("creates a linked annual goal when a life goal of the viewed year is dropped", async () => {
    const lifeGoal = createTask({
      id: "life-goal",
      title: "Improve health",
      planKind: "life",
      planPeriodKey: "28",
      dueDate: "2026-07-05T07:00:00",
      tags: ["health"],
      isImportant: true,
    });
    const farLifeGoal = createTask({
      id: "life-far",
      title: "Financial freedom",
      planKind: "life",
      planPeriodKey: "50",
      dueDate: "2048-07-05T07:00:00",
    });
    const tasks = [lifeGoal, farLifeGoal];
    const created: Array<Partial<Task>> = [];
    const service = {
      getAll: () => tasks,
      getChildrenOf: (parentId: string) => tasks.filter((task) => task.parentId === parentId),
      getParentOf: () => undefined,
      getByPlanKindAndPeriod: (kind: string, periodKey: string) =>
        tasks.filter((task) => task.planKind === kind && task.planPeriodKey === periodKey),
      create: vi.fn(async (fields: Partial<Task>) => {
        created.push(fields);
        return createTask(fields);
      }),
      update: vi.fn(async () => undefined),
    };
    const plugin = {
      taskService: service,
      tagService: { getAll: () => [] },
      settings: { activeViewNav: "plan", goalViewMode: "card", birthday: "1998-07-05" },
      saveSettings: vi.fn(async () => undefined),
    } as unknown as TodoPluginLike;
    const root = new TestElement();
    const renderer = new GoalDashboardRenderer(plugin, new PlanGroupRenderer(service, {
      renderTaskRow: () => undefined,
      isMobile: () => false,
      promptPlanCreate: async () => undefined,
      onTaskCreated: async () => undefined,
    }), {
      getTaskListEl: () => root as unknown as HTMLDivElement,
      getQuickContainerEl: () => new TestElement() as unknown as HTMLDivElement,
      getActivePlanKind: () => "year",
      isMobile: () => false,
      openTask: async () => undefined,
      promptPlanCreate: async () => undefined,
      getWeekPlanMoveOptions: () => [],
      refreshLists: async () => undefined,
      confirmQuarterGoal: async () => true,
      confirmAnnualGoal: async () => true,
    });
    const getData = vi.fn((key: string) => key === "text/plain" ? "life-goal" : "");
    const preventDefault = vi.fn();
    const stopPropagation = vi.fn();

    await renderer.renderGoalDashboard("year");

    // 只展示当年（2026）的人生目标
    expect(root.find((element) => element.getAttribute("data-task-id") === "life-goal")).toBeDefined();
    expect(root.find((element) => element.getAttribute("data-task-id") === "life-far")).toBeUndefined();

    const dropZone = root.find((element) => element.className.includes("todo-quarter-goal-drop-zone"))!;
    await dropZone.triggerAsync("drop", {
      target: dropZone,
      dataTransfer: { getData: getData, dropEffect: "" },
      preventDefault,
      stopPropagation,
    });
    expect(getData).toHaveBeenCalledWith("text/plain");
    expect(preventDefault).toHaveBeenCalledOnce();
    expect(stopPropagation).toHaveBeenCalledOnce();
    expect(created).toEqual([{
      title: "Improve health",
      planKind: "year",
      planPeriodKey: "2026",
      parentId: "life-goal",
      tags: ["health"],
      isImportant: true,
    }]);
  });

  it("links an existing same-title annual goal instead of creating a duplicate, and skips already-linked life goals", async () => {
    const lifeGoal = createTask({ id: "life-goal", title: "Improve health", planKind: "life", planPeriodKey: "28", dueDate: "2026-07-05T07:00:00" });
    const sameTitleGoal = createTask({ id: "same-title", title: " improve health ", planKind: "year", planPeriodKey: "2026" });
    const linkedGoal = createTask({ id: "linked-year", title: "Read 12 books", planKind: "year", planPeriodKey: "2026", parentId: "life-linked" });
    const linkedLifeGoal = createTask({ id: "life-linked", title: "Read 12 books", planKind: "life", planPeriodKey: "28", dueDate: "2026-07-05T07:00:00" });
    const tasks = [lifeGoal, sameTitleGoal, linkedGoal, linkedLifeGoal];
    const service = {
      getAll: () => tasks,
      getChildrenOf: (parentId: string) => tasks.filter((task) => task.parentId === parentId),
      getParentOf: () => undefined,
      getByPlanKindAndPeriod: (kind: string, periodKey: string) =>
        tasks.filter((task) => task.planKind === kind && task.planPeriodKey === periodKey),
      create: vi.fn(async (fields: Partial<Task>) => {
        tasks.push(createTask(fields));
        return createTask(fields);
      }),
      update: vi.fn(async () => undefined),
    };
    const plugin = {
      taskService: service,
      tagService: { getAll: () => [] },
      settings: { activeViewNav: "plan", goalViewMode: "card", birthday: "1998-07-05" },
      saveSettings: vi.fn(async () => undefined),
    } as unknown as TodoPluginLike;
    const root = new TestElement();
    const renderer = new GoalDashboardRenderer(plugin, new PlanGroupRenderer(service, {
      renderTaskRow: () => undefined,
      isMobile: () => false,
      promptPlanCreate: async () => undefined,
      onTaskCreated: async () => undefined,
    }), {
      getTaskListEl: () => root as unknown as HTMLDivElement,
      getQuickContainerEl: () => new TestElement() as unknown as HTMLDivElement,
      getActivePlanKind: () => "year",
      isMobile: () => false,
      openTask: async () => undefined,
      promptPlanCreate: async () => undefined,
      getWeekPlanMoveOptions: () => [],
      refreshLists: async () => undefined,
      confirmQuarterGoal: async () => true,
      confirmAnnualGoal: async () => true,
    });
    const dropOn = async (dragId: string) => {
      const dropZone = root.find((element) => element.className.includes("todo-quarter-goal-drop-zone"))!;
      await dropZone.triggerAsync("drop", {
        target: dropZone,
        dataTransfer: { getData: (key: string) => key === "text/plain" ? dragId : "", dropEffect: "" },
        preventDefault: () => undefined,
        stopPropagation: () => undefined,
      });
    };

    await renderer.renderGoalDashboard("year");
    await dropOn("life-goal");
    expect(service.create).not.toHaveBeenCalled();
    expect(service.update).toHaveBeenCalledWith("same-title", { parentId: "life-goal" });

    await dropOn("life-linked");
    expect(service.create).not.toHaveBeenCalled();
    expect(service.update).toHaveBeenCalledTimes(1);
  });

  it("offers quarter-contained months in the goal period move menu", async () => {
    const monthGoal = createTask({
      id: "month-goal",
      title: "Goal",
      planKind: "month",
      planPeriodKey: "2026-10",
      parentId: "quarter-goal",
    });
    const quarterGoal = createTask({
      id: "quarter-goal",
      planKind: "quarter",
      planPeriodKey: "2026-Q4",
    });
    const service = {
      getAll: () => [monthGoal, quarterGoal],
      getChildrenOf: () => [],
      getParentOf: (id: string) => id === monthGoal.id ? quarterGoal : undefined,
      getByPlanKindAndPeriod: () => [],
      create: vi.fn(async (fields: Partial<Task>) => createTask(fields)),
      update: vi.fn(async () => undefined),
    };
    const plugin = {
      taskService: service,
      tagService: { getAll: () => [] },
      settings: { activeViewNav: "plan", goalViewMode: "card" },
      saveSettings: vi.fn(async () => undefined),
    } as unknown as TodoPluginLike;
    const root = new TestElement();
    const renderer = new GoalDashboardRenderer(plugin, new PlanGroupRenderer(service, {
      renderTaskRow: () => undefined,
      isMobile: () => false,
      promptPlanCreate: async () => undefined,
      onTaskCreated: async () => undefined,
    }), {
      getTaskListEl: () => root as unknown as HTMLDivElement,
      getQuickContainerEl: () => new TestElement() as unknown as HTMLDivElement,
      getActivePlanKind: () => "month",
      isMobile: () => false,
      openTask: async () => undefined,
      promptPlanCreate: async () => undefined,
      getWeekPlanMoveOptions: () => [],
      refreshLists: async () => undefined,
      confirmQuarterGoal: async () => true,
      confirmAnnualGoal: async () => true,
    });
    renderer.periodKey = "2026-10";
    Menu.instances = [];

    await renderer.renderGoalDashboard("month");
    const card = root.find((element) => element.getAttribute("data-goal-id") === monthGoal.id)!;
    await card.triggerAsync("contextmenu", {
      target: card,
      clientX: 10,
      clientY: 20,
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    });
    Menu.instances.at(-1)?.items.find((item) => item.title === "移动到周期...")?.trigger();
    const menuItem = Menu.instances.at(-1)?.items.find((item) => item.title === "2026年12月计划");
    expect(menuItem).toBeDefined();
    await menuItem?.trigger();
    expect(service.update).toHaveBeenCalledWith(monthGoal.id, { planPeriodKey: "2026-12" });
  });

  it("expands a crowded month goal card without cutting off weekly tasks", async () => {
    const weekKey = getSubPeriodKeysForParent("month", "2026-11")[0];
    const goal = createTask({ id: "crowded-month", title: "November", planKind: "month", planPeriodKey: "2026-11" });
    const children = Array.from({ length: 60 }, (_, index) => createTask({
      id: `week-task-${index}`,
      title: `Week task ${index}`,
      parentId: goal.id,
      planKind: "week",
      planPeriodKey: weekKey,
    }));
    const tasks = [goal, ...children];
    const service = {
      getAll: () => tasks,
      getChildrenOf: (parentId: string) => tasks.filter((task) => task.parentId === parentId),
      getParentOf: () => undefined,
      getByPlanKindAndPeriod: (kind: string, periodKey: string) =>
        tasks.filter((task) => task.planKind === kind && task.planPeriodKey === periodKey),
      create: vi.fn(async (fields: Partial<Task>) => createTask(fields)),
      update: vi.fn(async () => undefined),
      complete: vi.fn(async () => undefined),
      uncomplete: vi.fn(async () => undefined),
    };
    const plugin = {
      taskService: service,
      tagService: { getAll: () => [] },
      settings: { activeViewNav: "plan", goalViewMode: "card" },
      saveSettings: vi.fn(async () => undefined),
    } as unknown as TodoPluginLike;
    const root = new TestElement();
    const renderer = new GoalDashboardRenderer(plugin, new PlanGroupRenderer(service, {
      renderTaskRow: () => undefined,
      isMobile: () => false,
      promptPlanCreate: async () => undefined,
      onTaskCreated: async () => undefined,
    }), {
      getTaskListEl: () => root as unknown as HTMLDivElement,
      getQuickContainerEl: () => new TestElement() as unknown as HTMLDivElement,
      getActivePlanKind: () => "month",
      isMobile: () => false,
      openTask: async () => undefined,
      promptPlanCreate: async () => undefined,
      getWeekPlanMoveOptions: () => [],
      refreshLists: async () => undefined,
      confirmQuarterGoal: async () => true,
      confirmAnnualGoal: async () => true,
    });
    renderer.periodKey = "2026-11";
    await renderer.renderGoalDashboard("month");
    const card = root.find((element) => element.getAttribute("data-goal-id") === goal.id)!;
    byClass(card, "todo-goal-expand-btn").trigger("click");
    const krRows = collectByClass(card, "todo-goal-kr-item");
    expect(krRows).toHaveLength(60);
    expect(collectByClass(card, "todo-goal-kr-more")).toHaveLength(0);
    expect(krRows.map((row) => byClass(row, "todo-goal-kr-title").textContent)).toContain("Week task 59");
  });

  it("expands a crowded year goal card without cutting off quarterly tasks", async () => {
    const quarterKey = getSubPeriodKeysForParent("year", "2026")[0];
    const goal = createTask({ id: "crowded-year", title: "2026", planKind: "year", planPeriodKey: "2026" });
    const children = Array.from({ length: 60 }, (_, index) => createTask({
      id: `quarter-task-${index}`,
      title: `Quarter task ${index}`,
      parentId: goal.id,
      planKind: "quarter",
      planPeriodKey: quarterKey,
    }));
    const tasks = [goal, ...children];
    const service = {
      getAll: () => tasks,
      getChildrenOf: (parentId: string) => tasks.filter((task) => task.parentId === parentId),
      getParentOf: () => undefined,
      getByPlanKindAndPeriod: (kind: string, periodKey: string) =>
        tasks.filter((task) => task.planKind === kind && task.planPeriodKey === periodKey),
      create: vi.fn(async (fields: Partial<Task>) => createTask(fields)),
      update: vi.fn(async () => undefined),
      complete: vi.fn(async () => undefined),
      uncomplete: vi.fn(async () => undefined),
    };
    const plugin = {
      taskService: service,
      tagService: { getAll: () => [] },
      settings: { activeViewNav: "plan", goalViewMode: "card" },
      saveSettings: vi.fn(async () => undefined),
    } as unknown as TodoPluginLike;
    const root = new TestElement();
    const renderer = new GoalDashboardRenderer(plugin, new PlanGroupRenderer(service, {
      renderTaskRow: () => undefined,
      isMobile: () => false,
      promptPlanCreate: async () => undefined,
      onTaskCreated: async () => undefined,
    }), {
      getTaskListEl: () => root as unknown as HTMLDivElement,
      getQuickContainerEl: () => new TestElement() as unknown as HTMLDivElement,
      getActivePlanKind: () => "year",
      isMobile: () => false,
      openTask: async () => undefined,
      promptPlanCreate: async () => undefined,
      getWeekPlanMoveOptions: () => [],
      refreshLists: async () => undefined,
      confirmQuarterGoal: async () => true,
      confirmAnnualGoal: async () => true,
    });
    renderer.periodKey = "2026";
    await renderer.renderGoalDashboard("year");
    const card = root.find((element) => element.getAttribute("data-goal-id") === goal.id)!;
    byClass(card, "todo-goal-expand-btn").trigger("click");
    const krRows = collectByClass(card, "todo-goal-kr-item");
    expect(krRows).toHaveLength(60);
    expect(collectByClass(card, "todo-goal-kr-more")).toHaveLength(0);
    expect(krRows.map((row) => byClass(row, "todo-goal-kr-title").textContent)).toContain("Quarter task 59");
  });

  it("reorders year goal cards by dragging one onto another", async () => {
    const first = createTask({ id: "first-goal", title: "First", planKind: "year", planPeriodKey: "2026" });
    const second = createTask({ id: "second-goal", title: "Second", planKind: "year", planPeriodKey: "2026" });
    const tasks = [first, second];
    const updateMany = vi.fn(async (updates: Array<{ id: string; changes: Partial<Task> }>) => {
      for (const update of updates) Object.assign(tasks.find((task) => task.id === update.id)!, update.changes);
    });
    const service = {
      getAll: () => tasks,
      getChildrenOf: () => [],
      getParentOf: () => undefined,
      getByPlanKindAndPeriod: () => [],
      update: vi.fn(async () => undefined),
      updateMany,
      create: vi.fn(async (fields: Partial<Task>) => createTask(fields)),
    };
    const plugin = {
      taskService: service,
      tagService: { getAll: () => [] },
      settings: { activeViewNav: "plan", goalViewMode: "card" },
      saveSettings: vi.fn(async () => undefined),
    } as unknown as TodoPluginLike;
    const root = new TestElement();
    const renderer = new GoalDashboardRenderer(plugin, new PlanGroupRenderer(service, {
      renderTaskRow: () => undefined,
      isMobile: () => false,
      promptPlanCreate: async () => undefined,
      onTaskCreated: async () => undefined,
    }), {
      getTaskListEl: () => root as unknown as HTMLDivElement,
      getQuickContainerEl: () => new TestElement() as unknown as HTMLDivElement,
      getActivePlanKind: () => "year",
      isMobile: () => false,
      openTask: async () => undefined,
      promptPlanCreate: async () => undefined,
      getWeekPlanMoveOptions: () => [],
      refreshLists: async () => undefined,
      confirmQuarterGoal: async () => true,
      confirmAnnualGoal: async () => true,
    });

    await renderer.renderGoalDashboard("year");

    const cardOf = (id: string) => root.find((element) => element.getAttribute("data-goal-id") === id)!;
    const event = (clientY: number) => ({
      clientY,
      dataTransfer: { setData: vi.fn(), getData: () => "second-goal", dropEffect: "", effectAllowed: "" },
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    });
    cardOf("first-goal").rect = { top: 0, bottom: 40, left: 0, right: 100, width: 100, height: 40 };
    cardOf("second-goal").rect = { top: 40, bottom: 80, left: 0, right: 100, width: 100, height: 40 };

    // Drag the second card onto the upper half of the first one.
    cardOf("second-goal").trigger("dragstart", event(60));
    cardOf("first-goal").trigger("dragover", event(10));
    expect(cardOf("first-goal").className.split(/\s+/)).toContain("drop-before");
    await cardOf("first-goal").triggerAsync("drop", event(10));
    for (let tick = 0; tick < 20; tick += 1) await Promise.resolve();

    expect(updateMany).toHaveBeenCalledWith([
      { id: "second-goal", changes: { sortOrder: 0 } },
      { id: "first-goal", changes: { sortOrder: 1 } },
    ]);
    expect(collectByClass(root, "todo-goal-card").map((card) => card.getAttribute("data-goal-id")))
      .toEqual(["second-goal", "first-goal"]);

    renderer.dispose();
  });

});
