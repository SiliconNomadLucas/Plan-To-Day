import { describe, expect, it } from "vitest";
import { createTask } from "../src/models/Task";
import type { MyDayGroup, Task } from "../src/models/Task";
import {
  applyMyDayOrder,
  getMyDayTaskGroup,
  insertTaskAt,
  myDayDragScrollDelta,
  myDayGroupWindow,
  nearestRangeIndex,
  orderMyDayTasks,
} from "../src/utils/my-day";

function at(hour: number, minute = 0): string {
  return new Date(2026, 11, 10, hour, minute, 0, 0).toISOString();
}

function task(id: string, overrides: Partial<Task> = {}): Task {
  return createTask({ id, title: id, ...overrides });
}

describe("getMyDayTaskGroup", () => {
  it("uses explicit times before the stored group", () => {
    expect(getMyDayTaskGroup(task("a", { startDate: at(9), dueDate: at(10), myDayGroup: "evening" }))).toBe("morning");
    expect(getMyDayTaskGroup(task("b", { startDate: null, dueDate: at(23, 30) }))).toBe("allday");
    expect(getMyDayTaskGroup(task("c", { startDate: at(7), dueDate: at(23, 30) }))).toBe("allday");
  });

  it("maps afternoon and evening times", () => {
    expect(getMyDayTaskGroup(task("a", { dueDate: at(15) }))).toBe("afternoon");
    expect(getMyDayTaskGroup(task("b", { dueDate: at(19) }))).toBe("evening");
    expect(getMyDayTaskGroup(task("c", { dueDate: at(6) }))).toBe("allday");
  });

  it("falls back to the stored group without times", () => {
    expect(getMyDayTaskGroup(task("a", { myDayGroup: "noon" }))).toBe("noon");
    expect(getMyDayTaskGroup(task("b", { myDayGroup: "evening" }))).toBe("evening");
  });
});

describe("myDayGroupWindow", () => {
  const expected: Record<MyDayGroup, [number, number, number, number]> = {
    allday: [7, 0, 23, 30],
    morning: [7, 0, 11, 59],
    noon: [12, 0, 13, 59],
    afternoon: [14, 0, 17, 59],
    evening: [18, 0, 23, 30],
  };

  it("persists the fixed window in local time", () => {
    (Object.keys(expected) as MyDayGroup[]).forEach((group) => {
      const [startH, startM, endH, endM] = expected[group];
      const window = myDayGroupWindow(group, "2026-12-10");
      expect(window.startDate).toBe(new Date(2026, 11, 10, startH, startM).toISOString());
      expect(window.dueDate).toBe(new Date(2026, 11, 10, endH, endM).toISOString());
    });
  });
});

describe("orderMyDayTasks", () => {
  it("puts manually ordered tasks first", () => {
    const tasks = [task("a"), task("b", { sortOrder: 2 }), task("c", { sortOrder: 1 })];
    expect(orderMyDayTasks(tasks).map((entry) => entry.id)).toEqual(["c", "b", "a"]);
  });

  it("keeps the incoming order for unknown or equal orders", () => {
    const tasks = [task("a"), task("b"), task("c", { sortOrder: 0 }), task("d", { sortOrder: 0 })];
    expect(orderMyDayTasks(tasks).map((entry) => entry.id)).toEqual(["c", "d", "a", "b"]);
  });
});

describe("applyMyDayOrder", () => {
  const base = [task("a"), task("b"), task("c"), task("d")];

  it("moves a task to the requested position", () => {
    expect(applyMyDayOrder(base, "b", 3).map((entry) => entry.id)).toEqual(["a", "c", "d", "b"]);
    expect(applyMyDayOrder(base, "d", 0).map((entry) => entry.id)).toEqual(["d", "a", "b", "c"]);
    expect(applyMyDayOrder(base, "a", 1).map((entry) => entry.id)).toEqual(["b", "a", "c", "d"]);
  });

  it("clamps out-of-range indexes and ignores unknown ids", () => {
    expect(applyMyDayOrder(base, "a", 99).map((entry) => entry.id)).toEqual(["b", "c", "d", "a"]);
    expect(applyMyDayOrder(base, "a", -5).map((entry) => entry.id)).toEqual(["a", "b", "c", "d"]);
    expect(applyMyDayOrder(base, "missing", 0).map((entry) => entry.id)).toEqual(["a", "b", "c", "d"]);
  });
});

describe("nearestRangeIndex", () => {
  const ranges = [
    { top: 100, bottom: 200 },
    { top: 220, bottom: 300 },
  ];

  it("prefers the range under the pointer", () => {
    expect(nearestRangeIndex(150, ranges)).toBe(0);
    expect(nearestRangeIndex(250, ranges)).toBe(1);
  });

  it("picks the nearest range inside the gap", () => {
    expect(nearestRangeIndex(205, ranges)).toBe(0);
    expect(nearestRangeIndex(215, ranges)).toBe(1);
  });

  it("clamps above the first and below the last range", () => {
    expect(nearestRangeIndex(20, ranges)).toBe(0);
    expect(nearestRangeIndex(900, ranges)).toBe(1);
    expect(nearestRangeIndex(120, [])).toBe(-1);
  });
});

describe("myDayDragScrollDelta", () => {
  const top = 100;
  const bottom = 700;

  it("stays still in the middle of the list", () => {
    expect(myDayDragScrollDelta(200, top, bottom)).toBe(0);
    expect(myDayDragScrollDelta(400, top, bottom)).toBe(0);
    expect(myDayDragScrollDelta(600, top, bottom)).toBe(0);
  });

  it("scrolls up faster the closer the pointer is to the top edge", () => {
    expect(myDayDragScrollDelta(128, top, bottom)).toBe(-8);
    expect(myDayDragScrollDelta(100, top, bottom)).toBe(-16);
    expect(myDayDragScrollDelta(60, top, bottom)).toBe(-16);
  });

  it("scrolls down faster the closer the pointer is to the bottom edge", () => {
    expect(myDayDragScrollDelta(672, top, bottom)).toBe(8);
    expect(myDayDragScrollDelta(700, top, bottom)).toBe(16);
    expect(myDayDragScrollDelta(740, top, bottom)).toBe(16);
  });
});

describe("insertTaskAt", () => {
  const members = [task("a"), task("c")];

  it("inserts a task that is not part of the list yet", () => {
    expect(insertTaskAt(members, task("b"), 1).map((entry) => entry.id)).toEqual(["a", "b", "c"]);
    expect(insertTaskAt(members, task("b"), 99).map((entry) => entry.id)).toEqual(["a", "c", "b"]);
    expect(insertTaskAt(members, task("b"), 0).map((entry) => entry.id)).toEqual(["b", "a", "c"]);
  });

  it("does not duplicate the inserted task", () => {
    expect(insertTaskAt([...members, task("b")], task("b"), 0).map((entry) => entry.id)).toEqual(["b", "a", "c"]);
  });
});
