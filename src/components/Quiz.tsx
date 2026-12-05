import { useId } from "react";
import { m, AnimatePresence } from "motion/react";
import { CheckCircle2, XCircle, HelpCircle } from "lucide-react";
import type { QuizQuestion } from "../data/types";
import { toArabicDigits } from "../data/library";
import { useReader } from "../hooks/useReader";
import { Tabsit } from "./Tabsit";

/** Questions with saved answers. `keys` lets a page mix questions from several stations
 *  (the era review) while sharing the answers given on each station's page. */
export function Quiz({ slug, questions, keys, title = "اختبر فهمك" }:
  { slug: string; questions: QuizQuestion[]; keys?: string[]; title?: string }) {
  const r = useReader();
  const hid = useId();
  const keyOf = (i: number) => keys?.[i] ?? `${slug}:${i}`;
  const done = questions.filter((_, i) => r.answers[keyOf(i)] != null).length;
  const right = questions.filter((q, i) => r.answers[keyOf(i)] === q.answer).length;

  return (
    <section aria-labelledby={hid}>
      <div className="mb-4 flex items-center gap-3">
        <HelpCircle className="text-gold" />
        <h2 id={hid} className="font-display text-2xl">{title}</h2>
        <Tabsit />
        {done === questions.length && (
          <span className="chip ms-auto num">{toArabicDigits(right)} من {toArabicDigits(questions.length)}</span>
        )}
      </div>
      <div className="grid gap-4">
        {questions.map((q, i) => {
          const key = keyOf(i);
          const picked = r.answers[key];
          const answered = picked != null;
          return (
            <div key={key} className="card p-5">
              <p className="mb-3 font-body text-lg font-semibold">{q.q}</p>
              <div className="grid gap-2">
                {q.options.map((o, j) => {
                  const isRight = j === q.answer;
                  const state = !answered ? "" : isRight ? "border-good bg-good/10" : j === picked ? "border-bad bg-bad/10" : "opacity-60";
                  return (
                    <button key={j} type="button" disabled={answered} onClick={() => r.answer(key, j)}
                      className={`flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-start transition-colors enabled:hover:border-gold ${state}`}>
                      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-bg text-sm">{"أبجدهوز"[j]}</span>
                      <span className="flex-1">{o}</span>
                      {answered && isRight && <CheckCircle2 className="text-good" size={20} />}
                      {answered && j === picked && !isRight && <XCircle className="text-bad" size={20} />}
                    </button>
                  );
                })}
              </div>
              <AnimatePresence>
                {answered && (
                  <m.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                    className={`mt-3 text-sm leading-7 ${picked === q.answer ? "text-good" : "text-bad"}`}>
                    {picked === q.answer ? "أحسنت! " : `الصواب: ${q.options[q.answer]}. `}
                    <span className="text-muted">{q.explain}</span>
                  </m.p>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
