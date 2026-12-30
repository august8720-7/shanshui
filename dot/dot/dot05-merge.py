"""Join only disjoint shot plans for the same exact off-network build."""
import sys,pathlib,json,shutil
args=[pathlib.Path(x) for x in sys.argv[1:]]
dst,*inputs=args
assert inputs and not dst.exists()
load=lambda d: json.loads((d/'report.json').read_text())
raw=[load(d) for d in inputs]
b={k:v for k,v in raw[0].items() if k not in {'plan','current','errors','leases','rows'}}
b.update(plan=[],current='',errors=[],leases=[],rows=[])
dst.mkdir()
for d,a in zip(inputs,raw):
 for k in ['sha','W','H','Q','driver','device','offline','flags']:
  assert a[k]==b[k],(d,k)
 assert len(a['rows'])==len(a['plan']) and a['errors']==[]
 assert set(a['plan']).isdisjoint(b['plan'])
 for n in a['plan']:
  for k in [n+'.jpg',n+'-hud.jpg']:
   if (d/k).exists():shutil.copyfile(d/k,dst/k)
 for k in ['plan','leases','rows']:b[k]+=a[k]
(dir_report:=dst/'report.json').write_text(json.dumps(b,ensure_ascii=False,indent=2)+'\n')
print('PASS',len(b['rows']),'audited records from',b['sha'])
