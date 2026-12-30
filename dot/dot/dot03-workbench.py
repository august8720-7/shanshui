"""Create a private, offline catalogue of the installed heritage edition.

Uses the existing project's binary + scene factories. No external pictures, sites,
dependencies, pasted JavaScript, downloads or updates to the game.
Python 3.10+, Node.js 24+. Run 'python dot/dot03-workbench.py --check'.
"""
import argparse
from pathlib import Path
from subprocess import check_output
from hashlib import sha256
import re
import json
import base64
import struct
if not __debug__:
    raise SystemExit('Use Python without -O.')
D=Path(__file__).resolve().parent
R=D.parent
source='field/dot03-heritage'
p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--out',default='WORKSHOP.html',help='A new .html filename under dot/. Never overwrites.')
p.add_argument('--check',action='store_true',help='Fail if an installed catalogue does not match the scene.')
args=p.parse_args()
if not re.fullmatch('[A-Za-z0-9_-]+[.]html',args.out):
    raise SystemExit('Use an unused .html filename without directories.')
dest=D/args.out
if not args.check and dest.exists():
    raise SystemExit('File exists. Choose --check or another --out.')
raw=check_output(['node',source+'/catalog.mjs','--json'],cwd=R)
a=json.loads(raw.decode('utf-8'))
rows=a['rows']
assert len(rows)==31 and not a['unmatched']
assert (R/'src/main.js').read_text(encoding='utf-8').count('heritage(w,R.mats,{refined:()=>R.refined})')==1
keys=set()
for layer in rows:
    assert re.fullmatch(r'[a-z0-9-]+',layer['key'])
    assert len(layer['arrival'])==3
    assert layer['key'] not in keys
    keys.add(layer['key'])
    for part in [layer]+layer['fittings']:
        assert all((R/source/f).is_file() and re.fullmatch(r'[a-z0-9_-]+\.js',f) for f in part['sources'])
        assert part['box'] and all(part['box']['min'][i]<=part['box']['max'][i] for i in range(3))
        assert '/' not in part['key']
# Stable shot order, with any as-yet unlisted location appended after known
# locations. This is the comparison sequence, not official route order.
sorting=['wuzhuang','field-gate','yuhu','court','lang','baybridge','su','stele','renfeng','field-map','lotus','west','fish','duan','bai','ping','bao','yue','xiling','moon','hu','island','ruan','chang','lei','bell','peaks','willow','ji','wushan','fountain']
assert keys==set(sorting) and sorting[0]=='wuzhuang'
rows.sort(key=lambda d:sorting.index(d['key']))
s=json.dumps(a,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False)
safe=s.replace('&',r'\u0026').replace('>',r'\u003e').replace('<',r'\u003c')
template=(D/'workshop.html.in').read_text(encoding='utf-8')
assert template.count('%%INDEX%%')==1
assert template.count('%%PLATES%%')==1
# The local drawing code traverses actual mesh buffers + instance matrices.
# Keep each original part separate, including identical layer and fitting IDs.
drawings=json.loads(check_output(['node','dot/dot03-plates.cjs'],cwd=R).decode('utf-8'))
wanted=set();images=0
for row in rows:
    for item in [row]+row['fittings']:
        name=row['key'] if item is row else row['key']+'/'+item['key']
        wanted.add(name)
        plate=drawings[name]
        assert plate['faces']==item['expanded']>0
        if 'near' in plate:
            detail=plate['near']
            assert 0<detail['faces']<plate['faces']
            assert all(detail['min'][k]>=item['box']['min'][k] and detail['max'][k]<=item['box']['max'][k] for k in range(3))
        for state in (plate,plate.get('near')):
            if not state:continue
            for k in ('front','back','plan') if state is plate else ('front','back'):
                q=state[k]
                image=base64.b64decode(q['png'],validate=True)
                assert image[:8]==bytes.fromhex('89504e470d0a1a0a')
                assert struct.unpack('>II',image[16:24])==(q['width'],q['height'])
                assert 0<q['opaque']<=q['width']*q['height']
                images+=1
assert set(drawings)==wanted
data=json.dumps(drawings,sort_keys=True,indent=1,ensure_ascii=False,allow_nan=False).replace('<',r'\u003c').replace('>',r'\u003e').replace('&',r'\u0026')
b=template.replace('%%INDEX%%',safe).replace('%%PLATES%%',data).encode('utf-8')
print(len(wanted),'entries /',images,'indexed CPU drawings /',sum('near' in x for x in drawings.values()),'local clusters')
if args.check:
    assert dest.read_bytes()==b,'Rebuild the reference in a separate file and compare.'
else:
    with open(dest,'xb') as fh:fh.write(b)
print('Verified' if args.check else 'Created',args.out,len(b),sha256(b).hexdigest())
print('Scene summary:',a['summary'])

