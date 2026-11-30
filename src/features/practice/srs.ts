import { book } from "../../data/library";
import type { QuizQuestion } from "../../data/types";
import { useReader } from "../../hooks/useReader";
import { useStored } from "../../hooks/useStored";
import { dayKey } from "../reader/progress";
import { toArabicDigits } from "../../data/library";

/** Spaced review (Leitner boxes): a question answered right waits longer before it comes back
 *  (1, 3, 7, 16, then 35 days); one answered wrong comes back tomorrow. */
const INTERVALS = [1, 3, 7, 16, 35];
/** Questions in one sitting, so a review stays short. */
export const SESSION = 10;

export interface Card { box: number; due: string }
export interface Item { key: string; slug: string; title: string; q: QuizQuestion }

/** «سؤال واحد»، «سؤالان»، «٥ أسئلة»، «١٢ سؤالاً»، as Arabic counts nouns. */
export const questionsText = (n: number) =>
  n === 1 ? "سؤال واحد" : n === 2 ? "سؤالان" : `${toArabicDigits(n)} ${n <= 10 ? "أسئلة" : "سؤالاً"}`;

const inDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return dayKey(d); };

export function useSrs() {
  const r = useReader();
  const [cards, setCards] = useStored<Record<string, Card>>("rh-srs", {});
  const today = dayKey();

  // The pool: every question of a station the reader finished or practised on its page.
  const started = new Set([...Object.keys(r.read), ...Object.keys(r.answers).map((k) => k.split(":")[0])]);
  const pool: Item[] = book.events
    .filter((e) => started.has(e.slug))
    .flatMap((e) => e.quiz.map((q, i) => ({ key: `${e.slug}:${i}`, slug: e.slug, title: e.title, q })));

  // Due: never reviewed here, or its day has come. Ones answered wrong on the station page come first.
  const due = pool
    .filter((it) => !cards[it.key] || cards[it.key].due <= today)
    .sort((a, b) => {
      const wa = r.answers[a.key] != null && r.answers[a.key] !== a.q.answer ? 0 : 1;
      const wb = r.answers[b.key] != null && r.answers[b.key] !== b.q.answer ? 0 : 1;
      return wa - wb || (cards[a.key]?.due ?? "").localeCompare(cards[b.key]?.due ?? "");
    });

  const grade = (key: string, right: boolean) =>
    setCards((c) => {
      const box = right ? Math.min(INTERVALS.length, (c[key]?.box ?? 0) + 1) : 1;
      return { ...c, [key]: { box, due: inDays(right ? INTERVALS[box - 1] : 1) } };
    });

  /** The next day something is due, once today's are done. */
  const next = Object.entries(cards).filter(([k]) => pool.some((p) => p.key === k)).map(([, c]) => c.due).filter((d) => d > today).sort()[0];
  const learned = pool.filter((it) => (cards[it.key]?.box ?? 0) >= 3).length;

  return { pool, due, grade, next, learned, cards };
}
