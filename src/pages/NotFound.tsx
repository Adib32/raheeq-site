import { Link } from "react-router-dom";

import { NOT_FOUND_TITLE, usePageTitle } from "../hooks/usePageTitle";
export default function NotFound() {
  usePageTitle(NOT_FOUND_TITLE);
  return (
    <div className="gutter mx-auto max-w-xl py-24 text-center">
      <p className="font-display text-7xl text-gold">٤٠٤</p>
      <h1 className="mt-4 font-display text-3xl">هذه الصفحة غير موجودة</h1>
      <Link to="/" className="btn btn-primary mt-8">العودة إلى الرئيسية</Link>
    </div>
  );
}
