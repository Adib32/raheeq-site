import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { m } from "motion/react";
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, BookOpen, Check, Lightbulb, MapPin, NotebookPen } from "lucide-react";
import { book, countWord, eventBySlug, neighbours, toArabicDigits, toneVar } from "../data/library";
import { placeById } from "../data/books/raheeq";
import { useReader } from "../hooks/useReader";
import { VerseBlock } from "../components/VerseBlock";
import { Quiz } from "../components/Quiz";
import { Tabsit } from "../components/Tabsit";
import { SiraMap, routes } from "../features/map/SiraMap";
import { BookText } from "../features/reader/BookText";
import { hasTextFor } from "../features/reader/textStore";
import { BadrStory } from "../features/scenes/BadrStory";
import { scenes } from "../features/scenes/scenes";
import NotFound from "./NotFound";

import { NOT_FOUND_TITLE, usePageTitle } from "../hooks/usePageTitle";
/** One station of the journey. Order: a short preview written for the site (تبسيط),
 *  then the book's own text as the main reading, then reflection (verse, lesson), quiz and notes. */
export default function EventPage() {
  const { slug } = useParams();
  const e = eventBySlug(slug);
  const r = useReader();

  usePageTitle(e ? e.title : NOT_FOUND_TITLE);
  useEffect(() => {
    if (e) r.setLast(e.slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [e?.slug]);

  if (!e) return <NotFound />;
  const era = book.eras.find((x) => x.id === e.era)!;
  const { prev, next, index } = neighbours(e.slug);
  const place = e.place ? placeById[e.place] : undefined;
  const route = Object.hasOwn(routes, e.slug) ? (e.slug as keyof typeof routes) : undefined;
  const read = r.isRead(e.slug);
  const saved = r.isSaved(e.slug);
  const tone = toneVar(era.tone);
  const withText = hasTextFor(e.slug);

  return (
    <article>
      {/* Hero */}
      <header className="pattern relative overflow-hidden border-b border-line bg-paper">
        <div className="gutter mx-auto max-w-4xl py-12 sm:py-16">
          <nav className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted" aria-label="مسار التنقل">
            <Link to="/" className="hover:text-emerald">الرئيسية</Link><span>‹</span>
            <Link to={`/era/${era.id}`} className="hover:text-emerald" style={{ color: tone }}>{era.title}</Link>
          </nav>
          <m.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="font-display text-gold-ink">
            المحطة <span className="num">{toArabicDigits(index + 1)}</span> من <span className="num">{toArabicDigits(book.events.length)}</span>
          </m.p>
          <m.h1 key={e.slug} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
            className="mt-1 font-display text-[clamp(2.2rem,6vw,3.6rem)] leading-tight">
            {e.title}
          </m.h1>
          <div className="mt-5 flex flex-wrap gap-2">
            {e.when && <span className="chip">{e.when}</span>}
            {place && <span className="chip"><MapPin size={14} className="text-gold" /> {place.name}</span>}
            <span className="chip"><BookOpen size={14} className="text-gold" /> الصفحات <span className="num">{toArabicDigits(e.pages[0])}–{toArabicDigits(e.pages[1])}</span></span>
            {e.age != null && <span className="chip">عمره ﷺ نحو <span className="num">{toArabicDigits(Math.floor(e.age))}</span> {countWord(Math.floor(e.age), "سنة", "سنوات")}</span>}
          </div>
        </div>
      </header>

      <div className="gutter mx-auto max-w-4xl">
        {/* Preview: gist and facts */}
        <section className="my-10" aria-label="باختصار">
          <p className="mb-2 flex items-center gap-2 text-sm text-muted">باختصار <Tabsit /></p>
          <p className="border-r-4 pr-5 font-body text-[clamp(1.25rem,3vw,1.6rem)] leading-[2.1]" style={{ borderColor: tone }}>
            {e.gist}
          </p>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {e.facts.map((f, i) => (
              <div key={i} className="card flex items-start gap-3 p-4">
                <span className="mt-1.5 h-2 w-2 shrink-0 rotate-45 bg-gold" />
                <span className="leading-7">{f}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Story */}
        <section className="mt-14" aria-labelledby="story-h">
          <h2 id="story-h" className="mb-1 flex items-center gap-2 font-display text-2xl">القصة باختصار <Tabsit /></h2>
          <p className="mb-6 text-sm text-muted">
            {withText ? "خطوط عامة قبل أن تقرأ. التفصيل في نص الكتاب أدناه." : "خطوط عامة بأسلوب الموقع."}
          </p>
          <ol className="relative border-r-2 border-line pr-8">
            {e.story.map((s, i) => (
              <li key={i} className="relative mb-7">
                <span className="num absolute -right-[47px] top-0 grid h-8 w-8 place-items-center rounded-full border-2 border-paper font-display text-sm text-paper"
                  style={{ background: tone }}>{toArabicDigits(i + 1)}</span>
                <p className="prose-ar">{s}</p>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {e.slug === "badr" && (
        <div className="gutter mx-auto mt-10 max-w-6xl"><BadrStory /></div>
      )}
      {scenes[e.slug] && (
        <div className="gutter mx-auto mt-10 max-w-6xl">{scenes[e.slug]()}</div>
      )}

      <div className="gutter mx-auto max-w-4xl">
        {/* Map */}
        {place && !place.offMap && (
          <section className="mt-14 grid items-center gap-6 sm:grid-cols-[260px_1fr]">
            <div className="card overflow-hidden p-1.5">
              <SiraMap highlight={[place.id]} route={route} compact className="w-full" />
            </div>
            <div>
              <h2 className="font-display text-2xl">أين حدث ذلك؟</h2>
              <p className="mt-2 font-body text-lg leading-9 text-muted">{place.name}: {place.note}</p>
              {route && <p className="mt-2 text-sm text-gold-ink">الخط المتقطع: {routes[route].label}</p>}
              <Link to="/map" className="mt-3 inline-block text-sm text-emerald underline-offset-4 hover:underline">افتح الخريطة الكاملة</Link>
            </div>
          </section>
        )}

        {/* The book's own text: the main reading of the station */}
        <div className="mt-14"><BookText event={e} defaultOpen guided onFinished={() => r.markRead(e.slug)} /></div>

        {e.verse && <div className="mt-14"><VerseBlock verse={e.verse} /></div>}

        {/* Lesson */}
        <section className="mt-14 flex gap-4 rounded-3xl bg-emerald p-7 text-paper">
          <Lightbulb className="shrink-0 text-gold-soft" size={28} />
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl text-gold-soft">الدرس <Tabsit /></h2>
            <p className="mt-1 font-body text-xl leading-10">{e.lesson}</p>
          </div>
        </section>

        <div className="mt-14"><Quiz slug={e.slug} questions={e.quiz} /></div>

        <Notes slug={e.slug} />

        {/* Actions */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={() => r.toggleRead(e.slug)} className={`btn ${read ? "btn-primary" : "btn-ghost"}`}>
            <Check size={18} /> {read ? "قرأتها" : "علّمها كمقروءة"}
          </button>
          <button type="button" onClick={() => r.toggleSaved(e.slug)} className="btn btn-ghost" aria-pressed={saved}>
            {saved ? <BookmarkCheck size={18} className="text-gold" /> : <Bookmark size={18} />} {saved ? "محفوظة" : "احفظها"}
          </button>
        </div>
        {withText && !read && (
          <p className="mt-3 text-center text-sm text-muted">تُعلَّم المحطة مقروءة تلقائياً حين تصل إلى آخر نص الكتاب.</p>
        )}

        {/* Prev / next */}
        <nav className="mt-12 grid gap-3 sm:grid-cols-2" aria-label="المحطات">
          {prev ? (
            <Link to={`/e/${prev.slug}`} className="card flex items-center gap-3 p-5 hover:border-gold">
              <ArrowRight className="shrink-0 text-gold" />
              <span><span className="block text-xs text-muted">السابقة</span>{prev.title}</span>
            </Link>
          ) : <span />}
          {next && (
            <Link to={`/e/${next.slug}`} onClick={() => { if (!withText) r.markRead(e.slug); }}
              className="card flex items-center justify-end gap-3 p-5 text-end hover:border-gold">
              <span><span className="block text-xs text-muted">التالية</span>{next.title}</span>
              <ArrowLeft className="shrink-0 text-gold" />
            </Link>
          )}
        </nav>
      </div>
    </article>
  );
}

function Notes({ slug }: { slug: string }) {
  const r = useReader();
  const [text, setText] = useState(r.notes[slug] ?? "");
  const [state, setState] = useState<"" | "saved">("");
  // save shortly after typing stops, and whatever is still waiting when the station changes or
  // the page closes, so a note is never lost to a reload or the Back button
  const pending = useRef<{ slug: string; text: string } | null>(null);
  const timer = useRef(0);
  const save = useRef(r.setNote);
  save.current = r.setNote;
  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    save.current(p.slug, p.text);
    setState("saved");
  }, []);
  useEffect(() => {
    setText(r.notes[slug] ?? "");
    window.addEventListener("pagehide", flush);
    return () => { window.removeEventListener("pagehide", flush); flush(); };
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="mt-14" aria-labelledby="notes-h">
      <h2 id="notes-h" className="mb-3 flex items-center gap-2 font-display text-2xl"><NotebookPen className="text-gold" /> ملاحظاتي</h2>
      <textarea value={text} rows={4} aria-labelledby="notes-h" placeholder="اكتب ما أثّر فيك من هذه المحطة… (تُحفظ في متصفحك فقط)"
        onChange={(ev) => {
          setText(ev.target.value);
          setState("");
          pending.current = { slug, text: ev.target.value };
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(flush, 400);
        }}
        onBlur={flush}
        className="card w-full resize-y p-4 font-body text-lg leading-9 outline-none focus:border-emerald" />
      <p className="h-5 text-sm text-good" aria-live="polite">{state === "saved" && text.trim() ? "حُفظت" : ""}</p>
    </section>
  );
}
