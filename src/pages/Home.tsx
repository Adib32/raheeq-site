import { Link } from "react-router-dom";
import { m } from "motion/react";
import { ArrowLeft, Check, Compass, Map as MapIcon, Repeat, Route, Sparkles } from "lucide-react";
import { MeccaNight } from "../components/MeccaNight";
import { LifeTimeline } from "../components/LifeTimeline";
import { EventCard } from "../components/EventCard";
import { book, countWord, eventBySlug, eventsOfEra, sectionHref, toArabicDigits, toneVar } from "../data/library";
import { useReader } from "../hooks/useReader";
import { useStored } from "../hooks/useStored";
import { hasBookText } from "../features/reader/textStore";
import { ReadingGoal } from "../features/reader/ReadingGoal";
import { questionsText, useSrs } from "../features/practice/srs";
import { bookPages, durationText, minutesForPages, useSeenPages } from "../features/reader/progress";

import { usePageTitle } from "../hooks/usePageTitle";
export default function Home() {
  const r = useReader();
  usePageTitle();
  const last = eventBySlug(r.last ?? undefined);
  const [pos] = useStored<Record<string, number>>("rh-pos", {});
  const lastPos = last ? pos[last.slug] ?? 0 : 0;
  const readCount = Object.keys(r.read).length;
  const total = book.events.length;
  const featured = book.events.filter((e) => e.featured);
  // Page progress needs the book text (BOOK_TEXT builds); the public build keeps the station count.
  const { seen } = useSeenPages();
  const withText = hasBookText();
  const seenN = seen.filter((p) => bookPages.includes(p)).length;
  const left = durationText(minutesForPages(bookPages.length - seenN));
  const fullTime = durationText(minutesForPages(bookPages.length));
  const author = book.parts.find((p) => p.slug === "author-word");
  const srs = useSrs();

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-night text-[#f6efdc]">
        <MeccaNight className="absolute inset-0 -z-10 h-full w-full" />
        <div className="gutter mx-auto flex min-h-[82vh] max-w-6xl flex-col items-center justify-center pb-32 pt-16 text-center">
          <m.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            className="mb-4 rounded-full border border-[#f3d68e]/30 bg-black/20 px-4 py-1 text-sm text-[#f3d68e]">
            سيرة النبي ﷺ كما يرويها كتاب «{book.meta.title}»
          </m.p>
          <m.h1 initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9 }}
            className="font-display text-[clamp(3rem,10vw,6.5rem)] leading-tight text-[#f3d68e] drop-shadow">
            {book.meta.title}
          </m.h1>
          <m.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.9 }}
            className="mt-3 max-w-2xl font-body text-lg leading-9 text-[#e9e1cb] sm:text-xl">
            رحلة في ثلاث وستين سنة غيّرت العالم: من صحراء مكة إلى المدينة، بقصص وخرائط ومشاهد تفاعلية.
          </m.p>
          <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}
            className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/e/arab-land" className="btn btn-gold">
              ابدأ الرحلة <ArrowLeft size={18} />
            </Link>
            {last && (
              <Link to={`/e/${last.slug}${lastPos > 2 ? `#t-${last.slug}-${lastPos}` : ""}`} className="btn border border-[#f3d68e]/40 bg-black/25 text-[#f6efdc] hover:bg-black/40">
                تابع: {last.title}
              </Link>
            )}
          </m.div>
          {withText && seenN > 0 ? (
            <div className="mt-6 w-full max-w-sm text-sm text-[#cfc6ad]" title={`أكملت ${toArabicDigits(readCount)} من ${toArabicDigits(total)} محطة`}>
              <p>
                قرأت <span className="num">{toArabicDigits(seenN)}</span> من <span className="num">{toArabicDigits(bookPages.length)}</span> صفحة
                {seenN < bookPages.length && <> · بقي نحو <span className="num">{toArabicDigits(left.n)}</span> {left.unit}</>}
              </p>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-label="الصفحات المقروءة من الكتاب"
                aria-valuemin={0} aria-valuemax={bookPages.length} aria-valuenow={seenN}>
                <div className="h-full rounded-full bg-[#f3d68e]" style={{ width: `${Math.max(1, (seenN / bookPages.length) * 100)}%` }} />
              </div>
            </div>
          ) : readCount > 0 && (
            <p className="mt-6 text-sm text-[#cfc6ad]">
              قرأت <span className="num">{toArabicDigits(readCount)}</span> من <span className="num">{toArabicDigits(total)}</span> محطة
            </p>
          )}
        </div>
      </section>

      {/* Daily goal: only where the book text is, since pages are measured on it */}
      {withText && (
        <section className="gutter mx-auto mt-12 max-w-4xl" aria-label="هدف القراءة اليومي">
          <ReadingGoal />
        </section>
      )}

      {/* Spaced review: only once there are questions due */}
      {srs.due.length > 0 && (
        <section className={`gutter mx-auto max-w-4xl ${withText ? "mt-4" : "mt-12"}`}>
          <Link to="/practice" className="card flex items-center gap-3 p-4 hover:border-gold">
            <Repeat className="shrink-0 text-gold" />
            <span className="flex-1">
              <b className="font-display">مراجعة اليوم</b>
              <span className="block text-sm text-muted">
                {questionsText(Math.min(srs.due.length, 10))} من المحطات التي قرأتها، حتى تثبت في ذاكرتك.
              </span>
            </span>
            <ArrowLeft size={18} className="text-gold" />
          </Link>
        </section>
      )}

      {/* The road: the whole journey in the book's order, as a vertical list */}
      <section className="gutter mx-auto mt-16 max-w-4xl">
        <SectionTitle icon={<Route />} title={`الطريق: ${toArabicDigits(total)} محطة في ${toArabicDigits(book.eras.length)} أقسام`}
          sub={withText
            ? `نحو ${toArabicDigits(fullTime.n)} ${fullTime.unit} من نص الكتاب، بترتيبه. ابدأ من أول الطريق أو من أي قسم.`
            : "بترتيب الكتاب. ابدأ من أول الطريق أو من أي قسم."} />
        <ol className="relative">
          <span className="absolute bottom-6 right-[19px] top-6 w-0.5 bg-line" aria-hidden />
          {author && (
            <li className="relative mb-6 pr-14">
              <span className="absolute right-[7px] top-2 grid h-[26px] w-[26px] place-items-center rounded-full border-2 border-dashed border-line bg-paper text-muted" aria-hidden />
              <Link to={sectionHref(author.slug)} className="group block rounded-2xl border border-dashed border-line p-4 hover:border-gold">
                <span className="text-xs text-muted">تمهيد اختياري · الصفحات <span className="num">{toArabicDigits(author.pages[0])}–{toArabicDigits(author.pages[1])}</span></span>
                <span className="block font-display text-lg group-hover:text-emerald">{author.title}</span>
                <span className="block text-sm leading-7 text-muted">{author.about}</span>
              </Link>
            </li>
          )}
          {book.eras.map((era, k) => {
            const evs = eventsOfEra(era.id);
            const done = evs.filter((x) => r.isRead(x.slug)).length;
            const tone = toneVar(era.tone);
            const t = durationText(minutesForPages(evs.reduce((n, e) => n + e.pages[1] - e.pages[0] + 1, 0)));
            return (
              <li key={era.id} className="relative mb-6 pr-14 last:mb-0">
                <span className="num absolute right-0 top-1 grid h-10 w-10 place-items-center rounded-full border-4 border-paper font-display text-paper"
                  style={{ background: tone }} aria-hidden>{toArabicDigits(k + 1)}</span>
                <div className="card p-5">
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <Link to={`/era/${era.id}`} className="font-display text-xl hover:text-emerald">{era.title}</Link>
                    <span className="text-sm text-muted">
                      {era.span && <>{era.span} · </>}<span className="num">{toArabicDigits(evs.length)}</span> {countWord(evs.length, "محطة", "محطات")}
                      {withText && <> · نحو <span className="num">{toArabicDigits(t.n)}</span> {t.unit}</>}
                    </span>
                    {done > 0 && (
                      <span className="num ms-auto text-xs" style={{ color: tone }}>{toArabicDigits(done)} / {toArabicDigits(evs.length)}</span>
                    )}
                  </div>
                  <p className="mt-1 text-sm leading-7 text-muted">{era.intro}</p>
                  <ul className="mt-3 flex flex-wrap gap-1.5" aria-label={`محطات ${era.title}`}>
                    {evs.map((e) => {
                      const read = r.isRead(e.slug);
                      return (
                        <li key={e.slug}>
                          <Link to={`/e/${e.slug}`}
                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-colors hover:border-gold ${read ? "border-transparent bg-emerald-soft text-emerald" : "border-line"}`}>
                            {read && <Check size={12} strokeWidth={3} aria-label="قرأتها" />}{e.title}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Life timeline */}
      <section className="gutter mx-auto mt-16 max-w-6xl">
        <SectionTitle icon={<Compass />} title="عمرٌ في سطر واحد" sub="كل نقطة حدث. اضغط عليها لتنتقل إليه." />
        <LifeTimeline />
      </section>

      {/* Map + about */}
      <section className="gutter mx-auto mt-20 grid max-w-6xl gap-6 md:grid-cols-2">
        <Link to="/map" className="card pattern group relative flex flex-col justify-end overflow-hidden p-8 min-h-64">
          <MapIcon className="mb-3 text-gold" size={32} />
          <h3 className="font-display text-2xl group-hover:text-emerald">خريطة السيرة</h3>
          <p className="mt-2 text-muted">مكة والمدينة وبدر وأحد وخيبر وتبوك… اضغط على أي مكان لترى ما حدث فيه.</p>
        </Link>
        <div className="card p-8">
          <h3 className="font-display text-2xl">عن الكتاب</h3>
          <p className="mt-3 font-body leading-9 text-muted">{book.meta.description}</p>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted">المؤلف</dt><dd>{book.meta.author}</dd>
            <dt className="text-muted">الطبعة</dt><dd>{book.meta.edition}</dd>
            <dt className="text-muted">الصفحات</dt><dd className="num">{toArabicDigits(book.meta.pageCount)}</dd>
          </dl>
        </div>
      </section>

      {/* Featured */}
      <section className="gutter mx-auto mt-20 max-w-6xl">
        <SectionTitle icon={<Sparkles />} title="محطات لا تُنسى" sub="لمحة سريعة خارج الترتيب، إن أردت أن تبدأ بأشهر المحطات." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((e) => <EventCard key={e.slug} e={e} />)}
        </div>
      </section>

    </>
  );
}

function SectionTitle({ icon, title, sub }: { icon: React.ReactNode; title: string; sub?: string }) {
  return (
    <div className="mb-6 flex items-end gap-3">
      <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-soft text-emerald">{icon}</span>
      <div>
        <h2 className="font-display text-2xl sm:text-3xl">{title}</h2>
        {sub && <p className="text-sm text-muted">{sub}</p>}
      </div>
    </div>
  );
}

export { SectionTitle };
