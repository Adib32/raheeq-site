"""Extract the book's text from your own PDF copy with Tesseract OCR.

Writes one JSON file per event into ../../content/<slug>.json (git-ignored),
using the page ranges (PDF page numbers) from src/data/books/raheeq/events.ts.

Usage (from the project folder):
    python -I tools/ocr/extract.py "C:/path/to/book.pdf" --sample        # 20 pages to check quality
    python -I tools/ocr/extract.py "C:/path/to/book.pdf"                 # whole book
    python -I tools/ocr/extract.py "C:/path/to/book.pdf" --only badr     # one event

Needs: PyMuPDF + numpy, and Tesseract (winget install UB-Mannheim.TesseractOCR).
Arabic data: tools/ocr/tessdata/ara.traineddata (tessdata_best), plus the
"configs" folder copied from Tesseract's own tessdata folder.

How it works: Tesseract's own page layout skips lines on these pages (often
short last lines of a paragraph), so the script finds the text lines itself
from the rows of ink, crops each line, and OCRs it as a single line.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EVENTS_TS = ROOT / "src" / "data" / "books" / "raheeq" / "events.ts"
PARTS_TS = ROOT / "src" / "data" / "books" / "raheeq" / "parts.ts"   # opening words, references
CONTENT = ROOT / "content"
CACHE = ROOT / "tools" / "ocr" / "out"
TESSDATA = ROOT / "tools" / "ocr" / "tessdata"
PAGES = ROOT / "tools" / "ocr" / "pages"   # small page images for the review screen (git-ignored)
PAGE_DPI = 110

LOW_CONF = 70          # lines with a mean word confidence below this are flagged for review
DPI = 300
INK = 150              # grey level below which a pixel counts as ink
SAMPLE_PAGES = [15, 16, 48, 49, 65, 66, 92, 137, 155, 156, 204, 205, 206, 248, 301, 337, 394, 429, 464, 479]
CACHE_VERSION = 4


# ---------------------------------------------------------------- tesseract

def find_tesseract() -> str:
    exe = shutil.which("tesseract")
    if exe:
        return exe
    for p in (r"C:\Program Files\Tesseract-OCR\tesseract.exe", r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe"):
        if Path(p).exists():
            return p
    sys.exit("Tesseract not found. Install it: winget install UB-Mannheim.TesseractOCR")


def tess_args() -> list[str]:
    return ["--tessdata-dir", str(TESSDATA)] if (TESSDATA / "ara.traineddata").exists() else []


def run_tess(tess: str, images: list[str], psm: int) -> list[dict]:
    """OCR many single-line images in one Tesseract run. Returns text + mean confidence per image."""
    with tempfile.NamedTemporaryFile("w", suffix=".txt", delete=False, encoding="utf-8") as fh:
        fh.write("\n".join(images))
        listing = fh.name
    try:
        tsv = subprocess.run([tess, *tess_args(), listing, "stdout", "-l", "ara", "--psm", str(psm), "tsv"],
                             capture_output=True, check=True).stdout.decode("utf-8")
    finally:
        Path(listing).unlink(missing_ok=True)
    words: dict[int, list[tuple[str, float]]] = {i: [] for i in range(len(images))}
    for row in tsv.splitlines()[1:]:
        r = row.split("\t")
        if len(r) < 12 or r[0] != "5" or not r[11].strip():
            continue
        words[int(r[1]) - 1].append((r[11], float(r[10])))
    out = []
    for i in range(len(images)):
        ws = words[i]
        confs = [c for _, c in ws if c >= 0]
        out.append({"text": " ".join(w for w, _ in ws), "conf": sum(confs) / len(confs) if confs else 0.0})
    return out


# ---------------------------------------------------------------- layout

def find_lines(gray) -> list[list[int]]:
    """Text lines as [top, bottom] from the horizontal ink profile; dots and marks join their line."""
    ink = (gray < INK).sum(axis=1)
    on = ink > max(4, ink.max() * 0.03)
    runs: list[list[int]] = []
    start = None
    for y, v in enumerate(on):
        if v and start is None:
            start = y
        elif not v and start is not None:
            runs.append([start, y])
            start = None
    if start is not None:
        runs.append([start, len(on)])
    merged: list[list[int]] = []
    for r in runs:
        small = r[1] - r[0] < 22 or (merged and merged[-1][1] - merged[-1][0] < 22)
        if merged and small and r[0] - merged[-1][1] < 30:
            merged[-1][1] = r[1]
        else:
            merged.append(r)
    return [r for r in merged if r[1] - r[0] >= 20]


def find_rule(gray) -> int | None:
    """y of the short horizontal rule above the footnotes, if any. The scan can tilt it, so it is
    found as a thin band of rows (not a single row) whose ink forms one solid horizontal run."""
    import numpy as np

    mask = gray < INK
    ink = mask.sum(axis=1)
    h, w = gray.shape
    y = h // 3
    while y < h:
        if ink[y] <= 3:
            y += 1
            continue
        end = y
        while end < h and ink[end] > 3:
            end += 1
        if end - y <= 16:
            cols = np.where(mask[y:end].any(axis=0))[0]
            if len(cols) and cols[-1] - cols[0] > w * 0.18 and len(cols) > 0.92 * (cols[-1] - cols[0]):
                return int(y)
        y = end
    return None


def text_span(strip) -> tuple[int, int]:
    """Left/right edge of the text in a line strip, ignoring specks far from the text."""
    import numpy as np

    cols = np.where((strip < INK).sum(axis=0) > 1)[0]
    if len(cols) == 0:
        return 0, strip.shape[1]
    groups, cur = [], [int(cols[0]), int(cols[0])]
    for c in cols[1:]:
        c = int(c)
        if c - cur[1] > 80:
            groups.append(cur)
            cur = [c, c]
        else:
            cur[1] = c
    groups.append(cur)
    keep = [g for g in groups if g[1] - g[0] > 25] or groups
    return keep[0][0], keep[-1][1]


def ocr_page(pdf_path: str, page_no: int, tess: str) -> list[dict]:
    """OCR one page (1-based). Returns its lines top to bottom. Cached as JSON."""
    CACHE.mkdir(parents=True, exist_ok=True)
    cache = CACHE / f"p{page_no:03d}.json"
    if cache.exists():
        data = json.loads(cache.read_text(encoding="utf-8"))
        if data.get("v") == CACHE_VERSION:
            return data["lines"]

    import fitz  # PyMuPDF
    import numpy as np

    pdf = fitz.open(pdf_path)
    pix = pdf[page_no - 1].get_pixmap(dpi=DPI, colorspace=fitz.csGRAY)
    g = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width)
    rule = find_rule(g)
    if rule is not None:  # blank the rule so it is not read as a line
        g = g.copy()
        g[rule:rule + 17] = 255
    found = find_lines(g)
    lines: list[dict] = []
    with tempfile.TemporaryDirectory() as tmp:
        images = []
        for i, (top, bottom) in enumerate(found):
            a, b = max(0, top - 8), min(g.shape[0], bottom + 8)
            x1, x2 = text_span(g[a:b])
            x1, x2 = max(0, x1 - 20), min(g.shape[1], x2 + 20)
            crop = np.ascontiguousarray(g[a:b, x1:x2])
            f = Path(tmp) / f"l{i:03d}.png"
            fitz.Pixmap(fitz.csGRAY, x2 - x1, b - a, crop.tobytes(), False).save(f)
            images.append(str(f))
            ln = {"top": top, "height": bottom - top, "left": x1 + 20, "right": x2 - 20}
            if rule is not None and top > rule:
                ln["note"] = True
            lines.append(ln)
        if images:
            res = run_tess(tess, images, 7)
            empty = [i for i, r in enumerate(res) if not r["text"].strip()]
            if empty:  # single-line mode sometimes returns nothing; raw-line mode recovers it
                for i, r in zip(empty, run_tess(tess, [images[i] for i in empty], 13)):
                    res[i] = r
            for ln, r in zip(lines, res):
                ln["text"], ln["conf"] = r["text"].strip(), round(r["conf"], 1)
    lines = [ln for ln in lines if ln["text"]]
    cache.write_text(json.dumps({"v": CACHE_VERSION, "page": page_no, "width": pix.width, "lines": lines},
                                ensure_ascii=False), encoding="utf-8")
    return lines


# ---------------------------------------------------------------- clean-up

DIACRITICS = re.compile(r"[\u064B-\u0652\u0670\u06D6-\u06ED]")
# The ﷺ glyph is read as short junk after these words; replace it with the real character.
SAW_JUNK = re.compile(r"(رسول الله|النبي|الرسول|محمدا?ً?)\s*-?\s*(?!على|عليه|عليهم|لهم|له |عن|عند|إلى)([علهيكتصبٍَُِّْ]{1,8})\s*-?(?=\s|[،؛.:]|$)")


# Whole-word OCR slips seen in this book: mostly a «م» lost inside a ligature. Only forms that are
# not Arabic words themselves are listed, so a replacement cannot change a correct word.
WORD_FIXES = {
    "كا": "كما", "ستائة": "ستمائة", "وستائة": "وستمائة", "ثلاثماثة": "ثلاثمائة", "وثلاثماثة": "وثلاثمائة",
    "وثلاائة": "وثلاثمائة", "ثلاائة": "ثلاثمائة", "سليان": "سليمان", "بتامها": "بتمامها",
    "حينعذ": "حينئذ", "حيتفذ": "حينئذ", "وحينعذ": "وحينئذ", "شيعا": "شيئا",
    "الحزيرة": "الجزيرة", "اخيش": "الجيش", "الشعون": "الشؤون",
}
WORD_RE = re.compile(r"(?<![؀-ۿ])(" + "|".join(sorted(WORD_FIXES, key=len, reverse=True)) + r")(?![؀-ۿ])")


def clean(text: str) -> str:
    t = text.replace("\u200f", "").replace("\u200e", "")
    t = re.sub(r"\s*»\s*", "، ", t)      # the book's Arabic comma is read as »
    t = SAW_JUNK.sub(lambda m: f"{m.group(1)} ﷺ" if 0 < len(DIACRITICS.sub("", m.group(2))) <= 5 else m.group(0), t)
    t = re.sub(r"ﷺ\s+[ً-ْ](?=\s)", "ﷺ", t)
    t = re.sub(r"^(?:[.\-–|0-9]+\s*|ا\s+)+", "", t)          # specks read at the start of a line
    t = re.sub(r"\s+([،؛.:])", r" \1", t)
    t = WORD_RE.sub(lambda m: WORD_FIXES[m.group(1)], t)
    return re.sub(r"\s{2,}", " ", t).strip()


def is_page_number(text: str) -> bool:
    return len(text) <= 12 and bool(re.fullmatch(r"[\s\-–—|.:'0-9٠-٩]+", text)) and bool(re.search(r"[0-9٠-٩]", text))


def page_blocks(lines: list[dict], page_no: int, page_h: float = 0) -> list[dict]:
    """Join OCR lines into paragraphs, headings and verse lines. Drops page numbers.
    With page_h, each block gets box = [top, bottom] as fractions of the page height."""
    def frac(y: float) -> float:
        return round(y / page_h, 4) if page_h else 0

    def grow(b: dict, l: dict) -> None:
        if page_h:
            b["box"] = [b["box"][0], frac(l["top"] + l["height"])]

    def new_block(kind: str, text: str, l: dict, check: bool) -> dict:
        b = {"type": kind, "text": text, "page": page_no}
        if page_h:
            b["box"] = [frac(l["top"]), frac(l["top"] + l["height"])]
        if check:
            b["check"] = True
        return b

    if lines and is_page_number(lines[-1]["text"]):
        lines = lines[:-1]
    if lines and is_page_number(lines[0]["text"]):
        lines = lines[1:]
    if not lines:
        return []
    body = [l for l in lines if not l.get("note")] or lines
    rights = sorted(l["right"] for l in body)
    lefts = sorted(l["left"] for l in body)
    right = rights[int(len(rights) * 0.6)]       # most lines reach the right margin; ignore wide title frames
    left = lefts[int(len(lefts) * 0.25)]
    width = right - left
    heights = sorted(l["height"] for l in lines)
    median_h = heights[len(heights) // 2]
    gaps = sorted(b["top"] - a["top"] for a, b in zip(lines, lines[1:]))
    pitch = gaps[len(gaps) // 2] if gaps else median_h * 1.5

    blocks: list[dict] = []
    prev = None
    for l in lines:
        raw = l["text"]
        text = clean(raw)
        if not text:
            continue
        diac_ratio = 1 - len(DIACRITICS.sub("", raw)) / max(1, len(raw))
        line_w = l["right"] - l["left"]
        indented = right - l["right"] > width * 0.03          # RTL: paragraphs start indented from the right
        gap_above = prev is not None and l["top"] - prev["top"] > pitch * 1.45
        short = line_w < width * 0.75
        prev_short = prev is not None and (prev["left"] - left) > width * 0.12   # previous line ended early
        centered = short and abs((l["left"] + l["right"]) / 2 - (left + right) / 2) < width * 0.08

        if l.get("note"):
            starts = bool(re.match(r"^[()\[\]]\s*[0-9٠-٩©]{0,2}\s*[()\[\]]", text)) or not blocks or blocks[-1]["type"] != "note"
            if starts:
                blocks.append(new_block("note", text, l, l["conf"] < LOW_CONF))
            else:
                blocks[-1]["text"] += " " + text
                grow(blocks[-1], l)
                if l["conf"] < LOW_CONF:
                    blocks[-1]["check"] = True
            prev = l
            continue
        if diac_ratio > 0.22 or "﴿" in raw or "﴾" in raw:
            kind = "verse"
        elif short and len(text) < 60 and (gap_above or prev is None or prev_short) and (text.endswith(":") or (centered and (gap_above or prev is None))
                                           or l["height"] > median_h * 1.3):
            kind = "h"
        else:
            kind = "p"

        # Arabic-Indic numbers are often misread as Latin digits or symbols: always check those lines
        check = l["conf"] < LOW_CONF or kind == "verse" or bool(re.search(r"[0-9©<>+#]", text))
        continues = (blocks and kind == "p" and blocks[-1]["type"] == "p" and not indented
                     and not gap_above and not prev_short)
        if continues:
            blocks[-1]["text"] += " " + text
            grow(blocks[-1], l)
            if check:
                blocks[-1]["check"] = True
        else:
            blocks.append(new_block(kind, text, l, check))
        prev = l
    return blocks


# ---------------------------------------------------------------- main

def load_events() -> list[dict]:
    """Slug + page range of each event (events.ts) and book part (parts.ts); both hold a JSON array."""
    out = []
    for ts in (EVENTS_TS, PARTS_TS):
        src = ts.read_text(encoding="utf-8")
        body = src[src.index("= [") + 2: src.rindex("]") + 1]
        out += [{"slug": e["slug"], "pages": e["pages"], "title": e["title"]} for e in json.loads(body)]
    return out


def ocr_pages(pdf_path: str, pages: list[int], tess: str, jobs: int) -> dict[int, list[dict]]:
    done: dict[int, list[dict]] = {}
    with ThreadPoolExecutor(max_workers=jobs) as ex:
        for n, (p, lines) in enumerate(zip(pages, ex.map(lambda p: ocr_page(pdf_path, p, tess), pages)), 1):
            done[p] = lines
            print(f"  OCR {n}/{len(pages)} (page {p})", end="\r", flush=True)
    print()
    return done


def page_heights_and_images(pdf_path: str, pages: list[int]) -> dict[int, float]:
    """Page heights in OCR pixels, and a small JPEG of each page for the review screen."""
    import fitz

    PAGES.mkdir(parents=True, exist_ok=True)
    pdf = fitz.open(pdf_path)
    heights = {}
    for p in pages:
        page = pdf[p - 1]
        heights[p] = page.rect.height / 72 * DPI
        img = PAGES / f"p{p:03d}.jpg"
        if not img.exists():
            page.get_pixmap(dpi=PAGE_DPI, colorspace=fitz.csGRAY).save(img, jpg_quality=70)
    return heights


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("pdf")
    ap.add_argument("--sample", action="store_true", help="OCR 20 spread-out pages into tools/ocr/out/sample.txt")
    ap.add_argument("--only", help="one event slug")
    ap.add_argument("--jobs", type=int, default=4, help="pages OCR'd in parallel")
    ap.add_argument("--force", action="store_true", help="rewrite existing content files from scratch (loses review edits)")
    args = ap.parse_args()

    tess = find_tesseract()
    langs = subprocess.run([tess, *tess_args(), "--list-langs"], capture_output=True).stdout.decode()
    if "ara" not in langs.split():
        sys.exit("Tesseract has no Arabic data (ara). Put ara.traineddata in tools/ocr/tessdata.")

    if args.sample:
        pages = ocr_pages(args.pdf, SAMPLE_PAGES, tess, args.jobs)
        out = []
        for p in SAMPLE_PAGES:
            blocks = page_blocks(pages[p], p)
            low = sum(1 for l in pages[p] if l["conf"] < LOW_CONF)
            out.append(f"\n===== page {p} · {len(pages[p])} lines · {low} low-confidence =====")
            for b in blocks:
                tag = {"h": "## ", "verse": "[آية] ", "note": "[حاشية] ", "p": ""}[b["type"]]
                out.append(("?? " if b.get("check") else "") + tag + b["text"])
        (CACHE / "sample.txt").write_text("\n".join(out), encoding="utf-8")
        print(f"Wrote {CACHE / 'sample.txt'}")
        return

    CONTENT.mkdir(exist_ok=True)
    events = load_events()
    if args.only:
        events = [e for e in events if e["slug"] == args.only]
        if not events:
            sys.exit(f"No event {args.only!r}")
    all_pages = sorted({p for e in events for p in range(e["pages"][0], e["pages"][1] + 1)})
    pages = ocr_pages(args.pdf, all_pages, tess, args.jobs)
    heights = page_heights_and_images(args.pdf, all_pages)
    for ev in events:
        a, b = ev["pages"]
        out = CONTENT / f"{ev['slug']}.json"
        if out.exists() and not args.force:
            # keep what is there (review edits, verse suggestions); only add pages it lacks,
            # e.g. after a chapter's page range was widened
            data = json.loads(out.read_text(encoding="utf-8"))
            have = {blk["page"] for blk in data["blocks"]}
            new = [p for p in range(a, b + 1) if p not in have]
            if not new:
                print(f"{ev['slug']}: kept")
                continue
            add = [blk for p in new for blk in page_blocks(pages[p], p, heights[p])]
            data["blocks"] = sorted(data["blocks"] + add, key=lambda blk: blk["page"])   # stable: page order kept
            data["pages"] = [a, b]
            data["reviewed"] = False
            out.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
            print(f"{ev['slug']}: added pages {new} ({len(add)} blocks)")
            continue
        blocks = [blk for p in range(a, b + 1) for blk in page_blocks(pages[p], p, heights[p])]
        data = {"slug": ev["slug"], "pages": [a, b], "reviewed": False, "blocks": blocks}
        out.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        flagged = sum(1 for x in blocks if x.get("check"))
        print(f"{ev['slug']}: {len(blocks)} blocks, {flagged} to check")


if __name__ == "__main__":
    main()
