import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Repeat, XCircle } from "lucide-react";
import { toArabicDigits } from "../data/library";
import { Tabsit } from "../components/Tabsit";
import { SESSION, questionsText, useSrs, type Item } from "../features/practice/srs";

import { usePageTitle } from "../hooks/usePageTitle";
const dateFmt = new Intl.DateTimeFormat("ar-EG", { weekday: "long", day: "numeric", month: "long" });

/** Spaced review of the questions of the stations already read: a short sitting a day,
 *  each question coming back later the better it is known. */
export default function PracticePage() {
  usePageTitle("المراجعة");
  const srs = useSrs();
  const [round, setRound] = useState(0);
  // The sitting is fixed when it starts, so grading a question does not reshuffle the rest.
  const session = useMemo<(Item & { order: number[] })[]>(
    () => srs.due.slice(0, SESSION).map((it) => ({ ...it, order: shuffle(it.q.options.map((_, j) => j)) })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [round, srs.pool.length],
  );
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);

  const item = session[at];
  const finished = session.length > 0 && at >= session.length;

  const pick = (j: number) => {
    if (picked != null || !item) return;
    setPicked(j);
    const ok = j === item.q.answer;
    if (ok) setRight((n) => n + 1);
    srs.grade(item.key, ok);
  };
  const nextQ = () => { setPicked(null); setAt((n) => n + 1); };
  const again = () => { setRound((n) => n + 1); setAt(0); setPicked(null); setRight(0); };

  return (
    <div className="gutter mx-auto max-w-2xl py-10">
      <h1 className="flex items-center gap-3 font-display text-4xl"><Repeat className="text-gold" /> المراجعة</h1>
      <p className="mt-2 text-sm leading-7 text-muted">
        أسئلة المحطات التي قرأتها، تعود إليك على فترات: السؤال الذي تعرفه يغيب أياماً أطول، والذي أخطأت فيه يعود غداً.
        جلسة اليوم <span className="num">{toArabicDigits(SESSION)}</span> أسئلة على الأكثر.
      </p>

      {srs.pool.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <span className="chip">{questionsText(srs.pool.length)} في مراجعتك</span>
          <span className="chip">ثبت منها <span className="num">{toArabicDigits(srs.learned)}</span></span>
          <span className="chip">المستحق اليوم <span className="num">{toArabicDigits(srs.due.length)}</span></span>
        </div>
      )}

      {srs.pool.length === 0 ? (
        <div className="card mt-8 p-6 text-center">
          <p className="text-muted">لا أسئلة بعد. اقرأ محطة أو أجب عن أسئلتها في آخرها، فتدخل أسئلتها هنا.</p>
          <Link to="/e/arab-land" className="btn btn-primary mt-4">ابدأ من أول محطة</Link>
        </div>
      ) : session.length === 0 || finished ? (
        <div className="card mt-8 p-6 text-center">
          {finished && (
            <p className="font-display text-2xl">
              أجبت <span className="num">{toArabicDigits(right)}</span> من <span className="num">{toArabicDigits(session.length)}</span> إجابة صحيحة
            </p>
          )}
          <p className="mt-2 text-muted">
            {srs.due.length > 0
              ? <>بقي {questionsText(srs.due.length)} مستحق اليوم.</>
              : srs.next ? <>لا شيء مستحق الآن. المراجعة التالية يوم {dateFmt.format(new Date(srs.next + "T00:00"))}.</> : "لا شيء مستحق الآن."}
          </p>
          {srs.due.length > 0 && <button type="button" className="btn btn-primary mt-4" onClick={again}>جلسة أخرى</button>}
        </div>
      ) : (
        <section className="mt-8" aria-live="polite">
          <div className="mb-2 flex items-center gap-2 text-sm text-muted">
            <span className="num">{toArabicDigits(at + 1)} / {toArabicDigits(session.length)}</span>
            <span>·</span>
            <Link to={`/e/${item.slug}`} className="truncate hover:text-emerald">{item.title}</Link>
            <span className="ms-auto"><Tabsit /></span>
          </div>
          <div className="h-1 overflow-hidden rounded-full bg-line">
            <div className="h-full bg-gold transition-[width]" style={{ width: `${(at / session.length) * 100}%` }} />
          </div>
          <div className="card mt-4 p-5">
            <p className="mb-4 font-body text-xl font-semibold leading-9">{item.q.q}</p>
            <div className="grid gap-2">
              {item.order.map((j, pos) => {
                const isRight = j === item.q.answer;
                const state = picked == null ? "" : isRight ? "border-good bg-good/10" : j === picked ? "border-bad bg-bad/10" : "opacity-60";
                return (
                  <button key={j} type="button" disabled={picked != null} onClick={() => pick(j)}
                    className={`flex items-center gap-3 rounded-xl border border-line px-4 py-3 text-start transition-colors enabled:hover:border-gold ${state}`}>
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-bg text-sm">{"أبجد"[pos]}</span>
                    <span className="flex-1">{item.q.options[j]}</span>
                    {picked != null && isRight && <CheckCircle2 className="text-good" size={20} />}
                    {picked != null && j === picked && !isRight && <XCircle className="text-bad" size={20} />}
                  </button>
                );
              })}
            </div>
            {picked != null && (
              <>
                <p className={`mt-3 text-sm leading-7 ${picked === item.q.answer ? "text-good" : "text-bad"}`}>
                  {picked === item.q.answer ? "أحسنت! يعود إليك بعد مدة أطول. " : `الصواب: ${item.q.options[item.q.answer]}. يعود إليك غداً. `}
                  <span className="text-muted">{item.q.explain}</span>
                </p>
                <button type="button" className="btn btn-primary mt-4" onClick={nextQ} autoFocus>
                  {at + 1 < session.length ? "السؤال التالي" : "أنهِ الجلسة"}
                </button>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
