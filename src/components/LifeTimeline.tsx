import { Link } from "react-router-dom";
import { book, countWord, toArabicDigits, toneVar } from "../data/library";
import { useReader } from "../hooks/useReader";

/** Short names for the timeline, so every name fits on the line without hovering.
 *  The full title is the link's tooltip and accessible name. */
const short: Record<string, string> = {
  birth: "المولد", youth: "اليتيم الأمين",
  wahy: "الوحي", secret: "الدعوة السرية", public: "الجهر بالدعوة", habasha: "الحبشة", "hamza-umar": "حمزة وعمر",
  boycott: "المقاطعة", sorrow: "عام الحزن", taif: "الطائف", tribes: "القبائل", isra: "الإسراء", aqaba: "العقبة", hijra: "الهجرة",
  madinah: "المجتمع الجديد", badr: "بدر", "after-badr": "بعد بدر", uhud: "أحد", "after-uhud": "بعد أحد", ahzab: "الخندق",
  mustaliq: "المصطلق", hudaybiyah: "الحديبية", letters: "الرسائل", khaybar: "خيبر", mutah: "مؤتة", fath: "فتح مكة",
  hunayn: "حنين", tabuk: "تبوك", wufud: "الوفود", death: "الوفاة",
};

/** Each period gets its own row and scale, so the ten crowded Madinan years get as much room as
 *  the forty years before the mission. */
const rows = [
  { era: "birth", label: "قبل البعثة", from: 0, to: 40, ticks: [0, 6, 8, 25, 40], hijri: false },
  { era: "makkah", label: "العهد المكي", from: 40, to: 53, ticks: [40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53], hijri: false },
  { era: "madinah", label: "العهد المدني", from: 53, to: 63, ticks: [53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63], hijri: true },
];

/** Madinan ages are lunar and count from the arrival in Madinah (Rabi' I, 1 AH) at 53:
 *  age = 52 + AH year + (month - 3) / 12, so the death (Rabi' I, 11 AH) is 63.
 *  A tick names the hijri year running at that age; each year starts at Muharram, two months
 *  before the age turns. */
const hijriYear = (age: number) => Math.floor(age - 52 + 2 / 12);

/** Width the layout is computed for; the strip is never narrower, so labels never overlap. */
const W = 860;
const LANE = 24;
const LANES = 3;
const labelWidth = (s: string) => s.length * 7 + 18;

interface Placed { slug: string; title: string; when: string; era: string; x: number; lane: number; up: boolean; w: number; label: string }

/** Puts each label in the first lane (above, then below, then further out) where it does not
 *  touch a label already there. Dots stay at their true age. */
function layout(evs: typeof book.events, from: number, to: number): Placed[] {
  const lanes: [number, number][][] = Array.from({ length: LANES * 2 }, () => []);
  return evs.map((e) => {
    const label = short[e.slug] ?? e.title;
    const w = labelWidth(label);
    const x = ((e.age! - from) / (to - from)) * W;
    const c = Math.min(W - w / 2, Math.max(w / 2, x));
    const a = c - w / 2 - 4, b = c + w / 2 + 4;
    let k = lanes.findIndex((l) => l.every(([s, t]) => b < s || a > t));
    if (k < 0) k = lanes.length - 1;
    lanes[k].push([a, b]);
    return { slug: e.slug, title: e.title, when: e.when, era: e.era, x, lane: k >> 1, up: k % 2 === 0, w, label };
  });
}

/** The 63 years of the Prophet's life ﷺ, right to left, one row per period; every station is a dot
 *  with its name shown, and a gold dot means it was read. */
export function LifeTimeline() {
  const r = useReader();
  const tone = (era: string) => toneVar(book.eras.find((x) => x.id === era)?.tone ?? "muted");

  return (
    <div>
      <div className="relative">
        <div className="card thin-scroll overflow-x-auto p-5 sm:p-7">
          <div className="mx-auto grid gap-2" style={{ width: W, minWidth: W }}>
            {rows.map((row) => {
              const evs = book.events.filter((e) => e.age != null && e.era === row.era);
              const placed = layout(evs, row.from, row.to);
              const up = Math.max(0, ...placed.filter((p) => p.up).map((p) => p.lane + 1));
              const down = Math.max(0, ...placed.filter((p) => !p.up).map((p) => p.lane + 1));
              const lineY = up * LANE + 14;
              const height = lineY + 34 + down * LANE;
              const pos = (age: number) => ((age - row.from) / (row.to - row.from)) * W;
              const color = tone(row.era);
              return (
                <section key={row.era} aria-label={row.label}>
                  <h3 className="flex items-baseline gap-2 text-sm font-semibold" style={{ color }}>
                    {row.label}
                    <span className="num text-xs font-normal text-muted">
                      من العمر {toArabicDigits(row.from)} إلى {toArabicDigits(row.to)} ({toArabicDigits(row.to - row.from)} {countWord(row.to - row.from, "سنة", "سنوات")})
                    </span>
                  </h3>
                  <div className="relative" style={{ height }}>
                    {/* the line */}
                    <div className="absolute inset-x-0 h-1.5 rounded-full" style={{ top: lineY - 3, background: color, opacity: 0.8 }} />
                    {/* year ticks: age, and the hijri year in the Madinan row */}
                    {row.ticks.map((t) => (
                      <span key={t} className="num absolute text-[11px] leading-4 text-muted" style={{ top: lineY + 7, right: pos(t), transform: "translateX(50%)" }}>
                        {toArabicDigits(t)}
                        {row.hijri && t > row.from && <span className="block text-[10px] text-gold-ink">{toArabicDigits(hijriYear(t))}هـ</span>}
                      </span>
                    ))}
                    {placed.map((p) => {
                      const read = r.isRead(p.slug);
                      const labelTop = p.up ? lineY - 12 - (p.lane + 1) * LANE + 2 : lineY + 34 + p.lane * LANE;
                      const lx = Math.min(W - p.w / 2, Math.max(p.w / 2, p.x));
                      const stemTop = p.up ? labelTop + LANE - 4 : lineY + 6;
                      const stemBottom = p.up ? lineY - 6 : labelTop + 2;
                      return (
                        <Link key={p.slug} to={`/e/${p.slug}`} title={`${p.title} · ${p.when}`} aria-label={`${p.title}${read ? "، قرأتها" : ""}`}
                          className="group absolute inset-0 outline-none" style={{ pointerEvents: "none" }}>
                          {stemBottom > stemTop && (
                            <span className="absolute w-px bg-line group-hover:bg-gold" style={{ right: p.x, top: stemTop, height: stemBottom - stemTop }} aria-hidden />
                          )}
                          <span className="pointer-events-auto absolute block h-4 w-4 rounded-full border-[3px] shadow transition-transform group-hover:scale-125 group-focus-visible:scale-125"
                            style={{ right: p.x, top: lineY - 8, transform: "translateX(50%)", borderColor: color, background: read ? "var(--gold)" : "var(--paper)" }} aria-hidden />
                          <span className={`pointer-events-auto absolute whitespace-nowrap rounded-md px-1.5 text-center text-xs leading-5 transition-colors group-hover:bg-ink group-hover:text-paper group-focus-visible:bg-ink group-focus-visible:text-paper ${read ? "bg-gold-soft text-gold-ink" : "text-ink"}`}
                            style={{ right: lx, top: labelTop, width: p.w - 6, transform: "translateX(50%)" }}>
                            {p.label}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })}
            <p className="text-xs text-muted">العمر بالسنوات، وتحت العهد المدني سنة الهجرة · النقطة الذهبية = قرأتها</p>
          </div>
        </div>
        {/* On narrow screens the strip is wider than the card: fade the far edge and say it scrolls */}
        <div className="pointer-events-none absolute inset-y-px left-px w-10 rounded-l-[17px] bg-gradient-to-r from-paper to-transparent lg:hidden" aria-hidden />
      </div>
      <p className="mt-2 text-center text-xs text-muted lg:hidden">مرّر الخط لترى بقية العمر ←</p>
    </div>
  );
}
