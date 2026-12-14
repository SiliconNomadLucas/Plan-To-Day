import { Vault } from "obsidian";
import { DomainTag, createTag, DEFAULT_DOMAIN_TAGS } from "../models/Tag";
import { PersistentMarkdownService } from "./PersistentMarkdownService";
import { logger } from "../utils/logger";

export class TagService extends PersistentMarkdownService<"tags"> {
  constructor(vault: Vault, folder: string) {
    super(vault, folder, "tags");
  }

  protected withDefaults(items: DomainTag[]): DomainTag[] {
    if (items.some(tag => tag.isDefault)) return items;
    const result = [...items];
    DEFAULT_DOMAIN_TAGS.forEach((def, index) => {
      const id = `default-tag-${index}`;
      if (!result.some(tag => tag.id === id)) {
        result.push(this.items.find(tag => tag.id === id) ?? createTag({ ...def, id }));
      }
    });
    return result;
  }

  getAll(): DomainTag[] {
    this.ensureLoaded();
    return [...this.items].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  getById(id: string): DomainTag | undefined {
    this.ensureLoaded();
    return this.items.find((t) => t.id === id);
  }

  async create(fields: Partial<DomainTag>): Promise<DomainTag> {
    this.ensureLoaded();
    const tag = createTag(fields);
    this.items.push(tag);
    await this.save();
    logger.info("Tag created:", tag.name);
    return tag;
  }

  async update(id: string, changes: Partial<DomainTag>): Promise<DomainTag | null> {
    this.ensureLoaded();
    const index = this.items.findIndex((t) => t.id === id);
    if (index === -1) {
      logger.warn("Tag not found:", id);
      return null;
    }
    this.items[index] = {
      ...this.items[index],
      ...changes,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.save();
    logger.info("Tag updated:", id);
    return this.items[index];
  }

  async delete(id: string): Promise<boolean> {
    this.ensureLoaded();
    const tag = this.items.find((t) => t.id === id);
    if (!tag) {
      logger.warn("Tag not found for delete:", id);
      return false;
    }
    if (tag.isDefault) {
      logger.warn("Cannot delete default tag:", tag.name);
      return false;
    }
    this.items = this.items.filter((t) => t.id !== id);
    await this.save();
    logger.info("Tag deleted:", tag.name);
    return true;
  }

  getQuadrantTags(): DomainTag[] {
    this.ensureLoaded();
    return this.items.filter((t) => t.isDefault && t.sortOrder < 4).sort((a, b) => a.sortOrder - b.sortOrder);
  }

  getQuadrantTagForTask(tagIds: string[]): DomainTag | undefined {
    this.ensureLoaded();
    return this.items.find((t) => t.isDefault && t.sortOrder < 4 && tagIds.includes(t.id));
  }

}
