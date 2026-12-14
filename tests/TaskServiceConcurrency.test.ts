import { RecurrenceSeriesService } from "../src/services/RecurrenceSeriesService";
import { FakeVault } from "./helpers/vault";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTask } from "../src/models/Task";
import { TaskService } from "../src/services/TaskService";
import { markdownProperties, taskMarkdown, taskPath, updateMarkdownProperties } from "./helpers/markdown";

describe("TaskService Markdown concurrency", () => {
  let vault: FakeVault;
  let service: TaskService;
  let series: RecurrenceSeriesService;
  function savedIds() {
    return [...vault.adapter.files].filter(([path]) => path.startsWith("todo/tasks/")).map(([, raw]) => markdownProperties(raw).id);
  }

  beforeEach(async () => {
    vault = new FakeVault();
    series = new RecurrenceSeriesService(vault as never, "todo");
    await series.init();
    service = new TaskService(vault as never, "todo", series);
    await service.init();
  });

  it("adopts external task additions and updates without writing them back", async () => {
    const local = await service.create({ id: "local", title: "Local" });
    const remote = createTask({ id: "remote", title: "Remote" });
    const localPath = taskPath(local);
    vault.adapter.files.set(localPath, updateMarkdownProperties(vault.adapter.files.get(localPath)!, { title: "Updated" }));
    vault.adapter.files.set(taskPath(remote), taskMarkdown(remote));
    expect(await service.reloadFromDisk()).toEqual({ status: "reloaded" });
    expect(service.getById(local.id)?.title).toBe("Updated");
    expect(service.getById(remote.id)?.title).toBe("Remote");
  });

  it("defers external reload while local edits are unsaved", async () => {
    const task = await service.create({ id: "local", title: "Local" });
    task.title = "Unsaved";
    expect(service.hasUnsavedChanges()).toBe(true);
    expect(await service.reloadFromDisk()).toEqual({ status: "deferred", reason: "unsaved-changes" });
  });

  it("keeps queue usable after concurrent create calls", async () => {
    await Promise.all([
      service.create({ id: "one", title: "One" }),
      service.create({ id: "two", title: "Two" }),
      service.create({ id: "three", title: "Three" }),
    ]);
    expect(service.getAll().map((task) => task.id)).toEqual(["one", "two", "three"]);
    expect([...vault.adapter.files.keys()].filter((path) => path.startsWith("todo/tasks/"))).toHaveLength(3);
  });

  it("takes a daily snapshot before deleting task notes", async () => {
    const first = await service.create({ id: "first", title: "First task" });
    const firstPath = taskPath(first);
    const beforeDelete = vault.adapter.files.get(firstPath)!;
    await service.clearAll();
    const backupPrefix = "todo/backups/";
    const backup = [...vault.adapter.files.entries()].find(([path]) => path.startsWith(backupPrefix));
    expect(backup?.[1]).toBe(beforeDelete);
    expect(vault.adapter.files.has(firstPath)).toBe(false);
  });

  it("preserves task notes and unknown frontmatter when updating properties", async () => {
    const task = await service.create({ id: "note", title: "Note", note: "## Details\n\nKeep this." });
    const path = taskPath(task);
    vault.adapter.files.set(path, `${updateMarkdownProperties(vault.adapter.files.get(path)!, { customAgentField: "keep" })}\n`);
    expect(await service.reloadFromDisk()).toEqual({ status: "reloaded" });
    await service.update(task.id, { isImportant: true });
    const properties = markdownProperties(vault.adapter.files.get(path)!);
    expect(properties.customAgentField).toBe("keep");
    expect(vault.adapter.files.get(path)).toContain("## Details");
  });

  it("reloads a task after an external property edit", async () => {
    const task = await service.create({ id: "external", title: "Before" });
    const path = taskPath(task);
    vault.adapter.files.set(path, updateMarkdownProperties(taskMarkdown({ ...task, title: "Before" }), { title: "After" }));
    expect(await service.reloadFromDisk()).toEqual({ status: "reloaded" });
    expect(service.getById(task.id)?.title).toBe("After");
  });

  it("serializes whole create operations before they mutate the task array", async () => {
    const pause = vault.adapter.pauseWrite();
    const first = service.create({ id: "first", title: "First" });
    await pause.started;

    const second = service.create({ id: "second", title: "Second" });
    expect(service.getAll().map((task) => task.id)).toEqual(["first"]);
    pause.release();

    await Promise.all([first, second]);
    expect(savedIds()).toEqual(["first", "second"]);
    expect(service.hasUnsavedChanges()).toBe(false);
  });

  it("captures queued inputs so callers cannot change the requested fields while waiting", async () => {
    const pause = vault.adapter.pauseWrite();
    const first = service.create({ id: "first" });
    await pause.started;

    const fields = { id: "second", title: "Queued", tags: ["original"] };
    const second = service.create(fields);
    fields.title = "Changed outside";
    fields.tags.push("outside");
    pause.release();
    await Promise.all([first, second]);

    expect(service.getById("second")).toMatchObject({ title: "Queued", tags: ["original"] });
  });

  it("reloads only after an update and its tag cascade finish saving", async () => {
    const parent = await service.create({ title: "Parent", tags: ["before"] });
    const child = await service.create({ title: "Child", parentId: parent.id, tags: ["before"] });
    const pause = vault.adapter.pauseWrite();
    const update = service.update(parent.id, { tags: ["after"] });
    await pause.started;
    const read = vi.spyOn(vault.adapter, "read");

    const reload = service.reloadFromDisk();
    expect(service.getById(child.id)?.tags).toEqual(["before"]);
    expect(read).not.toHaveBeenCalled();
    pause.release();
    await update;

    await expect(reload).resolves.toEqual({ status: "unchanged" });
    expect(service.getById(child.id)?.tags).toEqual(["after"]);
    expect(service.hasUnsavedChanges()).toBe(false);
  });

  it("applies an edit queued during reload to the newly loaded task", async () => {
    const task = await service.create({ title: "Before" });
    vault.adapter.files.set(taskPath(task), taskMarkdown({ ...task, title: "Remote title" }));
    const pause = vault.adapter.pauseRead();
    const reload = service.reloadFromDisk();
    await pause.started;

    const update = service.update(task.id, { note: "Local note" });
    expect(service.getById(task.id)?.title).toBe("Before");
    expect(service.getById(task.id)?.note).toBe("");
    pause.release();

    await expect(reload).resolves.toEqual({ status: "reloaded" });
    await update;
    expect(service.getById(task.id)).toMatchObject({ title: "Remote title", note: "Local note" });
    expect(service.hasUnsavedChanges()).toBe(false);
  });

  it("completes ancestors and deletes descendants without nested queue deadlocks", async () => {
    const parent = await service.create({ title: "Parent" });
    const child = await service.create({ title: "Child", parentId: parent.id });
    const grandchild = await service.create({ title: "Grandchild", parentId: child.id });

    const [completed, completionReload] = await Promise.all([
      service.complete(grandchild.id), service.reloadFromDisk(),
    ]);
    expect(completed?.isCompleted).toBe(true);
    expect(service.getById(parent.id)?.isCompleted).toBe(true);
    expect(completionReload).toEqual({ status: "unchanged" });

    await service.uncomplete(grandchild.id);
    expect(service.getById(parent.id)?.isCompleted).toBe(false);

    const [deleted, deletionReload] = await Promise.all([
      service.delete(parent.id), service.reloadFromDisk(),
    ]);
    expect(deleted).toBe(true);
    expect(deletionReload).toEqual({ status: "unchanged" });
    expect(service.getDeleted()).toHaveLength(3);
  });

  it("holds the task queue while a recurrence operation saves its series file", async () => {
    const task = await service.create({
      title: "Recurring", startDate: "2099-01-01T09:00:00", dueDate: "2099-01-01T10:00:00",
    });
    const pause = vault.adapter.pauseWrite("todo/recurrence-series/");
    const recurrence = service.setRecurrence(task.id, "daily");
    await pause.started;

    const reload = service.reloadFromDisk();
    const update = service.update(task.id, { note: "After recurrence" });
    expect(service.getById(task.id)?.note).toBe("");
    pause.release();
    await recurrence;

    await expect(reload).resolves.toEqual({ status: "unchanged" });
    await update;
    expect(service.getById(task.id)).toMatchObject({ isRecurrenceTemplate: true, note: "After recurrence" });
    expect(series.getAll()).toHaveLength(1);
    expect(service.hasUnsavedChanges()).toBe(false);
  });

  it("keeps failed edits in memory, defers reload and allows an explicit save retry", async () => {
    const task = await service.create({ title: "Before" });
    vault.adapter.failNextDatabaseWrite = true;

    await expect(service.update(task.id, { title: "Unsaved local edit" }))
      .rejects.toThrow("simulated database write failure");
    expect(service.getById(task.id)?.title).toBe("Unsaved local edit");
    expect(service.hasUnsavedChanges()).toBe(true);
    const read = vi.spyOn(vault.adapter, "read");

    await expect(service.reloadFromDisk()).resolves.toEqual({ status: "deferred", reason: "unsaved-changes" });
    expect(read).not.toHaveBeenCalled();
    expect(markdownProperties(vault.adapter.files.get(taskPath(task))!).title).toBe("Before");

    await service.retrySave();
    expect(service.hasUnsavedChanges()).toBe(false);
    expect(markdownProperties(vault.adapter.files.get(taskPath(task))!).title).toBe("Unsaved local edit");
    await expect(service.reloadFromDisk()).resolves.toEqual({ status: "unchanged" });
  });

  it("allows later local saves after a rejection without losing the earlier failed edit", async () => {
    vault.adapter.failNextDatabaseWrite = true;
    await expect(service.create({ id: "failed", title: "Keep failed create" })).rejects.toThrow();

    await service.create({ id: "next", title: "Next create" });

    expect(savedIds())
      .toEqual(["failed", "next"]);
    expect(service.hasUnsavedChanges()).toBe(false);
  });

  it("rejects a stale reload snapshot if an exposed task reference changes during the read", async () => {
    const task = await service.create({ title: "Before" });
    const raw = taskMarkdown({ ...task, title: "Remote" });
    const originalPath = taskPath(task);
    vault.adapter.files.set(originalPath, raw);
    const pause = vault.adapter.pauseRead();
    const reload = service.reloadFromDisk();
    await pause.started;

    task.title = "Unsaved reference edit";
    pause.release();

    await expect(reload).resolves.toEqual({ status: "deferred", reason: "unsaved-changes" });
    expect(service.getById(task.id)?.title).toBe("Unsaved reference edit");
    expect(vault.adapter.files.get(originalPath)).toBe(raw);
  });

  it("persists a stable snapshot and detects reference edits made while awaiting a backup", async () => {
    const task = await service.create({ title: "Before", tags: ["before"] });
    const pause = vault.adapter.pauseRead();
    const update = service.update(task.id, { title: "Saved title" });
    await pause.started;

    service.getById(task.id)!.tags.push("during-backup");
    pause.release();
    await update;

    expect(markdownProperties(vault.adapter.files.get(taskPath(task))!).domainTags).toEqual(["[[tags/before--before|before]]"]);
    expect(service.getById(task.id)?.tags).toEqual(["before", "during-backup"]);
    expect(service.hasUnsavedChanges()).toBe(true);
    await expect(service.reloadFromDisk()).resolves.toEqual({ status: "deferred", reason: "unsaved-changes" });
  });

  it("queues initialization before later operations and recovers from an initialization guard error", async () => {
    const fresh = new TaskService(vault as never, "todo");
    await expect(fresh.create({ title: "Too early" })).rejects.toThrow(/not initialized/);

    const init = fresh.init();
    const create = fresh.create({ title: "After init" });
    await init;
    await expect(create).resolves.toMatchObject({ title: "After init" });
    expect(fresh.hasUnsavedChanges()).toBe(false);
  });
});
