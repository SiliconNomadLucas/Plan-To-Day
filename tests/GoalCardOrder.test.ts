import { describe, expect, it } from "vitest";
import { createTask } from "../src/models/Task";
import { goalCardScrollDelta, orderGoalCards, reorderGoalCardIds } from "../src/utils/goal-cards";

describe("goal card ordering", () => {
  it("keeps the importance-first default while no manual order exists", () => {
    const plain = createTask({ id: "plain", planKind: "year", planPeriodKey: "2026" });
    const important = createTask({ id: "important", planKind: "year", planPeriodKey: "2026", isImportant: true });
    const second = createTask({ id: "second", planKind: "year", planPeriodKey: "2026" });

    expect(orderGoalCards([plain, important, second]).map((task) => task.id)).toEqual(["important", "plain", "second"]);
  });

  it("gives a manual sortOrder priority over importance and keeps unordered goals after it", () => {
    const a = createTask({ id: "a", planKind: "month", planPeriodKey: "2026-12", isImportant: true });
    const b = createTask({ id: "b", planKind: "month", planPeriodKey: "2026-12", sortOrder: 1 });
    const c = createTask({ id: "c", planKind: "month", planPeriodKey: "2026-12", sortOrder: 0 });
    const d = createTask({ id: "d", planKind: "month", planPeriodKey: "2026-12", isImportant: true });

    expect(orderGoalCards([a, b, c, d]).map((task) => task.id)).toEqual(["c", "b", "a", "d"]);
  });
});

describe("goal card drop index", () => {
  const ids = ["a", "b", "c"];

  it("moves the dragged card before or after the target", () => {
    expect(reorderGoalCardIds(ids, "c", "a", true)).toEqual(["c", "a", "b"]);
    expect(reorderGoalCardIds(ids, "c", "a", false)).toEqual(["a", "c", "b"]);
    expect(reorderGoalCardIds(ids, "a", "c", false)).toEqual(["b", "c", "a"]);
  });

  it("appends when dropped past the last card", () => {
    expect(reorderGoalCardIds(ids, "a", null, false)).toEqual(["b", "c", "a"]);
  });

  it("returns the original order when nothing would move", () => {
    expect(reorderGoalCardIds(ids, "b", "a", false)).toEqual(ids);
    expect(reorderGoalCardIds(ids, "missing", "a", true)).toEqual(ids);
    expect(reorderGoalCardIds(ids, "a", "missing", true)).toEqual(ids);
  });
});

describe("goal card auto scroll", () => {
  it("scrolls up near the top edge and down near the bottom edge, capped by maxSpeed", () => {
    expect(goalCardScrollDelta(150, 100, 400)).toBeLessThan(0);
    expect(goalCardScrollDelta(390, 100, 400)).toBeGreaterThan(0);
    expect(goalCardScrollDelta(250, 100, 400)).toBe(0);
    expect(Math.abs(goalCardScrollDelta(100, 100, 400, 56, 18))).toBe(18);
    expect(Math.abs(goalCardScrollDelta(400, 100, 400, 56, 18))).toBe(18);
    expect(goalCardScrollDelta(250, 100, 400, 0)).toBe(0);
  });
});
