import { CORE_SCHEMA, dump, load } from "js-yaml";
import type { Entities, MarkdownCodec, MarkdownCollection, MarkdownEntity, NoteLinks, NoteSource, Properties } from "../models/MarkdownCollection";
import { isRecord } from "../utils/validation";

export const NOTE_TYPES: Record<MarkdownCollection, string> = {
  tasks: "plan-to-day/task",
  lists: "plan-to-day/list",
  groups: "plan-to-day/group",
  tags: "plan-to-day/tag",
  "recurrence-series": "plan-to-day/recurrence-series",
};

export const NOTE_VERSION = 1;

export function validId(id: unknown): id is string {
  return typeof id === "string" && /^[\p{L}\p{N}_][\p{L}\p{N}._-]{0,95}$/u.test(id) && !id.includes("--");
}

export function parseNote(collection: MarkdownCollection, path: string, raw: string): NoteSource | null {
  const match = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m.exec(raw);
  if (!match || match.index !== 0) {
    if (/^\uFEFF?---/.test(raw) && raw.includes("plan-to-day/")) throw new Error("Incomplete frontmatter");
    return null;
  }
  const properties: unknown = load(match[1], { schema: CORE_SCHEMA });
  if (!isRecord(properties) || properties.type !== NOTE_TYPES[collection]) return null;
  if (!validId(properties.id)) throw new Error("Invalid id");
  if (properties.schemaVersion !== undefined && properties.schemaVersion !== NOTE_VERSION) throw new Error("Unknown schemaVersion");
  return { raw, path, id: properties.id, properties, body: raw.slice(match[0].length) };
}

function text(value: unknown): string {
  if (typeof value !== "string") throw new Error("Expected text");
  return value;
}

function flag(value: unknown): boolean {
  if (typeof value !== "boolean") throw new Error("Expected boolean");
  return value;
}

function order(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("Invalid sortOrder");
  return value;
}

function date(value: unknown): string {
  const s = text(value);
  if (!/^\d{4}-\d{2}-\d{2}(?:T\d\d:\d\d(?::\d\d(?:\.\d+)?)?(?:Z|[+-]\d\d:\d\d)?)?$/.test(s)
      || !Number.isFinite(Date.parse(s)) || new Date(s.slice(0, 10)).toISOString().slice(0, 10) !== s.slice(0, 10)) {
    throw new Error("Invalid date");
  }
  return s;
}

function optionalDate(value: unknown): string | null {
  return value === null ? null : date(value);
}

function strings(value: unknown): string[] {
  if (!Array.isArray(value)) throw new Error("Expected an array");
  return value.map(text);
}

function base({ id, properties: p }: NoteSource) {
  return { id, createdAt: date(p.createdAt), updatedAt: date(p.updatedAt) };
}

function tagged(p: Properties, links: NoteLinks) {
  return { tags: strings(p.domainTags).map(target => links.resolve("tags", target)) };
}

function scheduled(source: NoteSource, links: NoteLinks) {
  const p = source.properties;
  return {
    ...base(source), title: text(p.title), note: source.body, isImportant: flag(p.isImportant),
    listId: p.list === null || p.list === "" ? "" : links.resolve("lists", text(p.list)),
    ...tagged(p, links),
  };
}

function encodeSchedule(item: Entities["tasks"] | Entities["recurrence-series"], links: NoteLinks) {
  return {
    title: item.title, isImportant: item.isImportant,
    list: item.listId ? links.format("lists", item.listId) : null,
    domainTags: item.tags.map(id => links.format("tags", id)),
  };
}

export const codecs: { [K in MarkdownCollection]: MarkdownCodec<Entities[K]> } = {
  tasks: {
    decode(source, links) {
      const p = source.properties;
      const { myDayGroup, status, planKind } = p;
      if (status !== "active" && status !== "shelved" && status !== "abandoned") throw new Error("Invalid status");
      if (myDayGroup !== "allday" && myDayGroup !== "morning" && myDayGroup !== "noon"
          && myDayGroup !== "afternoon" && myDayGroup !== "evening") throw new Error("Invalid myDayGroup");
      if (planKind !== undefined && planKind !== "life" && planKind !== "year" && planKind !== "quarter"
          && planKind !== "month" && planKind !== "week") throw new Error("Invalid planKind");
      return {
        ...scheduled(source, links), status, myDayGroup, isCompleted: flag(p.isCompleted),
        startDate: optionalDate(p.startDate), dueDate: optionalDate(p.dueDate),
        recurrence: p.recurrence === null ? null : text(p.recurrence),
        relatedPaths: strings(p.relatedPaths), relatedFolders: strings(p.relatedFolders),
        completedAt: optionalDate(p.completedAt), isDeleted: flag(p.isDeleted), deletedAt: optionalDate(p.deletedAt),
        recurrenceGroupId: p.recurrenceSeries == null ? null : links.resolve("recurrence-series", text(p.recurrenceSeries)),
        isRecurrenceSource: flag(p.isRecurrenceSource), isRecurrenceTemplate: flag(p.isRecurrenceTemplate),
        recurrenceEndDate: optionalDate(p.recurrenceEndDate),
        ...(p.parent == null ? {} : { parentId: links.resolve("tasks", text(p.parent)) }),
        ...(planKind === undefined ? {} : { planKind }),
        ...(p.planPeriodKey === undefined ? {} : { planPeriodKey: text(p.planPeriodKey) }),
        ...(p.sortOrder === undefined ? {} : { sortOrder: order(p.sortOrder) }),
      };
    },
    encode(task, links) {
      const { note, listId, tags, parentId, recurrenceGroupId, ...rest } = task;
      return {
        ...encodeSchedule(task, links), ...rest, parent: parentId ? links.format("tasks", parentId) : undefined,
        recurrenceSeries: recurrenceGroupId ? links.format("recurrence-series", recurrenceGroupId) : null,
        planKind: task.planKind, planPeriodKey: task.planPeriodKey, sortOrder: task.sortOrder,
      };
    },
  },
  lists: {
    decode(source, links) {
      const p = source.properties;
      return {
        ...base(source), name: text(p.name), sortOrder: order(p.sortOrder), icon: text(p.icon),
        isArchived: flag(p.isArchived), isDefault: flag(p.isDefault), ...tagged(p, links),
        groupId: p.group == null ? null : links.resolve("groups", text(p.group)),
      };
    },
    encode(item, links) {
      const { groupId, tags, ...rest } = item;
      return { ...rest, group: groupId ? links.format("groups", groupId) : null, domainTags: tags.map(id => links.format("tags", id)) };
    },
  },
  groups: {
    decode(source) {
      const p = source.properties;
      return { ...base(source), name: text(p.name), sortOrder: order(p.sortOrder), isCollapsed: flag(p.isCollapsed) };
    },
    encode: item => ({ ...item }),
  },
  tags: {
    decode(source) {
      const p = source.properties;
      return { ...base(source), name: text(p.name), sortOrder: order(p.sortOrder),
        icon: text(p.icon), color: text(p.color), isDefault: flag(p.isDefault) };
    },
    encode: item => ({ ...item }),
  },
  "recurrence-series": {
    decode(source, links) {
      const p = source.properties;
      return { ...scheduled(source, links), rule: text(p.rule), startDate: date(p.startDate), endDate: optionalDate(p.endDate) };
    },
    encode(item, links) {
      return { ...encodeSchedule(item, links), rule: item.rule, startDate: item.startDate, endDate: item.endDate };
    },
  },
};

export function renderNote<T extends MarkdownEntity>(
  collection: MarkdownCollection, codec: MarkdownCodec<T>, entity: T, links: NoteLinks, previous?: NoteSource,
): string {
  const newline = previous?.raw.includes("\r\n") ? "\r\n" : "\n";
  const bom = previous?.raw.startsWith("\uFEFF") ? "\uFEFF" : "";
  const properties: Properties = {
    type: NOTE_TYPES[collection], id: entity.id, schemaVersion: NOTE_VERSION, ...previous?.properties,
    ...codec.encode(entity, links), createdAt: entity.createdAt, updatedAt: entity.updatedAt,
  };
  // Quote even local datetime values that some YAML readers would otherwise coerce to dates.
  const lines: string[] = [];
  for (const [key, value] of Object.entries(properties)) {
    if (value === undefined) continue;
    if (typeof value === "string" && /^(?:id|title|name|.*Date|.*At|list|group|parent|recurrenceSeries)$/.test(key)
        && /^[a-zA-Z]+$/.test(key)) {
      lines.push(`${key}: ${JSON.stringify(value)}`);
    } else {
      lines.push(...dump({ [key]: value }, { noRefs: true, lineWidth: -1, quotingType: '"', forceQuotes: false }).trimEnd().split(/\r?\n/));
    }
  }
  const body = "note" in entity ? entity.note : previous?.body ?? "";
  const content = body === previous?.body ? body : body.split(/\r?\n/).join(newline);
  return bom + ["---", ...lines, "---", content].join(newline);
}
