// Groundcover follows the same raster and transform as the actual terrain
// fragment. Never infer traversability from a lawn or a paved swatch.
import * as T from 'three'
import {rng,cos,sin,TAU,clamp} from './math.js'
import {surface} from './textures.js'
const registry=new WeakMap()
export function makeProbe(img){
 const W=img.width,H=img.height,B=128
 if(!(W&&H))return null
 const tile=document.createElement('canvas')
 tile.width=tile.height=B
 const g=tile.getContext('2d',{willReadFrequently:true})
 if(!g)return null
 // Read 128-pixel chunks lazily. Maximum retained CPU data 2 MiB, rather
 // than copying a full 36 MiB RGBA surface to the JS heap at start-up.
 const cache=new Map()
 const fetch=(i,j)=>{
  const x=i>>7,z=j>>7,k=(z<<12)+x
  let grid=cache.get(k)
  if(!grid){
   const x0=x<<7,z0=z<<7
   g.clearRect(0,0,B,B)
   g.drawImage(img,x0,z0,B,B,0,0,B,B)
   const P=g.getImageData(0,0,B,B).data
   grid=new Uint8Array(B*B)
   for(let j=0;j<grid.length;j++)grid[j]=P[j<<2]
   cache.set(k,grid)
   if(cache.size>128)cache.delete(cache.keys().next().value)
  }
  return grid[((j&127)<<7)+(i&127)]
 }
 let usable=true
 function sample(x,z){
  if(!usable||Math.abs(x)>3040||Math.abs(z)>3040)return 0
  const u=(x/6144+.5)*W-.5,v=(z/6144+.5)*H-.5
  const i=u|0,j=v|0,a=u-i,b=v-j
  try{
   return ((fetch(i,j)*(1-a)+fetch(i+1,j)*a)*(1-b)+(fetch(i,j+1)*(1-a)+fetch(i+1,j+1)*a)*b)/255
  }catch{
   // A manually supplied cross-origin texture may be GPU-readable but
   // taint a browser canvas. Falling back never blocks the user's game.
   usable=false;cache.clear();return 0
  }
 }
 return {cache,sample,get usable(){return usable}}
}
export function installPavingMask(w,tex){
 const probe=tex?.image?makeProbe(tex.image):null
 if(probe)registry.set(w,probe)
 return probe
}
export function isPaved(w,x,z){
 const p=registry.get(w)
 return !!p&&p.sample(x,z)>.647
}
const moss=['#717b4e','#858557','#9b9a60','#888555','#838855','#707e50','#576944']
const straw=['#a29260','#bbab73','#9c9768','#bdad6d','#847745','#738554','#697b47']
export function floorPaint(){
 const N=768
 const map=surface(N,N,g=>{
  const r=rng(280739)
  g.fillStyle='#748050';g.fillRect(0,0,N,N)
  for(let i=0;i<180;i++){
   const x=r(0,N),y=r(0,N),a=r(0,TAU),l=r(12,77),w=l*r(.34,1.01)
   g.fillStyle=moss[r(0,moss.length)|0]
   g.globalAlpha=.49
   for(let I=-1;I<=1;I++)for(let J=-1;J<=1;J++){
    const X=x+I*N,Y=y+J*N
    if(X>l+N||Y>l+N||X< -l||Y< -l)continue
    g.beginPath();g.ellipse(X,Y,l,w,a,0,TAU);g.fill()
   }
  }
  const leaf=(x,y,a,l,w,c)=>{
   const dx=cos(a)*l,dz=sin(a)*l,U=cos(a)*w,V=sin(a)*w
   const X=x+dx*.48,Y=y+dz*.48
   g.fillStyle=c
   g.beginPath();g.moveTo(x,y)
   g.quadraticCurveTo(X-V,Y+U,x+dx,y+dz)
   g.quadraticCurveTo(X+V,Y-U,x,y);g.fill()
   if(w>1.7){
    g.globalAlpha*=.62;g.fillStyle='#d6b878'
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(X+V,Y-U,x+dx,y+dz);g.closePath();g.fill()
   }
  }
  // Native texels, metre-stable. No photographs or imported assets.
  for(let i=0;i<9300;i++){
   const x=r(0,N),y=r(0,N),warm=r()>.944
   const hue=warm?straw:moss,col=hue[r(0,hue.length)|0]
   const f=(1+sin(x*.053)*cos(y*.061))*.5
   const a=r(-1.84,1.24)+f*2.71
   const l=warm?r(5,14):r(1.4,7.6),w=l*(warm?r(.195,.48):r(.095,.21))
   const X=x<16?x+N:x>N-16?x-N:x,Y=y<16?y+N:y>N-16?y-N:y
   function paint(x,y){
    g.globalAlpha=.49
    leaf(x+1,y+1.21,a,l,w*1.28,'#273929')
    g.globalAlpha=.88
    leaf(x,y,a,l,w,col)
   }
   paint(x,y)
   if(X!==x)paint(X,y)
   if(Y!==y)paint(x,Y)
   if(X!==x&&Y!==y)paint(X,Y)
  }
  g.globalAlpha=1
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter
 map.anisotropy=4
 return map
}
export const forestFloor=`
 // Keep the high hillside alive at walking range instead of treating
 // ground above 59 m as an aerial silhouette. Suppress on paved pixels.
 {
  float closeToEye=1.-smoothstep(74.,219.,distanceToEye);
  float wildNear=closeToEye*(1.-sealed)*(.27+.73*smoothstep(1.8,28.,vWorld.y));
  vec2 rUV=vWorld.xz*.197;
  rUV+=vec2(.071,.044)*vec2(velvet.g,seeds.b);
  vec3 fleckA=texture2D(xhFloor,rUV).rgb;
  vec2 skew=mat2(.62,-.785,.785,.62)*rUV*.587;
  vec3 flecks=mix(fleckA,texture2D(xhFloor,skew).rgb,.41);
  vec3 bark=mix(vec3(.264,.301,.203),vec3(.403,.429,.237),clamp(.63*stripe+.47*seeds.g,.0,1.));
  vec3 turf=mix(bark,flecks,.44);
  turf*=.69+.58*stubble.g+.083*stripe;
  float steep=1.-smoothstep(.853,.99,abs(n.y));
  float lichenPatch=smoothstep(.27,.713,velvet.b*.33+seeds.g*.37+stripe*.328);
  vec3 shale=mix(vec3(.302,.29,.241),vec3(.447,.435,.372),velvet.g)*(.831+.37*stubble.r);
  turf=mix(turf,shale,steep*lichenPatch*.89);
  turf*=mix(vec3(.86,.956,.947),vec3(1.094,.945,.743),autumn);
  albedo=mix(albedo,turf,wildNear*.84);
  albedo*=1.+(flecks.g-.488)*.789*(1.-sealed)*closeToEye;
 }
`
