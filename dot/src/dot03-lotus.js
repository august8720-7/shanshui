// Dot03 • 断荷 / 曲院. Never resample or replace the author's summer ponds.
// Each stem borrows the *centre* vertex of an authored lotus leaf (not its
// surrounding rim). World coordinates persist through season and LOD changes.
// These seasonal readings are illustration, not observations of current bloom.
import * as T from 'three'
import {rng,TAU,sin,cos,shade,tint} from './math.js'
import {Model,lerpPt} from './mesh.js'
import {bindBotany} from './dot03-canopy.js'

const cell=16,key=(i,j)=>i*65536+j
export function catalogue(garden){
 const bank=new Map()
 let total=0,pieces=0
 const r=rng(94135621)
 garden.getObjectByName('荷塘')?.traverse(o=>{
  if(!o.isMesh||o.name!=='lotus')return
  const p=o.geometry.getAttribute('position'),uv=o.geometry.getAttribute('uv')
  pieces++
  for(let i=0;i<p.count;i++){
   if(uv.getX(i)!==.5||uv.getY(i)!==.5)continue
   const x=p.getX(i),z=p.getZ(i),slot=key(Math.floor(x/cell),Math.floor(z/cell))
   let b=bank.get(slot)
   if(!b){b=[];bank.set(slot,b)}
   // Priority, scale, turn and botanical variant are independent.
   b.push({x,z,height:p.getY(i),rank:r(),s:r(.57,1.18),a:r(0,TAU),v:r(),id:total++})
  }
 })
 return {bank,total,pieces}
}
const shell=(a,x,y,z,w)=>[x+w*sin(a),y,z+w*cos(a)]
function disc(b,p,R,seed,dry,near,twist){
 const r=rng(seed),n=near?23:10,rings=near?3:1
 const mid=b.vertex(p,[0,1,0],dry?0x826034:0x5a8039,.5,.5)
 const edgeColors=[]
 for(let j=0;j<=n;j++)edgeColors.push([r(.92,1.064),r(.91,1.1),r(-.02,.023)])
 for(let k=1;k<=rings;k++){
  const t=k/rings
  for(let j=0;j<=n;j++){
   // A true notch and dip, curled on the lee side instead of concentric discs.
   const angle=.107+(TAU-.214)*j/n
   const [width,color,shift]=edgeColors[j]
   const A=sin(angle),B=cos(angle),d=t*width*R*(j===0||j===n?.43:1)
   const rim=sin(3*angle+.6)+sin(7*angle+twist)*.43
   const curl=twist*t*t
   const x=p[0]+A*d*(1-.27*curl),z=p[2]+B*d-.36*curl*d*A*A
   const h=p[1]+d*(.101+.12*t*rim+twist*(.59*B-.59*curl*A*A))+shift*t
   const c=shade(dry?tint(twist>.7?0x958346:0x6e7535,0xc59e5d,k===rings?.91:.33):tint(0x64953e,0xbdd165,.14+.28*t),color)
   const v=b.vertex([x,Math.max(.022,h),z],[.19*A+.21*curl,.901+.075*cos(angle),-.27*twist+.17*B],c,.5+.48*A*t,.5+.48*B*t)
   if(!j)continue
   if(k===1)b.ind.push(mid,v-1,v)
   else b.ind.push(v-n-2,v-1,v,v-n-2,v,v-n-1)
  }
 }
}
function cone(b,p,near,frost){
 const [x,y,z]=p
 const patina=frost?0x645f54:0x936638,hat=frost?0xd3d3ca:0xb2894b
 const q=[x+.034,y+.06,z-.017]
 b.tube(p,q,.013,.052,patina,near?11:6,true,false)
 if(!near)return
 // Seven staggered seed sockets on the inclined receptacle.
 const [u,h,v]=q
 for(let j=0;j<7;j++){
  const a=(j-1)*TAU/6,r=j?.031:0
  const dx=sin(a)*r,dz=cos(a)*r,dy=(-.034*dx+.017*dz)/.06
  const s=[u+dx,h+dy,v+dz]
  b.tube(s,[s[0]+.005,s[1]+.009,s[2]-.002],.0099,.008,hat,5)
  b.tube([s[0]+.004,s[1]+.008,s[2]-.001],[s[0]+.0053,s[1]+.0096,s[2]-.0024],.0079,.0077,0x45342a,5,true)
 }
}
function young(b,p){
 const [x,y,z]=p
 for(let j=0;j<9;j++){
  const a=2.399963*j,h=y+.122+.051*j/9,w=.042-.019*j/9
  const c=j<3?0xb9b454:j<6?0xd8838c:0xf0a7b2
  const m=shell(a,x,y+.088,z,w*1.25),l=shell(a-.6,x,y+.06,z,w),r=shell(a+.6,x,y+.06,z,w)
  const top=[x+.015,h,z-.008]
  const n=[.74*sin(a),.54,.74*cos(a)]
  b.tri(p,l,m,c,null,n);b.tri(p,m,r,c,null,n)
  b.tri(l,top,m,shade(c,1.18),null,n);b.tri(m,top,r,shade(c,1.08),null,n)
 }
}
function prototype(mats,season,v,near){
 const m=new Model(),wood=m.solid
 const dead=season==='autumn'||season==='winter',frost=season==='winter'
 const flower=season==='summer',newLeaf=season==='spring'
 const h=flower?.702:frost?.479+.126*v:newLeaf?.064+.111*v:[.244,.383,.647,.518][v]
 const c=dead?frost?0x796958:0x936c3a:0x709340
 const base=[-.061,-.048,.061],tip=[.032,h,-.044]
 const mid=[v&1?-.107:.036,h*.56,.013]
 if(near){
  wood.tube(base,mid,.0102,.0095,c,5)
  wood.tube(mid,tip,.0096,.0076,shade(c,1.08),5)
 }else wood.tube(base,tip,.013,.009,c,4)
 if(flower)young(wood,tip)
 else if(near&&frost&&v!==2){
  const broken=[tip[0]+.086,tip[1]-.137,tip[2]+.026]
  wood.tube(tip,broken,.0087,.0067,0x837154,5)
  wood.tube(lerpPt(tip,broken,.13),[tip[0]+.026,tip[1]-.084,tip[2]-.025],.005,.002,0x59422b,4)
 }else if(frost||dead&&v===2)cone(wood,tip,near,frost)
 else {
  disc(m.mat('lotus'),tip,(newLeaf?.179:.277)+.042*(v%2),6413+v*592,dead,near,dead?[.36,.73,.23,1.18][v]:.22)
  if(near&&v===3){
   wood.tube(base,[.067,h+.127,.029],.009,.007,c,5)
   if(dead)cone(wood,[.067,h+.127,.029],true,false)
  }
 }
 return m.build(mats,'荷茎 · '+season)
}
const matrix=new T.Matrix4()
function batches(root,mats,season,tier){
 const near=tier===0,count=season==='summer'?1:season==='spring'?2:4
 return Array.from({length:count},(_,v)=>{
  const mesh=prototype(mats,season,v,near),limit=(near?388:870)/count|0
  const parts=[]
  for(const o of mesh.children){
   bindBotany(o.geometry,0)
   const instances=new T.InstancedMesh(o.geometry,o.material,limit)
   instances.instanceMatrix.setUsage(T.DynamicDrawUsage)
   instances.count=0;instances.frustumCulled=false;instances.visible=false
   instances.name=mesh.name+(near?' · 近':' · 远')+(v+1)
   if(near)instances.layers.enable(1)
   root.add(instances);parts.push(instances)
  }
  return {parts,count:0,limit,near}
 })
}
// A patch has at most 1,258 active stems regardless of world size. On cheap
// tiers, suppress fine seed sockets at distance; the summer originals remain.
export class PondSeasons{
 constructor(garden,mats){
  this.root=new T.Group()
  this.root.name='荷影四时'
  this.catalog=catalogue(garden)
  this.mats=mats;this.library=new Map();this.key=''
  this.stems=0;this.triangles=0;this.rebuilds=0
 }
 update(subject,season,detail,air=false){
  if(!this.catalog.total||air){this.root.visible=false;return}
  this.root.visible=true
  const q=detail>=90?3:detail>=66?2:detail>=52?1:0
  const x=Math.round(subject.x/3)*3,z=Math.round(subject.z/3)*3
  const sample=x+'/'+z+'/'+q+'/'+season
  if(this.key===sample)return
  this.key=sample;this.rebuilds++
  if(!this.library.has(season))this.library.set(season,[0,1].map(t=>batches(this.root,this.mats,season,t)))
  for(const obj of this.root.children)obj.visible=false
  const collection=this.library.get(season)
  for(const level of collection)for(const b of level)b.count=0
  const near=[7,13,17,22][q],far=[29,38,53,73][q]
  const density=({summer:.059,spring:.48,autumn:.568,winter:.246})[season]
  const close=density*[.58,.75,.91,1][q]
  const indices=[]
  for(let i=Math.floor((x-far)/cell);i<=Math.floor((x+far)/cell);i++)
   for(let j=Math.floor((z-far)/cell);j<=Math.floor((z+far)/cell);j++){
    const bucket=this.catalog.bank.get(key(i,j))
    if(!bucket)continue
    for(const p of bucket){
     const d=(p.x-x)**2+(p.z-z)**2
     if(d>far*far||p.rank>close)continue
     if(d>near*near&&p.rank>close*.72)continue
     indices.push({p,d,tier:d<near*near?0:1})
    }
   }
  // Retain the nearest in dense beds, then preserve original tie order.
  if(indices.length>220)indices.sort((a,b)=>a.d-b.d||a.p.id-b.p.id)
  for(const {p,tier} of indices){
   const choices=collection[tier],b=choices[Math.floor(p.v*choices.length)]
   if(b.count===b.limit)continue
   const s=p.s,Y=.708+p.height*.69,a=p.a
   matrix.set(cos(a)*s,0,sin(a)*s,p.x,0,Y,0,0,-sin(a)*s,0,cos(a)*s,p.z,0,0,0,1)
   for(const part of b.parts)part.setMatrixAt(b.count,matrix)
   b.count++
  }
  this.stems=0;this.triangles=0
  for(const level of collection)for(const b of level){
   this.stems+=b.count
   if(!b.count)continue
   for(const part of b.parts){
    part.visible=true
    part.count=b.count
    part.instanceMatrix.needsUpdate=true
    this.triangles+=part.geometry.index.count/3*b.count
   }
  }
  this.root.visible=this.stems>0
 }
 dispose(){
  this.root.removeFromParent()
  for(const o of this.root.children){o.geometry.dispose();o.dispose()}
  this.root.clear();this.library.clear();this.key=''
 }
}

