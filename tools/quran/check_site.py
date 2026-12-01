"""Check that every verse the site writes itself (events.ts `verse`, BadrStory VerseNote) is an exact
run of words of its referenced ayah in quran-uthmani.txt (Tanzil). Exit 1 on any mismatch."""
import re, sys
from pathlib import Path
from match import sura_names
ROOT = Path(__file__).resolve().parents[2]
names = sura_names()
AR = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")
ayat = {}
for l in (ROOT / "tools/quran/quran-uthmani.txt").read_text(encoding="utf-8").splitlines():
    if l and not l.startswith("#"):
        s, a, t = l.split("|", 2)
        ayat[(int(s), int(a))] = f" {t} "
pairs = re.findall(r'"text": "([^"]+)",\s*"ref": "([^"]+)"', (ROOT / "src/data/books/raheeq/events.ts").read_text(encoding="utf-8"))
pairs += [(t, r) for r, t in re.findall(r'refText="([^"]+)" text="([^"]+)"', (ROOT / "src/features/scenes/BadrStory.tsx").read_text(encoding="utf-8"))]
bad = 0
for text, ref in pairs:
    name, num = ref.split(":")
    key = (names.index(name.strip()), int(num.strip().translate(AR)))
    if f" {text} " not in ayat.get(key, ""):
        bad += 1
        print("NOT EXACT TANZIL:", ref, text)
print(len(pairs), "site verses,", bad, "not exact")
sys.exit(1 if bad else 0)
