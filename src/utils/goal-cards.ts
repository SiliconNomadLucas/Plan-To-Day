import type { Task } from "../models/Task";

/**
 * Order of the year/month goal cards. A manual `sortOrder` always wins; goals
 * without one keep the default importance-first order so an untouched list looks
 * exactly like before.
 */
export function orderGoalCards(tasks: readonly Task[]): Task[] {
  return tasks
    .map((task, index) => ({ task, index }))
    .sort((a, b) => {
      const ao = a.task.sortOrder;
      const bo = b.task.sortOrder;
      if (ao === undefined && bo === undefined) {
        const byImportance = Number(!!b.task.isImportant) - Number(!!a.task.isImportant);
        return byImportance || a.index - b.index;
      }
      if (ao === undefined) return 1;
      if (bo === undefined) return -1;
      return ao - bo || a.index - b.index;
    })
    .map((entry) => entry.task);
}

/**
 * New card order after dropping `movedId` before/after `targetId`; a null target
 * means "after the last card". Returns the unchanged order when the drop would
 * not move anything.
 */
export function reorderGoalCardIds(
  ids: readonly string[],
  movedId: string,
  targetId: string | null,
  before: boolean,
): string[] {
  if (!ids.includes(movedId)) return [...ids];
  const rest = ids.filter((id) => id !== movedId);
  if (targetId === null) return [...rest, movedId];
  const targetIndex = rest.indexOf(targetId);
  if (targetIndex < 0) return [...ids];
  const next = [...rest];
  next.splice(before ? targetIndex : targetIndex + 1, 0, movedId);
  return next;
}

/**
 * Pixels to scroll per animation frame while dragging a card near an edge of the
 * list; zero in the middle, capped at maxSpeed.
 */
export function goalCardScrollDelta(
  pointerY: number,
  top: number,
  bottom: number,
  edge = 56,
  maxSpeed = 18,
): number {
  if (edge <= 0) return 0;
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
