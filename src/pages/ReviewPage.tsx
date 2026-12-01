import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { BookOpenCheck, Check, ChevronDown, ChevronUp, Combine, Loader2, Minus, Plus, Trash2, X, ZoomIn, ZoomOut } from "lucide-react";
import type { EventText, QuranSuggestion, TextBlock } from "../data/types";
import { eventBySlug, partBySlug, textSections, toArabicDigits } from "../data/library";
import { quoteText, windowSize } from "../features/reader/quran";

/** Dev-only screen for checking the OCR text against the scanned pages.
 *  Reads and writes content/<slug>.json through the /__review endpoints (tools/review-plugin.ts). */

const typeLabel: Record<TextBlock["type"], string> = { p: "فقرة", h: "عنوان", verse: "آية", note: "حاشية" };

async function fetchText(slug: string): Promise<EventText> {
  return (await fetchTextVersion(slug)).text;
}

/** The file and its version on disk: a save must name the version it was made from. */
async function fetchTextVersion(slug: string): Promise<{ text: EventText; version: string }> {
  const r = await fetch(`/__review/text/${slug}`);
  if (!r.ok) throw new Error(await r.text());
  return { version: r.headers.get("X-Version") ?? "", text: await r.json() };
}

export default function ReviewPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const at = Number(params.get("i"));
  return slug
    ? <ReviewEvent key={`${slug}-${params.get("i") ?? ""}`} slug={slug} start={Number.isInteger(at) && params.has("i") ? at : undefined} doubts={params.has("doubts")} />
    : <ReviewList />;
}

/** A spot Claude flagged while checking a page against its image. */
const isDoubt = (b: TextBlock) => !!(b.check && !b.ok && b.ai);
type Doubt = { slug: string; title: string; i: number; b: TextBlock };

/** The first doubt after block `after` of `slug`, then in the following chapters. */
async function nextDoubt(slug: string, after: number, current?: TextBlock[]): Promise<Doubt | null> {
  const all = textSections();
  for (let k = all.findIndex((e) => e.slug === slug); k < all.length; k++) {
    const e = all[k];
    const blocks = e.slug === slug && current ? current : (await fetchText(e.slug)).blocks;
    const i = blocks.findIndex((b, j) => (e.slug !== slug || j > after) && isDoubt(b));
    if (i >= 0) return { slug: e.slug, title: e.title, i, b: blocks[i] };
  }
  return null;
}

const doubtUrl = (d: { slug: string; i: number }) => `/review/${d.slug}?i=${d.i}&doubts`;

/* ------------------------------------------------------------------ list */

function ReviewList() {
  const [stats, setStats] = useState<Record<string, { total: number; ok: number; check: number; reviewed: boolean }>>({});
  const [doubtsBy, setDoubtsBy] = useState<Record<string, Doubt[]>>({});
  useEffect(() => {
    textSections().forEach((e) =>
      fetchText(e.slug).then((t) => {
        setStats((s) => ({
          ...s,
          [e.slug]: { total: t.blocks.length, ok: t.blocks.filter((b) => b.ok).length, check: t.blocks.filter((b) => b.check && !b.ok).length, reviewed: t.reviewed },
        }));
        setDoubtsBy((d) => ({ ...d, [e.slug]: t.blocks.flatMap((b, i) => (isDoubt(b) ? [{ slug: e.slug, title: e.title, i, b }] : [])) }));
      }).catch(() => {}),
    );
  }, []);
  const doubts = Object.values(doubtsBy).flat().sort((a, b) => a.b.page - b.b.page || a.i - b.i);
  const loading = Object.keys(doubtsBy).length < textSections().length;
  const all = Object.values(stats);
  const ok = all.reduce((n, s) => n + s.ok, 0), total = all.reduce((n, s) => n + s.total, 0);
  const left = all.reduce((n, s) => n + s.check, 0);

  return (
    <div className="gutter mx-auto max-w-5xl py-10">
      <p className="text-sm text-gold">على هذا الجهاز فقط · لا يُنشر</p>
      <h1 className="font-display text-4xl">مراجعة نص الكتاب</h1>
      <p className="mt-2 max-w-2xl leading-8 text-muted">
        قارن كل فقرة بصورة الصفحة، وصحّح ما يلزم، ثم اضغط «صحيح». التعديلات تُحفظ مباشرة في ملفات <code dir="ltr">content/</code>.
      </p>
      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
        <Stat n={ok} label="فقرة راجعتها" sub={`من ${toArabicDigits(total)}`} />
        <Stat n={left} label="فقرة مظلّلة باقية" />
        <Stat n={all.filter((s) => s.reviewed).length} label="فصل اكتمل" sub={`من ${toArabicDigits(textSections().length)}`} />
      </div>

      {/* spots Claude was unsure about, across all chapters */}
      <section className="card mt-8 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl">أماكن شكّ فيها Claude</h2>
          <span className="chip border-gold text-gold"><span className="num">{toArabicDigits(doubts.length)}</span>{loading && "…"}</span>
          {doubts[0] && (
            <Link to={doubtUrl(doubts[0])} className="btn btn-gold ms-auto">ابدأ من الأول</Link>
          )}
        </div>
        <p className="mt-1 text-sm leading-7 text-muted">
          قارن كل مكان بصورة صفحته، صحّح إذا لزم، واضغط «صحيح»؛ ينقلك تلقائياً إلى المكان التالي ولو في فصل آخر.
        </p>
        {!loading && doubts.length === 0 && <p className="mt-4 text-emerald">✓ لا أماكن باقية.</p>}
        <ol className="mt-4 space-y-1.5">
          {doubts.map((d) => (
            <li key={`${d.slug}-${d.i}`}>
              <Link to={doubtUrl(d)} className="flex items-start gap-3 rounded-lg border border-transparent px-3 py-2 text-sm leading-7 hover:border-gold hover:bg-paper">
                <span className="chip shrink-0">ص <span className="num">{toArabicDigits(d.b.page)}</span></span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{d.b.why ?? `قارن النص كله بالصورة (${typeLabel[d.b.type]})`}</span>
                  <span className="block truncate text-muted">{d.title} · {d.b.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <h2 className="mt-10 font-display text-2xl">الفصول</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {textSections().map((e) => {
          const s = stats[e.slug];
          const pct = s ? Math.round((s.ok / Math.max(1, s.total)) * 100) : 0;
          return (
            <li key={e.slug}>
              <Link to={`/review/${e.slug}`} className="card flex items-center gap-3 p-4 hover:border-gold">
                <div className="min-w-0 flex-1">
                  <span className="block truncate font-display text-lg">{e.title}</span>
                  <span className="text-xs text-muted">
                    {s ? <>
                      <span className="num">{toArabicDigits(s.ok)} من {toArabicDigits(s.total)}</span> راجعتها ·{" "}
                      <span className="num">{toArabicDigits(s.check)}</span> مظلّلة
                    </> : "…"}
                  </span>
                  <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-sand-2">
                    <span className="block h-full rounded-full bg-emerald" style={{ width: `${pct}%` }} />
                  </span>
                </div>
                {s?.reviewed && <Check className="text-emerald" aria-label="اكتمل" />}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Stat({ n, label, sub }: { n: number; label: string; sub?: string }) {
  return (
    <div className="card p-4">
      <div className="num font-display text-3xl text-emerald">{toArabicDigits(n)}</div>
      <div className="text-sm">{label}</div>
      {sub && <div className="text-xs text-muted">{sub}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ one event */

type SaveState = "idle" | "saving" | "saved" | "error" | "conflict";

function ReviewEvent({ slug, start, doubts = false }: { slug: string; start?: number; doubts?: boolean }) {
  const ev = eventBySlug(slug) ?? partBySlug(slug);
  const nav = useNavigate();
  const [data, setData] = useState<EventText | null>(null);
  const [error, setError] = useState("");
  const [idx, setIdx] = useState(0);
  const [onlyFlagged, setOnlyFlagged] = useState(true);
  const [zoom, setZoom] = useState(() => (window.innerWidth >= 1024 ? 1.15 : 1));
  const [save, setSave] = useState<SaveState>("idle");
  const editor = useRef<HTMLTextAreaElement>(null);
  const [allDone, setAllDone] = useState(false);
  // in the doubts tour only Claude's doubts count as waiting
  const waiting = (b: TextBlock) => (doubts ? isDoubt(b) : !!(b.check && !b.ok));

  useEffect(() => {
    fetchTextVersion(slug).then(({ text: t, version: v }) => {
      version.current = v;
      setData(t);
      const first = t.blocks.findIndex(waiting);
      setIdx(start !== undefined && start < t.blocks.length ? start : first >= 0 ? first : 0);
      if (first < 0 && start === undefined) setOnlyFlagged(false);
    }).catch((e) => setError(String(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, start]);

  // true while an edit typed in a field is not saved yet (fields save on blur)
  const dirty = useRef(false);

  // the version of the file on disk this screen was loaded from (or last saved)
  const version = useRef("");
  // saves run one after another, never two at once, so an older body can never land last
  const chain = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);

  const persist = useCallback((next: EventText) => {
    dirty.current = false;
    setData(next);
    setSave("saving");
    pending.current += 1;
    chain.current = chain.current.then(async () => {
      let state: SaveState;
      try {
        const r = await fetch(`/__review/save/${slug}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Version": version.current },
          body: JSON.stringify(next),
        });
        if (r.ok) {
          version.current = String((await r.json()).version);
          state = "saved";
        } else state = r.status === 409 ? "conflict" : "error";
      } catch {
        state = "error";
      }
      pending.current -= 1;
      // a failure always shows; "saved" only once nothing else is waiting
      if (state !== "saved" || pending.current === 0) setSave(state);
    });
    return chain.current;
  }, [slug]);

  const blocks = data?.blocks ?? [];
  const queue = useMemo(
    () => blocks.map((b, i) => ({ b, i })).filter(({ b }) => !onlyFlagged || waiting(b)).map(({ i }) => i),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [blocks, onlyFlagged, doubts],
  );
  const block = blocks[idx];
  const okCount = blocks.filter((b) => b.ok).length;

  const go = useCallback((dir: 1 | -1) => {
    // Alt+↓/↑ moves without blurring the field, so save a pending edit first
    if (dirty.current && data) void persist(data);
    if (!queue.length) return;
    const pos = queue.findIndex((i) => (dir === 1 ? i > idx : i >= idx));
    const next = dir === 1 ? (pos >= 0 ? queue[pos] : queue[queue.length - 1]) : queue[Math.max(0, (pos >= 0 ? pos : queue.length) - 1)];
    setIdx(next);
  }, [queue, idx, data, persist]);

  const update = (patch: Partial<TextBlock>, saveNow = false) => {
    if (!data) return;
    const next = { ...data, blocks: data.blocks.map((b, i) => (i === idx ? { ...b, ...patch } : b)) };
    if (saveNow) void persist(next);
    else { dirty.current = true; setData(next); setSave("idle"); }
  };

  const approve = () => {
    if (!data || !block) return;
    const { check: _c, ...rest } = block;
    const blocksNext = data.blocks.map((b, i) => (i === idx ? { ...rest, ok: true } : b));
    const reviewed = blocksNext.every((b) => b.ok);
    void persist({ ...data, reviewed, blocks: blocksNext });
    // next block still waiting, in reading order
    const after = blocksNext.findIndex((b, i) => i > idx && (!onlyFlagged || waiting(b)));
    if (after >= 0) setIdx(after);
    else if (doubts) {
      // the tour goes on in the next chapter that has a doubt
      void nextDoubt(slug, idx, blocksNext).then((d) => {
        if (d && d.slug !== slug) nav(doubtUrl(d));
        else if (!d) setAllDone(true);
      });
    }
  };

  const remove = () => {
    if (!data || !block || !confirm("حذف هذه الفقرة من نص الكتاب؟ (تبقى نسخة سابقة في content/.bak/<الفصل>/)")) return;
    const blocksNext = data.blocks.filter((_, i) => i !== idx);
    void persist({ ...data, blocks: blocksNext });
    setIdx(Math.min(idx, blocksNext.length - 1));
  };

  const mergeWithPrevious = () => {
    if (!data || idx === 0) return;
    const prev = data.blocks[idx - 1];
    const merged: TextBlock = {
      ...prev,
      text: `${prev.text} ${block.text}`.replace(/\s+/g, " ").trim(),
      check: prev.check || block.check || undefined,
      ok: undefined,
      box: prev.page === block.page && prev.box && block.box ? [prev.box[0], block.box[1]] : prev.box,
    };
    const blocksNext = [...data.blocks.slice(0, idx - 1), merged, ...data.blocks.slice(idx + 1)];
    void persist({ ...data, blocks: blocksNext });
    setIdx(idx - 1);
  };

  // keyboard: Ctrl+Enter approve, Alt+↓ / Alt+↑ next / previous
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); approve(); }
      else if (e.altKey && e.key === "ArrowDown") { e.preventDefault(); go(1); }
      else if (e.altKey && e.key === "ArrowUp") { e.preventDefault(); go(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // grow the textarea with its text
  useLayoutEffect(() => {
    const t = editor.current;
    if (t) { t.style.height = "auto"; t.style.height = `${t.scrollHeight + 4}px`; }
  }, [block?.text, idx]);

  if (error) return <div className="gutter py-16 text-center text-bad">تعذّر تحميل النص: {error}</div>;
  if (!data || !ev) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="animate-spin text-gold" /></div>;

  const pagePos = blocks.filter((b) => b.page === block?.page);

  return (
    <div className="gutter mx-auto max-w-7xl py-6">
      {/* top bar */}
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Link to="/review" className="text-sm text-muted hover:text-emerald">{doubts ? "كل أماكن الشك ›" : "كل الفصول ›"}</Link>
        <h1 className="font-display text-2xl">{ev.title}</h1>
        <span className="text-sm text-muted">
          <span className="num">{toArabicDigits(okCount)} من {toArabicDigits(blocks.length)}</span> راجعتها
        </span>
        <SaveBadge state={save} />
        <label className="ms-auto flex items-center gap-2 text-sm">
          <input type="checkbox" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} className="accent-[var(--emerald)]" />
          {doubts ? "أماكن الشك فقط" : "المظلّلة فقط"} (<span className="num">{toArabicDigits(blocks.filter(waiting).length)}</span>)
        </label>
      </div>
      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-sand-2">
        <div className="h-full rounded-full bg-emerald transition-all" style={{ width: `${(okCount / Math.max(1, blocks.length)) * 100}%` }} />
      </div>

      {data.reviewed && (
        <p className="mb-4 rounded-xl bg-gold-soft p-3 text-sm">✓ اكتملت مراجعة هذا الفصل كله.</p>
      )}

      {block ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {/* editor */}
          <section className="order-2 lg:order-1">
            <div className="card p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="chip">ص <span className="num">{toArabicDigits(block.page)}</span></span>
                <span className="chip">الفقرة <span className="num">{toArabicDigits(idx + 1)}</span></span>
                <select value={block.type} onChange={(e) => {
                  const type = e.target.value as TextBlock["type"];
                  // a «تبسيط» line belongs to a heading only; drop it when the block stops being one
                  update(type === "h" ? { type } : { type, tabsit: undefined }, true);
                }}
                  className="rounded-lg border border-line bg-paper px-2 py-1" aria-label="نوع الفقرة">
                  {Object.entries(typeLabel).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                {block.ok && <span className="chip border-emerald text-emerald"><Check size={14} /> راجعتها</span>}
                {block.check && !block.ok && <span className="chip border-gold text-gold">تحتاج مراجعة</span>}
                {block.ai && !block.ok && <span className="chip border-line text-muted">راجعها Claude مع صورة الصفحة</span>}
              </div>
              {block.check && !block.ok && block.why && (
                <p className="mb-3 rounded-lg bg-gold-soft p-2 text-sm leading-7"><b>موضع الشك:</b> {block.why}</p>
              )}

              {block.type === "verse" && !block.quran?.length && (
                <p className="mb-3 rounded-lg bg-gold-soft p-2 text-xs leading-6">
                  الآيات لا تُقرأ آلياً بدقة، ولم يُعثر لهذه على مطابقة. اكتبها كما في مصحف موثّق بين ﴿ ﴾.
                </p>
              )}

              {block.quran?.map((sug, si) => (
                <VerseSuggestion key={`${idx}-${si}-${sug.orig}`} sug={sug} text={block.text}
                  onApply={(text, verse) => {
                    const rest = block.quran!.filter((_, k) => k !== si);
                    update({
                      text, ok: undefined, check: true,
                      verses: verse ? [...(block.verses ?? []), verse] : block.verses,
                      quran: rest.length ? rest : undefined,
                      quranDone: rest.length ? undefined : true,
                    }, true);
                  }} />
              ))}

              <textarea ref={editor} value={block.text} dir="rtl" spellCheck={false}
                onChange={(e) => update({ text: e.target.value, ok: undefined })}
                onBlur={() => save === "idle" && persist(data)}
                className={`w-full resize-none rounded-xl border border-line bg-paper p-4 leading-9 outline-none focus:border-emerald ${
                  block.type === "verse" ? "quran text-xl" : block.type === "h" ? "font-display text-2xl" : "font-body text-lg"}`} />

              {block.type === "h" && (
                <label className="mt-3 block text-sm">
                  <span className="mb-1 flex items-center gap-2 text-muted">سطر التبسيط تحت العنوان <span className="tabsit">تبسيط</span></span>
                  <textarea value={block.tabsit ?? ""} dir="rtl" rows={2} spellCheck={false}
                    onChange={(e) => update({ tabsit: e.target.value.trim() ? e.target.value : undefined })}
                    onBlur={() => save === "idle" && persist(data)}
                    placeholder="فارغ: لا يظهر سطر"
                    className="w-full resize-y rounded-xl border border-line bg-paper p-3 font-ui leading-7 outline-none focus:border-emerald" />
                </label>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button type="button" onClick={approve} className="btn btn-primary">
                  <Check size={18} /> صحيح <kbd className="hidden text-[10px] opacity-70 sm:inline" dir="ltr">Ctrl+Enter</kbd>
                </button>
                <button type="button" onClick={() => go(-1)} className="btn btn-ghost" aria-label="السابق (Alt+↑)"><ChevronUp size={18} /></button>
                <button type="button" onClick={() => go(1)} className="btn btn-ghost" aria-label="التالي (Alt+↓)"><ChevronDown size={18} /></button>
                <span className="flex-1" />
                <button type="button" onClick={mergeWithPrevious} disabled={idx === 0} className="btn btn-ghost text-sm disabled:opacity-40"
                  title="ضمّها إلى الفقرة التي قبلها (مثل فقرة قُطعت عند نهاية صفحة)">
                  <Combine size={16} /> دمج مع السابقة
                </button>
                <button type="button" onClick={remove} className="btn btn-ghost text-sm text-bad" title="مثل رقم صفحة أو رموز ليست من النص">
                  <Trash2 size={16} /> حذف
                </button>
              </div>
            </div>

            {/* the page's blocks, for context */}
            <h2 className="mb-2 mt-6 text-sm text-muted">فقرات الصفحة <span className="num">{toArabicDigits(block.page)}</span></h2>
            <ol className="grid gap-1.5">
              {pagePos.map((b) => {
                const i = blocks.indexOf(b);
                return (
                  <li key={i}>
                    <button type="button" onClick={() => setIdx(i)}
                      className={`flex w-full items-start gap-2 rounded-lg border px-3 py-2 text-start text-sm leading-7 ${
                        i === idx ? "border-emerald bg-paper" : "border-transparent hover:bg-paper/60"}`}>
                      <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${b.ok ? "bg-emerald" : b.check ? "bg-gold" : "bg-line"}`} />
                      <span className="line-clamp-2">{b.type !== "p" && <b className="text-muted">{typeLabel[b.type]}: </b>}{b.text}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* page image */}
          <section className="order-1 lg:order-2">
            <PageImage page={block.page} box={block.box} zoom={zoom} />
            <div className="mt-2 flex items-center justify-center gap-2 text-sm text-muted">
              <button type="button" className="btn btn-ghost h-8 px-2" onClick={() => setZoom((z) => Math.max(1, +(z - 0.3).toFixed(1)))} aria-label="تصغير"><ZoomOut size={16} /></button>
              <span className="num w-10 text-center">{toArabicDigits(Math.round(zoom * 100))}٪</span>
              <button type="button" className="btn btn-ghost h-8 px-2" onClick={() => setZoom((z) => Math.min(3, +(z + 0.3).toFixed(1)))} aria-label="تكبير"><ZoomIn size={16} /></button>
            </div>
          </section>
        </div>
      ) : (
        <p className="py-16 text-center text-muted">لا فقرات هنا.</p>
      )}

      {allDone && (
        <div className="mt-6 card p-6 text-center">
          <p className="font-display text-xl text-emerald">✓ انتهت كل أماكن الشك في الكتاب.</p>
          <Link to="/review" className="btn btn-gold mt-4">رجوع للقائمة</Link>
        </div>
      )}

      {onlyFlagged && queue.length === 0 && !allDone && (
        <div className="mt-6 card p-6 text-center">
          <p className="font-display text-xl">لا فقرات مظلّلة باقية في هذا الفصل.</p>
          <p className="mt-1 text-sm text-muted">أطفئ «المظلّلة فقط» لمراجعة بقية الفقرات، أو انتقل إلى الفصل التالي.</p>
          <NextChapter slug={slug} onGo={(s) => nav(`/review/${s}`)} />
        </div>
      )}
    </div>
  );
}

/** A verse found in the block by tools/quran/match.py: the verified Uthmani text next to the OCR
 *  text it would replace. Both ends of both sides can be moved word by word before placing it. */
function VerseSuggestion({ sug, text, onApply }: {
  sug: QuranSuggestion;
  text: string;
  onApply: (text: string, verse?: { text: string; ref: string }) => void;
}) {
  const [start, setStart] = useState(sug.start);
  const [end, setEnd] = useState(sug.end);
  const found = text.indexOf(sug.orig);
  const [range, setRange] = useState<[number, number] | null>(found >= 0 ? [found, found + sug.orig.length] : null);
  const last = windowSize(sug) - 1;
  const q = quoteText(sug, start, end);

  // move an end of the OCR range by one word
  const words = useMemo(() => [...text.matchAll(/\S+/g)].map((m) => [m.index!, m.index! + m[0].length] as const), [text]);
  const edge = (side: 0 | 1, dir: 1 | -1) => {
    if (!range) return;
    const marks = words.map((w) => w[side]);
    const cur = marks.findIndex((m) => (side === 0 ? m >= range[0] : m >= range[1]));
    const at = cur < 0 ? marks.length - 1 : cur;
    const next = marks[Math.max(0, Math.min(marks.length - 1, at + dir))];
    const r: [number, number] = side === 0 ? [next, range[1]] : [range[0], next];
    if (r[0] < r[1]) setRange(r);
  };

  const place = () => {
    if (!range) return;
    const before = text.slice(0, range[0]).trimEnd();
    const after = text.slice(range[1]).trimStart();
    onApply(`${before} ﴿${q.text}﴾ ${after}`.trim(), q);
  };

  return (
    <div className="mb-3 rounded-xl border border-emerald/40 bg-emerald/5 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
        <BookOpenCheck size={16} className="text-emerald" />
        <b>آية من المصحف</b>
        <span className="chip">{q.ref}</span>
        <span className="text-xs text-muted">تطابق <span className="num">{toArabicDigits(Math.round(sug.score * 100))}٪</span> · نص تنزيل العثماني</span>
      </div>

      <p className="quran rounded-lg bg-paper p-3 text-xl text-emerald">﴿{q.text}﴾</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <Stepper label="بداية الآية" onMore={() => setStart((v) => Math.max(0, v - 1))} onLess={() => setStart((v) => Math.min(end, v + 1))} />
        <Stepper label="نهاية الآية" onMore={() => setEnd((v) => Math.min(last, v + 1))} onLess={() => setEnd((v) => Math.max(start, v - 1))} />
      </div>

      <p className="mt-3 text-xs text-muted">يحلّ محلّ هذا الجزء من النص (المظلّل):</p>
      {range ? (
        <>
          <p className="mt-1 rounded-lg bg-paper p-3 text-sm leading-8">
            <span className="text-muted">{text.slice(Math.max(0, range[0] - 60), range[0])}</span>
            <mark className="rounded bg-gold/40 px-0.5">{text.slice(range[0], range[1])}</mark>
            <span className="text-muted">{text.slice(range[1], range[1] + 60)}</span>
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <Stepper label="بداية الجزء" onMore={() => edge(0, -1)} onLess={() => edge(0, 1)} />
            <Stepper label="نهاية الجزء" onMore={() => edge(1, 1)} onLess={() => edge(1, -1)} />
          </div>
        </>
      ) : (
        <p className="mt-1 text-xs text-bad">تغيّر النص منذ البحث، فلم أجد الجزء الأصلي. استعمل «استبدل الفقرة كلها» أو انسخ الآية يدوياً.</p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn btn-primary text-sm" disabled={!range} onClick={place}>
          <Check size={16} /> ضع الآية مكان المظلّل
        </button>
        <button type="button" className="btn btn-ghost text-sm" onClick={() => onApply(`﴿${q.text}﴾`, q)}
          title="للفقرة التي كلها آية">
          استبدل الفقرة كلها
        </button>
        <button type="button" className="btn btn-ghost text-sm text-muted" onClick={() => onApply(text)} title="ليست آية، أو المطابقة خطأ">
          <X size={16} /> ليست هذه
        </button>
      </div>
    </div>
  );
}

function Stepper({ label, onMore, onLess }: { label: string; onMore: () => void; onLess: () => void }) {
  return (
    <span className="inline-flex items-center gap-1">
      {label}:
      <button type="button" onClick={onMore} className="rounded border border-line bg-paper p-0.5 hover:border-emerald" aria-label={`${label}: كلمة أكثر`}><Plus size={12} /></button>
      <button type="button" onClick={onLess} className="rounded border border-line bg-paper p-0.5 hover:border-emerald" aria-label={`${label}: كلمة أقل`}><Minus size={12} /></button>
    </span>
  );
}

function NextChapter({ slug, onGo }: { slug: string; onGo: (s: string) => void }) {
  const all = textSections();
  const next = all[all.findIndex((e) => e.slug === slug) + 1];
  return next ? <button type="button" className="btn btn-gold mt-4" onClick={() => onGo(next.slug)}>الفصل التالي: {next.title}</button> : null;
}

function SaveBadge({ state }: { state: SaveState }) {
  if (state === "idle") return null;
  const map = {
    saving: ["يحفظ…", "text-muted"], saved: ["حُفظ ✓", "text-emerald"], error: ["لم يُحفظ!", "text-bad"],
    conflict: ["لم يُحفظ: الملف تغيّر على القرص، حدّث الصفحة", "text-bad"],
  } as const;
  const [t, c] = map[state];
  return <span className={`text-xs ${c}`} role="status">{t}</span>;
}

/** The scanned page with the current block highlighted; scrolls so the block is in view. */
function PageImage({ page, box, zoom }: { page: number; box?: [number, number]; zoom: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(0);
  const src = `/__review/page/p${String(page).padStart(3, "0")}.jpg`;

  useEffect(() => {
    const el = wrap.current;
    const h = img.current?.clientHeight ?? 0;
    if (!el || !box || !h) return;
    const mid = ((box[0] + box[1]) / 2) * h;
    el.scrollTo({ top: Math.max(0, mid - el.clientHeight / 2), left: el.scrollWidth - el.clientWidth, /* Arabic lines start on the right */ behavior: "smooth" });
  }, [box, loaded, zoom, page]);

  return (
    <div ref={wrap} dir="ltr" className="card relative h-[42vh] overflow-auto bg-white p-0 lg:sticky lg:top-20 lg:h-[calc(100vh-9rem)]">
      <div className="relative mx-auto" style={{ width: `${zoom * 100}%` }}>
        <img ref={img} src={src} alt={`صورة الصفحة ${page}`} className="block w-full select-none" draggable={false}
          onLoad={() => setLoaded((n) => n + 1)} />
        {box && (
          <div className="pointer-events-none absolute inset-x-[4%] rounded-md border-2 border-gold bg-gold/15"
            style={{ top: `calc(${box[0] * 100}% - 6px)`, height: `calc(${(box[1] - box[0]) * 100}% + 12px)` }} />
        )}
      </div>
    </div>
  );
}
