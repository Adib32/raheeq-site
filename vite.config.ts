import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
import { reviewPlugin } from "./tools/review-plugin";

/** The book's own text (content/*.json) is used in dev on this machine.
 *  A production build leaves it out unless BOOK_TEXT=1 is set, so it is
 *  never published by accident before written permission is in hand. */
export default defineConfig(({ command }) => {
  const withText = command === "serve" ? process.env.BOOK_TEXT !== "0" : process.env.BOOK_TEXT === "1";
  const dir = withText ? "./content" : "./src/data/empty-content";
  return {
    plugins: [react(), tailwindcss(), ...(withText ? [reviewPlugin(fileURLToPath(new URL(".", import.meta.url)))] : [])],
    resolve: { alias: { "@book-text": fileURLToPath(new URL(dir, import.meta.url)) } },
    define: { __BOOK_TEXT__: JSON.stringify(withText) },
  };
});
