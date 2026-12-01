import { glossary } from "../../data/books/raheeq";
import type { TextBlock } from "../../data/types";
import { splitVerses } from "./quran";

/** Other forms of a glossary word as the book writes them (plural, case). */
const forms: Record<string, string[]> = {
  "غزوة": ["غزوة", "غزوات"],
  // «سرية» alone is often the adjective «secret» (الدعوة سرية), so only «سرية <name>» and the plural count
  "سَرِيّة": ["سرية(?= [ء-ي]+(?: [ء-ي]+){0,2} بن| [أإ]لى)", "سرايا"],
  "المهاجرون": ["المهاجرون", "المهاجرين"],
  "نقيب": ["نقيب", "نقباء"],
  "المنافقون": ["المنافقون", "المنافقين"],
  "الهجري": ["الهجري", "الهجرية"],
};

/** Book pages where a glossary word means something else, so its first use is looked for further on:
 *  «المهاجرين» for tribes moving out of Yemen (p17, p40) and for the Habasha migrants (p94, p350);
 *  «غزوة» for Nebuchadnezzar's campaign (p28) and for the Quraysh march that became Uhud (p234). */
const notHere: Record<string, number[]> = {
  "المهاجرون": [17, 40, 94, 350],
  "غزوة": [28, 234],
};

const marks = "[\\u064B-\\u0652\\u0670\\u0640]*";
const strip = (s: string) => s.replace(/[ً-ْٰـ]/g, "");
/** A word with any diacritics between its letters, so «سرية» also finds «سَرِيّة». */
const loose = (w: string) => w.includes("(?") ? w : [...strip(w)].map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + marks).join("");

export const meaningOf = Object.fromEntries(glossary) as Record<string, string>;

/** One regex per term: the word on its own, or after و/ف/ب/ل/ك, not inside a longer word. */
const termRes = glossary.map(([t]) => ({
  term: t,
  re: new RegExp(`(?<![\\u0621-\\u064A])(?:[وفبلك]${marks})?(${(forms[t] ?? [t]).map(loose).join("|")})(?![\\u0621-\\u064A])`, "u"),
}));

/** Where each glossary term first appears in a section's paragraphs: block → [{part, term}].
 *  Only the first use is marked, so the text stays calm. `part` is the index from splitVerses. */
export function findTerms(blocks: TextBlock[]) {
  const out = new Map<number, { part: number; term: string }[]>();
  for (const { term, re } of termRes) {
    found: for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].type !== "p" || notHere[term]?.includes(blocks[i].page)) continue;
      const parts = splitVerses(blocks[i].text);
      for (let k = 0; k < parts.length; k++) {
        if (parts[k].verse || !re.test(parts[k].text)) continue;
        out.set(i, [...(out.get(i) ?? []), { part: k, term }]);
        break found;
      }
    }
  }
  return out;
}

/** The span [start, end) of a term's word in a text part. */
export function termSpan(text: string, term: string): [number, number] | null {
  const re = termRes.find((x) => x.term === term)?.re;
  const m = re && re.exec(text);
  if (!m) return null;
  const start = m.index + m[0].length - m[1].length;
  return [start, start + m[1].length];
}
