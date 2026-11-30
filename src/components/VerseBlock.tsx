import type { Verse } from "../data/types";

export function VerseBlock({ verse }: { verse: Verse }) {
  return (
    <figure
      className="pattern relative overflow-hidden rounded-3xl border border-gold/40 bg-gold-soft px-6 py-10 text-center">
      <blockquote className="quran text-[clamp(1.6rem,4vw,2.3rem)] text-emerald">
        <span className="text-gold">﴿</span> {verse.text} <span className="text-gold">﴾</span>
      </blockquote>
      <figcaption className="mt-3 text-sm text-muted">[{verse.ref}]</figcaption>
    </figure>
  );
}
