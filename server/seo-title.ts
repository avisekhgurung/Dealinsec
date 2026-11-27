/** Longest a page title or meta description should be, so search results show it whole (SEO audit, 27 Nov 2026). */
export const TITLE_MAX = 65;
export const DESCRIPTION_MAX = 160;

/** The first of the given titles (longest first) that fits in TITLE_MAX characters, else the last one. */
export function fitTitle(...options: string[]): string {
  return options.find((o) => Array.from(o).length <= TITLE_MAX) ?? options[options.length - 1];
}
