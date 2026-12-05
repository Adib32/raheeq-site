import { Link } from "react-router-dom";
import { EventCard } from "../components/EventCard";
import { book, eventBySlug, toArabicDigits } from "../data/library";
import { useReader } from "../hooks/useReader";

import { usePageTitle } from "../hooks/usePageTitle";
export default function SavedPage() {
  usePageTitle("محفوظاتي");
  const r = useReader();
  const saved = r.saved.map((s) => eventBySlug(s)).filter((e) => e != null);
  const noted = Object.keys(r.notes).map((s) => eventBySlug(s)).filter((e) => e != null);
  const readCount = Object.keys(r.read).length;
  const quizRight = book.events.reduce(
    (n, e) => n + e.quiz.filter((q, i) => r.answers[`${e.slug}:${i}`] === q.answer).length, 0);
  const quizTotal = book.events.reduce((n, e) => n + e.quiz.length, 0);

  return (
    <div className="gutter mx-auto max-w-5xl py-10">
      <h1 className="font-display text-4xl">محفوظاتي</h1>
      <p className="mt-2 text-sm text-muted">كل ما هنا محفوظ في متصفحك على هذا الجهاز فقط.</p>

      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
        <Stat n={readCount} of={book.events.length} label="محطة قرأتها" />
        <Stat n={quizRight} of={quizTotal} label="إجابة صحيحة" />
        <Stat n={saved.length} label="محطة محفوظة" />
      </div>

      <Link to="/practice" className="card mt-4 flex items-center justify-between gap-3 p-4 hover:border-gold">
        <span><b className="font-display">المراجعة</b> <span className="text-sm text-muted">أسئلة المحطات التي قرأتها، تعود على فترات حتى تثبت.</span></span>
        <span className="text-emerald">افتحها</span>
      </Link>

      <h2 className="mt-10 font-display text-2xl">المحطات المحفوظة</h2>
      {saved.length ? (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{saved.map((e) => <EventCard key={e.slug} e={e} />)}</div>
      ) : (
        <p className="mt-3 text-muted">لم تحفظ شيئاً بعد. اضغط «احفظها» في أسفل أي محطة.</p>
      )}

      <h2 className="mt-10 font-display text-2xl">ملاحظاتي</h2>
      {noted.length ? (
        <div className="mt-4 grid gap-3">
          {noted.map((e) => (
            <Link key={e.slug} to={`/e/${e.slug}`} className="card block p-5 hover:border-gold">
              <span className="font-display text-lg">{e.title}</span>
              <p className="mt-1 whitespace-pre-line font-body leading-8 text-muted">{r.notes[e.slug]}</p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-3 text-muted">لا ملاحظات بعد.</p>
      )}

      {readCount > 0 && (
        <button type="button" className="btn btn-ghost mt-12 text-sm"
          onClick={() => { if (confirm("مسح علامات القراءة وإجابات الأسئلة؟ (الملاحظات والمحفوظات تبقى)")) r.reset(); }}>
          مسح تقدّمي
        </button>
      )}
    </div>
  );
}

function Stat({ n, of, label }: { n: number; of?: number; label: string }) {
  return (
    <div className="card p-4">
      <div className="num font-display text-3xl text-emerald">
        {toArabicDigits(n)}{of != null && <span className="text-base text-muted"> / {toArabicDigits(of)}</span>}
      </div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
}
