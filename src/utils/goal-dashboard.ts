import type { Task } from "../models/Task";
import { extractLocalDate } from "./recurrence";
import { ageFromDueDate } from "./period";

export function summarizeGoalPeriod(
  tasks: Task[],
  kind: "year" | "month",
  periodKey: string,
  today: string,
) {
  const goals = tasks.filter((task) =>
    task.planKind === kind
    && task.planPeriodKey === periodKey
    && !task.isDeleted
    && !task.isRecurrenceTemplate,
  );
  const completed = goals.filter((task) => task.isCompleted).length;
  const inProgress = goals.filter((task) => !task.isCompleted && task.status === "active").length;
  const shelved = goals.filter((task) => !task.isCompleted && task.status === "shelved").length;
  const abandoned = goals.filter((task) => !task.isCompleted && task.status === "abandoned").length;
  const overdue = goals.filter((task) =>
    !task.isCompleted
    && task.status === "active"
    && task.dueDate
    && extractLocalDate(task.dueDate) < today,
  ).length;
  const denominator = completed + inProgress;
  return {
    total: goals.length,
    completed,
    inProgress,
    shelved,
    abandoned,
    overdue,
    completionRate: denominator === 0 ? 0 : Math.round((completed / denominator) * 100),
  };
}

export function shiftGoalPeriodKey(kind: "year" | "month", key: string, delta: number): string {
  if (kind === "year") return String(Math.max(2000, parseInt(key, 10) + delta));

  const [yearPart, monthPart] = key.split("-");
  let year = parseInt(yearPart, 10);
  let month = parseInt(monthPart, 10) + delta;
  if (month < 1) {
    year -= 1;
    month = 12;
  } else if (month > 12) {
    year += 1;
    month = 1;
  }
  return Math.max(2000, year) + "-" + String(month).padStart(2, "0");
}

/**
 * 人生目标所属的目标年份：生日年份 + 年龄。
 * 年龄优先取 planPeriodKey（人生视图按年龄分组的键），否则由 dueDate 折算；
 * 生日缺失或无法确定年龄时返回 null。
 */
export function lifeGoalTargetYear(task: Task, birthday: string): number | null {
  if (!birthday) return null;
  const birthDate = new Date(birthday);
  if (Number.isNaN(birthDate.getTime())) return null;
  const ageKey = task.planPeriodKey ?? "";
  let age: number | null = null;
  if (/^\d+$/.test(ageKey)) {
    age = parseInt(ageKey, 10);
  } else if (task.dueDate) {
    age = ageFromDueDate(birthday, task.dueDate);
  }
  return age === null ? null : birthDate.getFullYear() + age;
}

/** 某一年份的（未删除、非重复模板的）人生目标，用于年度计划拖拽创建同名年度目标。 */
export function getLifeGoalsForYear(tasks: Task[], birthday: string, yearKey: string): Task[] {
  const year = parseInt(yearKey, 10);
  if (!Number.isInteger(year)) return [];
  return tasks.filter((task) =>
    task.planKind === "life"
    && !task.isDeleted
    && !task.isRecurrenceTemplate
    && lifeGoalTargetYear(task, birthday) === year,
  );
}
