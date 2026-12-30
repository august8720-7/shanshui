import {camphor,willowLeaf,cypress} from './dot03-paint.js'
import * as T from 'three'
import {rng,TAU,PI,cos,sin,clamp,min,max,tint,shade} from './math.js'
const css=c=>'#'+(c>>>0).toString(16).padStart(6,'0').slice(-6)
export function surface(w,h,draw){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const g=canvas.getContext('2d')
 draw(g,w,h)
 const t=new T.CanvasTexture(canvas)
 t.anisotropy=2
 return t
}
function stem(g,x,z,X,Z,w,c){
 g.beginPath();g.moveTo(x,z);g.lineTo(X,Z);g.strokeStyle=css(c);g.lineWidth=w;g.stroke()
}
function leaf(g,x,y,a,r,aspect,c){
 const vx=cos(a)*r,vy=sin(a)*r,nx=-vy*aspect,ny=vx*aspect
 g.beginPath();g.moveTo(x,y)
 g.bezierCurveTo(x+vx*.1+nx,y+vy*.1+ny,x+vx*.74+nx*.67,y+vy*.74+ny*.67,x+vx,y+vy)
 g.bezierCurveTo(x+vx*.74-nx*.67,y+vy*.74-ny*.67,x+vx*.1-nx,y+vy*.1-ny,x,y)
 g.fillStyle=css(c);g.fill()
}
export function broadleaf(){
 return surface(512,512,(g,w,h)=>{
  const r=rng(7142)
  g.translate(25.6,30);g.scale(.9,.939)
  function tuft(x,y,a,size,level){
   const u=x+cos(a)*size,v=y+sin(a)*size
   stem(g,x,y,u,v,level+.74,0x605943)
   if(level>0){
    for(let i=-1;i<=1;i++)tuft(u,v,clamp(a+r(-.22,.22)+i*.72,-3.65,.46),size*r(.54,.72),level-1)
   }
   if(level<=1)for(let k=0;k<16;k++){
    const q=r(-1.6,1.6)+a
    const t=r(0,.9)
    const ox=x+(u-x)*t,oy=y+(v-y)*t
    const xx=ox+cos(q)*r(5,27),yy=oy+sin(q)*r(5,27)
    stem(g,ox,oy,xx,yy,.8,0x9d995c)
    leaf(g,xx,yy,q+r(-.27,.27),r(14,35),r(.19,.46),shade(tint(0x527133,0xd5e389,r()),r(.78,1.14)))
   }
  }
  for(let i=-1;i<=1;i++)tuft(256,509,-PI/2+i*.444,132,3)
 })
}
export function willow(){
 return surface(384,768,(g,w,h)=>{
  const r=rng(91)
  for(let j=0;j<17;j++){
   let x=r(66,w-58),y=r(-40,20),l=r(422,722)
   const phase=r(0,TAU)
   for(let i=0;i<l;i+=r(6.9,14.2)){
    const X=x+2*cos(i*.014+phase)+r(-1,1)
    const Y=i+11
    stem(g,x,y,X,Y,1.25,0x717538)
    const a=PI/2+r(.21,1.13)*(r()>.47?1:-1)+.187*cos(i*.021+phase)
    leaf(g,x,y,a,r(23,52),r(.066,.121),shade(tint(0x4d7437,0xbcca76,r()),r(.75,1.09)))
    x=X;y=Y
   }
  }
 })
}
export function grass(){
 return surface(256,128,(g,w,h)=>{
  const r=rng(1267)
  for(let j=0;j<112;j++){
   const s=r(24,232),l=r(18,128),dx=r(-.65,.65)*l
   const col=tint(0x546827,0xe5de75,r())
   const grad=g.createLinearGradient(s,128,s+dx,128-l)
   grad.addColorStop(0,css(shade(col,.35)));grad.addColorStop(1,css(col))
   g.fillStyle=grad;g.beginPath();g.moveTo(s-2,128)
   g.quadraticCurveTo(s+dx*.35,128-l*.85,s+dx,128-l)
   g.quadraticCurveTo(s+dx*.37+1,128-l*.78,s+2,128);g.fill()
  }
 })
}
export function noiseTexture(w,waves=false){
 const r=rng(waves?421:573)
 const pixels=new Uint8Array(w*w*4)
 const vals=new Float32Array(w*w*3)
 if(waves){
  const trig=new Float32Array(w)
  for(let i=0;i<w;i++)trig[i]=sin(i*TAU/w)
  for(let k=0;k<82;k++){
   const a=r(0,TAU),freq=Math.pow(2,r(2.2,6.65)),tx=Math.round(freq*cos(a)),tz=Math.round(freq*sin(a)),q=Math.floor(r(0,w))
   const gain=.089*Math.pow(5/freq,.18)
   for(let z=0;z<w;z++)for(let x=0;x<w;x++){
    const v=trig[(tx*x+tz*z+q)&(w-1)]*gain
    const j=(z*w+x)*3
    vals[j]+=v*cos(a);vals[j+1]+=v*sin(a);vals[j+2]+=v*.68
   }
  }
 }else{
  for(let b=4;b<=w;b*=2){
   const data=Float32Array.from({length:b*b*3},()=>r(-.45,.45))
   for(let z=0;z<w;z++)for(let x=0;x<w;x++){
    const px=x*b/w,pz=z*b/w,i=Math.floor(px),j=Math.floor(pz)
    const u=px-i,v=pz-j,s=(z*w+x)*3
    for(let c=0;c<3;c++){
     const a=j*b+i,d=((j+1)%b)*b+i,a1=j*b+(i+1)%b,d1=((j+1)%b)*b+(i+1)%b
     vals[s+c]+=((1-u)*((1-v)*data[a*3+c]+v*data[d*3+c])+u*((1-v)*data[a1*3+c]+v*data[d1*3+c]))*.6*Math.pow(4/b,.36)
    }
   }
  }
 }
 for(let j=0;j<w*w;j++){
  for(let c=0;c<3;c++)pixels[j*4+c]=clamp(128+vals[j*3+c]*(waves?135:240),0,255)
  pixels[j*4+3]=255
 }
 const t=new T.DataTexture(pixels,w,w,T.RGBAFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true
 return t
}
export const sources='bark stone tile wood beam slab cobble wall grass road rock day afternoon sunset night catchment'.split(' ')
export const fileUrl=file=>window.__embedded?.[file]||new URL(file,document.baseURI).href
export async function materials(highMaps=false){
 const tex={highMaps}
 const loader=new T.TextureLoader()
 const normalFiles=sources.slice(0,sources.indexOf('day')).map(t=>t+'_n')
 await Promise.all([...sources,...normalFiles].map(async key=>{
  const t=await loader.loadAsync(fileUrl('materials/'+key+'.jpg'))
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=highMaps?12:4
  if(['day','afternoon','sunset','night'].includes(key))t.wrapT=T.ClampToEdgeWrapping
  tex[key]=t
 }))
 ;[tex.shallows,tex.cover]=await Promise.all(['shallows','cover'].map(name=>loader.loadAsync(fileUrl('materials/'+name+'.png'))))
 const classic=new URLSearchParams(location.search).get('trees')==='park'
 tex.foliage=classic?broadleaf():camphor(surface)
 tex.spray=classic?willow():willowLeaf(surface)
 tex.needles=classic?tex.foliage:cypress(surface)
 tex.blades=grass();tex.sprites=await loader.loadAsync(fileUrl('materials/canopies.webp'))
 for(let a of ['sprites','spray','foliage','blades','needles']){tex[a].premultiplyAlpha=true;tex[a].needsUpdate=true}
 tex.wave=noiseTexture(256,true);tex.noise=noiseTexture(256)
 return tex
}

export function contactTexture(w){
 const n=2048,a=new Uint8Array(n*n).fill(255)
 function shadow(x,z,r,f){
  const u=(x+3072)/3,v=(z+3072)/3,span=r/3
  const i0=max(0,Math.floor(u-span)),j0=max(0,Math.floor(v-span))
  for(let i=i0;i<n&&i<=u+span;i++)for(let j=j0;j<n&&j<=v+span;j++){
   const m=((i-u)*(i-u)+(j-v)*(j-v))/(span*span)
   if(m<1){
    const idx=i+j*n
    a[idx]=max(86,a[idx]*(1-f*(1-m)*(1-m)))
   }
  }
 }
 for(const t of w.trees){
  shadow(t.x,t.z,t.h*.85,.46)
 }
 for(const b of w.houses){
  shadow(b.x,b.z,min(36,max(8,(b.x1-b.x0+b.z1-b.z0)*.44)),.59)
 }
 const tex=new T.DataTexture(a,n,n,T.RedFormat)
 tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true
 return tex
}
