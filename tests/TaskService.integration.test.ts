import { FakeVault } from "./helpers/vault";
import { beforeEach, describe, expect, it } from "vitest";
import { createTask } from "../src/models/Task";
import { TaskService } from "../src/services/TaskService";
import { NOTE_VERSION } from "../src/services/MarkdownCodec";
import { markdownProperties, taskMarkdown, taskPath } from "./helpers/markdown";

function findTaskPath(vault: FakeVault, id: string): string {
  const path = [...vault.adapter.files.keys()].find((entry) => entry.startsWith("todo/tasks/") && entry.endsWith(`--${id}.md`));
  if (!path) throw new Error(`Missing task markdown for ${id}`);
  return path;
}

describe("TaskService integration", () => {
  let vault: FakeVault;
  let service: TaskService;
  let backupWarnings: number;

  beforeEach(async () => {
    vault = new FakeVault();
    backupWarnings = 0;
    service = new TaskService(vault as never, "todo", undefined, () => { backupWarnings++; }, (tagId) => tagId === "urgent");
    await service.init();
  });

  it("persists create and update operations", async () => {
    const task = await service.create({ title: "Write tests", tags: ["work"] });
    expect(service.getById(task.id)?.title).toBe("Write tests");

    await service.update(task.id, { title: "Write more tests" });
    expect(service.getById(task.id)?.title).toBe("Write more tests");

    const stored = markdownProperties(vault.adapter.files.get(findTaskPath(vault, task.id))!);
    expect(stored.title).toBe("Write more tests");
  });

  it("continues saving and notifies once when the daily backup fails", async () => {
    const task = await service.create({ title: "Before backup failure" });
    vault.adapter.failNextWrite = true;

    await service.update(task.id, { title: "Saved despite backup failure" });

    expect(service.getById(task.id)?.title).toBe("Saved despite backup failure");
    expect(backupWarnings).toBe(1);
    expect(markdownProperties(vault.adapter.files.get(findTaskPath(vault, task.id))!).title)
      .toBe("Saved despite backup failure");
  });

  it("completes a parent after all children are complete", async () => {
    const parent = await service.create({ title: "Release" });
    const first = await service.create({ title: "Build", parentId: parent.id });
    const second = await service.create({ title: "Verify", parentId: parent.id });

    await service.complete(first.id);
    expect(service.getById(parent.id)?.isCompleted).toBe(false);

    await service.complete(second.id);
    expect(service.getById(parent.id)?.isCompleted).toBe(true);
  });

  it("cascades tags when a parent changes", async () => {
    const parent = await service.create({ title: "Project", tags: ["old"] });
    const child = await service.create({ title: "Task", parentId: parent.id });

    await service.update(parent.id, { tags: ["new"] });

    expect(service.getById(child.id)?.tags).toEqual(["new"]);
  });

  it("keeps the inherited importance flag in sync when assigning a parent", async () => {
    const parent = await service.create({ title: "Urgent goal", tags: ["urgent"], isImportant: false });
    const child = await service.create({ title: "Daily task" });

    await service.update(child.id, { parentId: parent.id });

    expect(service.getById(child.id)).toMatchObject({ tags: ["urgent"], isImportant: true });
    expect(markdownProperties(vault.adapter.files.get(taskPath(child))!).isImportant).toBe(true);

    await service.update(parent.id, { tags: ["ordinary"], isImportant: false });
    expect(service.getById(child.id)).toMatchObject({ tags: ["ordinary"], isImportant: false });
  });

  it("does not import old JSON files into the new markdown store", async () => {
    const parent = createTask({ id: "parent", tags: ["urgent"], isImportant: false });
    const inherited = createTask({ id: "inherited", parentId: parent.id, tags: ["urgent"] });
    const custom = createTask({ id: "custom", parentId: parent.id, tags: ["other"] });
    const original = JSON.stringify({
      meta: { dataVersion: 1, lastModified: "2026-11-16T00:00:00.000Z" },
      data: { schemaVersion: 4, tasks: [parent, inherited, custom] },
    });
    vault.adapter.files.set("todo/database.json", original);

    const reloaded = new TaskService(vault as never, "todo", undefined, undefined, (tagId) => tagId === "urgent");
    await reloaded.init();

    expect(reloaded.getAll()).toEqual([]);
    expect(vault.adapter.files.get("todo/database.json")).toBe(original);
  });

  it("soft deletes descendants and restores the parent", async () => {
    const parent = await service.create({ title: "Parent" });
    const child = await service.create({ title: "Child", parentId: parent.id });

    await service.delete(parent.id);
    expect(service.getById(parent.id)?.isDeleted).toBe(true);
    expect(service.getById(child.id)?.isDeleted).toBe(true);
    expect(service.getDeleted()).toHaveLength(2);

    expect(await service.restore(parent.id)).toBe(true);
    expect(service.getById(parent.id)?.isDeleted).toBe(false);
    expect(service.getById(child.id)?.isDeleted).toBe(true);
  });

  it("leaves a task note with a newer schema version untouched", async () => {
    const futureTask = createTask({ id: "future-task", title: "Future schema" });
    const original = taskMarkdown(futureTask, { schemaVersion: NOTE_VERSION + 1 });
    vault.adapter.files.set(taskPath(futureTask), original);
    const newerService = new TaskService(vault as never, "todo");

    await newerService.init();
    expect(newerService.getAll()).toEqual([]);
    expect(vault.adapter.files.get(taskPath(futureTask))).toBe(original);
  });

  it("ignores legacy data files without replacing them", async () => {
    const original = "{ invalid json";
    vault.adapter.files.set("todo/database.json", original);
    const corruptService = new TaskService(vault as never, "todo");

    await corruptService.init();
    expect(corruptService.getAll()).toEqual([]);
    expect(vault.adapter.files.get("todo/database.json")).toBe(original);
  });
});
