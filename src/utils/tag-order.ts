import type { Task } from "../models/Task";

/**
 * 月视图里同一天的任务按标签排序的固定顺序。
 * 用数据里的中文标签名匹配：默认标签建库时就是中文名，与界面当前语言无关。
 */
export const TAG_DISPLAY_ORDER: readonly string[] = [
  "\u4e8b\u4e1a",
  "\u8d22\u5bcc",
  "\u5065\u5eb7",
  "\u5bb6\u5ead",
  "\u5b66\u4e60",
  "\u793e\u4ea4",
  "\u5fc3\u7406",
  "\u5174\u8da3",
  "\u5a31\u4e50",
  "\u6742\u52a1",
];

/** 排序只关心这三个字段，视图层传进来的标签结构不需要完整的 DomainTag。 */
interface RankableTag {
  id: string;
  name: string;
  sortOrder: number;
}

/** 同一个位置的其它写法，避免因为一个字之差被当成未知标签丢到后面。 */
const TAG_ALIASES: Record<string, string> = {
  "\u6742\u7269": "\u6742\u52a1",
};

/** 没有标签的任务统一排在最后。 */
export const UNTAGGED_RANK = Number.MAX_SAFE_INTEGER;

export type TagRankMap = ReadonlyMap<string, number>;

/**
 * 固定顺序内的标签取下标；其余标签（四象限标记、自定义标签）紧跟在其后，
 * 之间按标签自身的 sortOrder 排，保证顺序稳定可预期。
 */
function rankOfTag(tag: RankableTag): number {
  const name = TAG_ALIASES[tag.name] ?? tag.name;
  const fixed = TAG_DISPLAY_ORDER.indexOf(name);
  if (fixed >= 0) return fixed;
  return TAG_DISPLAY_ORDER.length + Math.max(0, tag.sortOrder);
}

export function buildTagRankMap(tags: readonly RankableTag[]): TagRankMap {
  const rankById = new Map<string, number>();
  for (const tag of tags) rankById.set(tag.id, rankOfTag(tag));
  return rankById;
}

/** 任务的主标签 = 它所有标签里排序最靠前的一个；没有标签（或标签已失效）返回 UNTAGGED_RANK。 */
export function taskTagRank(rankById: TagRankMap, taskTags: readonly string[] | undefined): number {
  if (!taskTags || taskTags.length === 0) return UNTAGGED_RANK;
  let best = UNTAGGED_RANK;
  for (const id of taskTags) {
    const rank = rankById.get(id);
    if (rank !== undefined && rank < best) best = rank;
  }
  return best;
}

/** 按标签顺序排一天的任务；同一标签内保持传入的原始顺序（稳定排序）。 */
export function sortTasksByTag(tasks: readonly Task[], rankById: TagRankMap): Task[] {
  return [...tasks].sort((a, b) => taskTagRank(rankById, a.tags) - taskTagRank(rankById, b.tags));
}
