"""Rasterize a shaded and contoured paper map from the Copernicus GLO-30
point samples. Heights in the 3D world still use the issued terrain grid.
Input DSM and attribution are documented in the Huangshan source note.
"""
from pathlib import Path
import sys, json
import numpy as np
from PIL import Image
dsm=Image.open(sys.argv[1])
assert dsm.size==(3600,3600)
assert tuple(dsm.tag_v2.get(33922))==(0,0,0,118,31,0)
src=np.array(dsm,dtype=np.float32)
params=json.loads((Path(__file__).parent.parent/'summit'/'atlas-bounds.json').read_text(encoding='utf-8'))
x0,z0,x1,z1=params['extent']
unit=params['sample']
w,h=int((x1-x0)/unit),int((z1-z0)/unit)
assert x1==x0+w*unit and z1==z0+h*unit
u=(.16+(x0+unit*(np.arange(w,dtype=np.float32)+.5))/96300)*3600
v=(.86+(z0+unit*(np.arange(h,dtype=np.float32)+.5))/110900)*3600
def cubic(x):
    x=np.abs(x)
    return np.where(x<1,(1.5*x-2.5)*x*x+1,np.where(x<2,((-.5*x+2.5)*x-4)*x+2,0))
def cubic_sample(axis,source):
    i=np.floor(axis).astype(int)
    out=np.zeros((source.shape[0],axis.size),dtype=np.float32)
    for k in (-1,0,1,2):
        out+=source[:,i+k]*cubic(axis-i-k).astype(np.float32)[None,:]
    return out
height=cubic_sample(v,cubic_sample(u,src).T).T.copy()
assert height.min()>=0 and 1740<height.max()<2100
dz,dx=np.gradient(height,unit)
slope=np.sqrt(dx*dx+dz*dz)
exposure=(.52*dx+.62*dz+.69)/np.sqrt(1+slope*slope)
rng=np.random.default_rng(790328)
paper=rng.normal(0,1.65,(h,w)).astype(np.float32)
steps=[0,255,500,880,1240,1470,1660,1910]
col=[(226,234,208),(201,222,199),(179,210,183),(153,192,166),
    (137,179,159),(173,198,170),(208,211,171),(245,232,193)]
delta=exposure-.59
def line(m,alpha):
    d=np.abs(((height+m*.5)%m)-m*.5)/np.maximum(slope*unit,1)
    return np.clip(1-d/alpha,0,1)
ink=line(50,.84)*12+line(200,.93)*15
rgb=np.zeros((h,w,3),dtype=np.uint8)
for i in range(3):
    raw=np.interp(height,steps,[v[i] for v in col])
    k=delta*[95,72,60][i]
    rgb[:,:,i]=np.clip(raw+k-ink+paper,0,255).astype(np.uint8)
target=Path(sys.argv[2])
assert not target.exists()
Image.fromarray(rgb).save(target,'WEBP',quality=92,method=5)
print(target,target.stat().st_size,round(float(height.min())),round(float(height.max())))
