// Sixteen dressed-limestone cross-sections, baked once without a canvas.
// A colour plate and a packed tangent relief + roughness plate feed the same
// seasonal, atmospheric and shadow code as the original paths. The narrow
// arris, peen marks, lichen and healed seams are not field measurements.
import {ShaderMaterial,DataTexture,RGBAFormat,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three'
import {rng,sin,cos,floor,min,max,clamp,mix,smooth} from '../../src/math.js'
const nx=4,nz=4,sx=160,sz=88,width=sx*nx,height=sz*nz
const curve=k=>k*k*(3-2*k)
const byte=f=>clamp(Math.round(f),0,255)
function field(w,h,stepX,stepY,random){
 const dx=Math.ceil(w/stepX)+2,dz=Math.ceil(h/stepY)+2
 const src=Float32Array.from({length:dx*dz},()=>random(-1,1))
 const map=new Float32Array(w*h)
 for(let j=0;j<h;j++){
  const v=j/stepY,z=floor(v)*dx,t=curve(v%1)
  for(let i=0;i<w;i++){
   const u=i/stepX,x=floor(u)+z,s=curve(u%1)
   const p=src[x]+s*(src[x+1]-src[x]),q=src[x+dx]+s*(src[x+1+dx]-src[x+dx])
   map[j*w+i]=p+(q-p)*t
  }
 }
 return map
}
export function plates(seed=328016){
 const grn=rng(seed),n=width*height
 const coarse=field(width,height,52,39,grn)
 const grain=field(width,height,17,9,grn)
 const vein=field(width,height,32,4,grn)
 const salt=field(width,height,2,2,grn)
 const cleft=field(width,height,5,3,grn)
 const kiln=new Uint8Array(n*4),relief=new Uint8Array(n*4)
 const bump=new Float32Array(n)
 for(let col=0;col<nx;col++)for(let row=0;row<nz;row++){
  const warm=grn(-1,.95),base=grn(168,181),strike=grn(0,2.85),taper=grn(-.164,.146)
  const fracture=grn()<.21,crackOrigin=grn(.13,.91)*sx,crackDirection=grn(-1,1)
  const seamShift=grn(-.38,.58),scour=grn(.31,.68)
  for(let y=0;y<sz;y++)for(let x=0;x<sx;x++){
   const i=(sz*row+y)*width+sx*col+x,j=i*4
   const a=coarse[i],b=grain[i],d=cleft[i],s=salt[i],v=vein[i],k=grn(-1,1)
   const dist=min(x,y,sx-1-x,sz-1-y)
   const worn=d*.31+s*.35+k*.22+a*.38
   const margin=dist+worn-seamShift
   const pore=smooth(.61,.988,s*.55+k*.45)*.74
   const pit=smooth(.68,.94,d*.51+k*.31+s*.18)*.5
   const light=1-smooth(.43,1.68,Math.abs(margin-1.88))
   const joint=1-smooth(-.42,1.28,margin)
   const dark=1-smooth(.31,8.9,margin)
   const lichen=smooth(.19,.71,-b*.51+a*.23-v*.14+k*.18-s*.25)*dark
   const trace=Math.abs(y-sz*.45+taper*x+b*9+d*.84+strike*6-12)
   const calcite=(1-smooth(.31,1.41,trace))*smooth(-.16,.6,a*.61+k*.17-d*.31)
   const line=fracture?Math.abs(x-crackOrigin-y*crackDirection+5.9*b+3.69*d+.42*s):8
   const fissure=(1-smooth(.01,1.12,line))*(1-smooth(.31,.81,y/sz))
   const chip=clamp((.72-pit)*light*(1-joint))
   const peen=cos(x*.87+y*2.09+a*3.6+b*2.6+k+strike)*scour
   let g=base+a*6.8+b*5+d*3.9+s*7.3+v*2+k*8.2+peen*3.2
    -joint*75-dark*11-lichen*38+calcite*22-fissure*50-pore*85-pit*54+chip*12
   kiln[j]=byte(g+3.5+warm*3.4+a*1.6-lichen*4)
   kiln[j+1]=byte(g+2.4+lichen*5+b*1.9)
   kiln[j+2]=byte(g-2.1-warm*4.3-d*2.9-lichen*8)
   kiln[j+3]=255
   bump[i]=a*.34+b*.21+d*.12+s*.081+k*.05+v*.031+peen*.038-joint*.88-pore*.51-pit*.46-fissure*.28
   relief[j+2]=byte(172+10*a+11.1*b+23*s+13*k+36*joint-9*calcite)
   relief[j+3]=255
  }
 }
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=y*width+x
  // Central difference across each weathered arris; clamp to the same cell.
  const dx=bump[x%sx===0?i:i-1]-bump[x%sx===sx-1?i:i+1]
  const dz=bump[y%sz===0?i:i-width]-bump[y%sz===sz-1?i:i+width]
  relief[4*i]=byte(128+dx*91)
  relief[4*i+1]=byte(128+dz*91)
 }
 return {width,height,kiln,relief}
}
function texture(name,data,anisotropy){
 const t=new DataTexture(data,width,height,RGBAFormat)
 t.name='湖上造物 / '+name
 t.wrapS=t.wrapT=RepeatWrapping;t.generateMipmaps=true
 t.magFilter=LinearFilter;t.minFilter=LinearMipmapLinearFilter;t.anisotropy=anisotropy
 t.needsUpdate=true
 return t
}
export function masonryMaterial(parent,options={}){
 // Offline geometry checks use a stand-in material. No textures are allocated
 // in this mode. A caller can also force the host stone with plates:false.
 if(!parent?.isShaderMaterial||options.plates===false)return {material:parent,dispose:()=>{}}
 const {kiln,relief}=plates(),samples=min(8,parent.uniforms.tex?.value?.anisotropy||4)
 const A=texture('砧石 · 石色',kiln,samples),B=texture('砧石 · 粗糙度与法线',relief,samples)
 const material=new ShaderMaterial({
  side:parent.side,defines:{...parent.defines,HAS_TEX:1,RELIEF:1,PACKED_ROUGHNESS:1},
  uniforms:{...parent.uniforms,tex:{value:A},relief:{value:B},roughness:{value:.54},gain:{value:1.119}},
  vertexShader:parent.vertexShader,fragmentShader:parent.fragmentShader,
  polygonOffset:true,polygonOffsetUnits:-4,polygonOffsetFactor:-.411
 })
 material.name='湖上造物 / 黛青砧石'
 material.userData.noShadow=true
 return {material,dispose(){A.dispose();B.dispose();material.dispose()}}
}
// A linear UV interval a little narrower than a full stone, keeping the
// tangents on their own side of each saw cut at ordinary viewing distances.
export function cell(tile,turn=false,flip=false){
 const col=tile%nx,row=floor(tile/nx)%nz
 const lo=(col+.001)/nx,hi=(row+.002)/nz,d=.998/nx,e=.996/nz
 return [lo+(turn?d:0),hi+(flip?e:0),turn?-d:d,flip?-e:e]
}
