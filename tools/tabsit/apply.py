"""Put the «تبسيط» lines from tools/tabsit/out/<slug>.json on the heading blocks of content/<slug>.json.
The previous file goes to content/.bak/tabsit/<slug>.<time>.json, and each file is written atomically."""
import json, glob, os, re, shutil, time
stamp = time.strftime('%Y%m%d-%H%M%S')
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
bak = os.path.join(root, 'content', '.bak', 'tabsit')
os.makedirs(bak, exist_ok=True)
n = skip = 0
for f in sorted(glob.glob(os.path.join(root, 'tools', 'tabsit', 'out', '*.json'))):
    slug = os.path.basename(f)[:-5]
    cp = os.path.join(root, 'content', slug + '.json')
    if not os.path.exists(cp):
        print('SKIP file', slug, '(no content file)'); continue
    d = json.load(open(cp, encoding='utf-8'))
    lines = json.load(open(f, encoding='utf-8'))
    for k, line in lines.items():
        i, line = int(k), re.sub(r'\s+', ' ', line).strip()
        b = d['blocks'][i] if 0 <= i < len(d['blocks']) else None
        if not b or b['type'] != 'h' or not line or re.search(r'[﴿﴾"«»“”]', line):
            print('SKIP', slug, k, (b or {}).get('type'), line[:50]); skip += 1; continue
        b['tabsit'] = line; n += 1
    shutil.copyfile(cp, os.path.join(bak, slug + '.' + stamp + '.json'))
    with open(cp + '.tmp', 'w', encoding='utf-8') as o:
        o.write(json.dumps(d, ensure_ascii=False, indent=1))
    os.replace(cp + '.tmp', cp)
print('lines', n, 'skipped', skip)
