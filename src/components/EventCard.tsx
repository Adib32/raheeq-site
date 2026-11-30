import { Link } from "react-router-dom";
import { Check, BookOpen } from "lucide-react";
import type { BookEvent } from "../data/types";
import { book, toArabicDigits, toneVar } from "../data/library";
import { useReader } from "../hooks/useReader";

export function EventCard({ e, n }: { e: BookEvent; n?: number }) {
  const r = useReader();
  const era = book.eras.find((x) => x.id === e.era);
  const read = r.isRead(e.slug);
  return (
    <div>
      <Link to={`/e/${e.slug}`}
        className="card group relative flex h-full flex-col overflow-hidden p-5 transition-all hover:-translate-y-1 hover:border-gold hover:shadow-lg">
        <span className="absolute inset-y-0 right-0 w-1" style={{ background: toneVar(era?.tone ?? "muted") }} />
        <div className="mb-2 flex items-center gap-2 text-xs text-muted">
          {n != null && <span className="num font-display text-base text-gold-ink">{toArabicDigits(n)}</span>}
          <span>{e.when}</span>
          {read && <span className="ms-auto inline-flex items-center gap-1 text-good"><Check size={14} /> قرأتها</span>}
        </div>
        <h3 className="font-display text-xl leading-snug text-ink group-hover:text-emerald">{e.title}</h3>
        <p className="mt-2 flex-1 font-body text-[15px] leading-8 text-muted">{e.gist}</p>
        <div className="mt-4 flex items-center gap-1.5 text-xs text-muted">
          <BookOpen size={14} /> ص <span className="num">{toArabicDigits(e.pages[0])}–{toArabicDigits(e.pages[1])}</span>
        </div>
      </Link>
    </div>
  );
}
