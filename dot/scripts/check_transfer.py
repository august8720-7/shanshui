from pathlib import Path
import OpenEXR as exr, numpy as np
from PIL import Image
import json,sys
for key,name in json.load(open('assets/materials.json'))['textures'].items():
 t=np.asarray(Image.open('masters/art/'+name+'_diff_1k.jpg').convert('RGB'),dtype=np.float32)/255.
 for folder,size in [('studio','4k'),('ultra','8k')]:
  p='masters/'+folder+'/'+name+'_diff_'+size+'.exr'
  f=exr.File(p)
  a=next(iter(f.channels().values())).pixels[:,:,:3]
  n=len(a)//len(t)
  vals=a.reshape(1024,n,1024,n,3).mean((1,3),dtype=np.float32).clip(0,1)
  s=np.where(vals<=.0031308,vals*12.92,1.055*vals**(1/2.4)-.055)
  m=float(np.mean(np.abs(t-vals)));l=float(np.mean(np.abs(t-s)))
  print(key,size,round(float(t.mean()),4),round(float(vals.mean()),4),'file',round(m,3),'linear',round(l,3),'sRGB' if m<l else 'linear',flush=True)
  del f,a
