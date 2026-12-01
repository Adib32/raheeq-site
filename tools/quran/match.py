"""Find Quran verses inside the OCR'd book text and suggest the verified text.

The OCR reads the book's Quran font badly (diacritics, dots). So we compare the
"skeleton" of the letters: no diacritics, no dots, no alif/hamza, no spaces.
Every 6-letter run of a block that also occurs in the Quran votes for an
alignment (Quran position - block position); a long, dense run of votes on one
alignment is a verse quotation.

Text: Tanzil Quran Text (Uthmani), https://tanzil.net, CC BY 3.0 / verbatim use.

    python -I tools/quran/match.py            # report only (tools/quran/report.txt)
    python -I tools/quran/match.py --apply    # write suggestions into content/*.json
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CONTENT = ROOT / "content"
K = 4            # letters per seed
COMMON = 400     # seeds found more often than this in the Quran carry no signal
BIN = 5          # alignment tolerance (letters) for OCR insertions/deletions
MIN_COVERED = 14  # skeleton letters that must agree with the Quran
MIN_SHARE = 0.35  # ...and that share of the voweled run

DIACRITICS = re.compile("[ؐ-ًؚ-ٰٟۖ-ۭـ]")
SKELETON = str.maketrans({
    "ب": "ب", "ت": "ب", "ث": "ب", "ن": "ب", "ي": "ب", "ى": "ب", "ئ": "ب",
    "ج": "ح", "ح": "ح", "خ": "ح",
    "د": "د", "ذ": "د",
    "ر": "ر", "ز": "ر",
    "س": "س", "ش": "س",
    "ص": "ص", "ض": "ص",
    "ط": "ط", "ظ": "ط",
    "ع": "ع", "غ": "ع",
    "ف": "ف", "ق": "ف",
    "ك": "ك", "ل": "ل", "م": "م", "ه": "ه", "ة": "ه", "و": "و", "ؤ": "و",
})
KEEP = set("بحدرسصطعفكلمهو")


def skeleton(text: str) -> tuple[str, list[int]]:
    """Letter skeleton of text, and for each skeleton letter its index in text."""
    out, pos = [], []
    for i, ch in enumerate(text):
        s = DIACRITICS.sub("", ch).translate(SKELETON)
        if s in KEEP:
            out.append(s)
            pos.append(i)
    return "".join(out), pos


def vowel_ratio(text: str) -> float:
    """Diacritics per letter: the book prints verses fully voweled, prose almost never."""
    letters = sum(1 for c in text if "ء" <= c <= "ي")
    marks = len(re.findall("[ً-ْ]", text))
    return marks / max(letters, 1)


BREAKS = {"قوله", "تعالى", "تعال", "الآية", "الآيات", "وقال", "قال"}


def voweled_runs(text: str) -> list[tuple[int, int]]:
    """Character spans of runs of fully voweled words (how the OCR renders the mushaf font)."""
    words = [(m.start(), m.end(), vowel_ratio(m.group())) for m in re.finditer(r"\S+", text)]
    runs, cur, gap = [], [], 0
    for w in words:
        letters = sum(1 for c in text[w[0]:w[1]] if "ء" <= c <= "ي")
        if letters >= 2 and w[2] >= 0.3:
            cur.append(w)
            gap = 0
        elif cur and gap < 3 and text[w[0]:w[1]].strip("،,:.()") not in BREAKS:
            cur.append(w)
            gap += 1
        else:
            if cur:
                runs.append(cur[:len(cur) - gap])
            cur, gap = [], 0
    if cur:
        runs.append(cur[:len(cur) - gap])
    return [(r[0][0], r[-1][1]) for r in runs if sum(1 for w in r if w[2] >= 0.3) >= 3]


def sura_names() -> list[str]:
    js = (HERE / "quran-data.js").read_text(encoding="utf-8")
    block = js.split("QuranData.Sura = [", 1)[1].split("];", 1)[0]
    return [""] + re.findall(r"\[\d+, \d+, \d+, \d+, '([^']+)'", block)


BASMALA = "بسم الله الرحمن الرحيم"


def drop_basmala(s: int, a: int, words: list[str]) -> list[str]:
    """Tanzil writes the basmala in front of ayah 1 of every sura but al-Fatiha (where it is
    ayah 1) and at-Tawba (which has none). It is not part of that ayah, so leave it out."""
    if a == 1 and s not in (1, 9) and "".join(skeleton(w)[0] for w in words[:4]) == skeleton(BASMALA)[0]:
        return words[4:]
    return words


def ar(n: int) -> str:
    return str(n).translate(str.maketrans("0123456789", "٠١٢٣٤٥٦٧٨٩"))


class Quran:
    def __init__(self) -> None:
        self.names = sura_names()
        self.ayat: list[tuple[int, int, list[str]]] = []   # (sura, aya, uthmani words)
        for line in (HERE / "quran-uthmani.txt").read_text(encoding="utf-8").splitlines():
            if not line or line.startswith("#"):
                continue
            s, a, t = line.split("|", 2)
            words = drop_basmala(int(s), int(a), [w for w in t.split() if w not in ("۞", "۩")])
            self.ayat.append((int(s), int(a), words))
        # one long skeleton; for every letter: (ayah index, word index)
        sk, owner = [], []
        for ai, (_, _, words) in enumerate(self.ayat):
            for wi, w in enumerate(words):
                ws, _ = skeleton(w)
                sk.append(ws)
                owner.extend([(ai, wi)] * len(ws))
        self.sk = "".join(sk)
        self.owner = owner
        seeds: dict[str, list[int]] = defaultdict(list)
        for j in range(len(self.sk) - K + 1):
            seeds[self.sk[j:j + K]].append(j)
        self.seeds = {g: v for g, v in seeds.items() if len(v) <= COMMON}

    def find(self, text: str) -> list[dict]:
        """Verse quotations in text: voweled runs that align with the Quran."""
        found = []
        for r0, r1 in voweled_runs(text):
            region = text[r0:r1]
            m = self.align(region)
            if m:
                m["from"] += r0
                m["to"] += r0
                found.append(m)
        return found

    def align(self, region: str) -> dict | None:
        sk, pos = skeleton(region)
        if len(sk) < 10:
            return None
        votes: dict[int, list[tuple[int, int]]] = defaultdict(list)
        for i in range(len(sk) - K + 1):
            for j in self.seeds.get(sk[i:i + K], ()):
                votes[(j - i) // BIN].append((i, j))
        best = None
        for d in votes:
            hits = sorted(votes[d] + votes.get(d + 1, []))
            # keep the longest stretch of hits without big gaps
            runs, cur = [], [hits[0]]
            for h in hits[1:]:
                if h[0] - cur[-1][0] <= 4 * K:
                    cur.append(h)
                else:
                    runs.append(cur)
                    cur = [h]
            runs.append(cur)
            for run in runs:
                covered = len({c for h in run for c in range(h[0], h[0] + K)})
                if not best or covered > best[0]:
                    best = (covered, run)
        if not best:
            return None
        covered, run = best
        share = covered / len(sk)
        # long runs may be partly garbled; short ones must agree almost entirely
        if not ((covered >= MIN_COVERED and share >= MIN_SHARE) or (covered >= 9 and share >= 0.6)):
            return None
        i0, i1 = run[0][0], run[-1][0] + K
        j0, j1 = min(h[1] for h in run), max(h[1] for h in run) + K
        # the OCR lost the letters around the matched part: stretch the Quran side by as much
        core = self.ayat[self.owner[j0][0]][0]
        j0 = max(0, j0 - i0)
        j1 = min(len(self.sk), j1 + (len(sk) - i1))
        # the skeleton runs on across suras: never stretch out of the sura of the matched part
        while self.ayat[self.owner[j0][0]][0] != core:
            j0 += 1
        while self.ayat[self.owner[j1 - 1][0]][0] != core:
            j1 -= 1
        return self._quote(region, pos, 0, len(sk), j0, j1, share)

    def _quote(self, text, pos, i0, i1, j0, j1, density) -> dict:
        a0, w0 = self.owner[j0]
        a1, w1 = self.owner[min(j1, len(self.owner)) - 1]
        # a word or two spilling into the neighbouring ayah is stretch noise: drop it
        if a0 < a1 and len(self.ayat[a0][2]) - w0 <= 2:
            a0, w0 = a0 + 1, 0
        if a1 > a0 and w1 <= 1:
            a1 -= 1
            w1 = len(self.ayat[a1][2]) - 1
        # quotations rarely start/end mid-ayah by a word or two: snap to whole ayat
        if w0 <= 2:
            w0 = 0
        if len(self.ayat[a1][2]) - 1 - w1 <= 2:
            w1 = len(self.ayat[a1][2]) - 1
        # the review screen can widen/narrow the quotation word by word, so hand it
        # the matched ayat plus one on each side (within the sura)
        lo = a0 - 1 if a0 > 0 and self.ayat[a0 - 1][0] == self.ayat[a0][0] else a0
        hi = a1 + 1 if a1 + 1 < len(self.ayat) and self.ayat[a1 + 1][0] == self.ayat[a1][0] else a1
        ayat = [{"s": self.ayat[i][0], "a": self.ayat[i][1], "n": self.names[self.ayat[i][0]],
                 "w": self.ayat[i][2]} for i in range(lo, hi + 1)]
        before = sum(len(self.ayat[i][2]) for i in range(lo, a0))
        start = before + w0
        end = before + sum(len(self.ayat[i][2]) for i in range(a0, a1)) + w1
        # widen the matched OCR text to whole words
        o0, o1 = pos[i0], pos[i1 - 1] + 1
        while o0 > 0 and not text[o0 - 1].isspace():
            o0 -= 1
        while o1 < len(text) and not text[o1].isspace():
            o1 += 1
        return {"from": o0, "to": o1, "orig": text[o0:o1], "ayat": ayat,
                "start": start, "end": end, "score": round(density, 2)}


def quote_text(m: dict) -> tuple[str, str]:
    """Uthmani text of a suggestion (ayah-end marks between ayat) and its reference."""
    out, first, last, k = [], None, None, 0
    for ay in m["ayat"]:
        for wi, w in enumerate(ay["w"]):
            if m["start"] <= k <= m["end"]:
                out.append(w)
                first = first or ay
                last = ay
                if wi == len(ay["w"]) - 1 and k < m["end"]:
                    out.append(f"۝{ar(ay['a'])}")
            k += 1
    ref = f"{first['n']}: {ar(first['a'])}" + (f"–{ar(last['a'])}" if last["a"] != first["a"] else "")
    return " ".join(out), ref


def hide_done(text: str) -> str:
    """Blank out verses already placed between ﴿ ﴾ (same length, so offsets hold)."""
    return re.sub("﴿[^﴾]*﴾", lambda x: " " * len(x.group()), text)


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true", help="write suggestions into content/*.json")
    args = ap.parse_args()

    q = Quran()
    report, total, blocks_with = [], 0, 0
    for f in sorted(CONTENT.glob("*.json")):
        data = json.loads(f.read_text(encoding="utf-8"))
        changed = False
        for bi, b in enumerate(data["blocks"]):
            # approved blocks, and blocks whose suggestions were already handled, stay as they are
            if b.get("ok") or b.get("quranDone"):
                continue
            found = q.find(hide_done(b["text"]))
            for m in found:
                text, ref = quote_text(m)
                report.append(f"{f.stem} #{bi} p{b['page']} [{b['type']}] {ref} score={m['score']}\n"
                              f"  OCR : {m['orig']}\n  نص : {text}\n")
            blocks_with += bool(found)
            total += len(found)
            sug = [{k: m[k] for k in ("orig", "ayat", "start", "end", "score")} for m in found]
            if sug != b.get("quran", []):
                if sug:
                    b["quran"] = sug
                    b["check"] = True
                else:
                    b.pop("quran", None)
                changed = True
        if args.apply and changed:
            # keep a copy, then write atomically so a crash never leaves half a file
            bak = f.parent / ".bak" / f"{f.stem}.pre-match.json"
            bak.parent.mkdir(exist_ok=True)
            bak.write_bytes(f.read_bytes())
            tmp = f.with_suffix(".json.tmp")
            tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
            tmp.replace(f)
    (HERE / "report.txt").write_text("\n".join(report), encoding="utf-8")
    print(f"{total} verse quotations in {blocks_with} blocks -> tools/quran/report.txt"
          + (" (written to content)" if args.apply else ""))


if __name__ == "__main__":
    main()
