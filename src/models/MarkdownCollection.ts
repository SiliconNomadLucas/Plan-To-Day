export const MARKDOWN_COLLECTIONS = [
  "tasks",
  "lists",
  "tags",
  "groups",
  "recurrence-series",
] as const;

export type MarkdownCollection = typeof MARKDOWN_COLLECTIONS[number];

export interface Entities {
  tasks: import("./Task").Task;
  lists: import("./List").TodoList;
  tags: import("./Tag").DomainTag;
  groups: import("./Group").ListGroup;
  "recurrence-series": import("./RecurrenceSeries").RecurrenceSeries;
}

export type MarkdownEntity = Entities[MarkdownCollection];
export type Properties = Record<string, unknown>;
export interface NoteSource {
  path: string;
  raw: string;
  properties: Properties;
  body: string;
  id: string;
}

export interface NoteDocument<T> extends NoteSource {
  entity: T;
}

export interface NoteLinks {
  resolve(collection: MarkdownCollection, target: string): string;
  format(collection: MarkdownCollection, id: string): string;
}

export interface MarkdownCodec<T extends MarkdownEntity> {
  decode(source: NoteSource, links: NoteLinks): T;
  encode(entity: T, links: NoteLinks): Properties;
}

export interface Repository<T extends MarkdownEntity> {
  setFolder(folder: string): void;
  read(paths?: readonly string[], accept?: () => boolean): Promise<T[] | null>;
  write(items: readonly T[]): Promise<void>;
  defaults(items: readonly T[]): void;
  readonly hasInvalidNotes: boolean;
}
