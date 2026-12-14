import { normalizePath, Notice, TFile, type Vault } from "obsidian";
import type { MarkdownCollection, NoteSource } from "../models/MarkdownCollection";
import { ensureFolderPath } from "../utils/vault-folders";
import { localTodayStr } from "../utils/period";
import { logger } from "../utils/logger";
import { parseNote } from "./MarkdownCodec";

export function children(directory: string, entries: string[]): string[] {
  const result: string[] = [];
  for (const entry of entries) {
    const path = normalizePath(entry.includes("/") ? entry : `${directory}/${entry}`);
    const depth = directory ? directory.split("/").length : 0;
    if (!path.split("/").includes("..")
        && (path.slice(0, path.lastIndexOf("/")) === directory || path.split("/").length === depth + 1)) result.push(path);
  }
  return result;
}

export async function notePaths(vault: Vault, directory: string): Promise<string[]> {
  if (!await vault.adapter.exists(directory)) return [];
  return children(directory, (await vault.adapter.list(directory)).files).filter(path => /\.md$/i.test(path)).sort();
}

export function ownedNote(collection: MarkdownCollection, path: string, raw: string): boolean {
  try {
    return parseNote(collection, path, raw) !== null;
  } catch {
    return false;
  }
}

export class ConcurrentMarkdownEditError extends Error {
  constructor(path: string) {
    super(`Markdown file changed outside Plan to Day: ${path}`);
    new Notice(`Plan to Day 保存冲突，已保留磁盘内容。请核对笔记后重新编辑：${path}`);
  }
}

// Queue by Vault and path, including writes from separate services (e.g. linked defaults).
const queues = new WeakMap<Vault, Map<string, Promise<void>>>();
export async function exclusiveFile(vault: Vault, path: string, action: () => Promise<void>): Promise<void> {
  const pending = queues.get(vault) ?? new Map<string, Promise<void>>();
  queues.set(vault, pending);
  const next = (pending.get(path) ?? Promise.resolve()).then(action, action);
  pending.set(path, next);
  try {
    await next;
  } finally {
    if (pending.get(path) === next) pending.delete(path);
  }
}

export async function saveNote(vault: Vault, path: string, before?: string, after?: string): Promise<void> {
  await exclusiveFile(vault, path, async () => {
    const exists = await vault.adapter.exists(path);
    const current = exists ? await vault.adapter.read(path) : undefined;
    if (before !== current) throw new ConcurrentMarkdownEditError(path);
    if (after === current) return;
    if (!exists && after !== undefined) {
      await ensureFolderPath(vault, path.slice(0, path.lastIndexOf("/")));
      await vault.create(path, after);
      return;
    }
    const file = vault.getAbstractFileByPath(path);
    if (after === undefined) {
      if (file instanceof TFile) await vault.delete(file);
      else await vault.adapter.remove(path);
    } else if (file instanceof TFile) {
      await vault.process(file, raw => {
        if (file.path !== path || raw !== before) throw new ConcurrentMarkdownEditError(path);
        return after;
      });
    } else {
      // Vault may not have indexed the file yet. Never do an unchecked write in that window.
      await vault.adapter.process(path, raw => {
        if (raw !== before) throw new ConcurrentMarkdownEditError(path);
        return after;
      });
    }
  });
}

export async function backupDates(vault: Vault, root: string): Promise<string[]> {
  if (!await vault.adapter.exists(root)) return [];
  return children(root, (await vault.adapter.list(root)).folders)
    .map(path => path.slice(root.length + 1)).filter(name => /^\d{4}-\d{2}-\d{2}$/.test(name));
}

export class TaskBackups {
  private savedDate = "";
  private warned = false;

  constructor(private readonly vault: Vault, private readonly warn?: () => void) {}

  async snapshot(folder: string, documents: Iterable<NoteSource>): Promise<void> {
    const day = localTodayStr();
    const root = folder ? `${folder}/backups` : "backups";
    const directory = `${root}/${day}/tasks`;
    if (this.savedDate === directory) return;
    try {
      // A completed snapshot is a directory. Stage in a sibling so interrupted copies
      // cannot be mistaken for the first successful backup of the day.
      if (!await this.vault.adapter.exists(directory)) {
        const staging = `${root}/${day}/.pending-${crypto.randomUUID()}`;
        const created: string[] = [];
        try {
          for (const doc of documents) {
            if (!created.length) {
              await ensureFolderPath(this.vault, `${root}/${day}`);
              await this.vault.adapter.mkdir(staging);
            }
            const target = `${staging}/${doc.path.slice(doc.path.lastIndexOf("/") + 1)}`;
            await this.vault.adapter.write(target, doc.raw);
            created.push(target);
          }
          if (!created.length) return;
          await this.vault.adapter.rename(staging, directory);
        } catch (error) {
          for (const file of created) await this.vault.adapter.remove(file).catch(() => undefined);
          await this.vault.adapter.rmdir(staging, false).catch(() => undefined);
          throw error;
        }
      }
      this.savedDate = directory;
      this.warned = false;
      await this.prune(root, day);
    } catch (error) {
      logger.warn("Markdown backup failed", error);
      if (!this.warned) this.warn?.();
      this.warned = true;
    }
  }

  get hasFailed(): boolean { return this.warned; }

  clearFailure(): void { this.warned = false; }

  private async prune(root: string, today: string): Promise<void> {
    const cutoff = Date.parse(today) - 29 * 86400000;
    for (const date of await backupDates(this.vault, root)) {
      if (!(Date.parse(date) < cutoff)) continue;
      const directory = `${root}/${date}/tasks`;
      for (const path of await notePaths(this.vault, directory)) {
        const raw = await this.vault.adapter.read(path);
        if (ownedNote("tasks", path, raw)) await saveNote(this.vault, path, raw);
      }
      for (const path of [directory, `${root}/${date}`]) {
        if (!await this.vault.adapter.exists(path)) continue;
        const { files, folders } = await this.vault.adapter.list(path);
        if (!files.length && !folders.length) await this.vault.adapter.rmdir(path, false);
      }
    }
  }
}
