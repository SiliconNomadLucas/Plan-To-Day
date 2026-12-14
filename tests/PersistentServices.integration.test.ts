import { FakeVault } from "./helpers/vault";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GroupService } from "../src/services/GroupService";
import { ListService } from "../src/services/ListService";
import { RecurrenceSeriesService } from "../src/services/RecurrenceSeriesService";
import { TagService } from "../src/services/TagService";
import { MarkdownStorageService } from "../src/services/MarkdownStorageService";
import { markdownProperties } from "./helpers/markdown";

describe("persistent markdown services", () => {
  let vault: FakeVault;

  beforeEach(() => { vault = new FakeVault(); });

  it("persists entity files and reloads them as markdown", async () => {
    const groups = new GroupService(vault as never, "todo");
    const tags = new TagService(vault as never, "todo");
    const lists = new ListService(vault as never, "todo", "Inbox");
    const series = new RecurrenceSeriesService(vault as never, "todo");
    await Promise.all([groups.init(), tags.init(), lists.init(), series.init()]);
    const group = await groups.create({ id: "group-1", name: "Work" });
    const tag = await tags.create({ id: "tag-1", name: "Focus" });
    const list = await lists.create({ id: "list-1", name: "Projects", tags: [tag.id], groupId: group.id });

    const path = [...vault.adapter.files.keys()].find((entry) => entry.includes("/lists/Projects--list-1.md"));
    expect(path).toBeDefined();
    expect(markdownProperties(vault.adapter.files.get(path!)!)).toMatchObject({
      type: "plan-to-day/list",
    });
    expect(markdownProperties(vault.adapter.files.get(path!)!)).toMatchObject({
      id: "list-1",
      name: "Projects",
      group: "[[groups/Work--group-1|Work]]",
      domainTags: ["[[tags/Focus--tag-1|Focus]]"],
    });

    const reloaded = new ListService(vault as never, "todo", "Inbox");
    await reloaded.init();
    expect(reloaded.getById(list.id)?.name).toBe("Projects");
  });

  it("keeps defaults in memory until a real write", async () => {
    const lists = new ListService(vault as never, "todo", "Inbox");
    const tags = new TagService(vault as never, "todo");
    await Promise.all([lists.init(), tags.init()]);
    expect(lists.getDefault()?.id).toBe("default-list");
    expect(tags.getAll()).toHaveLength(14);
    expect(vault.adapter.files.size).toBe(0);
    await lists.create({ id: "extra", name: "Extra" });
    expect([...vault.adapter.files.keys()].some((path) => path.includes("/lists/"))).toBe(true);
  });

  it("adopts valid external edits and preserves memory for malformed notes", async () => {
    const groups = new GroupService(vault as never, "todo");
    await groups.init();
    const group = await groups.create({ id: "group-1", name: "Local" });
    const path = [...vault.adapter.files.keys()][0];
    const raw = vault.adapter.files.get(path)!;
    vault.adapter.files.set(path, raw.replace('name: "Local"', 'name: "Remote"'));
    expect(await groups.reloadFromDisk()).toEqual({ status: "reloaded" });
    expect(groups.getById(group.id)?.name).toBe("Remote");

    vault.adapter.files.set(path, "not markdown");
    expect(await groups.reloadFromDisk()).toEqual({ status: "unchanged" });
    expect(groups.getById(group.id)?.name).toBe("Remote");
  });

  it("keeps a stable identity when an agent renames the note file", async () => {
    const groups = new GroupService(vault as never, "todo");
    await groups.init();
    const group = await groups.create({ id: "group-1", name: "Local" });
    const oldPath = [...vault.adapter.files.keys()][0];
    const newPath = "todo/groups/agent-renamed-file.md";
    vault.adapter.files.set(newPath, vault.adapter.files.get(oldPath)!);
    vault.adapter.files.delete(oldPath);
    expect(await groups.reloadFromDisk([oldPath, newPath])).toEqual({ status: "unchanged" });
    expect(groups.getById(group.id)?.name).toBe("Local");
  });

  it("rejects a stale local write when the file changed externally", async () => {
    const storage = new MarkdownStorageService(vault as never, "todo", "groups");
    await storage.write([{ id: "g1", name: "Local", sortOrder: 0, isCollapsed: false, createdAt: "2026-01-01", updatedAt: "2026-01-01" }]);
    const path = [...vault.adapter.files.keys()][0];
    vault.adapter.files.set(path, vault.adapter.files.get(path)!.replace('name: "Local"', 'name: "Remote"'));
    await expect(storage.write([{ id: "g1", name: "Overwrite", sortOrder: 0, isCollapsed: false, createdAt: "2026-01-01", updatedAt: "2026-01-01" }]))
      .rejects.toThrow("changed outside Plan to Day");
    expect(vault.adapter.files.get(path)).toContain('name: "Remote"');
  });

  it("does not mark list reads as edits and reloads external file deletion", async () => {
    const lists = new ListService(vault as never, "todo", "Inbox");
    await lists.init();
    const list = await lists.create({ id: "later", name: "Later", sortOrder: 2 });
    expect(lists.hasUnsavedChanges()).toBe(false);
    const path = [...vault.adapter.files.keys()].find((entry) => entry.includes("Later--later"))!;
    await vault.delete({ path });
    expect(await lists.reloadFromDisk()).toEqual({ status: "reloaded" });
    expect(lists.getById(list.id)).toBeUndefined();
  });
});
