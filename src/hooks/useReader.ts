import { useStored } from "./useStored";

/** Per-reader data: what was read, quiz answers, bookmarks, notes, last place. */
export function useReader() {
  const [read, setRead] = useStored<Record<string, true>>("rh-read", {});
  const [answers, setAnswers] = useStored<Record<string, number>>("rh-quiz", {});
  const [saved, setSaved] = useStored<string[]>("rh-saved", []);
  const [notes, setNotes] = useStored<Record<string, string>>("rh-notes", {});
  const [last, setLast] = useStored<string | null>("rh-last", null);

  return {
    read,
    answers,
    saved,
    notes,
    last,
    isRead: (slug: string) => !!read[slug],
    toggleRead: (slug: string) =>
      setRead((r) => {
        const n = { ...r };
        if (n[slug]) delete n[slug];
        else n[slug] = true;
        return n;
      }),
    markRead: (slug: string) => setRead((r) => (r[slug] ? r : { ...r, [slug]: true })),
    answer: (key: string, i: number) => setAnswers((a) => ({ ...a, [key]: i })),
    isSaved: (slug: string) => saved.includes(slug),
    toggleSaved: (slug: string) =>
      setSaved((s) => (s.includes(slug) ? s.filter((x) => x !== slug) : [...s, slug])),
    setNote: (slug: string, text: string) =>
      setNotes((n) => {
        const c = { ...n };
        if (text.trim()) c[slug] = text;
        else delete c[slug];
        return c;
      }),
    setLast,
    reset: () => {
      setRead({});
      setAnswers({});
    },
  };
}
