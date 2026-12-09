import { Vault } from "obsidian";
import { DomainTag, createTag, DEFAULT_DOMAIN_TAGS } from "../models/Tag";
import { PersistentJsonService } from "./PersistentJsonService";
import { logger } from "../utils/logger";
import type { ServiceReloadResult } from "../models/ServiceReloadResult";
import { isRecord, stableSerialize } from "../utils/validation";

export interface TagStore {
  tags: DomainTag[];
}

const STORE_FILENAME = "tags.json";

export class TagService extends PersistentJsonService {
  private tags: DomainTag[] = [];
  private persistedTags = "[]";
  private saveFailed = false;

  constructor(vault: Vault, folder: string) {
    super(vault, folder);
  }

  async init(): Promise<void> {
    await this.initializeStore<TagStore>(STORE_FILENAME, async (store) => {
      let hasStore = false;
      if (store && store.tags) {
        hasStore = true;
        this.tags = store.tags;
        logger.info("Loaded", this.tags.length, "tags");
      } else {
        this.tags = [];
        logger.info("No existing tags, starting fresh");
      }
      // Writing default tags on load would create a missing data folder, so a store that does not
      // exist yet is persisted by the first real save instead.
      await this.ensureDefaultTags(hasStore);
      this.persistedTags = stableSerialize(this.tags);
      this.saveFailed = false;
    });
  }

  hasUnsavedChanges(): boolean {
    this.ensureLoaded();
    return this.saveFailed || stableSerialize(this.tags) !== this.persistedTags;
  }

  async reloadFromDisk(): Promise<ServiceReloadResult> {
    this.ensureLoaded();
    if (this.hasUnsavedChanges()) return { status: "deferred", reason: "unsaved-changes" };
    const snapshot = await this.readStoreFromDisk(STORE_FILENAME);
    if (this.hasUnsavedChanges()) return { status: "deferred", reason: "unsaved-changes" };
    if (snapshot.status === "missing") return { status: "missing" };
    if (!isRecord(snapshot.data) || !Array.isArray(snapshot.data.tags) || !snapshot.data.tags.every(isDomainTag)) {
      throw new Error("Invalid tags store: expected a valid tags array.");
    }
    const tags = snapshot.data.tags.map((tag) => ({ ...tag }));
    if (stableSerialize(tags) === this.persistedTags) return { status: "unchanged" };
    this.tags = tags;
    this.persistedTags = stableSerialize(tags);
    this.storage.clearCache();
    return { status: "reloaded" };
  }

  getAll(): DomainTag[] {
    this.ensureLoaded();
    return [...this.tags].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  getById(id: string): DomainTag | undefined {
    this.ensureLoaded();
    return this.tags.find((t) => t.id === id);
  }

  async create(fields: Partial<DomainTag>): Promise<DomainTag> {
    this.ensureLoaded();
    const tag = createTag(fields);
    this.tags.push(tag);
    await this.save();
    logger.info("Tag created:", tag.name);
    return tag;
  }

  async update(id: string, changes: Partial<DomainTag>): Promise<DomainTag | null> {
    this.ensureLoaded();
    const index = this.tags.findIndex((t) => t.id === id);
    if (index === -1) {
      logger.warn("Tag not found:", id);
      return null;
    }
    this.tags[index] = {
      ...this.tags[index],
      ...changes,
      updatedAt: new Date().toISOString(),
    };
    await this.save();
    logger.info("Tag updated:", id);
    return this.tags[index];
  }

  async delete(id: string): Promise<boolean> {
    this.ensureLoaded();
    const tag = this.tags.find((t) => t.id === id);
    if (!tag) {
      logger.warn("Tag not found for delete:", id);
      return false;
    }
    if (tag.isDefault) {
      logger.warn("Cannot delete default tag:", tag.name);
      return false;
    }
    this.tags = this.tags.filter((t) => t.id !== id);
    await this.save();
    logger.info("Tag deleted:", tag.name);
    return true;
  }

  getQuadrantTags(): DomainTag[] {
    this.ensureLoaded();
    return this.tags.filter((t) => t.isDefault && t.sortOrder < 4).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  getQuadrantTagForTask(tagIds: string[]): DomainTag | undefined {
    this.ensureLoaded();
    return this.tags.find((t) => t.isDefault && t.sortOrder < 4 && tagIds.includes(t.id));
  }

  private async save(): Promise<void> {
    const tags = this.tags.map((tag) => ({ ...tag }));
    try {
      await this.persistStore(STORE_FILENAME, { tags });
      this.persistedTags = stableSerialize(tags);
      this.saveFailed = false;
    } catch (error) {
      this.saveFailed = true;
      throw error;
    }
  }

  private async ensureDefaultTags(persist: boolean): Promise<void> {
    const hasDefaults = this.tags.some((t) => t.isDefault);
    if (!hasDefaults) {
      DEFAULT_DOMAIN_TAGS.forEach((def, index) => {
        // Stable ids keep task tag references valid before tags.json is first written.
        this.tags.push(createTag({ ...def, id: `default-tag-${index}` }));
      });
      if (persist) await this.save();
      logger.info("Default domain tags created:", DEFAULT_DOMAIN_TAGS.length);
    }
  }

  private ensureLoaded(): void {
    this.ensureInitialized("TagService");
  }
}

function isDomainTag(value: unknown): value is DomainTag {
  if (!isRecord(value)) return false;
  return typeof value.id === "string"
    && typeof value.name === "string"
    && typeof value.color === "string"
    && typeof value.icon === "string"
    && typeof value.sortOrder === "number"
    && typeof value.isDefault === "boolean"
    && typeof value.createdAt === "string"
    && typeof value.updatedAt === "string";
}
