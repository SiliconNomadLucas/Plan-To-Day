import type { MyDayGroup, Task } from "../models/Task";
import { getMyDayGroupFromTime } from "./sort";

export interface MyDayGroupWindow {
  startDate: string;
  dueDate: string;
}

/** Fixed time windows that define the My Day sections. */
export const MYDAY_GROUP_TIMES: Record<MyDayGroup, { startH: number; startM: number; endH: number; endM: number }> = {
  allday: { startH: 7, startM: 0, endH: 23, endM: 30 },
  morning: { startH: 7, startM: 0, endH: 11, endM: 59 },
  noon: { startH: 12, startM: 0, endH: 13, endM: 59 },
  afternoon: { startH: 14, startM: 0, endH: 17, endM: 59 },
  evening: { startH: 18, startM: 0, endH: 23, endM: 30 },
};

/** The section a task is rendered in; explicit times win over the stored group. */
export function getMyDayTaskGroup(task: Pick<Task, "startDate" | "dueDate" | "myDayGroup">): MyDayGroup {
  return task.startDate || task.dueDate ? getMyDayGroupFromTime(task.startDate, task.dueDate) : task.myDayGroup || "allday";
}

/** Converts a fixed section into the start/due timestamps persisted on the task. */
export function myDayGroupWindow(group: MyDayGroup, dateStr: string): MyDayGroupWindow {
  const [year, month, day] = dateStr.split("-").map(Number);
  const window = MYDAY_GROUP_TIMES[group];
  const start = new Date(year, month - 1, day, window.startH, window.startM, 0, 0);
  const due = new Date(year, month - 1, day, window.endH, window.endM, 0, 0);
  return { startDate: start.toISOString(), dueDate: due.toISOString() };
}

/**
 * Manual order wins; tasks without an explicit order keep their incoming order
 * and are placed after the ordered ones. Sorting is stable for equal orders.
 */
export function orderMyDayTasks(tasks: readonly Task[]): Task[] {
  return tasks
    .map((task, index) => ({ task, index }))
    .sort((a, b) => {
      const ao = a.task.sortOrder;
      const bo = b.task.sortOrder;
      if (ao === undefined && bo === undefined) return a.index - b.index;
      if (ao === undefined) return 1;
      if (bo === undefined) return -1;
      return ao - bo || a.index - b.index;
    })
    .map((entry) => entry.task);
}

/**
 * Pixels to scroll per animation frame while dragging near an edge of the
 * scroll container; zero in the middle, capped at maxSpeed.
 */
export function myDayDragScrollDelta(
  pointerY: number,
  top: number,
  bottom: number,
  edge = 56,
  maxSpeed = 16,
): number {
  if (pointerY < top + edge) {
    const strength = Math.min(1, (top + edge - pointerY) / edge);
    return -Math.ceil(strength * maxSpeed);
  }
  if (pointerY > bottom - edge) {
    const strength = Math.min(1, (pointerY - (bottom - edge)) / edge);
    return Math.ceil(strength * maxSpeed);
  }
  return 0;
}

/** Index of the vertical range closest to y (-1 when there are none). */
export function nearestRangeIndex(y: number, ranges: readonly { top: number; bottom: number }[]): number {
  let best = -1;
  let bestDistance = Infinity;
  ranges.forEach((range, index) => {
    const distance = y < range.top ? range.top - y : y > range.bottom ? y - range.bottom : 0;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return best;
}

/** Inserts an already detached task at the requested index (clamped). */
export function insertTaskAt(tasks: readonly Task[], moved: Task, insertAt: number): Task[] {
  const rest = tasks.filter((task) => task.id !== moved.id);
  const index = Math.max(0, Math.min(insertAt, rest.length));
  rest.splice(index, 0, moved);
  return rest;
}

/** Removes the dragged task and re-inserts it at the requested index. */
export function applyMyDayOrder(tasks: readonly Task[], movedId: string, insertAt: number): Task[] {
  const moved = tasks.find((task) => task.id === movedId);
  if (!moved) return tasks.filter((task) => task.id !== movedId);
  return insertTaskAt(tasks, moved, insertAt);
}
