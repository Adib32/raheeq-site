import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { m } from "motion/react";
import { book, toArabicDigits } from "../data/library";
import { BookText } from "../features/reader/BookText";
import type { BookPart } from "../data/types";

import { usePageTitle } from "../hooks/usePageTitle";
/** «عن الكتاب»: the book's details, how the site is built, and the parts of the
 *  book outside the chapters (opening words, references) with their own text. */
/** One part of the book outside the stations (a component of its own, so a re-render keeps opened texts open). */
const Part = ({ p }: { p: BookPart }) => (
  <section id={p.slug} className="scroll-mt-24">
    <p className="mb-2 text-sm leading-7 text-muted">{p.about}</p>
    <BookText event={p} heading={p.title} />
  </section>
);

export default function AboutPage() {
  usePageTitle("عن الكتاب");
  const { hash } = useLocation();
  const { meta, eras, events, parts } = book;
  const opening = parts.filter((p) => p.pages[0] < events[0].pages[0]);
  const closing = parts.filter((p) => p.pages[0] > events[events.length - 1].pages[1]);

  // after Layout's scroll-to-top on the same navigation, or it cancels this scroll
  useEffect(() => {
    if (!hash) return;
    const id = requestAnimationFrame(() =>
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" }));
    return () => cancelAnimationFrame(id);
  }, [hash]);

  return (
    <>
      <header className="pattern relative border-b border-line bg-paper">
        <div className="gutter mx-auto max-w-4xl py-14">
          <m.span initial={{ width: 0 }} animate={{ width: 64 }} className="mb-4 block h-1.5 rounded-full bg-gold" />
          <p className="text-sm text-muted">عن الكتاب</p>
          <h1 className="font-display text-4xl sm:text-5xl">{meta.title}</h1>
          <p className="mt-3 font-body text-xl leading-9 text-muted">{meta.subtitle}</p>
          <dl className="mt-6 grid gap-2 text-sm sm:grid-cols-3">
            <div><dt className="text-muted">المؤلف</dt><dd className="font-bold">الشيخ {meta.author}</dd></div>
            <div><dt className="text-muted">الطبعة</dt><dd className="font-bold">{meta.edition}</dd></div>
            <div><dt className="text-muted">عدد الصفحات</dt><dd className="num font-bold">{toArabicDigits(meta.pageCount)}</dd></div>
          </dl>
        </div>
      </header>

      <div className="gutter mx-auto mt-10 grid max-w-4xl gap-10">
        <section className="card p-6 leading-8">
          <h2 className="mb-3 font-display text-2xl">الكتاب والموقع</h2>
          <p>{meta.description}</p>
          <p className="mt-3">
            رُتّب الكتاب في هذا الموقع على <span className="num">{toArabicDigits(eras.length)}</span> أقسام
            و<span className="num">{toArabicDigits(events.length)}</span> حدثاً. في كل حدث نص الكتاب كما هو،
            ومعه خلاصة وقصة وأسئلة كُتبت للموقع تبسيطاً، مع أرقام صفحات الكتاب للرجوع إليه.
          </p>
          <p className="mt-3 text-sm text-muted">
            نص الآيات المضاف من المصحف مأخوذ من{" "}
            <a href="https://tanzil.net" target="_blank" rel="noopener noreferrer" className="font-bold text-emerald hover:underline">
              نص تنزيل للقرآن الكريم (tanzil.net)
            </a>
            . ولا تصوّر الرسوم النبي ﷺ ولا الصحابة ولا الأنبياء.
          </p>
          <Link to="/" className="btn btn-gold mt-5">ابدأ السيرة ←</Link>
        </section>

        {opening.length > 0 && (
          <div className="grid gap-6">
            <h2 className="font-display text-3xl">قبل السيرة</h2>
            {opening.map((p) => <Part key={p.slug} p={p} />)}
          </div>
        )}

        {closing.length > 0 && (
          <div className="grid gap-6">
            <h2 className="font-display text-3xl">بعد السيرة</h2>
            {closing.map((p) => <Part key={p.slug} p={p} />)}
          </div>
        )}
      </div>
    </>
  );
}
