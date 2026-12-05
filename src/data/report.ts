/**
 * «بلّغ عن خطأ»: each paragraph of the book text links to a Google Form with its place already filled in.
 *
 * To set it up: make the form (fields: «الموضع», «النص في الموقع», «الصواب في الكتاب», «ملاحظة»),
 * open ⋮ → «Get pre-filled link», type anything in the first two fields, copy the link, and read off it:
 *   url   = https://docs.google.com/forms/d/e/<id>/viewform
 *   where = the entry.<number> of «الموضع»
 *   text  = the entry.<number> of «النص في الموقع»
 * While `url` is empty, no report button shows. «الموضع» is a short-answer field, so it holds one line.
 */
export const REPORT_FORM = {
  url: "https://docs.google.com/forms/d/e/1FAIpQLSey21vqjICD0Q3eMoiMC-_wlO_ft2EqDvpH-5cS4nBP0z3zzA/viewform",
  where: "entry.766053648",
  text: "entry.995847217",
};

export const reportReady = () => !!(REPORT_FORM.url && REPORT_FORM.where && REPORT_FORM.text);

/** The longest stretch of the paragraph sent with a report, so the address stays short. */
const SNIPPET = 300;

/** The form address with the place and the text as the site shows them. */
export function reportUrl(o: { title: string; page: number; link: string; text: string }) {
  const text = o.text.length > SNIPPET ? o.text.slice(0, SNIPPET) + "…" : o.text;
  const q = new URLSearchParams({ usp: "pp_url" });
  q.set(REPORT_FORM.where, `${o.title} · ص ${o.page} — ${o.link}`);
  q.set(REPORT_FORM.text, text);
  return `${REPORT_FORM.url}?${q}`;
}
