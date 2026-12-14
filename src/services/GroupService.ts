import { Vault } from "obsidian";
import { ListGroup, createGroup } from "../models/Group";
import { PersistentMarkdownService } from "./PersistentMarkdownService";
import { logger } from "../utils/logger";

export class GroupService extends PersistentMarkdownService<"groups"> {
  constructor(vault: Vault, folder: string) {
    super(vault, folder, "groups");
  }

  getAll(): ListGroup[] {
    this.ensureLoaded();
    return [...this.items].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  getById(id: string): ListGroup | undefined {
    this.ensureLoaded();
    return this.items.find((g) => g.id === id);
  }

  async create(fields: Partial<ListGroup>): Promise<ListGroup> {
    this.ensureLoaded();
    const group = createGroup(fields);
    this.items.push(group);
    await this.save();
    logger.info("Group created:", group.name);
    return group;
  }

  async update(id: string, changes: Partial<ListGroup>): Promise<ListGroup | null> {
    this.ensureLoaded();
    const index = this.items.findIndex((g) => g.id === id);
    if (index === -1) {
      logger.warn("Group not found:", id);
      return null;
    }
    this.items[index] = {
      ...this.items[index],
      ...changes,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.save();
    logger.info("Group updated:", id);
    return this.items[index];
  }

  async rename(id: string, newName: string): Promise<ListGroup | null> {
    return this.update(id, { name: newName });
  }

  async toggleCollapse(id: string): Promise<ListGroup | null> {
    const group = this.items.find((g) => g.id === id);
    if (!group) return null;
    return this.update(id, { isCollapsed: !group.isCollapsed });
  }

  async delete(id: string): Promise<boolean> {
    this.ensureLoaded();
    const group = this.items.find((g) => g.id === id);
    if (!group) {
      logger.warn("Group not found for delete:", id);
      return false;
    }
    this.items = this.items.filter((g) => g.id !== id);
    await this.save();
    logger.info("Group deleted:", group.name);
    return true;
  }

}
