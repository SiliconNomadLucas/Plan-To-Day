import { describe, expect, it } from "vitest";
import { createTask } from "../src/models/Task";
import { pickRecurrenceFocusTask } from "../src/utils/recurrence";

const TODAY = "2026-09-14";

function makeTask(id: string, startDate: string, isCompleted = false) {
  return createTask({
    id,
    title: id,
    startDate,
    dueDate: startDate.replace(/T.*/, "T23:30:00"),
    isCompleted,
  });
}

describe("pickRecurrenceFocusTask", () => {
  it("prefers the earliest unfinished instance on or after today", () => {
    const instances = [
      makeTask("later", "2026-09-16T07:00:00"),
      makeTask("today", "2026-09-14T07:00:00"),
      makeTask("past", "2026-09-12T07:00:00"),
    ];
    expect(pickRecurrenceFocusTask(instances, TODAY)?.id).toBe("today");
  });

  it("skips completed instances", () => {
    const instances = [
      makeTask("today-done", "2026-09-14T07:00:00", true),
      makeTask("tomorrow", "2026-09-15T07:00:00"),
    ];
    expect(pickRecurrenceFocusTask(instances, TODAY)?.id).toBe("tomorrow");
  });

  it("falls back to the earliest instance when all are in the past", () => {
    const instances = [
      makeTask("older", "2026-09-10T07:00:00"),
      makeTask("newer", "2026-09-12T07:00:00"),
    ];
    expect(pickRecurrenceFocusTask(instances, TODAY)?.id).toBe("older");
  });

  it("treats an undated instance as today", () => {
    const undated = createTask({ id: "undated", title: "undated" });
    const instances = [makeTask("tomorrow", "2026-09-15T07:00:00"), undated];
    expect(pickRecurrenceFocusTask(instances, TODAY)?.id).toBe("undated");
  });

  it("returns undefined for an empty group", () => {
    expect(pickRecurrenceFocusTask([], TODAY)).toBeUndefined();
  });
});
