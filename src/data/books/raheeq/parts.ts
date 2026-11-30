// Parts of the book outside the biography's chapters: the opening words and the
// list of references. Shown on the «عن الكتاب» page with the book's own text.
// The cover and copyright pages (1–4) and the table of contents (495–512) are
// left out: the site's own sections take the place of the contents list.
import type { BookPart } from "../../types";

export const parts: BookPart[] = [
  {
    "slug": "league-word",
    "title": "كلمة رابطة العالم الإسلامي",
    "pages": [5, 8],
    "about": "كلمة الأمين العام لرابطة العالم الإسلامي عن مسابقة السيرة النبوية التي فاز فيها هذا الكتاب بالجائزة الأولى."
  },
  {
    "slug": "publisher-intro",
    "title": "مقدمة الناشر",
    "pages": [9, 11],
    "about": "كلمة الناشر عن مكانة السيرة النبوية، وكيف ينبغي أن تُقرأ."
  },
  {
    "slug": "author-word",
    "title": "كلمة المؤلف",
    "pages": [13, 14],
    "about": "المؤلف يشرح كيف كتب الكتاب ومنهجه في التحقيق والاختصار."
  },
  {
    "slug": "references",
    "title": "ثبت المراجع",
    "pages": [489, 494],
    "about": "الكتب التي رجع إليها المؤلف."
  }
];
