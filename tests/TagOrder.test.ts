import { describe, expect, it } from "vitest";
import { createTag } from "../src/models/Tag";
import { createTask } from "../src/models/Task";
import {
  TAG_DISPLAY_ORDER,
  UNTAGGED_RANK,
  buildTagRankMap,
  sortTasksByTag,
  taskTagRank,
} from "../src/utils/tag-order";

const TAGS = [
  createTag({ id: "career", name: "事业", sortOrder: 4 }),
  createTag({ id: "finance", name: "财富", sortOrder: 5 }),
  createTag({ id: "health", name: "健康", sortOrder: 6 }),
  createTag({ id: "mind", name: "心理", sortOrder: 7 }),
  createTag({ id: "study", name: "学习", sortOrder: 8 }),
  createTag({ id: "family", name: "家庭", sortOrder: 9 }),
  createTag({ id: "social", name: "社交", sortOrder: 10 }),
  createTag({ id: "hobby", name: "兴趣", sortOrder: 11 }),
  createTag({ id: "fun", name: "娱乐", sortOrder: 12 }),
  createTag({ id: "chore", name: "杂务", sortOrder: 13 }),
  createTag({ id: "urgent", name: "重要紧急", sortOrder: 0 }),
];

const rank = buildTagRankMap(TAGS);

function titles(tasks: ReturnType<typeof createTask>[]): string[] {
  return sortTasksByTag(tasks, rank).map((task) => task.title);
}

describe("month view tag ordering", () => {
  it("keeps the requested domain order regardless of the tags' own sortOrder", () => {
    // 数据库里的 sortOrder 是「心理」在「学习/家庭」之前，界面顺序以需求为准。
    expect(TAG_DISPLAY_ORDER.slice(0, 4)).toEqual(["事业", "财富", "健康", "家庭"]);
    const tasks = [
      createTask({ title: "mind", tags: ["mind"] }),
      createTask({ title: "family", tags: ["family"] }),
      createTask({ title: "study", tags: ["study"] }),
      createTask({ title: "career", tags: ["career"] }),
    ];
    expect(titles(tasks)).toEqual(["career", "family", "study", "mind"]);
  });

  it("puts untagged tasks last and keeps the original order inside a tag", () => {
    const tasks = [
      createTask({ title: "loose-1" }),
      createTask({ title: "fun-1", tags: ["fun"] }),
      createTask({ title: "loose-2" }),
      createTask({ title: "fun-2", tags: ["fun"] }),
    ];
    expect(titles(tasks)).toEqual(["fun-1", "fun-2", "loose-1", "loose-2"]);
    expect(taskTagRank(rank, undefined)).toBe(UNTAGGED_RANK);
    expect(taskTagRank(rank, [])).toBe(UNTAGGED_RANK);
  });

  it("uses the highest-ranked tag when a task carries several", () => {
    const tasks = [
      createTask({ title: "double", tags: ["fun", "health"] }),
      createTask({ title: "single", tags: ["health"] }),
    ];
    expect(titles(tasks)).toEqual(["double", "single"]);
  });

  it("keeps tags outside the fixed order between the last domain and untagged", () => {
    const tasks = [
      createTask({ title: "loose" }),
      createTask({ title: "urgent", tags: ["urgent"] }),
      createTask({ title: "chore", tags: ["chore"] }),
    ];
    expect(titles(tasks)).toEqual(["chore", "urgent", "loose"]);
  });

  it("treats 杂物 as 杂务 and ignores tag ids that no longer exist", () => {
    const aliasRank = buildTagRankMap([createTag({ id: "alias", name: "杂物", sortOrder: 13 })]);
    expect(aliasRank.get("alias")).toBe(TAG_DISPLAY_ORDER.indexOf("杂务"));

    const tasks = [
      createTask({ title: "ghost", tags: ["deleted-tag"] }),
      createTask({ title: "real", tags: ["study"] }),
    ];
    expect(titles(tasks)).toEqual(["real", "ghost"]);
  });

  it("does not mutate the array it receives", () => {
    const tasks = [
      createTask({ title: "fun", tags: ["fun"] }),
      createTask({ title: "career", tags: ["career"] }),
    ];
    const sorted = sortTasksByTag(tasks, rank);
    expect(tasks.map((task) => task.title)).toEqual(["fun", "career"]);
    expect(sorted.map((task) => task.title)).toEqual(["career", "fun"]);
  });
});
