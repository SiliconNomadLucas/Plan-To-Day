import type { Vault } from "obsidian";
import type { MarkdownCollection, MarkdownEntity, NoteLinks, NoteSource } from "../models/MarkdownCollection";
import { validId } from "./MarkdownCodec";

interface Target {
  id: string;
  path: string;
  title: string;
  materialize?: () => Promise<void>;
}

const indexes = new WeakMap<Vault, Map<string, Map<string, Target>>>();

export function noteName(title: string, id: string): string {
  if (!validId(id)) throw new Error(`Invalid note id: ${id}`);
  const safe = Array.from(title.trim()).filter(ch => !'\\/:*?"<>|#[]^'.includes(ch) && ch.charCodeAt(0) >= 32);
  const slug = safe.slice(0, 45).join("").split(/[\s-]+/).filter(Boolean).join("-").split(/^\.+/).join("");
  return `${slug || "item"}--${id}.md`;
}

export function label(entity: MarkdownEntity): string {
  return "title" in entity ? entity.title : entity.name;
}

/** Per-vault, per-folder link targets. A read indexes identities before decoding forward links. */
export class MarkdownLinks implements NoteLinks {
  private readonly targets: Map<string, Target>;
  private readonly required = new Set<() => Promise<void>>();
  private readonly byPath = new Map<string, string>();

  constructor(vault: Vault, private readonly folder: string, private readonly collection: MarkdownCollection) {
    const folders = indexes.get(vault) ?? new Map<string, Map<string, Target>>();
    indexes.set(vault, folders);
    this.targets = folders.get(folder) ?? new Map<string, Target>();
    folders.set(folder, this.targets);
  }

  stage(notes: Iterable<NoteSource>): void {
    this.byPath.clear();
    for (const note of notes) this.byPath.set(note.path, note.id);
  }

  reset(): void {
    for (const key of this.targets.keys()) if (key.startsWith(`${this.collection}:`)) this.targets.delete(key);
    this.byPath.clear();
    this.required.clear();
  }

  index(entity: MarkdownEntity, path: string, materialize?: () => Promise<void>): void {
    this.targets.set(`${this.collection}:${entity.id}`, { id: entity.id, title: label(entity), path, materialize });
  }

  forget(id: string): void {
    this.targets.delete(`${this.collection}:${id}`);
  }

  resolve(collection: MarkdownCollection, link: string): string {
    const match = /^\[\[([^|\]\r\n]+)(?:\|[^\]\r\n]*)?\]\]$/.exec(link);
    if (!match) throw new Error(`Invalid ${collection} link`);
    const target = match[1].split(/\.md$/i)[0];
    const local = target.startsWith(`${this.folder}/`) ? target.slice(this.folder.length + 1) : target;
    if (local.includes("/") && !local.startsWith(`${collection}/`)) throw new Error(`Wrong link target: ${target}`);
    const path = `${this.folder}/${local.includes("/") ? local : `${collection}/${local}`}.md`;
    if (collection === this.collection && this.byPath.has(path)) return this.byPath.get(path)!;
    const suffix = /--([^/]+)$/.exec(local)?.[1];
    if (suffix && this.targets.has(`${collection}:${suffix}`)) return suffix;
    for (const [key, entry] of this.targets) {
      if (key.startsWith(`${collection}:`) && entry.path === path) return entry.id;
    }
    // A removed tag or completed historical series may no longer have a target.
    if (validId(suffix)) return suffix;
    throw new Error(`Cannot resolve ${target}`);
  }

  format(collection: MarkdownCollection, id: string): string {
    const target = this.targets.get(`${collection}:${id}`);
    if (target?.materialize) this.required.add(target.materialize);
    const path = target?.path.slice(this.folder.length + 1) ?? `${collection}/${noteName(id, id)}`;
    const alias = (target?.title || id).split(/[\r\n|\[\]]+/).join(" ").trim();
    return `[[${path.slice(0, -3)}|${alias || id}]]`;
  }

  async ensureTargets(): Promise<void> {
    const writes = [...this.required];
    this.required.clear();
    for (const write of writes) await write();
  }
}
