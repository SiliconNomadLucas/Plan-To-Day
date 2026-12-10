import { describe, expect, it } from "vitest";
import {
  dueDateForLifeAge,
  insertionIndexAtY,
  lifeDragAutoScrollDelta,
  lifeGoalTargetAge,
  nearestLifeAgeAt,
  reorderGoalIds,
} from "../src/utils/life-plan";

describe("nearestLifeAgeAt", () => {
  const nodes = [
    { age: 30, top: 100, bottom: 160 },
    { age: 35, top: 200, bottom: 260 },
  ];

  it("returns the age group the pointer is inside", () => {
    expect(nearestLifeAgeAt(nodes, 120)).toBe(30);
    expect(nearestLifeAgeAt(nodes, 230)).toBe(35);
    expect(nearestLifeAgeAt(nodes, 100)).toBe(30);
    expect(nearestLifeAgeAt(nodes, 260)).toBe(35);
  });

  it("snaps to the nearest group when the pointer is between groups", () => {
    expect(nearestLifeAgeAt(nodes, 165)).toBe(30);
    expect(nearestLifeAgeAt(nodes, 185)).toBe(35);
  });

  it("returns null without any age group", () => {
    expect(nearestLifeAgeAt([], 120)).toBeNull();
  });
});

describe("lifeDragAutoScrollDelta", () => {
  it("scrolls faster the closer the pointer gets to an edge", () => {
    expect(lifeDragAutoScrollDelta(100, 100, 600)).toBe(-18);
    expect(lifeDragAutoScrollDelta(120, 100, 600)).toBe(-12);
    expect(lifeDragAutoScrollDelta(600, 100, 600)).toBe(18);
    expect(lifeDragAutoScrollDelta(580, 100, 600)).toBe(12);
  });

  it("does not scroll in the middle of the timeline", () => {
    expect(lifeDragAutoScrollDelta(300, 100, 600)).toBe(0);
    expect(lifeDragAutoScrollDelta(50, 100, 600)).toBe(-18);
    expect(lifeDragAutoScrollDelta(700, 100, 600)).toBe(18);
  });
});

describe("insertionIndexAtY", () => {
  const cards = [
    { top: 0, bottom: 40 },
    { top: 60, bottom: 100 },
    { top: 120, bottom: 160 },
  ];

  it("inserts before the first card when above its center", () => {
    expect(insertionIndexAtY(cards, 10)).toBe(0);
  });

  it("inserts between cards according to the pointer", () => {
    expect(insertionIndexAtY(cards, 50)).toBe(1);
    expect(insertionIndexAtY(cards, 110)).toBe(2);
  });

  it("inserts after the last card when below it", () => {
    expect(insertionIndexAtY(cards, 200)).toBe(3);
  });

  it("returns 0 for an empty group", () => {
    expect(insertionIndexAtY([], 50)).toBe(0);
  });
});

describe("reorderGoalIds", () => {
  it("moves a goal after the target position", () => {
    expect(reorderGoalIds(["a", "b", "c"], "a", 1)).toEqual(["b", "a", "c"]);
    expect(reorderGoalIds(["a", "b", "c"], "c", 0)).toEqual(["c", "a", "b"]);
  });

  it("moves a goal to the end", () => {
    expect(reorderGoalIds(["a", "b", "c"], "a", 2)).toEqual(["b", "c", "a"]);
  });

  it("clamps out-of-range indexes and keeps the moved id once", () => {
    expect(reorderGoalIds(["a", "b"], "a", 99)).toEqual(["b", "a"]);
    expect(reorderGoalIds(["a", "b"], "a", -5)).toEqual(["a", "b"]);
    expect(reorderGoalIds(["a"], "a", 0)).toEqual(["a"]);
  });
});

describe("dueDateForLifeAge", () => {
  const birthday = "1998-07-05";

  it("moves the due date to the birthday of the target age", () => {
    expect(dueDateForLifeAge(birthday, 30, "2026-12-31T07:30:00")).toBe("2028-07-05T07:30:00");
    expect(dueDateForLifeAge(birthday, 28, "2026-07-05T07:00:00")).toBe("2026-07-05T07:00:00");
  });

  it("keeps a date-only due date date-only and defaults missing seconds", () => {
    expect(dueDateForLifeAge(birthday, 30, "2026-12-31")).toBe("2028-07-05");
    expect(dueDateForLifeAge(birthday, 30, "2026-12-31T07:30")).toBe("2028-07-05T07:30:00");
  });

  it("gives goals without a due date the birthday of the target age", () => {
    // 详情栏的「目标年龄」由截止日期折算，所以落到某个年龄时必须补出日期，否则两处对不上。
    expect(dueDateForLifeAge(birthday, 30, null)).toBe("2028-07-05");
    expect(dueDateForLifeAge("2000-02-29", 27, null)).toBe("2027-02-28");
  });

  it("clamps a February 29 birthday in non-leap years", () => {
    expect(dueDateForLifeAge("2000-02-29", 27, "2026-01-01T09:00:00")).toBe("2027-02-28T09:00:00");
  });

  it("leaves the due date untouched for invalid input", () => {
    expect(dueDateForLifeAge("not-a-date", 30, "2026-12-31")).toBe("2026-12-31");
    expect(dueDateForLifeAge("not-a-date", 30, null)).toBeNull();
    expect(dueDateForLifeAge(birthday, -3, "2026-12-31")).toBe("2026-12-31");
  });
});

describe("lifeGoalTargetAge", () => {
  const birthday = "1998-07-05";

  it("derives the age from the due date, like the age picker does", () => {
    expect(lifeGoalTargetAge(birthday, "2028-07-05", "30")).toBe(30);
    expect(lifeGoalTargetAge(birthday, "2028-07-05", undefined)).toBe(30);
  });

  it("falls back to the group key when the goal has no due date", () => {
    // 这是旧拖拽缺陷留下的数据形态：只有 planPeriodKey，没有截止日期。
    expect(lifeGoalTargetAge(birthday, null, "30")).toBe(30);
  });

  it("returns null when neither the due date nor the key gives an age", () => {
    expect(lifeGoalTargetAge(birthday, null, undefined)).toBeNull();
    expect(lifeGoalTargetAge(birthday, null, "")).toBeNull();
    expect(lifeGoalTargetAge(birthday, null, "abc")).toBeNull();
    expect(lifeGoalTargetAge("", null, undefined)).toBeNull();
  });
});
