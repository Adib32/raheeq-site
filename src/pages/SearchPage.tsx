import { useEffect, useState, useSyncExternalStore } from "react";
import { Link, useSearchParams } from "react-router-dom";
import MiniSearch from "minisearch";
import { Search } from "lucide-react";
import { blockHref, book, eventBySlug, partBySlug, sectionHref, toArabicDigits } from "../data/library";
import { glossary } from "../data/books/raheeq";
import { hasBookText, loadText, textSlugs } from "../features/reader/textStore";

/** Arabic normalisation so «إسلام» finds «اسلام», and diacritics are ignored. */
const norm = (s: string) =>
  s.replace(/[ً-ٰٟۖ-ۭـ]/g, "")
    .replace(/[إأآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي");

interface Doc { id: string; slug: string; kind: "event" | "text"; title: string; body: string; page?: number }

/* The index lives for the whole visit, so coming back to search does not rebuild it.
 * The station summaries go in at once; the book text (about 1.5 MB) is added one part at a time,
 * in book order, without blocking typing, and results improve as it arrives. */
const index = new MiniSearch<Doc>({
  fields: ["title", "body"], storeFields: ["slug", "kind", "title", "body", "page"],
  processTerm: (t) => norm(t.toLowerCase()) || null,
  searchOptions: { prefix: true, fuzzy: 0.15, boost: { title: 3 } },
});
index.addAll(book.events.map((e) => ({
  id: e.slug, slug: e.slug, kind: "event" as const, title: e.title,
  body: [e.gist, ...e.facts, ...e.story, e.lesson].join(" "),
})));

const slugs = textSlugs([...book.events, ...book.parts].map((x) => x.slug));
let loaded = 0;
let started = false;
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };

async function loadBookText() {
  if (started) return;
  started = true;
  const pending = slugs.map((s) => loadText(s)); // fetch in parallel, index in order
  for (const p of pending) {
    const t = await p;
    if (t) {
      const title = (eventBySlug(t.slug) ?? partBySlug(t.slug))?.title ?? t.slug;
      await index.addAllAsync(t.blocks.map((b, i) => ({
        id: `${t.slug}#${i}`, slug: t.slug, kind: "text" as const, title, body: b.text, page: b.page,
      })), { chunkSize: 100 });
    }
    loaded++;
    listeners.forEach((fn) => fn());
  }
}

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const done = useSyncExternalStore(subscribe, () => loaded);
  const withText = hasBookText();
  const loading = withText && done < slugs.length;

  useEffect(() => { if (withText) loadBookText(); }, [withText]);

  const query = q.trim();
  // Runs on each render, so results refresh as each part of the book text is added
  const results = query.length > 1 ? index.search(query).slice(0, 40) : [];
  const terms = glossary.filter(([t, m]) => query.length > 1 && (norm(t).includes(norm(query)) || norm(m).includes(norm(query))));

  return (
    <div className="gutter mx-auto max-w-3xl py-10">
      <h1 className="font-display text-4xl">بحث</h1>
      <label className="card mt-6 flex items-center gap-3 px-5 py-3 focus-within:border-emerald">
        <Search className="text-muted" />
        <input autoFocus value={q} placeholder="ابحث عن اسم، مكان، حدث…" className="w-full bg-transparent text-lg outline-none"
          onChange={(e) => { setQ(e.target.value); setParams(e.target.value ? { q: e.target.value } : {}, { replace: true }); }} />
      </label>
      {loading ? (
        <div className="mt-2" aria-live="polite">
          <p className="text-xs text-muted">
            يُجهَّز نص الكتاب للبحث… <span className="num">{toArabicDigits(done)}</span> من <span className="num">{toArabicDigits(slugs.length)}</span> جزءاً.
            النتائج تظهر من الخلاصات الآن، وتكتمل حين ينتهي.
          </p>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="تجهيز نص الكتاب للبحث"
            aria-valuemin={0} aria-valuemax={slugs.length} aria-valuenow={done}>
            <div className="h-full rounded-full bg-gold transition-[width] duration-300" style={{ width: `${(done / slugs.length) * 100}%` }} />
          </div>
        </div>
      ) : (
        <p className="mt-2 text-xs text-muted">
          {withText ? "يبحث في الخلاصات وفي نص الكتاب." : "يبحث في خلاصات المحطات. سيشمل نص الكتاب بعد إضافته."}
        </p>
      )}

      {terms.length > 0 && (
        <div className="mt-6 grid gap-2">
          {terms.map(([t, m]) => (
            <div key={t} className="rounded-xl bg-gold-soft p-4"><b className="font-display">{t}:</b> {m}</div>
          ))}
        </div>
      )}

      <ul className="mt-6 grid gap-3">
        {results.map((r) => (
          <li key={r.id}>
            <Link to={r.kind === "text" ? blockHref(r.slug, Number(String(r.id).split("#")[1])) : sectionHref(r.slug)} className="card block p-4 hover:border-gold">
              <span className="text-xs text-gold-ink">{r.kind === "text" ? `نص الكتاب · ص ${toArabicDigits(r.page as number)}` : "محطة"}</span>
              <span className="block font-display text-lg">{r.title as string}</span>
              <span className="line-clamp-2 text-sm leading-7 text-muted">{r.body as string}</span>
            </Link>
          </li>
        ))}
      </ul>
      {query.length > 1 && results.length === 0 && terms.length === 0 && (
        <p className="mt-8 text-center text-muted">{loading ? "لا نتائج حتى الآن. ما زال نص الكتاب يُجهَّز." : "لا نتائج."}</p>
      )}
    </div>
  );
}
