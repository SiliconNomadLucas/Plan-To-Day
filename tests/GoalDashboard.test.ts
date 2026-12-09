import { describe, expect, it } from "vitest";
import { createTask } from "../src/models/Task";
import { getLifeGoalsForYear, lifeGoalTargetYear, shiftGoalPeriodKey, summarizeGoalPeriod } from "../src/utils/goal-dashboard";

describe("goal dashboard calculations", () => {
  it("counts lifecycle states and overdue active goals without changing the completion denominator", () => {
    const tasks = [
      createTask({ planKind: "month", planPeriodKey: "2026-11", isCompleted: true }),
      createTask({ planKind: "month", planPeriodKey: "2026-11", status: "active" }),
      createTask({ planKind: "month", planPeriodKey: "2026-11", status: "active", dueDate: "2026-11-01T12:00:00" }),
      createTask({ planKind: "month", planPeriodKey: "2026-11", status: "shelved" }),
      createTask({ planKind: "month", planPeriodKey: "2026-11", status: "abandoned" }),
      createTask({ planKind: "month", planPeriodKey: "2026-11", isDeleted: true }),
      createTask({ planKind: "month", planPeriodKey: "2026-11", isRecurrenceTemplate: true }),
      createTask({ planKind: "month", planPeriodKey: "2026-10" }),
    ];

    expect(summarizeGoalPeriod(tasks, "month", "2026-11", "2026-11-10")).toEqual({
      total: 5,
      completed: 1,
      inProgress: 2,
      shelved: 1,
      abandoned: 1,
      overdue: 1,
      completionRate: 33,
    });
  });

  it("moves across month and year boundaries and retains the existing lower bound", () => {
    expect(shiftGoalPeriodKey("month", "2026-12", 1)).toBe("2027-01");
    expect(shiftGoalPeriodKey("month", "2026-01", -1)).toBe("2025-12");
    expect(shiftGoalPeriodKey("month", "2000-01", -1)).toBe("2000-12");
    expect(shiftGoalPeriodKey("year", "2000", -1)).toBe("2000");
  });
});

describe("life goals by target year", () => {
  const birthday = "1998-07-05";

  it("maps the age key to the calendar year the user turns that age", () => {
    const goal = createTask({ planKind: "life", planPeriodKey: "28", dueDate: "2026-07-05T07:00:00" });
    expect(lifeGoalTargetYear(goal, birthday)).toBe(2026);
  });

  it("falls back to the due date when the age key is missing", () => {
    const goal = createTask({ planKind: "life", planPeriodKey: "", dueDate: "2048-07-05T07:00:00" });
    expect(lifeGoalTargetYear(goal, birthday)).toBe(2048);
    const dayBeforeBirthday = createTask({ planKind: "life", planPeriodKey: "", dueDate: "2026-07-04T00:00:00" });
    expect(lifeGoalTargetYear(dayBeforeBirthday, birthday)).toBe(2025);
  });

  it("returns null without a birthday or without any way to know the age", () => {
    expect(lifeGoalTargetYear(createTask({ planKind: "life", planPeriodKey: "28" }), "")).toBeNull();
    expect(lifeGoalTargetYear(createTask({ planKind: "life", planPeriodKey: "28" }), "not-a-date")).toBeNull();
    expect(lifeGoalTargetYear(createTask({ planKind: "life", planPeriodKey: "" }), birthday)).toBeNull();
  });

  it("keeps only live, non-template life goals of the requested year", () => {
    const tasks = [
      createTask({ id: "this-year", planKind: "life", planPeriodKey: "28", dueDate: "2026-07-05T07:00:00" }),
      createTask({ id: "deleted", planKind: "life", planPeriodKey: "28", isDeleted: true }),
      createTask({ id: "template", planKind: "life", planPeriodKey: "28", isRecurrenceTemplate: true }),
      createTask({ id: "other-year", planKind: "life", planPeriodKey: "50", dueDate: "2048-07-05T07:00:00" }),
      createTask({ id: "year-goal", planKind: "year", planPeriodKey: "28" }),
    ];

    expect(getLifeGoalsForYear(tasks, birthday, "2026").map((task) => task.id)).toEqual(["this-year"]);
    expect(getLifeGoalsForYear(tasks, "", "2026")).toEqual([]);
    expect(getLifeGoalsForYear(tasks, birthday, "all")).toEqual([]);
  });
});
