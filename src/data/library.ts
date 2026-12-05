import { raheeq } from "./books/raheeq";
import type { BookEvent, BookPart } from "./types";

/** Single book for now; the shape allows adding more later. */
export const book = raheeq;

export const eventBySlug = (slug: string | undefined): BookEvent | undefined =>
  book.events.find((e) => e.slug === slug);

export const partBySlug = (slug: string | undefined): BookPart | undefined =>
  book.parts.find((p) => p.slug === slug);

/** Every piece of the book that has its own text file, in book order: chapters and parts. */
export const textSections = (): { slug: string; title: string; pages: [number, number] }[] =>
  [...book.events, ...book.parts].sort((a, b) => a.pages[0] - b.pages[0]);

/** Where a text section is read on the site. */
export const sectionHref = (slug: string) => (partBySlug(slug) ? `/book#${slug}` : `/e/${slug}`);

/** Link to one paragraph of the book's text (BookText opens and scrolls to it). */
export const blockHref = (slug: string, i: number) => `${partBySlug(slug) ? "/book" : `/e/${slug}`}#t-${slug}-${i}`;

export const eraById = (id: string | undefined) => book.eras.find((e) => e.id === id);

export const eventsOfEra = (id: string) => book.events.filter((e) => e.era === id);

export const neighbours = (slug: string) => {
  const i = book.events.findIndex((e) => e.slug === slug);
  return { prev: book.events[i - 1], next: book.events[i + 1], index: i };
};

/** Era tone -> CSS variable */
export const toneVar = (tone: string) => `var(--${tone})`;

/** Arabic normalisation for search: diacritics, Quranic marks and tatweel go, hamza forms,
 *  ى and ة are folded, and Western digits become Arabic-Indic ones (the book's digits stay). */
export const normAr = (s: string) =>
  s.replace(/[ً-ٰٟۖ-ۭـ]/g, "")
    .replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[0-9]/g, (d) => "٠١٢٣٤٥٦٧٨٩"[+d]);

/** The noun after a number, by Arabic counting rules: 3–10 take the plural («٥ صفحات»), the rest the
 *  singular («١١ صفحة»، «١٠٠ صفحة»). `many` is the form for 11 and up when it differs, e.g. «يوماً». */
export const countWord = (n: number, one: string, few: string, many = one) => {
  const r = Math.abs(n) % 100;
  return r >= 3 && r <= 10 ? few : n > 10 ? many : one;
};

export const toArabicDigits = (n: number | string) =>
  String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
