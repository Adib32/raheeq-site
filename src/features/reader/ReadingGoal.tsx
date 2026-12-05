import { Flame, Target, X } from "lucide-react";
import { countWord, toArabicDigits } from "../../data/library";
import { bookPages, dayKey, minutesForPages, useGoal, useSeenPages } from "./progress";

const CHOICES = [5, 10, 20];
const dateFmt = new Intl.DateTimeFormat("ar-EG", { day: "numeric", month: "long", year: "numeric" });
const dayFmt = new Intl.DateTimeFormat("ar-EG", { weekday: "short" });

/** «٥ صفحات» but «٢٠ صفحة», as Arabic counts nouns. */
const pagesWord = (n: number) => countWord(n, "صفحة", "صفحات");

const addDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };

/** When the book is finished at `perDay` pages a day, counting what is still left for today. */
function finishDate(left: number, perDay: number, today: number) {
  if (left <= 0) return null;
  const todayLeft = Math.max(0, perDay - today);
  if (left <= todayLeft) return addDays(0);
  return addDays(Math.ceil((left - todayLeft) / perDay));
}

/** Days in a row, ending today or yesterday, on which some pages were read. */
function streak(days: Record<string, number>) {
  let n = 0;
  let d = new Date();
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
  while (days[dayKey(d)]) { n++; d = new Date(d); d.setDate(d.getDate() - 1); }
  return n;
}

/** A daily reading goal in printed pages, with today's progress, the days in a row and the date the
 *  book would be finished at this pace. Pages count only when really read (see BookText). */
export function ReadingGoal() {
  const [goal, setGoal] = useGoal();
  const { seen, days } = useSeenPages();
  const read = seen.filter((p) => bookPages.includes(p)).length;
  const left = bookPages.length - read;
  const today = days[dayKey()] ?? 0;
  const run = streak(days);

  if (!goal) {
    return (
      <div className="card p-5 sm:p-6">
        <h3 className="flex items-center gap-2 font-display text-xl"><Target className="text-gold" size={22} /> هدف يومي للقراءة</h3>
        <p className="mt-1 text-sm leading-7 text-muted">
          اختر عدد الصفحات التي تقرؤها كل يوم، وسنحسب لك متى تُنهي الكتاب.
          {read > 0 && <> بقي <span className="num">{toArabicDigits(left)}</span> {pagesWord(left)}.</>}
        </p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {CHOICES.map((n) => {
            const end = finishDate(left, n, 0);
            return (
              <button key={n} type="button" onClick={() => setGoal(n)}
                className="rounded-xl border border-line p-3 text-start transition-colors hover:border-gold hover:bg-gold-soft/40">
                <span className="block font-display text-lg"><span className="num">{toArabicDigits(n)}</span> {pagesWord(n)} يومياً</span>
                <span className="block text-xs text-muted">نحو <span className="num">{toArabicDigits(minutesForPages(n))}</span> {countWord(minutesForPages(n), "دقيقة", "دقائق")} في اليوم</span>
                {end && <span className="mt-1 block text-xs text-gold-ink">تُنهي الكتاب في {dateFmt.format(end)}</span>}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const end = finishDate(left, goal, today);
  const pct = Math.min(1, today / goal);
  const week = Array.from({ length: 7 }, (_, k) => { const d = addDays(k - 6); return { d, n: days[dayKey(d)] ?? 0 }; });
  const max = Math.max(goal, ...week.map((w) => w.n));

  return (
    <div className="card grid gap-5 p-5 sm:grid-cols-[auto_1fr] sm:p-6">
      {/* today's ring */}
      <div className="relative mx-auto h-28 w-28" role="progressbar" aria-label="صفحات اليوم من الهدف" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={today}>
        <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90" aria-hidden>
          <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--line)" strokeWidth="3" />
          {pct > 0 && <circle cx="18" cy="18" r="15.5" fill="none" stroke={pct >= 1 ? "var(--good)" : "var(--gold)"} strokeWidth="3" strokeLinecap="round"
            strokeDasharray={`${pct * 97.4} 97.4`} />}
        </svg>
        <div className="absolute inset-0 grid place-content-center text-center">
          <span className="num font-display text-2xl">{toArabicDigits(today)}<span className="text-base text-muted">/{toArabicDigits(goal)}</span></span>
          <span className="text-[11px] text-muted">صفحة اليوم</span>
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-display text-xl">{pct >= 1 ? "أتممت هدف اليوم" : "هدف اليوم"}</h3>
          {run > 1 && (
            <span className="chip text-xs"><Flame size={13} className="text-gold" /> <span className="num">{toArabicDigits(run)}</span> {countWord(run, "يوم متتالٍ", "أيام متتالية", "يوماً متتالياً")}</span>
          )}
          <button type="button" onClick={() => setGoal(null)} className="ms-auto inline-flex items-center gap-1 text-xs text-muted hover:text-ink">
            <X size={13} /> ألغِ الهدف
          </button>
        </div>
        <p className="mt-1 text-sm leading-7 text-muted">
          {left > 0 ? (
            <>بهذه الوتيرة (<span className="num">{toArabicDigits(goal)}</span> {pagesWord(goal)} يومياً) تُنهي الكتاب في <b className="text-ink">{end && dateFmt.format(end)}</b>.
              بقي <span className="num">{toArabicDigits(left)}</span> {pagesWord(left)}.</>
          ) : "قرأت الكتاب كله. بارك الله فيك."}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-muted">غيّر الهدف:</span>
          {CHOICES.map((n) => (
            <button key={n} type="button" onClick={() => setGoal(n)} aria-pressed={goal === n}
              className={`num rounded-full border px-2.5 py-0.5 ${goal === n ? "border-emerald bg-emerald-soft text-emerald" : "border-line hover:border-gold"}`}>
              {toArabicDigits(n)}
            </button>
          ))}
        </div>
        {/* the last seven days */}
        <div className="mt-4 flex items-end gap-2" aria-label="الصفحات في آخر سبعة أيام">
          {week.map(({ d, n }) => (
            <div key={dayKey(d)} className="flex flex-1 flex-col items-center gap-1" title={`${dayFmt.format(d)}: ${toArabicDigits(n)} ${pagesWord(n)}`}>
              <div className="flex h-12 w-full max-w-7 items-end overflow-hidden rounded bg-line/60">
                <div className={`w-full rounded ${n >= goal ? "bg-good" : "bg-gold"}`} style={{ height: `${(n / max) * 100}%` }} />
              </div>
              <span className="text-[10px] text-muted">{dayFmt.format(d)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
