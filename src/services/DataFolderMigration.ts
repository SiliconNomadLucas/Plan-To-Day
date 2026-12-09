import { normalizePath, type Vault } from "obsidian";
import { logger } from "../utils/logger";
import { ensureFolderPath } from "../utils/vault-folders";

export const DATA_FILES = [
  "database.json",
  "lists.json",
  "tags.json",
  "groups.json",
  "recurrence-series.json",
] as const;

export type DataFile = typeof DATA_FILES[number];

export const BACKUP_FOLDER = "backups";

export type DataFolderDecision =
  | { kind: "migrate" }
  | { kind: "switch"; notice: "data-found" | "both-have-data" | "unrelated-files" }
  | { kind: "confirm"; message: string };

function joinPath(folder: string, name: string): string {
  return folder ? `${normalizePath(folder)}/${name}` : name;
}

function baseName(path: string): string {
  return path.substring(path.lastIndexOf("/") + 1);
}

async function existingDataFiles(vault: Vault, folder: string): Promise<DataFile[]> {
  if (!folder) return [];
  const present: DataFile[] = [];
  for (const file of DATA_FILES) {
    if (await vault.adapter.exists(joinPath(folder, file))) present.push(file);
  }
  return present;
}

async function listEntries(vault: Vault, folder: string): Promise<{ files: string[]; folders: string[] }> {
  if (!folder || !(await vault.adapter.exists(folder))) return { files: [], folders: [] };
  try {
    const listing = await vault.adapter.list(folder);
    return { files: [...listing.files], folders: [...listing.folders] };
  } catch (error) {
    logger.warn("Failed to list data folder:", folder, error);
    return { files: [], folders: [] };
  }
}

/**
 * Decides what a data folder switch means. Migration only happens when the current folder still
 * holds data and the target holds none of our files; every other case switches without copying.
 */
export async function inspectDataFolderSwitch(
  vault: Vault,
  from: string,
  to: string,
): Promise<DataFolderDecision> {
  const sourceFiles = await existingDataFiles(vault, from);
  const targetFiles = await existingDataFiles(vault, to);
  const target = await listEntries(vault, to);
  const targetHasOtherFiles =
    target.files.some((path) => !(DATA_FILES as readonly string[]).includes(baseName(path)))
    || target.folders.some((path) => baseName(path) !== BACKUP_FOLDER);

  if (sourceFiles.length > 0 && targetFiles.length === 0 && !targetHasOtherFiles) {
    return { kind: "migrate" };
  }
  if (sourceFiles.length > 0 && targetFiles.length > 0) {
    return { kind: "switch", notice: "both-have-data" };
  }
  if (sourceFiles.length > 0) {
    return { kind: "switch", notice: "unrelated-files" };
  }
  if (targetFiles.length > 0) {
    return { kind: "switch", notice: "data-found" };
  }
  const message = targetHasOtherFiles
    ? "目标文件夹里有其它文件，但没有 Plan to Day 数据。切换后将在这里新建空库，原文件夹不会被修改。确认继续？"
    : "目标文件夹没有数据，原数据文件夹已不存在或为空。切换后将新建空库，请确认原数据文件是否已迁移到此位置。确认继续？";
  return { kind: "confirm", message };
}

/** Copies our data files (and backups) into the target folder; leaves the source untouched. */
export async function migrateDataFolder(
  vault: Vault,
  from: string,
  to: string,
  files: readonly DataFile[] = DATA_FILES,
): Promise<void> {
  await ensureFolderPath(vault, to);
  const created: string[] = [];
  try {
    for (const file of files) {
      const destination = joinPath(to, file);
      if (await vault.adapter.exists(destination)) continue;
      const raw = await vault.adapter.read(joinPath(from, file));
      await vault.create(destination, raw);
      created.push(destination);
    }

    const backupsFrom = joinPath(from, BACKUP_FOLDER);
    if (await vault.adapter.exists(backupsFrom)) {
      const backupsTo = joinPath(to, BACKUP_FOLDER);
      await ensureFolderPath(vault, backupsTo);
      const listing = await vault.adapter.list(backupsFrom);
      for (const source of listing.files) {
        const destination = joinPath(backupsTo, baseName(source));
        if (await vault.adapter.exists(destination)) continue;
        await vault.create(destination, await vault.adapter.read(source));
        created.push(destination);
      }
    }
    logger.info("Data folder migration completed:", created.length, "files");
  } catch (error) {
    for (const path of created.reverse()) {
      try {
        await vault.adapter.remove(path);
      } catch (cleanupError) {
        logger.warn("Migration cleanup failed:", path, cleanupError);
      }
    }
    throw error;
  }
}
