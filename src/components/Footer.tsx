import { Link } from "react-router-dom";
import { book } from "../data/library";

export function Footer() {
  return (
    <footer className="site-footer mt-24 border-t border-line bg-paper">
      <div className="gutter mx-auto max-w-6xl py-10 text-sm text-muted">
        <div className="ornament mb-6 font-display text-lg" aria-hidden="true">✦</div>
        <p className="mx-auto max-w-3xl text-center leading-8">
          موقع تفاعلي مبني على كتاب «{book.meta.title}» للشيخ {book.meta.author}، {book.meta.edition}.
          الخلاصات والقصص والأسئلة في الموقع تبسيط كُتب لهذا الموقع، وأرقام الصفحات تشير إلى الكتاب للرجوع إليه.
          الرسوم لا تصوّر النبي ﷺ ولا الصحابة ولا الأنبياء.
        </p>
        <p className="mt-4 text-center">
          <Link to="/book" className="font-bold text-emerald hover:underline">عن الكتاب</Link>: مقدمة الناشر، وكلمة المؤلف، وثبت المراجع، ومصدر نص الآيات.
        </p>
        <p className="mt-4 text-center">صدقة جارية. اللهم اجعله خالصاً لوجهك.</p>
      </div>
    </footer>
  );
}
