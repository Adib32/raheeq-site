import { useMemo } from "react";
import { motion } from "motion/react";

/** Night sky over the mountains of Makkah, with the Kaaba drawn as a simple
 *  building silhouette. Decorative only. */
export function MeccaNight({ className = "" }: { className?: string }) {
  const stars = useMemo(() => {
    let seed = 7;
    const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    return Array.from({ length: 90 }, () => ({
      x: rnd() * 1200, y: rnd() * 330, r: rnd() * 1.4 + 0.3, d: 2 + rnd() * 4, delay: rnd() * 4,
    }));
  }, []);

  return (
    <svg viewBox="0 0 1200 560" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#06110e" />
          <stop offset=".55" stopColor="#0d2a23" />
          <stop offset="1" stopColor="#1d4a3c" />
        </linearGradient>
        <radialGradient id="glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#f3d68e" stopOpacity=".55" />
          <stop offset="1" stopColor="#f3d68e" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hill1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#123329" />
          <stop offset="1" stopColor="#0a1f19" />
        </linearGradient>
      </defs>
      <rect width="1200" height="560" fill="url(#sky)" />
      {stars.map((s, i) => (
        <circle key={i} className="star" cx={s.x} cy={s.y} r={s.r} fill="#f8eccd"
          style={{ ["--d" as string]: `${s.d}s`, ["--delay" as string]: `${s.delay}s` }} />
      ))}
      {/* crescent */}
      <motion.g initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.6, ease: "easeOut" }}>
        <circle cx="930" cy="120" r="90" fill="url(#glow)" />
        <path d="M948 72a52 52 0 1 0 0 96a42 42 0 1 1 0-96z" fill="#f3d68e" />
      </motion.g>
      {/* far mountains */}
      <path d="M0 400 L90 330 L170 370 L260 300 L360 360 L430 320 L520 380 L640 300 L720 350 L820 290 L930 360 L1020 320 L1120 370 L1200 330 V560 H0Z" fill="#103028" opacity=".9" />
      {/* Jabal an-Nur with a small light for Hira */}
      <path d="M760 420 L880 250 L1010 420Z" fill="#0f2c24" />
      <circle cx="884" cy="262" r="3" fill="#f3d68e" className="star" style={{ ["--d" as string]: "5s" }} />
      {/* near hills */}
      <path d="M0 470 Q150 410 300 450 T620 440 T900 455 T1200 430 V560 H0Z" fill="url(#hill1)" />
      {/* Kaaba */}
      <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 1.2 }}>
        <ellipse cx="560" cy="500" rx="200" ry="26" fill="#f3d68e" opacity=".08" />
        <path d="M520 420 L600 420 L612 410 L612 488 L600 500 L520 500Z" fill="#050807" />
        <path d="M600 420 L612 410 L612 488 L600 500Z" fill="#111816" />
        <rect x="520" y="436" width="80" height="7" fill="#c9a659" />
        <path d="M600 436 L612 427 L612 434 L600 443Z" fill="#a7802f" />
        <rect x="548" y="470" width="10" height="22" rx="1" fill="#c9a659" opacity=".85" />
      </motion.g>
      {/* ground */}
      <rect y="500" width="1200" height="60" fill="#081a15" />
    </svg>
  );
}
