import { Vault } from "obsidian";
import { TodoList, createList } from "../models/List";
import { PersistentJsonService } from "./PersistentJsonService";
import { logger } from "../utils/logger";
import type { ServiceReloadResult } from "../models/ServiceReloadResult";
import { isRecord, stableSerialize } from "../utils/validation";

export interface ListStore {
  lists: TodoList[];
}

const STORE_FILENAME = "lists.json";
// Stable so tasks keep pointing at the default list even before lists.json exists.
const DEFAULT_LIST_ID = "default-list";

export class ListService extends PersistentJsonService {
  private lists: TodoList[] = [];
  
  private defaultListName: string;
  private persistedLists = "[]";
  private saveFailed = false;

  
  constructor(vault: Vault, folder: string, defaultListName: string) {
    super(vault, folder);
    this.defaultListName = defaultListName;
  }

  async init(): Promise<void> {
    await this.initializeStore<ListStore>(STORE_FILENAME, async (store) => {
      let hasStore = false;
      if (store && store.lists) {
        hasStore = true;
        this.lists = store.lists.map((list) => ({ ...list, tags: Array.isArray(list.tags) ? list.tags : [] }));
        logger.info("Loaded", this.lists.length, "lists");
      } else {
        this.lists = [];
        logger.info("No existing lists, starting fresh");
      }
      // Writing the default list on load would create a missing data folder, so a store that does
      // not exist yet is persisted by the first real save instead.
      await this.ensureDefaultList(hasStore);
      this.persistedLists = stableSerialize(this.lists);
      this.saveFailed = false;
    });
  }
  hasUnsavedChanges(): boolean {
    this.ensureLoaded();
    return this.saveFailed || stableSerialize(this.lists) !== this.persistedLists;
  }

  async reloadFromDisk(): Promise<ServiceReloadResult> {
    this.ensureLoaded();
    if (this.hasUnsavedChanges()) return { status: "deferred", reason: "unsaved-changes" };
    const snapshot = await this.readStoreFromDisk(STORE_FILENAME);
    if (this.hasUnsavedChanges()) return { status: "deferred", reason: "unsaved-changes" };
    if (snapshot.status === "missing") return { status: "missing" };
    if (!isRecord(snapshot.data) || !Array.isArray(snapshot.data.lists) || !snapshot.data.lists.every(isTodoList)) {
      throw new Error("Invalid lists store: expected a valid lists array.");
    }
    const lists = snapshot.data.lists.map((list) => ({ ...list, tags: Array.isArray(list.tags) ? [...list.tags] : [] }));
    if (stableSerialize(lists) === this.persistedLists) return { status: "unchanged" };
    this.lists = lists;
    this.persistedLists = stableSerialize(lists);
    this.storage.clearCache();
    return { status: "reloaded" };
  }


  
  getActive(): TodoList[] {
    this.ensureLoaded();
    return [...this.lists].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  
  getById(id: string): TodoList | undefined {
    this.ensureLoaded();
    return this.lists.find((l) => l.id === id);
  }

  
  getDefault(): TodoList | undefined {
    this.ensureLoaded();
    return this.lists.find((l) => l.isDefault);
  }

  
  async create(fields: Partial<TodoList>): Promise<TodoList> {
    this.ensureLoaded();
    const list = createList(fields);
    this.lists.push(list);
    await this.save();
    logger.info("List created:", list.name);
    return list;
  }

  
  async update(id: string, changes: Partial<TodoList>): Promise<TodoList | null> {
    this.ensureLoaded();
    const index = this.lists.findIndex((l) => l.id === id);
    if (index === -1) {
      logger.warn("List not found:", id);
      return null;
    }
    this.lists[index] = {
      ...this.lists[index],
      ...changes,
      updatedAt: new Date().toISOString(),
    };
    await this.save();
    logger.info("List updated:", id);
    return this.lists[index];
  }

  
  async rename(id: string, newName: string): Promise<TodoList | null> {
    return this.update(id, { name: newName });
  }

  
  async delete(id: string): Promise<boolean> {
    this.ensureLoaded();
    const list = this.lists.find((l) => l.id === id);
    if (!list) {
      logger.warn("List not found for delete:", id);
      return false;
    }
    
    if (list.isDefault) {
      logger.warn("Cannot delete default list");
      return false;
    }
    this.lists = this.lists.filter((l) => l.id !== id);
    await this.save();

    // Readback verification: ensure file on disk matches memory
    try {
      this.storage.clearCache();
      const store = await this.storage.read<ListStore>(STORE_FILENAME);
      if (store && store.lists.some((l) => l.id === id)) {
        logger.error("Readback verification failed: deleted list still in file, retrying write");
        await this.save();
      }
    } catch (e) {
      logger.error("Readback verification error:", e);
    }

    logger.info("List deleted:", list.name);
    return true;
  }

  
  

  private async save(): Promise<void> {
    const lists = this.lists.map((list) => ({ ...list, tags: [...list.tags] }));
    try {
      await this.persistStore(STORE_FILENAME, { lists });
      this.persistedLists = stableSerialize(lists);
      this.saveFailed = false;
    } catch (error) {
      this.saveFailed = true;
      throw error;
    }
  }

  
  private async ensureDefaultList(persist: boolean): Promise<void> {
    const hasDefault = this.lists.some((l) => l.isDefault);
    if (!hasDefault) {
      const defaultList = createList({
        id: DEFAULT_LIST_ID,
        name: this.defaultListName,
        isDefault: true,
      });
      this.lists.push(defaultList);
      if (persist) await this.save();
      logger.info("Default list created:", defaultList.name);
    }
  }

  
  private ensureLoaded(): void {
    this.ensureInitialized("ListService");
  }
}

function isTodoList(value: unknown): value is TodoList {
  if (!isRecord(value)) return false;
  return typeof value.id === "string"
    && typeof value.name === "string"
    && typeof value.sortOrder === "number"
    && typeof value.isArchived === "boolean"
    && typeof value.isDefault === "boolean"
    && (typeof value.groupId === "string" || value.groupId === null)
    && typeof value.icon === "string"
    && (value.tags === undefined || (Array.isArray(value.tags) && value.tags.every((tag) => typeof tag === "string")))
    && typeof value.createdAt === "string"
    && typeof value.updatedAt === "string";
}
