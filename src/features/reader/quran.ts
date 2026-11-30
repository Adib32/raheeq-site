import type { QuranSuggestion } from "../../data/types";
import { toArabicDigits } from "../../data/library";

/** Total number of words in a suggestion's ayat window. */
export const windowSize = (s: QuranSuggestion) => s.ayat.reduce((n, a) => n + a.w.length, 0);

/** Uthmani text for words start..end of the window (ayah-end marks between ayat), and its reference. */
export function quoteText(s: QuranSuggestion, start = s.start, end = s.end): { text: string; ref: string } {
  type Ayah = QuranSuggestion["ayat"][number];
  const out: string[] = [];
  let first: Ayah | null = null;
  let last: Ayah | null = null;
  let k = 0;
  for (const ay of s.ayat) {
    ay.w.forEach((w, wi) => {
      if (k >= start && k <= end) {
        out.push(w);
        first ??= ay;
        last = ay;
        if (wi === ay.w.length - 1 && k < end) out.push(`۝${toArabicDigits(ay.a)}`);
      }
      k++;
    });
  }
  if (!first || !last) return { text: "", ref: "" };
  const f: Ayah = first;
  const l: Ayah = last;
  const ref = `${f.n}: ${toArabicDigits(f.a)}${l.a !== f.a ? `–${toArabicDigits(l.a)}` : ""}`;
  return { text: out.join(" "), ref };
}

/** Splits text into plain parts and ﴿verse﴾ parts. */
export function splitVerses(text: string): { verse: boolean; text: string }[] {
  return text.split(/(﴿[^﴾]*﴾)/).filter(Boolean).map((t) => ({ verse: t.startsWith("﴿"), text: t }));
}
