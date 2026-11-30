import { motion } from "motion/react";
import type { PlaceId } from "../../data/types";
import { places, project } from "../../data/books/raheeq";

type LL = [lat: number, lon: number];
const pt = ([lat, lon]: LL) => project(lat, lon);
const path = (pts: LL[]) => pts.map((p, i) => `${i ? "L" : "M"}${pt(p).x.toFixed(1)} ${pt(p).y.toFixed(1)}`).join(" ");

/** Simplified Red Sea outline (approximate, for orientation only). */
const sea: LL[] = [
  [29.55, 35.0], [29.3, 34.95], [28.1, 34.8], [27.9, 35.1], [27.35, 35.7], [26.2, 36.45], [25.05, 37.25],
  [24.08, 38.05], [22.8, 39.03], [21.5, 39.17], [20.15, 40.27], [19.5, 40.6], [19.5, 37.3], [21.0, 37.1],
  [23.0, 35.7], [25.0, 34.9], [27.0, 33.9], [27.8, 34.3], [28.5, 34.5], [29.5, 34.9],
];

export const routes: Record<string, { label: string; pts: LL[] }> = {
  hijra: { label: "طريق الهجرة (تقريبي)", pts: [[21.42, 39.83], [21.38, 39.85], [21.9, 39.3], [22.7, 39.15], [23.6, 38.95], [24.2, 39.35], [24.47, 39.61]] },
  badr: { label: "من المدينة إلى بدر", pts: [[24.47, 39.61], [24.1, 39.3], [23.78, 38.79]] },
  tabuk: { label: "إلى تبوك", pts: [[24.47, 39.61], [25.7, 39.0], [26.6, 37.9], [28.38, 36.57]] },
  fath: { label: "إلى مكة عام الفتح", pts: [[24.47, 39.61], [23.6, 39.2], [22.5, 39.4], [21.42, 39.83]] },
};

interface Props {
  highlight?: PlaceId[];
  route?: keyof typeof routes;
  selected?: PlaceId | null;
  onSelect?: (id: PlaceId) => void;
  className?: string;
  /** Show only the main places (less clutter in small maps) */
  compact?: boolean;
}

const minor: PlaceId[] = ["hira", "thawr", "uhud", "hudaybiyah", "abwa", "hunayn"];

export function SiraMap({ highlight = [], route, selected, onSelect, className = "", compact }: Props) {
  const shown = [...places].sort((a, b) => Number(!minor.includes(a.id)) - Number(!minor.includes(b.id))).filter((p) => !p.offMap && (!compact || !minor.includes(p.id) || highlight.includes(p.id)));
  const r = route ? routes[route] : undefined;

  return (
    <svg viewBox="-10 0 420 620" className={className} style={{ direction: "ltr" }} role="img" aria-label="خريطة تقريبية لغرب جزيرة العرب">
      <defs>
        <pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".8" fill="var(--sand-2)" />
        </pattern>
      </defs>
      <rect x="-10" width="420" height="620" fill="var(--sand)" />
      <rect x="-10" width="420" height="620" fill="url(#dots)" opacity=".6" />
      <path d={path(sea) + "Z"} fill="var(--madani)" fillOpacity=".22" stroke="var(--madani)" strokeOpacity=".5" />
      <text x={pt([24, 37]).x} y={pt([24, 37]).y} fill="var(--madani)" fontSize="13" textAnchor="middle"
        transform={`rotate(52 ${pt([24, 37]).x} ${pt([24, 37]).y})`} opacity=".8">البحر الأحمر</text>
      <text x="370" y="40" fill="var(--muted)" fontSize="11" textAnchor="middle">ش ↑</text>

      {/* Habasha: off the map, across the sea */}
      <g opacity={highlight.includes("habasha") ? 1 : 0.6}>
        <path d="M70 600 L40 612" stroke="var(--makki)" strokeWidth="2" markerEnd="" />
        <text x="62" y="592" fontSize="12" fill="var(--makki)" textAnchor="middle">← الحبشة</text>
      </g>

      {r && (
        <motion.path key={route} d={path(r.pts)} fill="none" stroke="var(--gold)" strokeWidth="3" strokeDasharray="6 5"
          strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 2, ease: "easeInOut" }} />
      )}

      {shown.map((p) => {
        const { x, y } = project(p.lat, p.lon);
        const on = highlight.includes(p.id) || selected === p.id;
        const big = p.id === "makkah" || p.id === "madinah";
        const labelLeft = ["uhud", "hira", "hunayn", "taif"].includes(p.id);
        const labelDy = p.id === "thawr" ? 14 : p.id === "hira" ? -6 : p.id === "uhud" ? -8 : 4;
        return (
          <g key={p.id} onClick={onSelect ? () => onSelect(p.id) : undefined}
            className={onSelect ? "cursor-pointer" : ""} role={onSelect ? "button" : undefined}
            aria-label={onSelect ? p.name : undefined} tabIndex={onSelect ? 0 : undefined}
            onKeyDown={onSelect ? (e) => (e.key === "Enter" || e.key === " ") && onSelect(p.id) : undefined}>
            {on && (
              <circle cx={x} cy={y} r="14" fill="var(--gold)" opacity=".25">
                <animate attributeName="r" values="8;18;8" dur="2.4s" repeatCount="indefinite" />
              </circle>
            )}
            <circle cx={x} cy={y} r={big ? 6 : minor.includes(p.id) && !on ? 2.6 : 4} fill={on ? "var(--gold)" : "var(--emerald)"} stroke="var(--paper)" strokeWidth="1.5" />
            {(!minor.includes(p.id) || on) && <text x={labelLeft ? x + 9 : x - 9} y={y + labelDy} fontSize={big ? 15 : 12}
              fontWeight={on || big ? 700 : 500} fill={on ? "var(--ink)" : "var(--muted)"}
              textAnchor={labelLeft ? "start" : "end"} style={{ paintOrder: "stroke", stroke: "var(--sand)", strokeWidth: 3 }}>
              {p.name}
            </text>}
          </g>
        );
      })}
      <text x="400" y="612" fontSize="10" fill="var(--muted)" textAnchor="end">مخطط توضيحي تقريبي</text>
    </svg>
  );
}
