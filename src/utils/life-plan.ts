/** 人生计划时间轴拖拽的纯几何与日期计算，便于单独测试。 */

import { ageFromDueDate } from "./period";

export interface LifeAgeNodeRect {
  age: number;
  top: number;
  bottom: number;
}

/**
 * 找到指针所在（或离指针最近）的年龄分组。
 * 指针落在某个分组范围内时直接返回该分组，否则取中心点最近的分组。
 */
export function nearestLifeAgeAt(nodes: readonly LifeAgeNodeRect[], clientY: number): number | null {
  if (nodes.length === 0) return null;
  let nearest: LifeAgeNodeRect | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (const node of nodes) {
    if (clientY >= node.top && clientY <= node.bottom) return node.age;
    const center = (node.top + node.bottom) / 2;
    const distance = Math.abs(clientY - center);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = node;
    }
  }
  return nearest ? nearest.age : null;
}

/**
 * 拖拽到时间轴上下边缘时的自动滚动速度（像素/帧）。
 * 距离边缘越近速度越快，中间区域返回 0。
 */
export function lifeDragAutoScrollDelta(
  clientY: number,
  containerTop: number,
  containerBottom: number,
  maxSpeed = 18,
  edge = 56,
): number {
  if (edge <= 0) return 0;
  const fromTop = clientY - containerTop;
  if (fromTop < edge) {
    const ratio = 1 - Math.max(0, fromTop) / edge;
    return -Math.max(2, Math.round(maxSpeed * ratio));
  }
  const fromBottom = containerBottom - clientY;
  if (fromBottom < edge) {
    const ratio = 1 - Math.max(0, fromBottom) / edge;
    return Math.max(2, Math.round(maxSpeed * ratio));
  }
  return 0;
}

/** 卡片在视口中的纵向范围，用于计算插入位置。 */
export interface LifeCardRect {
  top: number;
  bottom: number;
}

/** 指针位于卡片之间的哪一处：0 表示第一张之前，length 表示最后一张之后。 */
export function insertionIndexAtY(cards: readonly LifeCardRect[], clientY: number): number {
  for (let index = 0; index < cards.length; index += 1) {
    const card = cards[index];
    if (clientY < (card.top + card.bottom) / 2) return index;
  }
  return cards.length;
}

/** 把 movedId 插入到 ids（不含 movedId）的第 index 位，返回新的 id 顺序。 */
export function reorderGoalIds(ids: readonly string[], movedId: string, index: number): string[] {
  const rest = ids.filter((id) => id !== movedId);
  const clamped = Math.max(0, Math.min(rest.length, Math.trunc(index)));
  const next = [...rest];
  next.splice(clamped, 0, movedId);
  return next;
}

/**
 * 把人生目标移动到指定年龄时对应的截止日期：生日当天 + age 年。
 * 保留原截止日期里的时间部分；原本没有截止日期时给出「生日当天」这一天（纯日期），
 * 因为详情栏的「目标年龄」是由截止日期折算出来的，只写 planPeriodKey 会让两处不一致。
 */
export function dueDateForLifeAge(
  birthday: string,
  age: number,
  previousDueDate: string | null,
): string | null {
  const birth = new Date(birthday);
  if (Number.isNaN(birth.getTime()) || !Number.isFinite(age) || age < 0) return previousDueDate;

  const year = birth.getFullYear() + age;
  const date = new Date(year, birth.getMonth(), birth.getDate());
  // 2 月 29 日出生的人，在平年落到 2 月 28 日。
  if (date.getMonth() !== birth.getMonth()) date.setDate(0);

  const pad = (value: number) => String(value).padStart(2, "0");
  const datePart = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const time = previousDueDate ? /T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(previousDueDate) : null;
  if (!time) return datePart;
  return `${datePart}T${time[1]}:${time[2]}:${time[3] ?? "00"}`;
}

/**
 * 详情栏要展示的目标年龄：以截止日期为准（与年龄选择器同一套换算），
 * 没有截止日期时退回到分组键 planPeriodKey —— 旧版本的拖拽只写了键没补日期，
 * 只靠日期会让「卡片在某个年龄上、详情栏却是空的」。非人生计划不参与折算。
 */
export function lifeGoalTargetAge(
  birthday: string,
  dueDate: string | null,
  periodKey: string | undefined,
): number | null {
  if (dueDate && birthday) {
    const age = ageFromDueDate(birthday, dueDate);
    if (Number.isFinite(age)) return age;
  }
  if (!periodKey) return null;
  const keyAge = Number(periodKey);
  return Number.isFinite(keyAge) ? keyAge : null;
}
