"""Claude's review of the OCR text against the page images.

    python -I tools/ai-review/review.py dump            # content/<slug>.json -> tools/ai-review/in/<slug>.txt
    python -I tools/ai-review/review.py apply [slug..]  # tools/ai-review/out/<slug>/pNNN.json -> content/<slug>.json

A reviewer writes one file per page it has checked, out/<slug>/pNNN.json, holding a list of ops on
that page's blocks (indices as in in/<slug>.txt):

    {"i": 12, "text": "..."}              corrected text (may also carry "type": "h"|"p"|"note")
    {"i": 13, "delete": true}             not book text (page number, running header, ornament)
    {"i": 14, "check": true}              still unsure: keep it flagged for the person (can go with "text")
    {"after": 12, "type": "p", "text": "..."}   text the OCR dropped, inserted after block 12 (-1 = first)

Quran verses are never typed from the image. In a text the reviewer writes ⟦sura:from-to|words as
read⟧ and apply puts the Tanzil Uthmani text of the best-matching words of those ayat between ﴿ ﴾,
or keeps the block flagged when they do not match.

Every block on a reviewed page gets ai=true and loses check (unless a verse could not be placed).
The file before apply goes to content/.bak/<slug>.pre-ai.json; a report goes to out/report.txt.
Applied page files move to out/.applied/ and in/ is dumped again, since block indices have changed:
reviewers must work from a fresh dump, and nobody may review while apply runs.
"""
from __future__ import annotations

import json
import re
import shutil
import sys
from difflib import SequenceMatcher
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CONTENT = ROOT / "content"
sys.path.insert(0, str(ROOT / "tools" / "quran"))
from match import ar, drop_basmala, skeleton, sura_names  # noqa: E402

MARK = re.compile(r"⟦\s*(\d+)\s*:\s*(\d+)(?:\s*-\s*(\d+))?\s*\|([^⟧]*)⟧")
MIN_RATIO = 0.85
# the placed words must cover the reading: their skeleton length over the reading's
COVER = (0.85, 1.2)
# a printed reference right after a quotation, e.g. (١٥: ٦) or (٨٣: ٢٩، ٣٠)
PRINTED_REF = re.compile(r"^\s*\(\s*([٠-٩]+)\s*:\s*([٠-٩]+)")
AR_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")


def dump() -> None:
    (HERE / "in").mkdir(exist_ok=True)
    for f in sorted(CONTENT.glob("*.json")):
        d = json.loads(f.read_text(encoding="utf-8"))
        lines = [f"# {d['slug']} · pages {d['pages'][0]}-{d['pages'][1]} · images: tools/ocr/pages/pNNN.jpg", ""]
        for i, b in enumerate(d["blocks"]):
            tags = " ".join(t for t, on in (("CHECK", b.get("check")), ("AI", b.get("ai"))) if on)
            box = b.get("box")
            pos = f" box {box[0]:.2f}-{box[1]:.2f}" if box else ""
            lines.append(f"[{i}] p{b['page']} {b['type']}{pos} {tags}".rstrip())
            lines.append(b["text"])
            lines.append("")
        (HERE / "in" / f"{d['slug']}.txt").write_text("\n".join(lines), encoding="utf-8")
    print("dumped to", HERE / "in")


class Mushaf:
    def __init__(self) -> None:
        self.names = sura_names()
        self.ayat: dict[tuple[int, int], list[str]] = {}
        for line in (ROOT / "tools" / "quran" / "quran-uthmani.txt").read_text(encoding="utf-8").splitlines():
            if line and not line.startswith("#"):
                s, a, t = line.split("|", 2)
                self.ayat[(int(s), int(a))] = drop_basmala(int(s), int(a), [w for w in t.split() if w not in ("۞", "۩")])

    def place(self, s: int, a0: int, a1: int, reading: str) -> tuple[str, str, float] | None:
        """Best window of words of ayat a0..a1 for the reading: (uthmani text, reference, ratio)."""
        words: list[tuple[int, int, str]] = []  # (ayah, index in ayah, word)
        for a in range(a0, a1 + 1):
            ws = self.ayat.get((s, a))
            if not ws:
                return None
            words += [(a, k, w) for k, w in enumerate(ws)]
        target, _ = skeleton(reading)
        if not target:
            return None
        sks = [skeleton(w)[0] for _, _, w in words]
        best = (0.0, 0, 0)
        n = len(words)
        for i in range(n):
            acc = ""
            for j in range(i, n):
                acc += sks[j]
                if len(acc) > len(target) * 1.6 + 6:
                    break
                r = SequenceMatcher(None, acc, target, autojunk=False).ratio()
                if r > best[0]:
                    best = (r, i, j)
        r, i, j = best
        cover = len("".join(sks[i:j + 1])) / len(target)
        if r < MIN_RATIO or not COVER[0] <= cover <= COVER[1]:
            return None
        # a pause mark (ۚ ۖ ۗ …) is its own token in Tanzil: never start or end a quotation on one
        while i < j and not sks[i]:
            i += 1
        while j > i and not sks[j]:
            j -= 1
        out = []
        for k in range(i, j + 1):
            a, wi, w = words[k]
            out.append(w)
            if k < j and wi == len(self.ayat[(s, a)]) - 1:
                out.append(f"۝{ar(a)}")
        fa, la = words[i][0], words[j][0]
        ref = f"{self.names[s]}: {ar(fa)}" + (f"–{ar(la)}" if la != fa else "")
        return " ".join(out), ref, r


def apply(slugs: list[str]) -> None:
    mushaf = Mushaf()
    report: list[str] = []
    out_dir = HERE / "out"
    todo = slugs or sorted(p.name for p in out_dir.iterdir() if p.is_dir() and not p.name.startswith("."))
    done: list[Path] = []
    for slug in todo:
        f = CONTENT / f"{slug}.json"
        pages = sorted(out_dir.joinpath(slug).glob("p*.json"))
        if not f.exists() or not pages:
            continue
        d = json.loads(f.read_text(encoding="utf-8"))
        blocks = d["blocks"]
        bak = CONTENT / ".bak" / f"{slug}.pre-ai.json"
        bak.parent.mkdir(exist_ok=True)
        if not bak.exists():
            shutil.copyfile(f, bak)
        reviewed = {int(p.stem[1:]) for p in pages}
        ops: list[dict] = []
        for p in pages:
            try:
                # every op remembers the page file it came from, to catch stale block numbers
                ops += [{**op, "_page": int(p.stem[1:])} for op in json.loads(p.read_text(encoding="utf-8"))]
            except json.JSONDecodeError as e:
                report.append(f"{slug}/{p.name}: bad JSON ({e}); page skipped")
                reviewed.discard(int(p.stem[1:]))
        n = {"changed": 0, "deleted": 0, "inserted": 0, "verses": 0, "verse_failed": 0}
        inserts: dict[int, list[dict]] = {}
        dead: set[int] = set()
        for op in ops:
            if "after" in op:
                k = int(op["after"])
                if not -1 <= k < len(blocks):
                    report.append(f"{slug} p{op['_page']}: insert after missing block {k}; skipped")
                    continue
                inserts.setdefault(k, []).append({"type": op.get("type", "p"), "text": op["text"],
                                                  "page": op.get("page", op["_page"]), "_touched": True})
                continue
            i = int(op["i"])
            if not 0 <= i < len(blocks):
                report.append(f"{slug}: op on missing block {i}")
                continue
            b = blocks[i]
            # block numbers come from the dump; if the block now sits on another page the file
            # changed since (a delete or merge in /review), so the op would hit the wrong block
            if b["page"] != op["_page"]:
                report.append(f"{slug} p{op['_page']}: block {i} is on p{b['page']} now; op skipped (dump again)")
                continue
            b["_touched"] = True
            if op.get("delete"):
                dead.add(i)
                continue
            if op.get("check"):
                b["_keep"] = True
            if "type" in op and op["type"] in ("h", "p", "note", "verse"):
                b["type"] = op["type"]
            if "text" in op and op["text"] != b["text"]:
                b["text"] = op["text"]
                b["_changed"] = True
        new: list[dict] = list(inserts.get(-1, []))
        for i, b in enumerate(blocks):
            if i not in dead:
                new.append(b)
            new += inserts.get(i, [])
        n["deleted"], n["inserted"] = len(dead), sum(map(len, inserts.values()))
        for b in new:
            if b["page"] not in reviewed and not b.get("_touched"):
                continue
            failed = False
            def put(m: re.Match) -> str:
                nonlocal failed
                s, a0 = int(m[1]), int(m[2])
                a1 = int(m[3] or a0)
                got = mushaf.place(s, a0, a1, m[4])
                if not got:
                    failed = True
                    n["verse_failed"] += 1
                    report.append(f"{slug} p{b['page']}: verse {s}:{a0}-{a1} did not match: {m[4].strip()}")
                    return m[4].strip()
                text, ref, _ = got
                pr = PRINTED_REF.match(b["text"][m.end():])
                if pr:
                    ps, pa = int(pr[1].translate(AR_DIGITS)), int(pr[2].translate(AR_DIGITS))
                    if ps != s or not a0 <= pa <= a1:
                        failed = True
                        report.append(f"{slug} p{b['page']}: verse {s}:{a0}-{a1} but the book prints ({pr[1]}: {pr[2]}); flagged")
                b.setdefault("verses", []).append({"text": text, "ref": ref})
                n["verses"] += 1
                return f"﴿{text}﴾"
            if "⟦" in b["text"] or "⟧" in b["text"]:
                b["text"] = re.sub(r"\s+", " ", MARK.sub(put, b["text"])).strip()
                # a marker that is not well formed stays as it is, brackets and all, and is
                # flagged: the reading typed from the image must never pass as Tanzil text
                if "⟦" in b["text"] or "⟧" in b["text"]:
                    failed = True
                    n["verse_failed"] += 1
                    report.append(f"{slug} p{b['page']}: malformed verse marker left in the text; flagged")
            if b.pop("_changed", False) or "text" in b and b.get("verses"):
                n["changed"] += 1
            if b.get("quran"):
                left = [q for q in b["quran"] if q["orig"] in b["text"]]
                if left:
                    b["quran"] = left
                else:
                    b.pop("quran")
                    b["quranDone"] = True
            b["ai"] = True
            # an OCR verse still waiting in `quran` keeps the block flagged
            if failed or b.pop("_keep", False) or b.get("quran"):
                b["check"] = True
            else:
                b.pop("check", None)
        for b in new:
            b.pop("_changed", None)
            b.pop("_keep", None)
            b.pop("_touched", None)
        d["blocks"] = new
        tmp = f.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
        tmp.replace(f)
        report.append(f"{slug}: {len(reviewed)} pages, {n}")
        done += [p for p in pages if int(p.stem[1:]) in reviewed]
    # indices in applied files are stale now: move them aside and dump again for the next reviewers
    for p in done:
        dst = out_dir / ".applied" / p.parent.name / p.name
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.move(str(p), str(dst))
    (out_dir / "report.txt").write_text("\n".join(report), encoding="utf-8")
    print("\n".join(r for r in report if ": " in r and "pages" in r))
    dump()


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "dump":
        dump()
    elif len(sys.argv) > 1 and sys.argv[1] == "apply":
        apply(sys.argv[2:])
    else:
        print(__doc__)
