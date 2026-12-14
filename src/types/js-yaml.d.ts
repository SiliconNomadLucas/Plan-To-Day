declare module "js-yaml" {
  export interface Schema {}
  export const CORE_SCHEMA: Schema;
  export function load(source: string, options?: { schema?: Schema }): unknown;
  export function dump(
    value: unknown,
    options?: { noRefs?: boolean; lineWidth?: number; quotingType?: "'" | '"'; forceQuotes?: boolean },
  ): string;
}
