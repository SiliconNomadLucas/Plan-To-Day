import { normalizePath, Notice, type Vault } from "obsidian";
import type { Entities, MarkdownCollection, NoteDocument, NoteSource, Repository } from "../models/MarkdownCollection";
import { stableSerialize } from "../utils/validation";
import { logger } from "../utils/logger";
import { codecs, parseNote, renderNote } from "./MarkdownCodec";
import { ConcurrentMarkdownEditError, notePaths, saveNote, TaskBackups } from "./MarkdownFiles";
import { label, MarkdownLinks, noteName } from "./MarkdownLinks";

export { ConcurrentMarkdownEditError } from "./MarkdownFiles";

function clone<T>(entity: T): T {
  return structuredClone(entity);
}

/** A repository keeps the last accepted file contents separately from mutable UI objects. */
export class MarkdownStorageService<K extends MarkdownCollection> implements Repository<Entities[K]> {
  private folder: string;
  private links: MarkdownLinks;
  private sources = new Map<string, NoteSource>();
  private documents = new Map<string, NoteDocument<Entities[K]>>();
  private problems = new Set<string>();
  private readonly backups?: TaskBackups;
  private queue = Promise.resolve();

  constructor(private readonly vault: Vault, folder: string, private readonly kind: K, warn?: () => void) {
    this.folder = normalizePath(folder);
    this.links = new MarkdownLinks(vault, this.folder, kind);
    if (kind === "tasks") this.backups = new TaskBackups(vault, warn);
  }

  get hasInvalidNotes(): boolean { return this.problems.size > 0; }

  setFolder(folder: string): void {
    this.folder = normalizePath(folder);
    this.links.reset();
    this.links = new MarkdownLinks(this.vault, this.folder, this.kind);
    this.documents.clear();
    this.sources.clear();
    this.problems.clear();
  }

  private get directory(): string { return `${this.folder}/${this.kind}`; }

  private path(item: Entities[K]): string {
    return this.documents.get(item.id)?.path ?? `${this.directory}/${noteName(label(item), item.id)}`;
  }

  defaults(items: readonly Entities[K][]): void {
    for (const item of items) {
      if (this.documents.has(item.id)) continue;
      const snapshot = clone(item);
      const folder = this.folder;
      this.links.index(snapshot, this.path(snapshot), () => this.serialize(async () => {
        if (this.folder !== folder || this.documents.has(snapshot.id)) return;
        await this.commit([...this.documents.values()].map(doc => doc.entity).concat(snapshot));
      }));
    }
  }

  private serialize<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.queue.then(operation);
    this.queue = next.then(() => undefined, () => undefined);
    return next;
  }

  read(paths?: readonly string[], accept: () => boolean = () => true): Promise<Entities[K][] | null> {
    return this.serialize(() => this.scan(paths, accept));
  }

  private async scan(paths: readonly string[] | undefined, accept: () => boolean): Promise<Entities[K][] | null> {
    const directory = this.directory;
    if (!await this.vault.adapter.exists(directory)) return null;
    const files = paths ?? await notePaths(this.vault, directory);
    const sources = paths ? new Map(this.sources) : new Map<string, NoteSource>();
    const problems = paths ? new Set(this.problems) : new Set<string>();
    const oldByPath = new Map([...this.documents.values()].map(doc => [doc.path, doc]));
    const invalid = (path: string, error: unknown) => {
      problems.add(path);
      if (this.problems.has(path)) return;
      logger.warn("Invalid Markdown note", path, error);
      new Notice(`Plan to Day 笔记无效或 ID 重复，请检查 ${path}\n${String(error)}`);
    };
    for (const path of files) {
      if (path.slice(0, path.lastIndexOf("/")) !== directory || !/\.md$/i.test(path)) continue;
      sources.delete(path);
      problems.delete(path);
      if (paths && !await this.vault.adapter.exists(path)) continue;
      const raw = await this.vault.adapter.read(path);
      const old = oldByPath.get(path);
      try {
        const source = raw === old?.raw ? old : parseNote(this.kind, path, raw);
        if (old && source?.id !== old.id) throw new Error("Changed type or id");
        if (source) sources.set(path, source);
      } catch (error) {
        if (old || raw.includes("plan-to-day/")) invalid(path, error);
      }
    }
    const byId = new Map<string, NoteSource>();
    const blocked = new Set<string>();
    for (const source of sources.values()) {
      const existing = byId.get(source.id);
      if (existing) {
        blocked.add(source.id);
        invalid(source.path, `Duplicate id ${source.id} (${existing.path})`);
      } else byId.set(source.id, source);
    }
    this.links.stage(byId.values());
    const next = new Map<string, NoteDocument<Entities[K]>>();
    // Keep insertion order across local write echoes and filename changes.
    for (const id of new Set([...this.documents.keys(), ...byId.keys()])) {
      const old = this.documents.get(id);
      const source = byId.get(id);
      if (source && !blocked.has(id)) {
        try {
          const document = old && source.raw === old.raw && source.path === old.path
            ? old : { ...source, entity: codecs[this.kind].decode(source, this.links) };
          next.set(id, document);
          problems.delete(source.path);
          continue;
        } catch (error) {
          invalid(source.path, error);
        }
      }
      if (old && (blocked.has(id) || problems.has(old.path))) next.set(id, old);
    }
    if (this.kind === "tasks") {
      const parents = new Map<string, string>();
      for (const { entity } of next.values()) {
        if ("parentId" in entity && entity.parentId) parents.set(entity.id, entity.parentId);
      }
      for (const id of parents.keys()) {
        const seen = new Set<string>();
        let parent: string | undefined = id;
        while (parent && parents.has(parent)) {
          if (seen.has(parent)) {
            invalid(next.get(parent)!.path, "Circular parent link");
            this.problems = problems;
            return [...this.documents.values()].map(doc => clone(doc.entity));
          }
          seen.add(parent);
          parent = parents.get(parent);
        }
        for (const visited of seen) parents.delete(visited);
      }
    }
    if (!accept() || directory !== this.directory) return null;
    this.sources = sources;
    this.documents = next;
    this.problems = problems;
    this.reindex();
    return [...next.values()].map(doc => clone(doc.entity));
  }

  private reindex(): void {
    this.links.reset();
    for (const doc of this.documents.values()) this.links.index(doc.entity, doc.path);
  }

  write(items: readonly Entities[K][]): Promise<void> {
    const snapshot = items.map(clone);
    return this.serialize(() => this.commit(snapshot));
  }

  private async commit(items: Entities[K][]): Promise<void> {
    const ids = new Set<string>();
    const changes: Array<{ path: string; before?: NoteDocument<Entities[K]>; after?: NoteDocument<Entities[K]> }> = [];
    try {
      for (const item of items) {
        if (ids.has(item.id)) throw new Error(`Duplicate id ${item.id}`);
        ids.add(item.id);
        this.links.index(item, this.path(item));
      }
      for (const item of items) {
        const before = this.documents.get(item.id);
        if (before && stableSerialize(before.entity) === stableSerialize(item)) continue;
        const path = this.path(item);
        const codec = codecs[this.kind];
        const raw = renderNote(this.kind, codec, item, this.links, before);
        const source = parseNote(this.kind, path, raw);
        if (!source) throw new Error(`Invalid note ${path}`);
        const entity = codec.decode(source, this.links);
        changes.push({ path, before, after: { ...source, entity } });
      }
      for (const [id, before] of this.documents) {
        if (!ids.has(id)) changes.push({ path: before.path, before });
      }
      if (!changes.length) return;
      for (const { path, before, after } of changes) {
        const current = await this.vault.adapter.exists(path) ? await this.vault.adapter.read(path) : undefined;
        const id = before?.id ?? after?.id;
        if (current !== before?.raw || this.problems.has(path)
            || (this.hasInvalidNotes && [...this.sources.values()].some(s => s.id === id && s.path !== path))) {
          throw new ConcurrentMarkdownEditError(path);
        }
      }
      await this.links.ensureTargets();
      await this.backups?.snapshot(this.folder, this.documents.values());
      // Record each successful write immediately, so a failed batch can be retried safely.
      for (const { path, before, after } of changes) {
        await saveNote(this.vault, path, before?.raw, after?.raw);
        if (after) {
          this.documents.set(after.id, after);
          this.sources.set(path, after);
        } else if (before) {
          this.documents.delete(before.id);
          this.sources.delete(path);
        }
      }
    } finally {
      this.reindex();
    }
  }
}
