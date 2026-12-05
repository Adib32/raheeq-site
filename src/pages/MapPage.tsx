import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AnimatePresence, m } from "motion/react";
import { MapPin } from "lucide-react";
import { SiraMap, routes } from "../features/map/SiraMap";
import { book } from "../data/library";
import { placeById, places } from "../data/books/raheeq";
import type { PlaceId } from "../data/types";

import { usePageTitle } from "../hooks/usePageTitle";
export default function MapPage() {
  usePageTitle("خريطة السيرة");
  const [params] = useSearchParams();
  const asked = params.get("place") as PlaceId | null;
  const [sel, setSel] = useState<PlaceId | null>(asked && Object.hasOwn(placeById, asked) ? asked : "makkah");
  const [route, setRoute] = useState<keyof typeof routes | undefined>("hijra");
  const p = sel ? placeById[sel] : null;
  const evs = sel ? book.events.filter((e) => e.place === sel) : [];

  return (
    <div className="gutter mx-auto max-w-6xl py-10">
      <h1 className="font-display text-4xl">خريطة السيرة</h1>
      <p className="mt-2 text-muted">اضغط على أي مكان لترى ما حدث فيه. الخريطة تقريبية للتوضيح.</p>

      <div className="mt-4 flex flex-wrap gap-2">
        {(Object.keys(routes) as (keyof typeof routes)[]).map((k) => (
          <button key={k} type="button" onClick={() => setRoute(route === k ? undefined : k)}
            className={`chip transition-colors ${route === k ? "border-gold bg-gold-soft" : "hover:border-gold"}`}>
            {routes[k].label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_360px]">
        <div className="card overflow-hidden p-2">
          <SiraMap selected={sel} onSelect={setSel} route={route} className="mx-auto max-h-[78vh] w-full" />
        </div>
        <aside className="md:sticky md:top-24 md:self-start">
          <AnimatePresence mode="wait">
            {p && (
              <m.div key={p.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="card p-6">
                <h2 className="flex items-center gap-2 font-display text-2xl"><MapPin className="text-gold" /> {p.name}</h2>
                <p className="mt-2 font-body text-lg leading-9 text-muted">{p.note}</p>
                {evs.length > 0 && (
                  <>
                    <h3 className="mt-4 text-sm font-semibold text-muted">ما حدث هنا</h3>
                    <ul className="mt-2 grid gap-2">
                      {evs.map((e) => (
                        <li key={e.slug}>
                          <Link to={`/e/${e.slug}`} className="block rounded-xl border border-line px-4 py-2.5 hover:border-gold">
                            <span className="block font-semibold">{e.title}</span>
                            <span className="text-xs text-muted">{e.when}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </m.div>
            )}
          </AnimatePresence>
          <div className="mt-4 flex flex-wrap gap-1.5">
            {places.map((x) => (
              <button key={x.id} type="button" onClick={() => setSel(x.id)}
                className={`chip text-xs ${sel === x.id ? "border-emerald text-emerald" : ""}`}>{x.name}</button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
