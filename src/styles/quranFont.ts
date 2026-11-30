/** The mushaf font (Amiri Quran) is only needed where a verse is shown, so its stylesheet is not part
 *  of the page head. It is added the first time an element with the `quran` class appears. */
const HREF = "https://fonts.googleapis.com/css2?family=Amiri+Quran&display=swap";

export function loadQuranFontWhenNeeded() {
  const add = () => {
    if (!document.querySelector(".quran")) return false;
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: HREF });
    document.head.appendChild(link);
    return true;
  };
  if (add()) return;
  const obs = new MutationObserver(() => { if (add()) obs.disconnect(); });
  obs.observe(document.body, { childList: true, subtree: true });
}
