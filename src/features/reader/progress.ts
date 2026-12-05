import { book, countWord } from "../../data/library";
import { useStored } from "../../hooks/useStored";

/** Real reading progress, in printed pages. A page counts once its paragraphs have stayed on screen
 *  for a moment (see BookText), so jumping past text or flinging through it does not count. */

/** Every page that has book text: the union of the stations' and the other parts' page ranges. */
export const bookPages: number[] = (() => {
  const s = new Set<number>();
  for (const x of [...book.events, ...book.parts]) for (let p = x.pages[0]; p <= x.pages[1]; p++) s.add(p);
  return [...s].sort((a, b) => a - b);
})();

/** Measured on the extracted text: about 286 words per page; a calm reading pace of about 150 words a minute. */
const WORDS_PER_PAGE = 286;
const WORDS_PER_MINUTE = 150;
export const minutesForPages = (n: number) => Math.round((n * WORDS_PER_PAGE) / WORDS_PER_MINUTE);

/** Spoken length: «نحو ٤٠ دقيقة» or «نحو ١٣ ساعة» (whole hours above two hours). */
export const durationText = (min: number) => {
  const n = min < 120 ? Math.max(1, min) : Math.round(min / 60);
  return { n, unit: min < 120 ? countWord(n, "دقيقة", "دقائق") : countWord(n, "ساعة", "ساعات") };
};

/** Local calendar day, e.g. «2026-11-29». */
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function useSeenPages() {
  const [seen, setSeen] = useStored<number[]>("rh-pages", []);
  /** New pages read on each day, for the daily goal. */
  const [days, setDays] = useStored<Record<string, number>>("rh-days", {});
  const add = (pages: number[]) => {
    // The reader calls this from a timer that may hold an old `seen`, so check against what is stored now.
    let now = seen;
    try { now = JSON.parse(localStorage.getItem("rh-pages") ?? "null") ?? seen; } catch { /* storage blocked */ }
    const fresh = pages.filter((p) => !now.includes(p) && !seen.includes(p));
    if (!fresh.length) return;
    setSeen((prev) => [...new Set([...prev, ...fresh])].sort((a, b) => a - b));
    const k = dayKey();
    setDays((d) => ({ ...d, [k]: (d[k] ?? 0) + fresh.length }));
  };
  return { seen, add, days };
}

/** Pages a day the reader aims for; null = no goal. */
export const useGoal = () => useStored<number | null>("rh-goal", null);
