import { Link, useParams } from "react-router-dom";
import { m } from "motion/react";
import { Check, Compass, Flag } from "lucide-react";
import { Quiz } from "../components/Quiz";
import { useReader } from "../hooks/useReader";
import { EventCard } from "../components/EventCard";
import { Tabsit } from "../components/Tabsit";
import { SiraMap } from "../features/map/SiraMap";
import { book, eraById, eventsOfEra, toArabicDigits, toneVar } from "../data/library";
import type { PlaceId } from "../data/types";
import NotFound from "./NotFound";

import { NOT_FOUND_TITLE, usePageTitle } from "../hooks/usePageTitle";
/** One part of the journey. It opens with what the part covers and the reader's progress,
 *  and closes with a review: the lesson of each station, its order in time, and one question per station. */
export default function EraPage() {
  const { id } = useParams();
  const r = useReader();
  const era = eraById(id);
  usePageTitle(era ? era.title : NOT_FOUND_TITLE);
  if (!era) return <NotFound />;
  const evs = eventsOfEra(era.id);
  const start = book.events.findIndex((e) => e.era === era.id);
  const placeIds = [...new Set(evs.map((e) => e.place).filter(Boolean))] as PlaceId[];
  const i = book.eras.indexOf(era);
  const nextEra = book.eras[i + 1];
  const tone = toneVar(era.tone);
  const readN = evs.filter((e) => r.isRead(e.slug)).length;
  const resume = evs.find((e) => !r.isRead(e.slug)) ?? evs[0];
  const review = evs.filter((e) => e.quiz.length > 0);

  return (
    <>
      <header className="pattern relative border-b border-line bg-paper">
        <div className="gutter mx-auto max-w-6xl py-14">
          <m.span initial={{ width: 0 }} animate={{ width: 64 }} className="mb-4 block h-1.5 rounded-full"
            style={{ background: toneVar(era.tone) }} />
          <p className="text-sm text-muted">القسم {"الأول الثاني الثالث الرابع الخامس".split(" ")[i]} {era.span && `· ${era.span}`}</p>
          <h1 className="font-display text-4xl sm:text-5xl">{era.title}</h1>
          <p className="mt-4 max-w-2xl font-body text-xl leading-10 text-muted">{era.intro} <Tabsit /></p>
        </div>
      </header>

      {/* Opening: what this part covers, and where the reader stands */}
      <section className="gutter mx-auto mt-10 max-w-6xl" aria-labelledby="learn-h">
        <div className="card grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_260px]">
          <div>
            <h2 id="learn-h" className="mb-4 flex items-center gap-2 font-display text-2xl">
              <Compass className="text-gold" size={22} /> ماذا ستعرف في هذا القسم؟ <Tabsit />
            </h2>
            <ul className="grid gap-x-8 gap-y-1.5 sm:gap-y-3 md:grid-cols-2">
              {evs.map((e) => (
                <li key={e.slug} className="flex items-start gap-3">
                  <span className="mt-2 h-2 w-2 shrink-0 rotate-45" style={{ background: tone }} />
                  <span className="leading-8"><b className="block font-semibold">{e.title}</b><span className="hidden text-muted sm:inline">{e.gist}</span></span>
                </li>
              ))}
            </ul>
          </div>
          <div className="order-first flex flex-col justify-center gap-3 rounded-2xl bg-bg p-5 text-center lg:order-none">
            <p className="text-sm text-muted">تقدّمك في القسم</p>
            <p className="font-display text-3xl"><span className="num">{toArabicDigits(readN)}</span> <span className="text-lg text-muted">من</span> <span className="num">{toArabicDigits(evs.length)}</span></p>
            <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="المحطات المقروءة"
              aria-valuemin={0} aria-valuemax={evs.length} aria-valuenow={readN}>
              <div className="h-full rounded-full" style={{ width: `${(readN / Math.max(evs.length, 1)) * 100}%`, background: tone }} />
            </div>
            {resume && (
              <Link to={`/e/${resume.slug}`} className="btn btn-primary mt-1 justify-center">
                {readN === 0 ? "ابدأ من أول محطة" : readN === evs.length ? "راجع من البداية" : `تابع: ${resume.title}`}
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="gutter mx-auto mt-10 grid max-w-6xl gap-8 lg:grid-cols-[1fr_320px]">
        <div className="grid content-start gap-4 sm:grid-cols-2">
          {evs.map((e, k) => <EventCard key={e.slug} e={e} n={start + k + 1} />)}
        </div>
        {placeIds.length > 0 && (
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="card overflow-hidden p-2">
              <SiraMap highlight={placeIds} compact className="w-full" />
            </div>
            <p className="mt-2 text-center text-xs text-muted">الأماكن التي تدور فيها أحداث هذا القسم</p>
          </aside>
        )}
      </div>

      {/* Closing review of the part */}
      <section className="gutter mx-auto mt-16 max-w-4xl" aria-labelledby="review-h">
        <h2 id="review-h" className="flex items-center gap-2 font-display text-3xl">
          <Flag className="text-gold" size={24} /> مراجعة القسم
        </h2>
        <p className="mt-1 text-muted">خلاصة ما مرّ في «{era.title}» قبل أن تنتقل إلى ما بعده.</p>

        <h3 className="mb-3 mt-8 flex items-center gap-2 font-display text-xl">خلاصة القسم <Tabsit /></h3>
        <ul className="card divide-y divide-line">
          {evs.map((e) => (
            <li key={e.slug} className="px-5 py-3.5 leading-8">
              <Link to={`/e/${e.slug}`} className="font-semibold hover:text-emerald" style={{ color: tone }}>{e.title}</Link>
              <span className="mx-2 text-muted">·</span>{e.lesson}
            </li>
          ))}
        </ul>

        <h3 className="mb-4 mt-10 font-display text-xl">خط زمن القسم</h3>
        <ol className="relative border-r-2 border-line pr-7">
          {evs.map((e, k) => {
            const done = r.isRead(e.slug);
            return (
              <li key={e.slug} className="relative mb-5 last:mb-0">
                <span className="absolute -right-[37px] top-1 grid h-5 w-5 place-items-center rounded-full border-[3px]"
                  style={{ borderColor: tone, background: done ? "var(--gold)" : "var(--paper)" }} aria-hidden>
                  {done && <Check size={10} strokeWidth={4} className="text-paper" />}
                </span>
                <Link to={`/e/${e.slug}`} className="group flex flex-wrap items-baseline gap-x-3">
                  <span className="num text-xs text-muted">{toArabicDigits(start + k + 1)}</span>
                  <span className="font-semibold group-hover:text-emerald">{e.title}</span>
                  <span className="text-sm text-muted">{e.when}</span>
                  {done && <span className="sr-only">(قرأتها)</span>}
                </Link>
              </li>
            );
          })}
        </ol>

        {review.length > 0 && (
          <div className="mt-10">
            <Quiz slug={era.id} title="أسئلة من محطات القسم"
              questions={review.map((e) => e.quiz[0])} keys={review.map((e) => `${e.slug}:0`)} />
            <p className="mt-2 text-sm text-muted">سؤال من كل محطة. إجابتك هنا هي نفسها في صفحة المحطة.</p>
          </div>
        )}
      </section>

      {nextEra && (
        <div className="gutter mx-auto mt-14 max-w-6xl text-center">
          <Link to={`/era/${nextEra.id}`} className="btn btn-ghost">القسم التالي: {nextEra.title} ←</Link>
        </div>
      )}
    </>
  );
}
