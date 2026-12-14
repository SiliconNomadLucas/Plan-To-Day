import { Vault } from "obsidian";
import { TodoList, createList } from "../models/List";
import { PersistentMarkdownService } from "./PersistentMarkdownService";
import { logger } from "../utils/logger";

export class ListService extends PersistentMarkdownService<"lists"> {
  constructor(vault: Vault, folder: string, private readonly defaultListName: string) {
    super(vault, folder, "lists");
  }

  protected withDefaults(items: TodoList[]): TodoList[] {
    if (items.some(item => item.isDefault || item.id === "default-list")) return items;
    const inbox = this.items.find(item => item.id === "default-list" && item.isDefault);
    return [...items, inbox ?? createList({ id: "default-list", name: this.defaultListName, isDefault: true })];
  }

  getActive(): TodoList[] {
    this.ensureLoaded();
    return [...this.items].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  getById(id: string): TodoList | undefined {
    this.ensureLoaded();
    return this.items.find((l) => l.id === id);
  }

  getDefault(): TodoList | undefined {
    this.ensureLoaded();
    return this.items.find((l) => l.isDefault);
  }

  async create(fields: Partial<TodoList>): Promise<TodoList> {
    this.ensureLoaded();
    const list = createList(fields);
    this.items.push(list);
    await this.save();
    logger.info("List created:", list.name);
    return list;
  }

  async update(id: string, changes: Partial<TodoList>): Promise<TodoList | null> {
    this.ensureLoaded();
    const index = this.items.findIndex((l) => l.id === id);
    if (index === -1) {
      logger.warn("List not found:", id);
      return null;
    }
    this.items[index] = {
      ...this.items[index],
      ...changes,
      id,
      updatedAt: new Date().toISOString(),
    };
    await this.save();
    logger.info("List updated:", id);
    return this.items[index];
  }

  async rename(id: string, newName: string): Promise<TodoList | null> {
    return this.update(id, { name: newName });
  }

  async delete(id: string): Promise<boolean> {
    this.ensureLoaded();
    const list = this.items.find((l) => l.id === id);
    if (!list) {
      logger.warn("List not found for delete:", id);
      return false;
    }

    if (list.isDefault) {
      logger.warn("Cannot delete default list");
      return false;
    }
    this.items = this.items.filter((l) => l.id !== id);
    await this.save();

    logger.info("List deleted:", list.name);
    return true;
  }



}
