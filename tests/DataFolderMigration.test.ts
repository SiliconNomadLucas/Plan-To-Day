import { describe, expect, it } from "vitest";

import { DATA_DIRECTORIES, inspectDataFolderSwitch, migrateDataFolder } from "../src/services/DataFolderMigration";

class FakeAdapter {
  files = new Map<string, string>();
  folders = new Set<string>();
  failReadOf: string | null = null;

  async exists(path: string): Promise<boolean> {
    if (this.files.has(path) || this.folders.has(path)) return true;
    return [...this.files.keys()].some((file) => file.startsWith(`${path}/`));
  }

  async read(path: string): Promise<string> {
    if (this.failReadOf && path.endsWith(this.failReadOf)) throw new Error(`simulated read failure: ${path}`);
    const raw = this.files.get(path);
    if (raw === undefined) throw new Error(`Missing file: ${path}`);
    return raw;
  }

  async remove(path: string): Promise<void> {
    this.files.delete(path);
  }

  async list(path: string): Promise<{ files: string[]; folders: string[] }> {
    const prefix = `${path}/`;
    const files: string[] = [];
    const folders = new Set<string>();
    for (const entry of this.files.keys()) {
      if (!entry.startsWith(prefix)) continue;
      const remainder = entry.slice(prefix.length);
      const slash = remainder.indexOf("/");
      if (slash < 0) files.push(entry);
      else folders.add(remainder.slice(0, slash));
    }
    return { files, folders: [...folders].map((name) => `${path}/${name}`) };
  }
}

class FakeVault {
  adapter = new FakeAdapter();
  getAbstractFileByPath() { return null; }

  async createFolder(path: string): Promise<void> {
    const parent = path.substring(0, path.lastIndexOf("/"));
    if (parent && !(await this.adapter.exists(parent))) throw new Error(`Parent folder missing: ${parent}`);
    this.adapter.folders.add(path);
  }

  async create(path: string, raw: string): Promise<void> {
    if (this.adapter.files.has(path)) throw new Error(`File already exists: ${path}`);
    this.adapter.files.set(path, raw);
  }
}

const FROM = "todo";
const TO = "05-系统/01-plan to day";

function seed(vault: FakeVault, folder: string): void {
  for (const directory of DATA_DIRECTORIES) {
    vault.adapter.files.set(
      `${folder}/${directory}/${directory}-item--${directory}-id.md`,
      `---\ntype: plan-to-day/${directory === "tasks" ? "task" : directory === "recurrence-series" ? "recurrence-series" : directory.slice(0, -1)}\nid: "${directory}-id"\n---\n`,
    );
  }
}

describe("data folder switch inspection", () => {
  it("migrates plugin markdown when the target is empty", async () => {
    const vault = new FakeVault();
    seed(vault, FROM);
    await expect(inspectDataFolderSwitch(vault as never, FROM, TO)).resolves.toEqual({ kind: "migrate" });
  });

  it("switches when both folders already hold plugin markdown", async () => {
    const vault = new FakeVault();
    seed(vault, FROM);
    seed(vault, TO);
    await expect(inspectDataFolderSwitch(vault as never, FROM, TO)).resolves.toEqual({
      kind: "switch", notice: "both-have-data",
    });
  });

  it("treats unrelated files as unrelated data", async () => {
    const vault = new FakeVault();
    seed(vault, FROM);
    vault.adapter.files.set(`${TO}/note.md`, "keep me");
    await expect(inspectDataFolderSwitch(vault as never, FROM, TO)).resolves.toEqual({
      kind: "switch", notice: "unrelated-files",
    });
  });

  it("does not classify old JSON files as Markdown plugin data", async () => {
    const vault = new FakeVault();
    vault.adapter.files.set(`${FROM}/database.json`, "{\"tasks\":[]}");
    await expect(inspectDataFolderSwitch(vault as never, FROM, TO)).resolves.toMatchObject({ kind: "confirm" });
  });
});

describe("data folder migration", () => {
  it("copies managed markdown trees and backups while leaving the source untouched", async () => {
    const vault = new FakeVault();
    seed(vault, FROM);
    const taskPath = `${FROM}/tasks/task--id.md`;
    const task = "---\ntype: plan-to-day/task\nid: task-id\n---\n";
    vault.adapter.files.set(taskPath, task);
    const backupPath = `${FROM}/backups/2026-12-08/tasks/task--id.md`;
    vault.adapter.files.set(backupPath, task);
    vault.adapter.files.set(`${FROM}/tasks/personal.md`, "type: plan-to-day/task");
    vault.adapter.files.set(`${FROM}/backups/old_database.json`, "{}");

    await migrateDataFolder(vault as never, FROM, TO);

    for (const directory of DATA_DIRECTORIES) {
      expect([...vault.adapter.files.keys()].some((path) => path.startsWith(`${TO}/${directory}/`))).toBe(true);
    }
    expect(vault.adapter.files.get(`${TO}/tasks/task--id.md`)).toBe(task);
    expect(vault.adapter.files.get(`${TO}/backups/2026-12-08/tasks/task--id.md`)).toBe(task);
    expect(vault.adapter.files.get(taskPath)).toBe(task);
    expect(vault.adapter.files.has(`${TO}/tasks/personal.md`)).toBe(false);
    expect(vault.adapter.files.has(`${TO}/backups/old_database.json`)).toBe(false);
  });

  it("rolls back destination files when a copy fails", async () => {
    const vault = new FakeVault();
    seed(vault, FROM);
    const source = new Map(vault.adapter.files);
    vault.adapter.failReadOf = "tags-item--tags-id.md";

    await expect(migrateDataFolder(vault as never, FROM, TO)).rejects.toThrow("simulated read failure");

    expect([...vault.adapter.files.keys()].filter((path) => path.startsWith(`${TO}/`))).toEqual([]);
    expect(vault.adapter.files).toEqual(source);
  });
});
