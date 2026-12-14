import { normalizePath, type Vault } from "obsidian";
import { MARKDOWN_COLLECTIONS as DATA_DIRECTORIES } from "../models/MarkdownCollection";
import { backupDates, notePaths, ownedNote, saveNote } from "./MarkdownFiles";
import { logger } from "../utils/logger";
export { DATA_DIRECTORIES };

export type DataFolderDecision =
  | { kind: "migrate" }
  | { kind: "switch"; notice: "data-found" | "both-have-data" | "unrelated-files" }
  | { kind: "confirm"; message: string };

function joinPath(folder: string, name: string): string {
  return folder ? `${normalizePath(folder)}/${name}` : name;
}

async function hasPluginMarkdown(vault: Vault, folder: string): Promise<boolean> {
  for (const kind of DATA_DIRECTORIES) {
    for (const path of await notePaths(vault, joinPath(folder, kind))) {
      if (ownedNote(kind, path, await vault.adapter.read(path))) return true;
    }
  }
  return false;
}

export async function inspectDataFolderSwitch(vault: Vault, from: string, to: string): Promise<DataFolderDecision> {
  const sourceHasData = await hasPluginMarkdown(vault, from);
  const targetHasData = await hasPluginMarkdown(vault, to);
  const target = await vault.adapter.exists(to) ? await vault.adapter.list(to) : { files: [], folders: [] };
  const targetHasOtherFiles = target.files.length > 0 || target.folders.length > 0;

  if (sourceHasData && !targetHasData && !targetHasOtherFiles) return { kind: "migrate" };
  if (sourceHasData && targetHasData) return { kind: "switch", notice: "both-have-data" };
  if (sourceHasData) return { kind: "switch", notice: "unrelated-files" };
  if (targetHasData) return { kind: "switch", notice: "data-found" };
  const message = targetHasOtherFiles
    ? "目标文件夹里有其它文件，但没有 Plan to Day 数据。切换后将在这里新建空库，原文件夹不会被修改。确认继续？"
    : "目标文件夹没有 Plan to Day 数据。切换后将新建空库，请确认原数据文件是否已迁移到此位置。确认继续？";
  return { kind: "confirm", message };
}

export async function migrateDataFolder(vault: Vault, from: string, to: string): Promise<void> {
  const created = new Map<string, string>();
  try {
    const roots = ["", ...(await backupDates(vault, joinPath(from, "backups"))).map(day => `backups/${day}/`)];
    for (const prefix of roots) {
      for (const kind of DATA_DIRECTORIES) {
        const directory = joinPath(from, prefix + kind);
        for (const source of await notePaths(vault, directory)) {
          const raw = await vault.adapter.read(source);
          if (!ownedNote(kind, source, raw)) continue;
          const target = joinPath(to, source.slice(from.length + 1));
          if (await vault.adapter.exists(target)) throw new Error(`Existing destination: ${target}`);
          await saveNote(vault, target, undefined, raw);
          created.set(target, raw);
        }
      }
    }
  } catch (error) {
    for (const [path, raw] of created) {
      try {
        await saveNote(vault, path, raw);
      } catch (cleanupError) {
        logger.warn("Migration cleanup failed:", path, cleanupError);
      }
    }
    throw error;
  }
}
