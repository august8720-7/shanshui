"""Register one checked scenic arrival using its actual browser frame."""
from argparse import ArgumentParser
from pathlib import Path
import hashlib,json
p=ArgumentParser(description=__doc__)
p.add_argument('view_test',type=Path)
p.add_argument('earlier_arrivals',type=Path)
a=p.parse_args()
read=lambda p:json.loads(p.read_text())
root=a.view_test
r=read(root/'report.json')
s=read(root/'scenic.json')
frame=root/(s['id']+'-arrival.jpg')
earlier=read(a.earlier_arrivals)
before=next(k for k in earlier['report'] if k['id']==s['id'])
assert r['checks'] and not r['errors'] and not r['requests']
assert all(ok for what,ok in r['checks'])
assert s['hit'] and s['gl']==0 and s['mode']=='high'
assert s['at']==before['at'],'Do not mistake a viewpoint change for physical relocation'
s.update(name=frame.name,sha256=hashlib.sha256(frame.read_bytes()).hexdigest())
v={'file':r['target'],'W':r['w'],'H':r['h'],'q':'auto','report':[s],'earlierFile':Path(earlier['file']).name,'errors':[]}
target=root/'scenic-arrival.json'
assert not target.exists()
target.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
print('PASS',s['address'],'identical position',s['at'],s['sha256'])
