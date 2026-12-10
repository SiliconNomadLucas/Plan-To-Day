import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TestElement } from "./mocks/obsidian";
import { createTask, type Task } from "../src/models/Task";
import { DEFAULT_SETTINGS } from "../src/settings";
import { TodoView, type TodoPluginLike } from "../src/views/TodoView";
import { setLanguage } from "../src/i18n";
import { localTodayStr } from "../src/utils/period";

function harness() {
  let tasks: Task[] = [];
  const settings = { ...DEFAULT_SETTINGS, activeViewNav: "myday" as const, taskFilterStatus: "all" as const };
  const taskService = {
    getAll: () => tasks.filter((task) => !task.isDeleted && !task.isRecurrenceTemplate),
    getByListId: (id: string) => tasks.filter((task) => task.listId === id),
    getInbox: (id: string) => tasks.filter((task) => task.listId === id),
    getChildrenOf: () => [],
    getParentOf: () => undefined,
    getByPlanKindAndPeriod: () => [],
    getDeleted: () => [],
    update: vi.fn(async () => null),
  };
  const plugin = {
    settings,
    taskService,
    listService: { getById: () => undefined, getActive: () => [], getDefault: () => undefined },
    tagService: { getAll: () => [], getById: () => undefined },
    groupService: { getAll: () => [] },
    saveSettings: vi.fn(async () => undefined),
  };
  const view = new TodoView({} as never, plugin as unknown as TodoPluginLike);
  const root = Reflect.get(view, "containerEl") as unknown as TestElement;
  const layout = root.createDiv({ cls: "todo-layout" });
  const taskList = layout.createDiv({ cls: "todo-task-list todo-myday-active" });
  const sortBtn = new TestElement();
  const quick = layout.createDiv();
  const renderRow = vi.fn((container: TestElement, task: Task) => {
    container.createDiv({ cls: "todo-task-item", text: task.title, attr: { "data-task-id": task.id } });
  });
  for (const [key, value] of Object.entries({
    externalRefreshReady: true, taskListEl: taskList, sortBtnEl: sortBtn,
    quickContainerEl: quick, quickInputEl: new TestElement(), renderTaskRow: renderRow,
  })) Reflect.set(view, key, value);
  return { view, taskList, renderRow, setTasks(next: Task[]) { tasks = next; } };
}

describe("My Day scroll position", () => {
  beforeEach(() => {
    setLanguage("zh");
    const doc = {
      activeElement: null as unknown,
      body: new TestElement(),
      querySelector: vi.fn(() => null),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      // localizeDom walks text nodes; nothing to translate in the fake DOM.
      createTreeWalker: vi.fn(() => ({ nextNode: () => null })),
    };
    vi.stubGlobal("document", doc);
    vi.stubGlobal("NodeFilter", { SHOW_TEXT: 4 });
    vi.stubGlobal("HTMLElement", TestElement);
    vi.stubGlobal("requestAnimationFrame", vi.fn(() => 0));
    vi.stubGlobal("window", { innerWidth: 1200, setTimeout: vi.fn(), clearInterval: vi.fn() });
  });

  afterEach(() => vi.unstubAllGlobals());

  /**
   * Regression: completing a task used to jump My Day back to the top. Removing
   * .todo-myday-active un-constrains .todo-myday-content (a flex child with
   * min-height:0), so the browser clamps its scrollTop to 0 - reading the value
   * after that removal always produced 0. The fake scrollTop below reproduces
   * that clamp so the ordering cannot silently regress.
   */
  it("keeps the scroll position when the list re-renders after a completion toggle", async () => {
    const h = harness();
    const today = localTodayStr();
    h.setTasks([createTask({ id: "a", title: "Morning review", listId: "work", dueDate: `${today}T09:00:00` })]);

    const previousContent = h.taskList.createDiv({ cls: "todo-myday-content" });
    Object.defineProperty(previousContent, "scrollTop", {
      configurable: true,
      get: () => (h.taskList.hasClass("todo-myday-active") ? 150 : 0),
      set: () => undefined,
    });

    await (Reflect.get(h.view, "renderTasks") as (view: string) => Promise<void>).call(h.view, "myday");

    const content = h.taskList.querySelector(".todo-myday-content");
    expect(content).not.toBe(previousContent);
    expect(h.renderRow).toHaveBeenCalledOnce();
    expect(content?.scrollTop).toBe(150);
  });

  it("starts at the top when no previous position is handed in (date navigation)", async () => {
    const h = harness();
    const today = localTodayStr();
    const task = createTask({ id: "b", title: "Later task", listId: "work", dueDate: `${today}T20:00:00` });
    h.setTasks([task]);

    await (Reflect.get(h.view, "renderMyDayGroups") as (tasks: Task[], scrollTop?: number) => Promise<void>)
      .call(h.view, [task]);

    expect(h.taskList.querySelector(".todo-myday-content")?.scrollTop).toBe(0);
  });
});
