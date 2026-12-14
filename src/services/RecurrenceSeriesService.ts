import { Vault } from "obsidian";
import { PersistentMarkdownService } from "./PersistentMarkdownService";
import { RecurrenceSeries } from "../models/RecurrenceSeries";

export class RecurrenceSeriesService extends PersistentMarkdownService<"recurrence-series"> {
  constructor(vault: Vault, folder: string) {
    super(vault, folder, "recurrence-series");
  }

  getAll(): RecurrenceSeries[] {
    this.ensureLoaded();
    return [...this.items];
  }

  get(id: string): RecurrenceSeries | undefined {
    this.ensureLoaded();
    return this.items.find((item) => item.id === id);
  }

  async upsert(item: RecurrenceSeries): Promise<RecurrenceSeries> {
    this.ensureLoaded();
    const index = this.items.findIndex((entry) => entry.id === item.id);
    item.updatedAt = new Date().toISOString();
    if (index >= 0) this.items[index] = item;
    else this.items.push(item);
    await this.save();
    return item;
  }

  async remove(id: string): Promise<boolean> {
    this.ensureLoaded();
    const before = this.items.length;
    this.items = this.items.filter((item) => item.id !== id);
    if (before === this.items.length) return false;
    await this.save();
    return true;
  }

}
