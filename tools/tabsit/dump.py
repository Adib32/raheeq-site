"""Dump each chapter's headings with the start of their sections, for writing «تبسيط» lines."""
import json, glob, os, sys
CAP = int(sys.argv[1]) if len(sys.argv) > 1 else 1400
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.makedirs(os.path.join(root, 'tools', 'tabsit', 'in'), exist_ok=True)
tot = 0
for f in sorted(glob.glob(os.path.join(root, 'content', '*.json'))):
    slug = os.path.basename(f)[:-5]
    if slug == 'references': continue
    bl = json.load(open(f, encoding='utf-8'))['blocks']
    out = []
    for i, b in enumerate(bl):
        if b['type'] != 'h': continue
        sec = []
        for c in bl[i+1:]:
            if c['type'] == 'h': break
            if c['type'] in ('p', 'verse'): sec.append(c['text'])
        body = ' '.join(sec)
        out.append(f'[{i}] {b["text"]}\n{body[:CAP]}{" …" if len(body) > CAP else ""}\n')
    s = f'# {slug}\n\n' + '\n'.join(out)
    tot += len(s)
    open(os.path.join(root, 'tools', 'tabsit', 'in', slug + '.txt'), 'w', encoding='utf-8').write(s)
print('chars', tot)
