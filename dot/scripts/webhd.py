"""Optional 2K or 4K GPU derivatives. Keep all input maps unmodified.
Uses only equal-size mip samples. Tangent normal XY and roughness share one
4:4:4 sampler. The PNG/HDR/EXR masters are never loaded by the viewer.
"""
from pathlib import Path
import argparse,sys,json,hashlib,re,subprocess
import numpy as np
from PIL import Image,ImageFile
import OpenEXR
root=Path(__file__).resolve().parents[1]
reg=json.loads((root/'assets/materials.json').read_text('utf-8'))
def read(master,key,mode,size):
    f=OpenEXR.File(str(master/(key+'_'+mode+'_4k.exr')),separate_channels=True)
    layers=f.channels()
    # Some Poly Haven maps store grayscale in RGB or include an additional A channel.
    channels=['Y'] if 'Y' in layers else ['R','G','B']
    result=[]
    for c in channels:
        a=layers[c].pixels
        k=a.shape[0]//size
        if not k or a.shape!=(k*size,k*size):raise ValueError(str((key,mode,a.shape)))
        result.append(a.reshape(size,k,size,k).mean((1,3),dtype=np.float32))
    return result
def save(out,planes,quality=92):
    a=np.stack([np.uint8(np.round(np.clip(x,0.,1.)*255)) for x in planes],axis=2)
    ImageFile.MAXBLOCK=max(ImageFile.MAXBLOCK,a.nbytes*2)
    Image.fromarray(a).save(out,quality=quality,subsampling=0,optimize=True)
def build(out,size,alias,key):
    master=root/'masters/studio'
    rgb=read(master,key,'diff',size)
    # These particular EXRs encode display RGB, measured against the original
    # JPEGs. Don't apply the sRGB transfer function a second time.
    ao=read(master,key,'ao',size)[0]
    for channel in rgb:channel*=.843+.157*ao
    save(out/(alias+'.jpg'),rgb)
    del rgb,ao
    x,y,z=read(master,key,'nor_gl',size)
    x=x*2-1;y=y*2-1;z=z*2-1
    inv=.5/np.sqrt(np.maximum(1e-8,x*x+y*y+z*z))
    rough=read(master,key,'rough',size)[0]
    save(out/(alias+'_n.jpg'),[x*inv+.5,y*inv+.5,rough],quality=91)
    print('Baked',alias,size,flush=True)
def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('tag',help='New name, for example hi2k')
    cli.add_argument('--size',type=int,choices=(1024,2048,4096),default=2048)
    args=cli.parse_args()
    if not re.fullmatch('[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}',args.tag):raise SystemExit('Choose an ASCII pack name')
    folder=root/'webpacks'/args.tag
    folder.mkdir(parents=True,exist_ok=False)
    for alias,key in reg['textures'].items():build(folder,args.size,alias,key)
    for n,env in enumerate(reg['skies']):
        subprocess.run(['node','scripts/skydome.mjs',str(root/'masters/studio'/(env+'_8k.hdr')),
                        str(folder),str(n)],cwd=root,check=True)
    images={}
    for f in sorted(folder.glob('*.jpg')):
        with f.open('rb') as fp:images[f.name]=hashlib.file_digest(fp,'sha256').hexdigest()
    (folder/'pack.json').write_text(json.dumps({'schema':1,'format':'xh-normalXY-roughB','size':args.size,
                'source':'masters/studio','images':images},indent=2),encoding='utf-8')
    print('Ready',folder)
if __name__=='__main__':main()
