import type { Plugin } from "vite";
import fs from "node:fs";
import path from "node:path";

/** Dev-only endpoints for the text review screen (/review). Never part of a build.
 *  GET  /__review/page/p204.jpg   page image rendered by tools/ocr/extract.py
 *  GET  /__review/text/badr       the current content/badr.json (fresh, not the bundled copy)
 *  POST /__review/save/badr       writes content/badr.json; the previous version goes to content/.bak/badr/
 *  A save carries the X-Version it was made from (the file's mtime, sent with GET text);
 *  if the file changed on disk since (a tool rewrote it), the save is refused with 409. */
export function reviewPlugin(root: string): Plugin {
  const content = path.join(root, "content");
  const pages = path.join(root, "tools", "ocr", "pages");
  const version = (file: string) => String(fs.statSync(file).mtimeMs);
  // every save keeps the file it replaces; the newest KEEP per chapter stay
  const KEEP = 40;
  const backup = (slug: string, file: string) => {
    const dir = path.join(content, ".bak", slug);
    fs.mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    fs.copyFileSync(file, path.join(dir, `${stamp}.json`));
    const old = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
    for (const f of old.slice(0, Math.max(0, old.length - KEEP))) fs.rmSync(path.join(dir, f));
  };
  const slugOk = (s: string) => /^[a-z0-9-]+$/.test(s) && fs.existsSync(path.join(content, `${s}.json`));

  return {
    name: "raheeq-review",
    apply: "serve",
    // Saving a file must not reload the review page.
    handleHotUpdate({ file }) {
      if (path.resolve(file).startsWith(content)) return [];
    },
    configureServer(server) {
      server.middlewares.use("/__review", (req, res) => {
        const send = (code: number, body: unknown, type = "application/json") => {
          res.statusCode = code;
          res.setHeader("Content-Type", type);
          res.setHeader("Cache-Control", "no-store");
          res.end(typeof body === "string" || Buffer.isBuffer(body) ? body : JSON.stringify(body));
        };
        const url = (req.url ?? "").split("?")[0];
        let m: RegExpMatchArray | null;

        if (req.method === "GET" && (m = url.match(/^\/page\/(p\d{3})\.jpg$/))) {
          const f = path.join(pages, `${m[1]}.jpg`);
          return fs.existsSync(f) ? send(200, fs.readFileSync(f), "image/jpeg") : send(404, { error: "no page image" });
        }
        if (req.method === "GET" && (m = url.match(/^\/text\/([a-z0-9-]+)$/))) {
          if (!slugOk(m[1])) return send(404, { error: "unknown slug" });
          const file = path.join(content, `${m[1]}.json`);
          res.setHeader("X-Version", version(file));
          return send(200, fs.readFileSync(file, "utf-8"));
        }
        if (req.method === "POST" && (m = url.match(/^\/save\/([a-z0-9-]+)$/))) {
          const slug = m[1];
          if (!slugOk(slug)) return send(404, { error: "unknown slug" });
          // keep the raw bytes and decode once at the end: decoding chunk by chunk
          // splits an Arabic letter that falls on a chunk boundary into two U+FFFD
          const chunks: Buffer[] = [];
          req.on("data", (c: Buffer) => chunks.push(c));
          req.on("end", () => {
            try {
              const raw = Buffer.concat(chunks).toString("utf-8");
              if (raw.includes("�")) return send(400, { error: "broken character in the text (U+FFFD)" });
              const data = JSON.parse(raw);
              const valid = data && data.slug === slug && Array.isArray(data.blocks) &&
                data.blocks.every((b: { text?: unknown; type?: unknown; page?: unknown }) =>
                  typeof b.text === "string" && ["h", "p", "verse", "note"].includes(b.type as string) && Number.isInteger(b.page));
              if (!valid) return send(400, { error: "invalid file" });
              const file = path.join(content, `${slug}.json`);
              if (req.headers["x-version"] !== version(file))
                return send(409, { error: "the file changed on disk since this screen loaded it; reload" });
              backup(slug, file);
              fs.writeFileSync(`${file}.tmp`, JSON.stringify(data, null, 1), "utf-8");
              fs.renameSync(`${file}.tmp`, file);
              send(200, { ok: true, version: version(file) });
            } catch (e) {
              send(500, { error: String(e) });
            }
          });
          return;
        }
        send(404, { error: "not found" });
      });
    },
  };
}
