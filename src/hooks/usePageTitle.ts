import { useEffect } from "react";

const SITE = "الرحيق المختوم";

/** Sets the browser tab title, e.g. «غزوة أحد · الرحيق المختوم». Shown in tabs, history,
 *  bookmarks and search results. No title gives the site name alone (the home page). */
export function usePageTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE;
  }, [title]);
}

/** Pages that render <NotFound /> for a bad id pass this too: their own effect runs after
 *  NotFound's, so passing nothing would overwrite the 404 title with the site name. */
export const NOT_FOUND_TITLE = "الصفحة غير موجودة";
