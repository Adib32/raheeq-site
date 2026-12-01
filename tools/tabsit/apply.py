"""Put the «تبسيط» lines from tools/tabsit/out/<slug>.json on the heading blocks of content/<slug>.json."""
import json, glob, os, re
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
n = skip = 0
for f in sorted(glob.glob(os.path.join(root, 'tools', 'tabsit', 'out', '*.json'))):
    slug = os.path.basename(f)[:-5]
    cp = os.path.join(root, 'content', slug + '.json')
    d = json.load(open(cp, encoding='utf-8'))
    lines = json.load(open(f, encoding='utf-8'))
    for k, line in lines.items():
        i, line = int(k), re.sub(r'\s+', ' ', line).strip()
        b = d['blocks'][i] if i < len(d['blocks']) else None
        if not b or b['type'] != 'h' or not line or re.search(r'[﴿﴾"«»“”]', line):
            print('SKIP', slug, k, (b or {}).get('type'), line[:50]); skip += 1; continue
        b['tabsit'] = line; n += 1
    open(cp, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=1))
print('lines', n, 'skipped', skip)
