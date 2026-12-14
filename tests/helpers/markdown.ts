import { CORE_SCHEMA, dump, load } from "js-yaml";
import type { Task } from "../../src/models/Task";
import { NOTE_VERSION } from "../../src/services/MarkdownCodec";

export function taskPath(task: Pick<Task, "id" | "title">): string {
  const slug = task.title.trim().replace(/[\\/:*?"<>|#[\]^]/g, "").replace(/\s+/g, "-").slice(0, 60) || "item";
  return `todo/tasks/${slug}--${task.id}.md`;
}

export function taskMarkdown(task: Task, overrides: Record<string, unknown> = {}): string {
  const properties: Record<string, unknown> = {
    type: "plan-to-day/task",
    id: task.id,
    schemaVersion: NOTE_VERSION,
    title: task.title,
    isCompleted: task.isCompleted,
    isImportant: task.isImportant,
    myDayGroup: task.myDayGroup,
    startDate: task.startDate,
    dueDate: task.dueDate,
    recurrence: task.recurrence,
    list: task.listId ? `[[lists/item--${task.listId}|${task.listId}]]` : null,
    domainTags: task.tags.map((id) => `[[tags/item--${id}|${id}]]`),
    relatedPaths: [...task.relatedPaths],
    relatedFolders: [...task.relatedFolders],
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    completedAt: task.completedAt,
    status: task.status,
    isDeleted: task.isDeleted,
    deletedAt: task.deletedAt,
    recurrenceSeries: task.recurrenceGroupId
      ? `[[recurrence-series/item--${task.recurrenceGroupId}|${task.recurrenceGroupId}]]`
      : null,
    isRecurrenceTemplate: task.isRecurrenceTemplate,
    isRecurrenceSource: task.isRecurrenceSource,
    recurrenceEndDate: task.recurrenceEndDate,
    ...(task.parentId ? { parent: `[[tasks/item--${task.parentId}|${task.parentId}]]` } : {}),
    ...(task.planKind ? { planKind: task.planKind } : {}),
    ...(task.planPeriodKey ? { planPeriodKey: task.planPeriodKey } : {}),
    ...(task.sortOrder !== undefined ? { sortOrder: task.sortOrder } : {}),
    ...overrides,
  };
  return `---\n${dump(properties, { noRefs: true, lineWidth: -1 })}---\n${task.note}`;
}

export function updateMarkdownProperties(raw: string, changes: Record<string, unknown>): string {
  const parsed = splitMarkdown(raw);
  const properties: unknown = load(parsed.yaml, { schema: CORE_SCHEMA });
  if (!isRecord(properties)) throw new Error("Expected markdown frontmatter object.");
  return `---\n${dump({ ...properties, ...changes }, { noRefs: true, lineWidth: -1 })}---\n${parsed.body}`;
}

export function markdownProperties(raw: string): Record<string, unknown> {
  const parsed: unknown = load(splitMarkdown(raw).yaml, { schema: CORE_SCHEMA });
  if (!isRecord(parsed)) throw new Error("Expected markdown frontmatter object.");
  return parsed;
}

function splitMarkdown(raw: string): { yaml: string; body: string } {
  const first = raw.indexOf("\n");
  const close = raw.indexOf("\n---", first);
  if (first < 0 || close < 0) throw new Error("Invalid markdown frontmatter.");
  const bodyStart = raw.indexOf("\n", close + 1);
  return { yaml: raw.slice(first + 1, close), body: bodyStart < 0 ? "" : raw.slice(bodyStart + 1) };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
