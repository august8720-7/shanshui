"""Assemble a private, standalone review from genuine browser captures."""
import argparse,base64,hashlib,io,json
from pathlib import Path
from PIL import Image
parser=argparse.ArgumentParser()
parser.add_argument('plan',type=Path)
parser.add_argument('out',type=Path)
args=parser.parse_args()
assert not args.out.exists()
j=json.loads(args.plan.read_text())
raw=Path.cwd().resolve()
def picture(path,size=None):
 path=(raw/path).resolve()
 assert path.is_relative_to(raw),path
 b=path.read_bytes()
 im=Image.open(io.BytesIO(b)).convert('RGB')
 res=tuple(im.size)
 if size:
  if im.width<=size[0] and im.height<=size[1]:
   suffix='png' if path.suffix.lower()=='.png' else 'jpeg'
   return 'data:image/'+suffix+';base64,'+base64.b64encode(b).decode(),res
  im.thumbnail(size,Image.Resampling.LANCZOS)
  out=io.BytesIO()
  im.save(out,format='JPEG',quality=90,subsampling=0,optimize=True)
  b=out.getvalue()
  return 'data:image/jpeg;base64,'+base64.b64encode(b).decode(),res
 suffix='png' if path.suffix.lower()=='.png' else 'jpeg'
 return 'data:image/'+suffix+';base64,'+base64.b64encode(b).decode(),res
for d in j['cases']:
 b,bsize=picture(d['b'])
 d['b']=b
 if d.get('a'):
  a,asize=picture(d['a'])
  assert asize==bsize or d.get('type')=='twin',(d['title'],asize,bsize)
  d['a']=a
 d['aspect']=str(bsize[0])+'/'+str(bsize[1])
for row in j['gallery']:
 src,original=picture(row['path'],(1280,820))
 thumb,_=picture(row['path'],(440,290))
 del row['path']
 row['src']=src
 row['thumb']=thumb
template=(Path(__file__).parent/'dot04-review.html.in').read_text()
html=template.replace('__EVIDENCE__',json.dumps(j,ensure_ascii=False,separators=(',',':')).replace('</','<\\/'))
args.out.write_text(html)
print(len(j['cases']),'comparisons;',len(j['gallery']),'arrivals;',args.out.stat().st_size,'bytes',hashlib.sha256(args.out.read_bytes()).hexdigest())
