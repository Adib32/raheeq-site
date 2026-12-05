import type { Plugin } from "vite";
import { events } from "../src/data/books/raheeq/events";
import { eras } from "../src/data/books/raheeq/book";

/** The public address. If the site moves to its own domain, change it here and in the
 *  og:url / og:image tags of index.html, then rebuild. */
export const SITE_URL = "https://raheeq.raheeq-site.workers.dev";

/** Writes robots.txt and sitemap.xml into the build, so search engines find every event page.
 *  Without them, both paths fell through to index.html. */
export function seoPlugin(): Plugin {
  return {
    name: "raheeq-seo",
    apply: "build",
    generateBundle() {
      const paths = ["/", "/book", "/map", "/people", ...eras.map((e) => `/era/${e.id}`), ...events.map((e) => `/e/${e.slug}`)];
      const urls = paths.map((p) => `  <url><loc>${SITE_URL}${p === "/" ? "/" : p}</loc></url>`).join("\n");
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      });
      // /saved and /practice hold only the reader's own data, so there is nothing there to index.
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: `User-agent: *\nDisallow: /saved\nDisallow: /practice\nDisallow: /search\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
      });
    },
  };
}
