import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Search, Users } from "lucide-react";
import { book, normAr, toArabicDigits } from "../data/library";
import { places } from "../data/books/raheeq";
import { groupLabel, people, type Person } from "../data/books/raheeq/people";
import { Tabsit } from "../components/Tabsit";
import { hasBookText } from "../features/reader/textStore";
import type { BookEvent } from "../data/types";

import { usePageTitle } from "../hooks/usePageTitle";
const strip = (s: string) => s.replace(/[ً-ْٰـ]/g, "");
const summary = (e: BookEvent) => strip([e.title, e.gist, ...e.facts, ...e.story, e.lesson].join(" "));

/** Stations whose summary names the person (not as «… بن X», which names someone's father). */
function stationsOf(p: Person) {
  const re = new RegExp(`(?<!بن )(?<![\\u0621-\\u064A])(?:[وفبل])?(?:${p.forms.map(strip).join("|")})(?![\\u0621-\\u064A])`, "u");
  return book.events.filter((e) => re.test(summary(e)));
}

/** Index of the people and places of the sira, each with the stations it appears in. */
export default function PeoplePage() {
  usePageTitle("الأعلام والأماكن");
  const [q, setQ] = useState("");
  const withText = hasBookText();
  const rows = useMemo(() => people.map((p) => ({ p, evs: stationsOf(p) })), []);
  // search folds hamza and ى too, so «ابو بكر» finds «أبو بكر»
  const n = normAr(q.trim());
  const shown = rows.filter(({ p }) => !n || normAr(p.name).includes(n) || normAr(p.about).includes(n));
  const shownPlaces = places.filter((pl) => !n || normAr(pl.name).includes(n) || normAr(pl.note).includes(n));

  return (
    <div className="gutter mx-auto max-w-5xl py-10">
      <h1 className="font-display text-4xl">الأعلام والأماكن</h1>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
        من ورد في السيرة من الناس والأماكن، ومع كل واحد المحطات التي ذُكر فيها. التعريفات من الموقع <Tabsit />
      </p>
      <label className="card mt-6 flex items-center gap-3 px-5 py-3 focus-within:border-emerald">
        <Search className="text-muted" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن اسم أو مكان…" className="w-full bg-transparent text-lg outline-none" />
      </label>

      <nav className="mt-4 flex flex-wrap gap-2 text-sm" aria-label="أقسام الفهرس">
        {/* only groups the search left something in, so no chip jumps to a missing section */}
        {(Object.keys(groupLabel) as Person["group"][]).filter((g) => shown.some((x) => x.p.group === g)).map((g) =>
          <a key={g} href={`#g-${g}`} className="chip hover:border-gold">{groupLabel[g]}</a>)}
        {shownPlaces.length > 0 && <a href="#places" className="chip hover:border-gold"><MapPin size={13} /> الأماكن</a>}
      </nav>

      {(Object.keys(groupLabel) as Person["group"][]).map((g) => {
        const list = shown.filter((x) => x.p.group === g);
        if (!list.length) return null;
        return (
          <section key={g} id={`g-${g}`} className="mt-10 scroll-mt-24">
            <h2 className="mb-4 flex items-center gap-2 font-display text-2xl"><Users className="text-gold" size={22} /> {groupLabel[g]}</h2>
            <ul className="grid gap-3 sm:grid-cols-2">
              {list.map(({ p, evs }) => (
                <li key={p.name} className="card p-4">
                  <h3 className="font-display text-lg">{p.name}</h3>
                  <p className="mt-1 text-sm leading-7 text-muted">{p.about}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {evs.map((e) => (
                      <Link key={e.slug} to={`/e/${e.slug}`} className="rounded-full border border-line px-2.5 py-0.5 text-xs hover:border-gold">{e.title}</Link>
                    ))}
                    {withText && (
                      <Link to={`/search?q=${encodeURIComponent(p.forms[0].replace(/\(.*$/, ""))}`} className="inline-flex items-center gap-1 px-1 text-xs text-emerald hover:underline">
                        <Search size={12} /> في نص الكتاب
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {shownPlaces.length > 0 && (
        <section id="places" className="mt-12 scroll-mt-24">
          <h2 className="mb-4 flex items-center gap-2 font-display text-2xl"><MapPin className="text-gold" size={22} /> الأماكن</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {shownPlaces.map((pl) => {
              const evs = book.events.filter((e) => e.place === pl.id);
              return (
                <li key={pl.id} className="card p-4">
                  <h3 className="font-display text-lg">{pl.name}</h3>
                  <p className="mt-1 text-sm leading-7 text-muted">{pl.note}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {evs.map((e) => (
                      <Link key={e.slug} to={`/e/${e.slug}`} className="rounded-full border border-line px-2.5 py-0.5 text-xs hover:border-gold">{e.title}</Link>
                    ))}
                    <Link to={`/map?place=${pl.id}`} className="inline-flex items-center gap-1 px-1 text-xs text-emerald hover:underline"><MapPin size={12} /> على الخريطة</Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {!shown.length && !shownPlaces.length && <p className="mt-10 text-center text-muted">لا نتائج.</p>}
      <p className="mt-10 text-center text-xs text-muted">
        <span className="num">{toArabicDigits(people.length)}</span> علماً و<span className="num">{toArabicDigits(places.length)}</span> مكاناً.
      </p>
    </div>
  );
}
