import type { ReactNode } from "react";
import { motion } from "motion/react";
import { useActiveStep } from "../../hooks/useInView";
import { toArabicDigits } from "../../data/library";
import { Tabsit } from "../../components/Tabsit";

/** Scroll-driven schematic scenes (like the Badr scene). Groups are dots and places are symbols:
 *  no person is ever drawn. The steps are written for the site from the station's summary (تبسيط). */

export interface Step { title: string; body: string; figure?: string }
type Pos = [number, number] | null;

/** A group of dots moving between positions, one per step; null hides it (it stays where it was). */
export function Group({ at, color, n, step, label }: { at: Pos[]; color: string; n: number; step: number; label: string }) {
  const here = at[step];
  const last = here ?? [...at.slice(0, step)].reverse().find(Boolean) ?? at.find(Boolean) ?? [0, 0];
  const [x, y] = last;
  const dots = Array.from({ length: n }, (_, i) => ({ dx: (i % 5) * 7 - Math.min(n - 1, 4) * 3.5, dy: Math.floor(i / 5) * 7 - 4 }));
  return (
    <motion.g animate={{ x, y, opacity: here ? 1 : 0 }} transition={{ type: "spring", stiffness: 40, damping: 14 }} initial={false} aria-hidden>
      {dots.map((d, i) => <circle key={i} cx={d.dx} cy={d.dy} r="2.6" fill={color} />)}
      <text y={-14} fontSize="11" textAnchor="middle" fill={color} fontWeight={700}
        style={{ paintOrder: "stroke", stroke: "var(--sand)", strokeWidth: 3 }}>{label}</text>
    </motion.g>
  );
}

/** A named place: a small symbol with its name. */
export function Place({ x, y, name, kind = "dot", side = "end" }: { x: number; y: number; name: string; kind?: "dot" | "kaaba" | "cave" | "mosque"; side?: "start" | "end" }) {
  return (
    <g aria-hidden>
      {kind === "kaaba" && <rect x={x - 6} y={y - 6} width="12" height="12" fill="var(--ink)" stroke="var(--gold)" strokeWidth="1.5" />}
      {kind === "cave" && <path d={`M${x - 9} ${y + 5} Q${x} ${y - 12} ${x + 9} ${y + 5}Z`} fill="var(--sand-2)" stroke="var(--muted)" />}
      {kind === "mosque" && <path d={`M${x - 7} ${y + 6} V${y - 1} Q${x} ${y - 9} ${x + 7} ${y - 1} V${y + 6}Z`} fill="var(--emerald)" />}
      {kind === "dot" && <circle cx={x} cy={y} r="5" fill="var(--paper)" stroke="var(--emerald)" strokeWidth="2" />}
      <text x={side === "end" ? x - 12 : x + 12} y={y + 4} fontSize="12" fontWeight={700} fill="var(--ink)" textAnchor={side}
        style={{ paintOrder: "stroke", stroke: "var(--sand)", strokeWidth: 3 }}>{name}</text>
    </g>
  );
}

export function ScrollScene({ id, title, name, steps, draw }: {
  id: string; title: string; name: string; steps: Step[]; draw: (step: number) => ReactNode;
}) {
  const { active, bind } = useActiveStep(steps.length);
  return (
    <section aria-labelledby={`${id}-h`} className="relative">
      <div className="mb-6 text-center">
        <p className="flex items-center justify-center gap-2 text-sm text-gold-ink">مشهد تفاعلي · مرّر للأسفل <Tabsit /></p>
        <h2 id={`${id}-h`} className="font-display text-3xl">{title}</h2>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="sticky top-20 z-10 h-[44vh] md:order-2 md:h-[calc(100vh-7rem)]">
          <div className="card h-full p-2 shadow-sm">
            <svg viewBox="0 0 400 520" className="h-full w-full" style={{ direction: "ltr" }} role="img"
              aria-label={`مخطط توضيحي، ${name}: ${steps[active].title}`}>
              <rect width="400" height="520" rx="22" fill="var(--sand)" />
              {draw(active)}
              <text x="388" y="510" fontSize="9" fill="var(--muted)" textAnchor="end">مخطط توضيحي تقريبي</text>
            </svg>
          </div>
        </div>
        <div className="md:order-1">
          {steps.map((s, i) => (
            <div key={i} {...bind(i)} className="flex min-h-[65vh] items-center py-8 md:min-h-[85vh]">
              <motion.div animate={{ opacity: active === i ? 1 : 0.35, scale: active === i ? 1 : 0.97 }}
                className={`card w-full p-6 ${active === i ? "border-gold shadow-lg" : ""}`}>
                <div className="mb-2 flex items-center gap-2">
                  <span className="num grid h-7 w-7 place-items-center rounded-full bg-emerald text-sm text-paper">{toArabicDigits(i + 1)}</span>
                  <h3 className="font-display text-xl">{s.title}</h3>
                </div>
                {s.figure && <p className="mb-2 font-display text-2xl text-gold">{s.figure}</p>}
                <p className="font-body text-lg leading-9">{s.body}</p>
              </motion.div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The Red Sea along the west edge, for the scenes drawn on a map. */
export const Sea = () => (
  <g aria-hidden>
    <path d="M0 0 H60 Q85 120 72 220 T55 380 Q45 460 62 520 H0Z" fill="var(--madani)" fillOpacity=".2" />
    <text x="26" y="270" fontSize="11" fill="var(--madani)" transform="rotate(-90 26 270)" textAnchor="middle">البحر الأحمر</text>
  </g>
);
