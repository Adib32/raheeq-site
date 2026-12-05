import type { EventText } from "../../data/types";

/** Book text files, one per event, loaded on demand. In a public build
 *  without permission the alias points to an empty folder, so this is {}. */
const files = import.meta.glob<EventText>("@book-text/*.json", { import: "default" });

const bySlug = Object.fromEntries(
  Object.entries(files).map(([path, load]) => [path.split("/").pop()!.replace(/\.json$/, ""), load]),
);

export const hasBookText = () => Object.keys(bySlug).length > 0;
export const hasTextFor = (slug: string) => Object.hasOwn(bySlug, slug);
export const loadText = (slug: string) => (bySlug[slug] ? bySlug[slug]() : Promise.resolve(null));
/** Slugs that have text, in book order: the given order first, then any others. */
export const textSlugs = (order: string[]) =>
  [...order.filter((s) => s in bySlug), ...Object.keys(bySlug).filter((s) => !order.includes(s))];
