// Dot03 · a small contact field. The original world atlas is sampled at
// 3 metres/texel; this layer catches tiny shrubs and stone feet only.
// R = contact, G = exposed mineral. 8m snaps preserve the same addresses.
import * as T from 'three'
const W=384,S=2,HALF=W/S/2,STRIDE=W*2
const low=x=>Math.max(0,Math.floor(x))
const high=x=>Math.min(W-1,Math.ceil(x))

export class LeafMould{
 constructor(U){
  this.data=new Uint8Array(W*W*2)
  this.tex=new T.DataTexture(this.data,W,W,T.RGFormat)
  this.tex.magFilter=T.LinearFilter;this.tex.minFilter=T.LinearMipmapLinearFilter
  this.tex.generateMipmaps=true;this.tex.flipY=false;this.tex.needsUpdate=true
  this.rect=new T.Vector4(0,0,S/W,0)
  U.xhLoam={value:this.tex};U.xhLoamBounds={value:this.rect}
  this.x=this.z=Infinity;this.updates=0
 }
 stamp(x,z,r,opacity,stone=0){
  const u=(x-this.x+HALF)*S-.5,v=(z-this.z+HALF)*S-.5,h=r*S
  const x0=low(u-h),x1=high(u+h),z0=low(v-h),z1=high(v+h)
  if(x0>x1||z0>z1)return
  const inv=1/(h*h),data=this.data
  for(let j=z0;j<=z1;j++){
   const base=j*STRIDE,dy=(j-v)*(j-v)*inv
   for(let i=x0;i<=x1;i++){
    const d=(i-u)*(i-u)*inv+dy
    if(d>=1)continue
    const q=base+i*2,k=(1-d)*(1-d)
    data[q]=Math.max(data[q],Math.round(255*k*opacity))
    if(stone)data[q+1]=Math.max(data[q+1],Math.round(255*k*stone))
   }
  }
 }
 update(eye,hills,tea,detail,disable=false){
  if(disable||detail<=40||(!hills&&!tea)){this.rect.w=0;return}
  const x=Math.round(eye.x/8)*8,z=Math.round(eye.z/8)*8
  const revision=tea?.source.ring.epoch
  // Refresh on a grid crossing, change of view quality, or new near plants.
  if(this.rect.w&&this.x===x&&this.z===z&&this.epoch===revision&&this.detail===detail)return
  this.x=x;this.z=z;this.detail=detail;this.epoch=revision;this.updates++
  this.data.fill(0);this.rect.set(x,z,S/W,1)
  if(hills?.root.visible)for(const cell of hills.cache.values()){
   if(cell.at!==hills.serial)continue
   for(const p of cell.all){
    const stone=p.kind>3,branch=p.kind<2
    if(stone)this.stamp(p.x,p.z,p.width*1.73,.67,.86)
    else if(branch)this.stamp(p.x,p.z,p.width*1.37,.381)
    else this.stamp(p.x,p.z,p.width*1.17,.54)
   }
  }
  const slab=hills?.ledge
  if(slab?.root.visible)for(const cell of slab.cache.values()){
   if(cell.at!==slab.serial)continue
   for(const u of cell.stamps)this.stamp(u.x,u.z,u.extent*1.45,.64,.56)
  }
  if(tea){
   const X=Math.floor(x/24),Z=Math.floor(z/24)
   for(let i=X-5;i<=X+5;i++)for(let j=Z-5;j<=Z+5;j++){
    const plants=tea.at.get(i*32768+j)
    if(plants)for(const p of plants)this.stamp(p.x,p.z,p.r*1.4+.26,.82)
   }
   if(tea.source.root.visible)for(const tile of tea.source.pool.values())for(const child of tile.children){
    const rows=child.geometry?.userData?.xhSprouts
    if(rows)for(const p of rows)this.stamp(p.x,p.z,p.r*1.43+.25,.78)
   }
  }
  this.tex.needsUpdate=true
 }
 dispose(){this.rect.w=0;this.tex.dispose()}
}
export const loamShader=`
 {
  vec2 wd=(vWorld.xz-xhLoamBounds.xy)*xhLoamBounds.z;
  float inside=1.-smoothstep(.381,.491,max(abs(wd.x),abs(wd.y)));
  vec2 soil=texture2D(xhLoam,clamp(wd+.5,.001,.999)).rg*inside*xhLoamBounds.w*(1.-sealed);
  float damp=clamp(soil.r*(.682+.34*stubble.g),0.,1.);
  vec3 ochre=mix(vec3(.28,.252,.193),vec3(.453,.411,.286),velvet.r);
  vec3 moss=mix(vec3(.191,.244,.131),vec3(.326,.356,.149),seeds.g);
  vec3 bed=mix(moss,ochre,soil.g);
  albedo=mix(albedo,bed,.33*damp*step(.091,damp));
  albedo*=1.-damp*(.571-.18*soil.g);
 }
`
