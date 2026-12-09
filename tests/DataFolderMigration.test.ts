import { describe, expect, it } from "vitest";

import { DATA_FILES, inspectDataFolderSwitch, migrateDataFolder } from "../src/services/DataFolderMigration";

class FakeAdapter {
  files = new Map<string, string>();
  folders = new Set<string>();
  failReadOf: string | null = null;

  async exists(path: string): Promise<boolean> {
    if (this.files.has(path) || this.folders.has(path)) return true;
    // Real adapters also report a directory that holds files as existing.
    return [...this.files.keys()].some((file) => file.startsWith(`${path}/`));
  }

  async read(path: string): Promise<string> {
    if (this.failReadOf && path.endsWith(this.failReadOf)) {
      throw new Error(`simulated read failure: ${path}`);
    }
    const raw = this.files.get(path);
    if (raw === undefined) throw new Error(`Missing file: ${path}`);
    return raw;
  }

  async remove(path: string): Promise<void> {
    this.files.delete(path);
  }

  async list(path: string): Promise<{ files: string[]; folders: string[] }> {
    const prefix = `${path}/`;
    return {
      files: [...this.files.keys()].filter((file) =>
        file.startsWith(prefix) && !file.slice(prefix.length).includes("/")),
      folders: [],
    };
  }
}

class FakeVault {
  adapter = new FakeAdapter();

  async createFolder(path: string): Promise<void> {
    const parent = path.substring(0, path.lastIndexOf("/"));
    // Mirrors Vault.createFolder: intermediate levels must already exist.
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

function seed(vault: FakeVault, folder: string, files: readonly string[] = DATA_FILES): void {
  for (const file of files) vault.adapter.files.set(`${folder}/${file}`, `{"data":"${file}"}`);
}

describe("data folder switch inspection", () => {
  it("migrates when the current folder has data and the target is empty", async () => {
    const vault = new FakeVault();
    seed(vault, FROM);

    await expect(inspectDataFolderSwitch(vault as never, FROM, TO)).resolves.toEqual({ kind: "migrate" });
  });

  it("only switches when both folders already hold data", async () => {
    const vault = new FakeVault();
    seed(vault, FROM);
    seed(vault, TO);

    await expect(inspectDataFolderSwitch(vault as never, FROM, TO)).resolves.toEqual({
      kind: "switch", notice: "both-have-data",
    });
  });

  it("only switches when the target holds unrelated files", async () => {
    const vault = new FakeVault();
    seed(vault, FROM);
    vault.adapter.files.set(`${TO}/note.md`, "keep me");

    await expect(inspectDataFolderSwitch(vault as never, FROM, TO)).resolves.toEqual({
      kind: "switch", notice: "unrelated-files",
    });
  });

  it("switches silently when the old folder is gone and the target has plugin data", async () => {
    const vault = new FakeVault();
    seed(vault, TO);

    await expect(inspectDataFolderSwitch(vault as never, FROM, TO)).resolves.toEqual({
      kind: "switch", notice: "data-found",
    });
  });

  it("asks for confirmation when the target holds no plugin data", async () => {
    const vault = new FakeVault();

    const empty = await inspectDataFolderSwitch(vault as never, FROM, TO);
    expect(empty.kind).toBe("confirm");

    vault.adapter.files.set(`${TO}/note.md`, "other");
    const unrelated = await inspectDataFolderSwitch(vault as never, FROM, TO);
    expect(unrelated.kind).toBe("confirm");
  });
});

describe("data folder migration", () => {
  it("copies data files and backups while keeping the source untouched", async () => {
    const vault = new FakeVault();
    seed(vault, FROM);
    vault.adapter.files.set(`${FROM}/backups/2026-12-08_database.json`, "{\"backup\":true}");

    await migrateDataFolder(vault as never, FROM, TO);

    for (const file of DATA_FILES) {
      expect(vault.adapter.files.get(`${TO}/${file}`)).toBe(`{"data":"${file}"}`);
      expect(vault.adapter.files.has(`${FROM}/${file}`)).toBe(true);
    }
    expect(vault.adapter.files.get(`${TO}/backups/2026-12-08_database.json`)).toBe("{\"backup\":true}");
  });

  it("rolls back partially copied files when a copy fails", async () => {
    const vault = new FakeVault();
    seed(vault, FROM);
    const source = new Map(vault.adapter.files);
    vault.adapter.failReadOf = "tags.json";

    await expect(migrateDataFolder(vault as never, FROM, TO)).rejects.toThrow("simulated read failure");

    expect([...vault.adapter.files.keys()].filter((path) => path.startsWith(`${TO}/`))).toEqual([]);
    expect(vault.adapter.files).toEqual(source);
  });
});
