import { describe, expect, it } from "vitest";
import type { Entities, MarkdownCollection, NoteLinks } from "../src/models/MarkdownCollection";
import { createTask } from "../src/models/Task";
import { codecs, NOTE_TYPES, NOTE_VERSION, parseNote, renderNote, validId } from "../src/services/MarkdownCodec";

class Links implements NoteLinks {
  resolve(_collection: MarkdownCollection, target: string): string {
    const id = /\[\[[^|\]]+--([^|\]]+)(?:\|[^\]]*)?\]\]/.exec(target)?.[1];
    if (!id) throw new Error(`Invalid test link: ${target}`);
    return id;
  }
  format(collection: MarkdownCollection, id: string): string { return `[[${collection}/item--${id}|Readable ${id}]]`; }
}

describe("Markdown entity format", () => {
  it("round trips the full task model and keeps the body as editable Markdown", () => {
    const links = new Links();
    const task = createTask({
      id: "task-7f3a2d1c",
      title: "季度复盘：Q4",
      note: "## 完成情况\n\n- 收尾",
      isCompleted: true,
      isImportant: true,
      myDayGroup: "afternoon",
      startDate: "2026-12-15T13:00:00",
      dueDate: "2026-12-15T17:00:00",
      recurrence: "weekly",
      listId: "default-list",
      tags: ["default-tag-0"],
      relatedPaths: ["Projects/季度复盘.md"],
      relatedFolders: ["Projects/2026"],
      createdAt: "2026-12-01T09:00:00.000Z",
      updatedAt: "2026-12-14T08:30:00.000Z",
      completedAt: "2026-12-14T08:00:00.000Z",
      status: "shelved",
      isDeleted: true,
      deletedAt: "2026-12-14T09:00:00.000Z",
      recurrenceGroupId: "series-1",
      isRecurrenceSource: true,
      isRecurrenceTemplate: true,
      recurrenceEndDate: "2027-01-01",
      parentId: "parent-1",
      planKind: "quarter",
      planPeriodKey: "2026-Q4",
      sortOrder: 42,
    });
    const raw = renderNote("tasks", codecs.tasks, task, links);
    const source = parseNote("tasks", "todo/tasks/Q4--task-7f3a2d1c.md", raw);
    if (!source) throw new Error("Task note failed to parse");
    expect(source.properties.type).toBe(NOTE_TYPES.tasks);
    expect(source.properties.schemaVersion).toBe(NOTE_VERSION);
    expect(codecs.tasks.decode(source, links)).toEqual(task);
    expect(raw).toContain("## 完成情况");
  });

  it("round trips list, tag, group and recurrence series notes", () => {
    const links = new Links();
    const createdAt = "2026-12-01T09:00:00.000Z";
    const updatedAt = "2026-12-14T08:30:00.000Z";
    function roundTrip<K extends Exclude<MarkdownCollection, "tasks">>(collection: K, entity: Entities[K]): void {
      const codec = codecs[collection];
      const raw = renderNote(collection, codec, entity, links);
      const source = parseNote(collection, `${collection}/item--${entity.id}.md`, raw);
      if (!source) throw new Error(`${collection} note failed to parse`);
      expect(codec.decode(source, links)).toEqual(entity);
    }
    roundTrip("lists", { id: "list-1", name: "收件箱", sortOrder: 1, isArchived: false, isDefault: true, groupId: "group-1", icon: "inbox", tags: ["tag-1"], createdAt, updatedAt });
    roundTrip("tags", { id: "tag-1", name: "重要", color: "#123456", icon: "tag", sortOrder: 2, isDefault: false, createdAt, updatedAt });
    roundTrip("groups", { id: "group-1", name: "工作", sortOrder: 3, isCollapsed: true, createdAt, updatedAt });
    roundTrip("recurrence-series", { id: "series-1", rule: "weekly", startDate: "2026-12-01", endDate: null, title: "复盘", note: "每周整理。", listId: "list-1", tags: ["tag-1"], isImportant: true, createdAt, updatedAt });
  });

  it("preserves unknown frontmatter and the body when updating managed fields", () => {
    const links = new Links();
    const task = createTask({ id: "task-1", title: "Before", note: "Agent authored body." });
    const initial = renderNote("tasks", codecs.tasks, task, links);
    const external = initial.replace('title: "Before"', 'title: "Before"\ncustomAgentField:\n  owner: codex');
    const source = parseNote("tasks", "tasks/Before--task-1.md", external);
    if (!source) throw new Error("Task note failed to parse");
    const updated = { ...codecs.tasks.decode(source, links), title: "After", isImportant: true };
    const output = renderNote("tasks", codecs.tasks, updated, links, source);
    const next = parseNote("tasks", "tasks/Before--task-1.md", output);
    expect(next?.properties.customAgentField).toEqual({ owner: "codex" });
    expect(next?.body).toBe("Agent authored body.");
    expect(codecs.tasks.decode(next!, links).title).toBe("After");
  });

  it("rejects invalid ids, malformed owned notes, and unknown schema versions", () => {
    expect(validId("task-1")).toBe(true);
    expect(validId("../task")).toBe(false);
    expect(validId("task--duplicate")).toBe(false);
    expect(() => parseNote("tasks", "tasks/broken.md", "---\ntype: plan-to-day/task\nid: [\n")).toThrow();
    expect(() => parseNote("tasks", "tasks/future.md", "---\ntype: plan-to-day/task\nid: task-1\nschemaVersion: 99\n---\n")).toThrow(/schemaVersion/);
  });
});
