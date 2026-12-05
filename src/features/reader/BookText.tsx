import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, BookOpen, ChevronDown, CornerDownLeft, Flag, Maximize2, Minimize2, ListTree, PencilLine, RotateCcw, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import type { EventText, TextBlock } from "../../data/types";
import { countWord, toArabicDigits } from "../../data/library";
import { reportReady, reportUrl } from "../../data/report";
import { useStored } from "../../hooks/useStored";
import { hasTextFor, loadText } from "./textStore";
import { splitVerses } from "./quran";
import { findTerms, meaningOf, termSpan } from "./gloss";
import { dayKey, useGoal, useSeenPages } from "./progress";

/** How long a page must stay on screen before it counts as read. */
const DWELL_MS = 2500;

/** A reference printed by the book right after a quotation, e.g. «(٨: ٣٦)» or «[الأنفال: ٣٦]». */
const bookRef = /^[\s.،]*[([]\s*(?:[0-9٠-٩]+\s*[:：]\s*[0-9٠-٩]+|[ء-ي ]{2,24}[:：]\s*[0-9٠-٩]+)/;

/** A footnote marker in the text, e.g. «(١)». */
const noteMark = /\(([0-9٠-٩]{1,2})\)/g;
/** The number(s) a footnote starts with: «(١)», or one note for two markers, «(٤، ٥)» or «(٦–٧)». */
const noteHead = /\(([0-9٠-٩]{1,2})(?:\s*[–\-،,]\s*([0-9٠-٩]{1,2}))?\)/g;
const toNum = (s: string) => Number(s.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))));
/** The numbers a note block holds: «(٤، ٥)» holds 4 and 5. */
const noteNums = (text: string) =>
  [...text.matchAll(noteHead)].flatMap((m) => {
    const a = toNum(m[1]), z = m[2] ? toNum(m[2]) : a;
    return Array.from({ length: a < z && z < a + 6 ? z - a + 1 : 1 }, (_, k) => a + k);
  });

/** Footnote links for one section. Markers start again from (١) on every page, as in the book,
 *  and a note sits at the foot of the page its marker is printed on. A paragraph that runs past
 *  a page break keeps the page it starts on, so a marker may belong to the next page (or the one
 *  after, past a map). Markers are read in order: a number that is not larger than the one before
 *  means the next page has begun, and a marker whose page has no such note looks one or two pages
 *  on. Neither may take a note from a marker printed on that page itself. A marker that repeats a
 *  number while its page still has a note waiting is a misprint in the book and stays plain, as
 *  does any marker without a note (text still being reviewed).
 *  `link`: marker («block:part:offset») → note block; `from`: «note block:n» → first block that points to it.
 *  `terms`: glossary words to mark at their first use (block → parts and terms), see gloss.ts. */
interface Notes { link: Map<string, number>; from: Map<string, number>; terms: Map<number, { part: number; term: string }[]> }
function findNotes(blocks: TextBlock[]): Notes {
  const at = new Map<string, number>(); // «page:n» → note block
  blocks.forEach((b, i) => {
    if (b.type !== "note") return;
    for (const n of noteNums(b.text)) if (!at.has(`${b.page}:${n}`)) at.set(`${b.page}:${n}`, i);
  });
  type Mark = { key: string; i: number; n: number; page: number | null; why: "same" | "moved" | "dup"; waiting: boolean };
  const marks: Mark[] = [];
  let page = -1, last = 0;
  blocks.forEach((b, i) => {
    if (b.type === "note") return;
    if (b.page !== page) { page = b.page; last = 0; }
    splitVerses(b.text).forEach((part, p) => {
      if (part.verse) return;
      for (const m of part.text.matchAll(noteMark)) {
        if (p === 0 && m.index === 0) continue; // a «(١)» opening a paragraph is list numbering, not a footnote
        const n = toNum(m[1]);
        let q = page, why: Mark["why"] = "same";
        if (n <= last) {
          if (at.has(`${page + 1}:${n}`) && !at.has(`${page}:${last + 1}`)) { q = page + 1; why = "moved"; } else why = "dup";
        } else if (!at.has(`${page}:${n}`)) {
          const on = [page + 1, page + 2].find((x) => at.has(`${x}:${n}`));
          if (on != null) { q = on; why = "moved"; }
        }
        page = q;
        if (why !== "dup") last = n;
        marks.push({ key: `${i}:${p}:${m.index}`, i, n, page: q, why, waiting: at.has(`${page}:${last + 1}`) });
      }
    });
  });
  const firm = new Set(marks.filter((x) => x.why === "same").map((x) => `${x.page}:${x.n}`));
  const link = new Map<string, number>();
  const from = new Map<string, number>();
  for (const x of marks) {
    const k = `${x.page}:${x.n}`;
    if (!at.has(k) || (x.why === "moved" && firm.has(k)) || (x.why === "dup" && x.waiting)) continue;
    const note = at.get(k)!;
    link.set(x.key, note);
    if (!from.has(`${note}:${x.n}`)) from.set(`${note}:${x.n}`, x.i);
  }
  return { link, from, terms: findTerms(blocks) };
}

/** Plain text with its footnote markers turned into buttons that open the note under the paragraph,
 *  and the first use of a glossary word turned into a button that opens its meaning there.
 *  `open` is the open key: a note number, or «g:<term>» for a word. */
function Marked({ text, b, i, part, notes, open, onNote }: {
  text: string; b: TextBlock; i?: number; part: number; notes?: Notes; open?: string | null; onNote?: (n: string) => void;
}) {
  if (!notes || b.type === "note") return <>{text}</>;
  const spans: { s: number; e: number; node: (k: number) => React.ReactNode }[] = [];
  for (const m of text.matchAll(noteMark)) {
    const at = notes.link.get(`${i}:${part}:${m.index}`);
    if (at == null) continue;
    const key = `f:${at}:${toNum(m[1])}`;
    spans.push({ s: m.index!, e: m.index! + m[0].length, node: (k) => (
      <button key={k} type="button" onClick={() => onNote?.(key)} aria-expanded={open === key}
        aria-label={`الحاشية ${m[1]}`} title="اعرض الحاشية"
        className={`num mx-px rounded px-0.5 align-super font-ui text-[.7em] font-bold text-gold-ink underline decoration-dotted underline-offset-2 hover:bg-gold-soft ${open === key ? "bg-gold-soft" : ""}`}>
        ({m[1]})
      </button>
    ) });
  }
  for (const t of (i != null ? notes.terms.get(i) : undefined) ?? []) {
    if (t.part !== part) continue;
    const sp = termSpan(text, t.term);
    if (!sp || spans.some((x) => x.s < sp[1] && sp[0] < x.e)) continue;
    const key = `g:${t.term}`;
    spans.push({ s: sp[0], e: sp[1], node: (k) => (
      <button key={k} type="button" onClick={() => onNote?.(key)} aria-expanded={open === key} title={meaningOf[t.term]}
        className={`rounded-sm underline decoration-gold decoration-dotted decoration-2 underline-offset-[6px] hover:bg-gold-soft ${open === key ? "bg-gold-soft" : ""}`}>
        {text.slice(sp[0], sp[1])}
      </button>
    ) });
  }
  if (!spans.length) return <>{text}</>;
  spans.sort((x, y) => x.s - y.s);
  const out: React.ReactNode[] = [];
  let last = 0;
  spans.forEach((x, k) => { out.push(text.slice(last, x.s), x.node(k)); last = x.e; });
  out.push(text.slice(last));
  return <>{out}</>;
}

/** Block text with ﴿verses﴾ in the mushaf font. A verse placed from the verified text gets its
 *  reference as a small label (added by the site), unless the book prints its own reference right after it. */
function Rich({ b, i: bi, notes, open, onNote }: { b: TextBlock; i?: number; notes?: Notes; open?: string | null; onNote?: (n: string) => void }) {
  const parts = splitVerses(b.text);
  return (
    <>
      {parts.map((part, i) => {
        if (!part.verse) return <span key={i}><Marked text={part.text} b={b} i={bi} part={i} notes={notes} open={open} onNote={onNote} /></span>;
        const ref = b.verses?.find((v) => part.text.includes(v.text))?.ref;
        const printed = bookRef.test(parts[i + 1]?.text ?? "");
        return (
          <span key={i}>
            <span className="quran text-[1.08em] text-emerald" title={ref}>{part.text}</span>
            {ref && !printed && (
              <span className="mx-1 whitespace-nowrap rounded bg-gold-soft px-1.5 align-middle font-ui text-[.7em] text-gold-ink" title="مرجع الآية، أضافه الموقع">
                {ref}
              </span>
            )}
          </span>
        );
      })}
    </>
  );
}

/** Space the sticky header (64px) and the chapter bar take at the top of the screen; in reading mode
 *  the site header is hidden and only the chapter bar is left. */
const topSpace = () => (document.documentElement.dataset.reading ? 64 : 128);

const minutes = (t: EventText) => Math.max(1, Math.round(t.blocks.reduce((n, b) => n + b.text.split(/\s+/).length, 0) / 150));

/** The book's own text for a section, shown unchanged, with page markers and any OCR line that
 *  still needs checking marked as such.
 *  - `guided` (event pages): a sticky bar with the current heading, progress through the text and a
 *    table of contents; the reading position is kept per section, and `onFinished` fires at the end.
 *  - Every block has the id `t-<slug>-<index>`, so a link with that hash (search, resume) opens the
 *    text there and flashes the paragraph. */
export function BookText({ event, heading = "نص الكتاب", defaultOpen = false, guided = false, onFinished }: {
  event: { slug: string; pages: [number, number]; title?: string };
  heading?: string;
  defaultOpen?: boolean;
  guided?: boolean;
  onFinished?: () => void;
}) {
  const { hash } = useLocation();
  const prefix = `t-${event.slug}-`;
  const linked = hash.startsWith(`#${prefix}`);
  const [text, setText] = useState<EventText | null>(null);
  const [open, setOpen] = useState(defaultOpen || linked);
  const [pos, setPos] = useStored<Record<string, number>>("rh-pos", {});
  const [cur, setCur] = useState({ block: 0, progress: 0 });
  const [toc, setToc] = useState(false);
  const [resumeHidden, setResumeHidden] = useState(false);
  /** The footnote shown under its paragraph: block index and note number. */
  const [note, setNote] = useState<{ i: number; n: string } | null>(null);
  /** Reading mode: only the text and its bar stay on screen (see `data-reading` in index.css). */
  const [reading, setReading] = useState(false);
  const [goal] = useGoal();
  const curRef = useRef(cur);
  const bodyRef = useRef<HTMLDivElement>(null);
  const finished = useRef(false);
  const available = hasTextFor(event.slug);
  const pages = useSeenPages();
  const seenRef = useRef(pages.seen);
  seenRef.current = pages.seen;

  useEffect(() => {
    setText(null);
    setOpen(defaultOpen || linked);
    setCur({ block: 0, progress: 0 });
    setToc(false);
    setResumeHidden(false);
    setNote(null);
    setReading(false);
    finished.current = false;
    // a slower load for the station before must not land on this one
    let live = true;
    if (available) loadText(event.slug).then((t) => live && setText(t));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.slug, available]);

  const notes = useMemo(() => (text ? findNotes(text.blocks) : undefined), [text]);

  const headings = useMemo(
    () => (text?.blocks ?? []).map((b, i) => ({ b, i })).filter((x) => x.b.type === "h"),
    [text],
  );

  const goTo = (i: number, flash = false) => {
    const el = document.getElementById(prefix + i);
    if (!el) return;
    el.scrollIntoView({ behavior: "instant" as ScrollBehavior, block: flash ? "center" : "start" });
    if (flash) {
      el.classList.remove("flash");
      void el.offsetWidth;
      el.classList.add("flash");
    }
  };

  // Reading mode: hide everything but the text, keep the place, leave it with Esc or on leaving the page.
  useEffect(() => {
    if (!reading) return;
    const root = document.documentElement;
    const at = curRef.current.block;
    root.dataset.reading = "1";
    requestAnimationFrame(() => goTo(at));
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") setReading(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      const back = curRef.current.block;
      delete root.dataset.reading;
      window.removeEventListener("keydown", onKey);
      requestAnimationFrame(() => goTo(back));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reading]);

  // A link to a paragraph (search result, resume link): open the text and go there, once per link,
  // so the reader can still fold the text afterwards while the link stays in the address.
  const handledHash = useRef("");
  useEffect(() => {
    if (!linked || handledHash.current === hash) return;
    if (!open) { setOpen(true); return; }
    if (!text) return;
    handledHash.current = hash;
    const i = Number(hash.slice(prefix.length + 1));
    const id = requestAnimationFrame(() => goTo(i, true));
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hash, text, open]);

  // Where the reader is: current block, progress through the text, saved position, finished.
  useEffect(() => {
    if (!guided || !open || !text) return;
    let frame = 0;
    let saveTimer: ReturnType<typeof setTimeout> | undefined;
    const measure = () => {
      frame = 0;
      const body = bodyRef.current;
      if (!body) return;
      const blocks = body.querySelectorAll<HTMLElement>("[data-i]");
      if (!blocks.length) return;
      const TOP = topSpace();
      // first block whose bottom is below the top bar (blocks are in order: binary search)
      let lo = 0, hi = blocks.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (blocks[mid].getBoundingClientRect().bottom > TOP) hi = mid; else lo = mid + 1;
      }
      const rect = body.getBoundingClientRect();
      const span = rect.height - (window.innerHeight - TOP);
      const progress = Math.min(1, Math.max(0, span > 0 ? (TOP - rect.top) / span : rect.top < window.innerHeight ? 1 : 0));
      setCur({ block: lo, progress });
      if (rect.top < TOP) {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => setPos((p) => (p[event.slug] === lo ? p : { ...p, [event.slug]: lo })), 600);
      }
      if (progress > 0.97 && !finished.current) {
        finished.current = true;
        onFinished?.();
      }
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(measure); };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    measure();
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
      clearTimeout(saveTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guided, open, text, event.slug]);

  // Pages actually read: a page counts once some of its paragraphs have stayed on screen for DWELL_MS
  // while the tab is visible. Checked once a second, so text scrolled past quickly never counts.
  useEffect(() => {
    if (!open || !text) return;
    const since = new Map<number, number>();
    const check = () => {
      const body = bodyRef.current;
      if (!body || document.visibilityState !== "visible") { since.clear(); return; }
      const now = Date.now();
      const TOP = topSpace();
      const visible = new Set<number>();
      for (const el of body.querySelectorAll<HTMLElement>("[data-i]")) {
        const r = el.getBoundingClientRect();
        if (r.bottom <= TOP || r.top >= window.innerHeight) continue;
        const b = text.blocks[Number(el.dataset.i)];
        if (b) visible.add(b.page);
      }
      for (const p of [...since.keys()]) if (!visible.has(p)) since.delete(p);
      const done: number[] = [];
      for (const p of visible) {
        const t = since.get(p);
        if (t == null) since.set(p, now);
        else if (now - t >= DWELL_MS && !seenRef.current.includes(p)) done.push(p);
      }
      if (done.length) pages.add(done);
    };
    const timer = setInterval(check, 1000);
    check();
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, text]);

  const onNote = (i: number) => (n: string) => setNote((c) => (c?.i === i && c.n === n ? null : { i, n }));
  /** The note numbers this note block holds that the text points to, with where they are pointed from. */
  const backLinks = (b: TextBlock, i: number) =>
    noteNums(b.text).flatMap((n) => {
      const from = notes?.from.get(`${i}:${n}`);
      return from != null ? [{ n: toArabicDigits(n), from }] : [];
    });
  /** «بلّغ عن خطأ» for one block: opens the report form with the section, page, a link back and the text.
   *  The address is built on click, not on every render (the text re-renders while scrolling). */
  const report = (b: TextBlock, i: number) => reportReady() && (
    <button type="button" className="report ms-1.5 inline-grid h-6 w-6 place-items-center rounded-full align-middle text-muted hover:bg-gold-soft hover:text-gold-ink"
      aria-label="بلّغ عن خطأ في هذه الفقرة" title="بلّغ عن خطأ في هذه الفقرة"
      onClick={() => window.open(reportUrl({
        title: event.title ?? heading,
        page: b.page,
        link: `${window.location.origin}${window.location.pathname}#${prefix}${i}`,
        text: b.text,
      }), "_blank", "noopener,noreferrer")}>
      <Flag size={12} />
    </button>
  );
  /** The footnote open under its paragraph: «f:<note block>:<n>». */
  const openNote = note && /^f:\d+:\d+$/.test(note.n) ? note.n.split(":").map(Number).slice(1) as [number, number] : null;

  const range = `${toArabicDigits(event.pages[0])}–${toArabicDigits(event.pages[1])}`;
  const sectionPages = event.pages[1] - event.pages[0] + 1;
  const sectionSeen = pages.seen.filter((p) => p >= event.pages[0] && p <= event.pages[1]).length;

  if (!available) {
    return (
      <section className="card border-dashed p-6 text-center">
        <BookOpen className="mx-auto mb-2 text-gold" />
        <h2 className="font-display text-xl">نص الكتاب لهذا الفصل</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-7 text-muted">
          يقع هذا الفصل في الصفحات <span className="num">{range}</span> من الكتاب.
          سيظهر نصه الكامل هنا بعد استخراجه من نسختك ومراجعته.
        </p>
      </section>
    );
  }

  const checks = text?.blocks.filter((b) => b.check).length ?? 0;
  curRef.current = cur;
  const currentHeading = [...headings].reverse().find((h) => h.i <= cur.block);
  const saved = pos[event.slug] ?? 0;
  const savedHeading = [...headings].reverse().find((h) => h.i <= saved);
  const showResume = guided && open && text && saved > 2 && !linked && !resumeHidden && cur.progress < 0.02;
  let lastPage = 0;

  return (
    <section aria-labelledby={`text-h-${event.slug}`} className="reading-target card">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
        className="flex w-full items-center gap-3 rounded-[18px] p-5 text-start hover:bg-bg/60">
        <BookOpen className="text-gold" />
        <div className="flex-1">
          <h2 id={`text-h-${event.slug}`} className="font-display text-2xl">{heading}</h2>
          <p className="text-sm text-muted">
            الصفحات <span className="num">{range}</span>
            {text && <> · نحو <span className="num">{toArabicDigits(minutes(text))}</span> دقيقة قراءة</>}
            {sectionSeen > 0 && <> · قرأت <span className="num">{toArabicDigits(sectionSeen)}</span> من <span className="num">{toArabicDigits(sectionPages)}</span> {countWord(sectionPages, "صفحة", "صفحات")}</>}
            {text && !text.reviewed && " · لم تكتمل مراجعته بعد"}
          </p>
        </div>
        <span className="hidden text-sm text-muted sm:inline">{open ? "اطوِ النص" : "اعرض النص"}</span>
        <ChevronDown className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div ref={bodyRef} className="border-t border-line">
          {guided && text && headings.length > 0 && (
            <div className="reader-bar sticky top-16 z-20 border-b border-line bg-paper/95 backdrop-blur">
              <div className="flex items-center gap-3 px-4 py-2 sm:px-6">
                <button type="button" onClick={() => setToc((v) => !v)} aria-expanded={toc}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm hover:border-gold">
                  {toc ? <X size={15} /> : <ListTree size={15} />} فهرس الفصل
                </button>
                <p className="min-w-0 flex-1 truncate text-sm text-muted" aria-live="polite">
                  {currentHeading ? currentHeading.b.text : heading}
                </p>
                {goal && (
                  <span className="num hidden shrink-0 text-xs text-muted sm:inline" title="صفحات اليوم من هدفك اليومي">
                    اليوم {toArabicDigits(pages.days[dayKey()] ?? 0)}/{toArabicDigits(goal)}
                  </span>
                )}
                <span className="num shrink-0 text-sm text-gold-ink">{toArabicDigits(Math.round(cur.progress * 100))}٪</span>
                <button type="button" onClick={() => setReading((v) => !v)} aria-pressed={reading}
                  title={reading ? "اخرج من وضع القراءة (Esc)" : "وضع القراءة: النص وحده على الشاشة"}
                  aria-label={reading ? "اخرج من وضع القراءة" : "وضع القراءة"}
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line hover:border-gold">
                  {reading ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                </button>
              </div>
              <div className="h-0.5 bg-line">
                <div className="h-full origin-right bg-gold" style={{ transform: `scaleX(${cur.progress})` }} />
              </div>
              {toc && (
                <nav aria-label="فهرس الفصل" className="absolute inset-x-0 top-full max-h-[60vh] overflow-y-auto border-b border-line bg-paper shadow-xl">
                  <ol className="grid gap-0.5 p-2">
                    {headings.map((h, k) => {
                      const here = currentHeading?.i === h.i;
                      return (
                        <li key={h.i}>
                          <button type="button" onClick={() => { setToc(false); goTo(h.i); }}
                            className={`flex w-full items-baseline gap-3 rounded-xl px-3 py-2 text-start hover:bg-bg ${here ? "bg-emerald-soft text-emerald" : ""}`}
                            aria-current={here ? "location" : undefined}>
                            <span className="num w-6 shrink-0 text-xs text-muted">{toArabicDigits(k + 1)}</span>
                            <span className="flex-1">{h.b.text}</span>
                            <span className="num shrink-0 text-xs text-muted">ص {toArabicDigits(h.b.page)}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </nav>
              )}
            </div>
          )}

          <div className="px-5 pb-8 pt-4 sm:px-10">
            {showResume && (
              <div className="measure mb-4 flex flex-wrap items-center gap-3 rounded-xl bg-emerald-soft p-3 text-sm">
                <RotateCcw size={16} className="text-emerald" />
                <span className="flex-1">
                  وصلت سابقاً إلى {savedHeading ? <>«{savedHeading.b.text}»</> : "منتصف النص"}
                  {text && <> (ص <span className="num">{toArabicDigits(text.blocks[saved]?.page ?? event.pages[0])}</span>)</>}
                </span>
                <button type="button" className="btn btn-primary px-4 py-1.5 text-sm" onClick={() => { setResumeHidden(true); goTo(saved); }}>
                  تابع القراءة
                </button>
                <button type="button" className="text-muted hover:text-ink" aria-label="ابدأ من أول النص" onClick={() => setResumeHidden(true)}>
                  <X size={16} />
                </button>
              </div>
            )}
            {checks > 0 && (
              <p className="measure mb-4 flex items-center gap-2 rounded-xl bg-gold-soft p-3 text-sm">
                <AlertTriangle size={16} className="text-gold" />
                <span className="num">{toArabicDigits(checks)}</span> {countWord(checks, "فقرة مظلّلة", "فقرات مظلّلة")} لم يتأكد منها الاستخراج الآلي بعد.
                {import.meta.env.DEV && (
                  <Link to={`/review/${event.slug}`} className="ms-auto inline-flex items-center gap-1 font-bold text-emerald hover:underline">
                    <PencilLine size={14} /> راجعها
                  </Link>
                )}
              </p>
            )}
            {!text && <p className="text-muted">يُحمَّل النص…</p>}
            <div className="prose-ar measure">
              {text?.blocks.map((b, i) => {
                const marker = b.page !== lastPage ? ((lastPage = b.page), true) : false;
                const cls = b.check ? "rounded bg-gold-soft/70 px-1" : "";
                return (
                  <div key={i} id={prefix + i} data-i={i} className="scroll-mt-36">
                    {marker && (
                      <div className="ornament my-6 text-xs">
                        <span className="num">ص {toArabicDigits(b.page)}</span>
                      </div>
                    )}
                    {b.type === "h" && <h3 className={`mb-3 mt-6 font-display text-2xl text-emerald ${cls}`}>{b.text}{report(b, i)}</h3>}
                    {b.type === "h" && b.tabsit && (
                      <p className="-mt-1 mb-4 font-ui text-[.8em] leading-7 text-muted">
                        {b.tabsit} <span className="tabsit">تبسيط</span>
                      </p>
                    )}
                    {b.type === "p" && <p className={cls}><Rich b={b} i={i} notes={notes} open={note?.i === i ? note.n : null} onNote={onNote(i)} />{report(b, i)}</p>}
                    {b.type === "verse" && <p className={`quran text-center text-emerald ${cls}`}><Rich b={b} i={i} notes={notes} open={note?.i === i ? note.n : null} onNote={onNote(i)} />{report(b, i)}</p>}
                    {b.type === "note" && (
                      <p className={`text-[.8em] leading-7 text-muted ${text.blocks[i - 1]?.type !== "note" ? "mt-4 border-t border-line pt-3" : ""} ${cls}`}>
                        <Rich b={b} />
                        {backLinks(b, i).map(({ n, from }, _, all) => (
                          <button key={n} type="button" onClick={() => goTo(from, true)}
                            className="ms-2 inline-flex items-center gap-0.5 font-ui text-[.85em] text-emerald hover:underline"
                            aria-label={`ارجع إلى موضع الحاشية ${n} في النص`} title="ارجع إلى موضعها في النص">
                            {/* the note already opens with its «(n)»; the number only tells links apart when one note covers several markers */}
                            <CornerDownLeft size={12} /> {all.length > 1 && <span className="num">{n}</span>}
                          </button>
                        ))}
                        {report(b, i)}
                      </p>
                    )}
                    {note?.i === i && note.n.startsWith("g:") && (
                      <aside className="mb-5 rounded-xl border-s-4 border-emerald bg-emerald-soft/70 p-3 font-ui text-sm leading-7" aria-label={`معنى ${note.n.slice(2)}`}>
                        <div className="mb-1 flex items-center gap-2 text-xs text-emerald">
                          <b>معنى «{note.n.slice(2)}»</b>
                          <span className="tabsit">تبسيط</span>
                          <button type="button" onClick={() => setNote(null)} aria-label="أغلق المعنى" className="ms-auto hover:text-ink"><X size={14} /></button>
                        </div>
                        {meaningOf[note.n.slice(2)]}
                      </aside>
                    )}
                    {note?.i === i && openNote && text.blocks[openNote[0]] && (() => {
                      const [at, n] = openNote;
                      return (
                        <aside className="mb-5 rounded-xl border-s-4 border-gold bg-gold-soft/60 p-3 font-ui text-sm leading-7" aria-label={`الحاشية ${toArabicDigits(n)}`}>
                          <div className="mb-1 flex items-center gap-2 text-xs text-gold-ink">
                            <b>حاشية الكتاب</b>
                            <span className="num">ص {toArabicDigits(text.blocks[at].page)}</span>
                            <button type="button" onClick={() => { setNote(null); goTo(at, true); }} className="ms-auto hover:underline">في أسفل الصفحة</button>
                            <button type="button" onClick={() => setNote(null)} aria-label="أغلق الحاشية" className="hover:text-ink"><X size={14} /></button>
                          </div>
                          <Rich b={text.blocks[at]} />
                        </aside>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
