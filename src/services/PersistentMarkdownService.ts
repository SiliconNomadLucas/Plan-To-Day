import type { Vault } from "obsidian";
import type { Entities, MarkdownCollection, Repository } from "../models/MarkdownCollection";
import type { ServiceReloadResult } from "../models/ServiceReloadResult";
import { stableSerialize } from "../utils/validation";
import { ConcurrentMarkdownEditError, MarkdownStorageService } from "./MarkdownStorageService";

/** Domain operations are serialized; a reload may not adopt a snapshot over an unsaved edit. */
export abstract class PersistentMarkdownService<K extends MarkdownCollection> {
  protected items: Entities[K][] = [];
  protected readonly storage: Repository<Entities[K]>;
  private initialized = false;
  private persisted = "[]";
  private queue = Promise.resolve();
  private failed = false;

  protected constructor(vault: Vault, folder: string, kind: K, warn?: () => void) {
    this.storage = new MarkdownStorageService(vault, folder, kind, warn);
  }

  protected withDefaults(items: Entities[K][]): Entities[K][] { return items; }
  protected async afterLoad(): Promise<void> {}

  setFolder(folder: string): void {
    this.initialized = false;
    this.items = [];
    this.storage.setFolder(folder);
  }

  resetRecords(): Promise<void> {
    return this.runExclusive(async () => {
      await this.storage.write([]);
      this.items = [];
      this.persisted = "[]";
      this.failed = false;
    });
  }

  init(): Promise<void> {
    return this.runExclusive(async () => {
      this.items = this.withDefaults((await this.storage.read()) ?? []);
      this.storage.defaults(this.items);
      this.persisted = stableSerialize(this.items);
      this.failed = false;
      this.initialized = true;
      if (!this.storage.hasInvalidNotes) await this.afterLoad();
    });
  }

  hasUnsavedChanges(): boolean {
    this.ensureLoaded();
    return this.failed || this.persisted !== stableSerialize(this.items);
  }

  retrySave(): Promise<void> {
    return this.runExclusive(async () => {
      if (this.hasUnsavedChanges()) await this.save();
    });
  }

  reloadFromDisk(paths?: readonly string[]): Promise<ServiceReloadResult> {
    return this.runExclusive(async () => {
      if (this.hasUnsavedChanges()) return { status: "deferred", reason: "unsaved-changes" };
      const snapshot = await this.storage.read(paths, () => !this.hasUnsavedChanges());
      if (this.hasUnsavedChanges()) return { status: "deferred", reason: "unsaved-changes" };
      if (!snapshot) {
        return this.withDefaults([]).length === this.items.length ? { status: "unchanged" } : { status: "missing" };
      }
      const items = this.withDefaults(snapshot);
      this.storage.defaults(items);
      const fingerprint = stableSerialize(items);
      if (fingerprint === this.persisted) return { status: "unchanged" };
      this.items = items;
      this.persisted = fingerprint;
      return { status: "reloaded" };
    });
  }

  protected async save(): Promise<void> {
    this.ensureLoaded();
    const fingerprint = stableSerialize(this.items);
    try {
      await this.storage.write(this.items);
      this.persisted = fingerprint;
      this.failed = false;
    } catch (error) {
      this.failed = true;
      if (error instanceof ConcurrentMarkdownEditError) {
        // Discard the rejected operation and resume accepting edits from disk.
        const disk = await this.storage.read();
        if (disk) {
          this.items = this.withDefaults(disk);
          this.storage.defaults(this.items);
          this.persisted = stableSerialize(this.items);
          this.failed = false;
        }
      }
      throw error;
    }
  }

  protected ensureLoaded(): void {
    if (!this.initialized) throw new Error(`${this.constructor.name} not initialized. Call init() first.`);
  }

  protected runExclusive<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.queue.then(operation);
    this.queue = next.then(() => undefined, () => undefined);
    return next;
  }
}
