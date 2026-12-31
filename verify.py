"""Check the delivered payload using only the Python standard library."""
from pathlib import Path
from hashlib import sha256
import csv,json,math,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parent
entries=(root/'SHA256SUMS').read_text('utf8').splitlines()
seen=set()
for line in entries:
    h,name=line.split('  ',1)
    p=root/name
    assert root in p.resolve().parents and not p.is_symlink()and p.is_file()
    assert name not in seen and sha256(p.read_bytes()).hexdigest()==h,name
    seen.add(name)
images=sorted((root/'inputs').glob('*.svg'))
assert len(images)==7
for path in images:
    ET.parse(path)
x=json.loads((root/'inputs/economy.json').read_text(encoding='utf8'))
assert len(x['films'])==6 and len(x['days'])==7
assert len(list((root/'acceptance/screens').glob('*.png')))==4
assert len([r for r in (root/'acceptance/rubric.md').read_text('utf8').splitlines()if r[:2] in ['|V','|F','|Q']])==28
print(len(entries),'verified hashes, 7 SVG, 4 screen captures, 28 rubric items')
