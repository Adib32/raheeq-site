/** Shared content types. A book is metadata + eras + events; the book's own
 *  text lives apart (content/<slug>.json, produced by tools/ocr). */

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface Verse {
  text: string;
  ref: string;
}

export type PlaceId =
  | "makkah" | "madinah" | "badr" | "uhud" | "khaybar" | "tabuk" | "mutah"
  | "taif" | "hudaybiyah" | "hunayn" | "thawr" | "hira" | "abwa" | "habasha";

export interface Era {
  id: string;
  title: string;
  short: string;
  span: string;
  intro: string;
  /** CSS color token name used for the era */
  tone: "muted" | "gold" | "makki" | "madani" | "emerald";
}

export interface BookEvent {
  slug: string;
  era: string;
  title: string;
  when: string;
  /** Approximate age of the Prophet ﷺ, for the life timeline; null = not on the timeline */
  age: number | null;
  /** Page range in the printed book (equals PDF page numbers) */
  pages: [number, number];
  place?: PlaceId;
  gist: string;
  facts: string[];
  story: string[];
  lesson: string;
  verse?: Verse;
  quiz: QuizQuestion[];
  featured?: boolean;
}

export interface BookMeta {
  id: string;
  title: string;
  subtitle: string;
  author: string;
  edition: string;
  pageCount: number;
  description: string;
}

/** A part of the book outside the biography's chapters (opening words, references) */
export interface BookPart {
  slug: string;
  title: string;
  pages: [number, number];
  /** One line on what the part is (written for the site) */
  about: string;
}

export interface Book {
  meta: BookMeta;
  eras: Era[];
  events: BookEvent[];
  parts: BookPart[];
}

/** One block of the book's own text, as written by tools/ocr */
export interface TextBlock {
  type: "h" | "p" | "verse" | "note";
  text: string;
  page: number;
  /** true where OCR confidence was low and a person should check it */
  check?: boolean;
  /** true once a person has compared it with the page and approved it (review screen) */
  ok?: boolean;
  /** checked (and corrected where needed) by Claude against the page image; a person still confirms it with `ok` */
  ai?: boolean;
  /** what the reviewer was unsure about on a flagged block (review screen only) */
  why?: string;
  /** where the block sits on its page: [top, bottom] as fractions of the page height */
  box?: [number, number];
  /** verse quotations found by tools/quran/match.py, waiting for the review screen */
  quran?: QuranSuggestion[];
  /** verses placed from the verified mushaf text (between ﴿ ﴾ in text), with their references */
  verses?: { text: string; ref: string }[];
  /** the quran suggestions of this block were handled; match.py leaves it alone */
  quranDone?: boolean;
  /** on a heading: one plain-language line the site wrote (shown marked «تبسيط», never as the book's words) */
  tabsit?: string;
}

/** One suggested verse: the matched OCR text and a window of verified Uthmani ayat (Tanzil). */
export interface QuranSuggestion {
  /** the OCR text it would replace */
  orig: string;
  /** the matched ayat plus one on each side: sura, ayah, sura name, words */
  ayat: { s: number; a: number; n: string; w: string[] }[];
  /** first and last word of the quotation, counted across ayat */
  start: number;
  end: number;
  score: number;
}

export interface EventText {
  slug: string;
  pages: [number, number];
  reviewed: boolean;
  blocks: TextBlock[];
}
