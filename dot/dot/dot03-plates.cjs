// CPU-only drafting views from the live heritage factories. These illustrations
// are part of the source manual. They do not run inside or change the game.
//   node dot/dot03-plates.cjs             -> JSON, all plates (stdout)
//   node dot/dot03-plates.cjs --check    -> independent component switches
// No external modules: the project ships Three.js and its loader dependencies.
'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {registerHooks}=require('node:module')
const zlib=require('node:zlib')
const {pathToFileURL}=require('node:url')
const rootPath=path.resolve(__dirname,'..')
const rootURL=pathToFileURL(rootPath+path.sep)
const local=file=>new URL(file,rootURL)
registerHooks({resolve(id,context,next){
 if(['three','earcut','fflate'].includes(id))return {shortCircuit:true,url:local('dot/vendor/'+id+'.js').href}
 return next(id,context)
}})
const {ceil,floor,min,max,round,abs,hypot,sqrt,cos,sin,PI}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
const idOf=g=>g.userData.detailId||g.userData.fittingId
function info(group){
 const sections=[],parts=[]
 let stored=0,expanded=0
 group.traverse(g=>{
   const q=g.userData
   if(q.fittingId)sections.push(q.fittingId)
   if(q.detailId)parts.push(q.detailId)
   if(!g.isMesh)return
   const m=g.geometry
   const n=(m.index?.count||m.attributes.position.count)/3
   stored+=n;expanded+=n*(g.isInstancedMesh?g.count:1)
 })
 return {stored,expanded,sections:sections.sort(),parts:parts.sort()}
}
function testFlags(world,mats,heritage,root){
 const universe=root.children.map(idOf)
 const off=Object.fromEntries(universe.map(k=>[k,false]))
 const summary={layers:universe.length,fittings:0,switches:[],scope:'Single isolated layer vs the corresponding live branch. Disabled sub-part: remaining IDs and face counts, original layer contacts. For component visibility only; no GPU, camera or visual claim.'}
 const expected=Array.from(root.userData.heritageProxies,q=>[q.id,q.x,q.z,q.r])
 const initial=info(root)
 const baseline=root.children.map(g=>{
  const key=g.userData.detailId
  return {key,ref:info(g),children:g.children,fit:Object.fromEntries(groups(g).map(x=>[idOf(x),info(x)]))}
 })
 root.userData.disposeHeritage()
 const test=(opts)=>{const g=heritage(world,mats,{...opts,plates:false,finish:false})
   try{
    const desc=info(g)
    const obstacles=g.userData.heritageProxies.map(q=>[q.id,q.x,q.z,q.r])
    return {desc,obstacles}
   } finally{g.userData.disposeHeritage()}
 }
 const clean=test(off)
 assert.deepEqual(clean,{desc:{stored:0,expanded:0,sections:[],parts:[]},obstacles:[]})
 for(const {key,ref,fit} of baseline){
  const opts={...off,[key]:true}
  const active=test(opts),muted=test({...opts,[key]:false})
  assert.deepEqual(active.desc,ref);assert.deepEqual(muted,clean)
  assert.deepEqual(active.obstacles,expected.filter(x=>x[0]===key))
  summary.switches.push({layer:key,stored:ref.stored,expanded:ref.expanded,circles:active.obstacles.length,parts:ref.sections})
  for(const part of ref.sections){
   const m=test({...opts,fittings:{[part]:false}})
   const own=fit[part]
   assert.deepEqual(m.obstacles,active.obstacles,'Contacts changed when muting '+part)
   assert.deepEqual(m.desc.sections,ref.sections.filter(t=>!own.sections.includes(t)),part)
   assert.deepEqual(m.desc.parts,[key],part)
   assert.equal(m.desc.stored,ref.stored-own.stored,'Unexpected allocated face count: '+part)
   assert.equal(m.desc.expanded,ref.expanded-own.expanded,'Unexpected instance count: '+part)
   summary.fittings++
  }
 }
 const restored=test({})
 assert.deepEqual(restored.desc,initial);assert.deepEqual(restored.obstacles,expected)
 assert.equal(summary.fittings,initial.sections.length)
 summary.restored={stored:initial.stored,expanded:initial.expanded,contacts:expected.length}
 return summary
}
function groups(g){
 const out=[];g.traverse(o=>{if(o.userData.fittingId)out.push(o)})
 return out
}
// Fixed palette for drafting ink. Never sample framebuffers or external images.
// Five material groups, seventeen value steps, three edge coverages, plus clear.
const shades=[
 [[17,38,36],[186,211,197]],  // roof / cool timber
 [[51,32,24],[224,172,116]],  // warm timber
 [[38,51,49],[219,221,204]],  // stone
 [[62,35,13],[246,207,121]],  // metal / lantern
 [[21,41,49],[191,212,221]]   // trim
]
const palette=Buffer.alloc(256*3),alpha=Buffer.alloc(256)
for(let i=1;i<256;i++){
 const lane=floor((i-1)/3),tone=(lane%17)/16
 const [a,b]=shades[floor(lane/17)]
 for(let c=0;c<3;c++)palette[3*i+c]=round(a[c]+tone*(b[c]-a[c]))
 alpha[i]=[83,177,255][(i-1)%3]
}
function chunk(key,bytes){
 const n=bytes.length;const block=Buffer.allocUnsafe(n+12)
 block.writeUInt32BE(n,0);block.write(key,4,4,'ascii');bytes.copy(block,8)
 block.writeUInt32BE(zlib.crc32(block.subarray(4,n+8)),n+8)
 return block
}
function png(w,h,scan){
 const head=Buffer.alloc(13)
 head.writeUInt32BE(w);head.writeUInt32BE(h,4);head[8]=8;head[9]=3
 const packed=zlib.deflateSync(scan,{level:8})
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('PLTE',palette),chunk('tRNS',alpha),chunk('IDAT',packed),chunk('IEND',Buffer.alloc(0))])
}
function getMesh(T,group){
 const v=new T.Vector3(),m=new T.Matrix4()
 const batches=[]
 let size=0,faces=0
 group.traverse(o=>{
   if(!o.isMesh)return
   const g=o.geometry,n=o.isInstancedMesh?o.count:1
   const count=g.attributes.position.count
   const f=(g.index?.count||count)/3
   batches.push({o,n,start:size,base:faces,f,count})
   size+=count*n;faces+=f*n
 })
 const xyz=new Float64Array(size*3),indices=new Uint32Array(3*faces),tone=new Uint8Array(faces)
 const a=[Infinity,Infinity,Infinity],b=[-Infinity,-Infinity,-Infinity]
 for(const {o,n,start,base,f,count} of batches){
  const {position:p,color:c}=o.geometry.attributes,index=o.geometry.index?.array
  const k=o.userData.key||''
  const lane=({beam:1,heritageCedar:1,stone:2,marble:2,heritageSlab:2,wall:2,lantern:3,heritageTrim:4})[k]??-1
  for(let j=0;j<n;j++){
   if(o.isInstancedMesh){o.getMatrixAt(j,m);m.premultiply(o.matrixWorld)}
   else m.copy(o.matrixWorld)
   const offset=start+j*count
   for(let i=0;i<count;i++){
    v.fromBufferAttribute(p,i).applyMatrix4(m)
    const z=(i+offset)*3
    xyz[z]=v.x;xyz[z+1]=v.y;xyz[z+2]=v.z
    a[0]=min(a[0],v.x);a[1]=min(a[1],v.y);a[2]=min(a[2],v.z)
    b[0]=max(b[0],v.x);b[1]=max(b[1],v.y);b[2]=max(b[2],v.z)
   }
   for(let i=0;i<f;i++){
    const origin=3*i,t=base+j*f+i,r=t*3
    const a=index?index[origin]:origin,b=index?index[origin+1]:origin+1,d=index?index[origin+2]:origin+2
    indices[r]=a+offset;indices[r+1]=b+offset;indices[r+2]=d+offset
    const red=c?c.getX(a):.25,green=c?c.getY(a):.29,blue=c?c.getZ(a):.23
    const value=sqrt(.25*red+.63*green+.12*blue)
    const g=red>green*1.57&&green>blue*1.45&&green>.26?3:lane>=0?lane:
        red>green*1.18?1:blue>red*1.45?4:value>.64?2:0
    tone[t]=32*g+clamp(round(31*value),0,31)
   }
  }
 }
 return {xyz,indices,tone,a,b,size,faces}
}
// Orthographic forward Z buffer, signed front/back variants. Both sides of
// trimmed surfaces are drawn deliberately: this is an assembly, not the shader.
function draft(data,yaw,elev,long,short,ss=2){
 const {xyz,indices,tone,size,faces}=data
 const u=new Float32Array(size),v=new Float32Array(size),d=new Float32Array(size)
 const ca=cos(yaw),sa=sin(yaw),ce=cos(elev),se=sin(elev)
 let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity
 const ax=(data.a[0]+data.b[0])*.5,ay=(data.a[1]+data.b[1])*.5,az=(data.a[2]+data.b[2])*.5
 for(let i=0;i<size;i++){
  const x=xyz[3*i]-ax,y=xyz[3*i+1]-ay,z=xyz[3*i+2]-az
  const h=x*ca-z*sa,j=x*sa+z*ca,k=j*se-y*ce
  x0=min(h,x0);x1=max(h,x1);y0=min(k,y0);y1=max(k,y1)
  u[i]=h;v[i]=k;d[i]=j*ce+y*se
 }
 const sx=max(x1-x0,1e-5),sy=max(y1-y0,1e-5)
 const fit=min(long/sx,short/sy)
 const width=max(2,ceil(sx*fit)),height=max(2,ceil(sy*fit)),W=width*ss,H=height*ss
 const scale=min(W/sx,H/sy)
 for(let i=0;i<size;i++){
  u[i]=(u[i]-x0)*scale+(W-sx*scale)/2
  v[i]=(v[i]-y0)*scale+(H-sy*scale)/2
  d[i]*=scale
 }
 const zbuf=new Float32Array(W*H).fill(-Infinity)
 const albedo=new Uint8Array(W*H)
 let drawn=0
 for(let t=0;t<faces;t++){
   const A=indices[3*t],B=indices[3*t+1],C=indices[3*t+2]
   const ax=u[A],ay=v[A],az=d[A],bx=u[B],by=v[B],bz=d[B],cx=u[C],cy=v[C],cz=d[C]
   const xLo=max(0,ceil(min(ax,bx,cx)-.5)),xHi=min(W-1,floor(max(ax,bx,cx)-.5))
   const yLo=max(0,ceil(min(ay,by,cy)-.5)),yHi=min(H-1,floor(max(ay,by,cy)-.5))
   if(xHi<xLo||yHi<yLo)continue
   const x2=bx-ax,y2=by-ay,z2=bz-az,x3=cx-ax,y3=cy-ay,z3=cz-az
   const den=x2*y3-y2*x3
   if(abs(den)<1e-7)continue
   const bu=y3/den,bv=-x3/den,cu=-y2/den,cv=x2/den
   // Surface normal points towards the reader; a top-left key plus a weak rim.
   const nx=-(z2*bu+z3*cu),ny=-(z2*bv+z3*cv),inv=1/sqrt(nx*nx+ny*ny+1)
   const kd=clamp((-.53*nx-.77*ny+.35)*inv,0,1)
   const pigment=tone[t];const value=(pigment%32)/31
   const bright=clamp(round(1.5+value*5.5+kd*8.5+(1-inv)*1.5),0,16)
   const ink=1+floor(pigment/32)*17+bright
   for(let y=yLo;y<=yHi;y++){
    const dy=y+.5-ay,bb=bv*dy,cc=cv*dy
    let j=y*W+xLo
    for(let x=xLo;x<=xHi;x++,j++){
     const dx=x+.5-ax,w=bu*dx+bb,l=cu*dx+cc
     if(w< -1e-6||l< -1e-6||w+l>1.000001)continue
     const z=az+z2*w+z3*l
     if(z>zbuf[j]){zbuf[j]=z;albedo[j]=ink;drawn++}
    }
   }
 }
 const scan=Buffer.alloc((width+1)*height)
 let opaque=0
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  let samples=0,dark=0,light=0,lane=0
  for(let i=0;i<ss;i++)for(let j=0;j<ss;j++){
   const rx=x*ss+j,ry=y*ss+i,s=ry*W+rx,ink=albedo[s]
   if(!ink)continue
   samples++
   const z=zbuf[s],ol=rx>0?zbuf[s-1]:-Infinity,or=rx+1<W?zbuf[s+1]:-Infinity
   const ot=ry>0?zbuf[s-W]:-Infinity,ob=ry+1<H?zbuf[s+W]:-Infinity
   const slope=abs(ol+or-2*z)+abs(ot+ob-2*z)
   const edge=!Number.isFinite(slope)?6:min(4.5,slope*.30)
   dark+=edge;light+=(ink-1)%17
   lane=floor((ink-1)/17)
  }
  if(samples===0)continue
  opaque++
  const t=clamp(round((light-dark)/samples),0,16)
  const coverage=clamp(round(3*samples/(ss*ss)),1,3)
  scan[(width+1)*y+x+1]=(lane*17+t)*3+coverage
 }
 assert.ok(drawn>0&&opaque>0,'No geometry in drafting view')
 return {width,height,opaque,png:png(width,height,scan).toString('base64')}
}
// Many furniture sets cover hundreds of metres. A legible detail is a real
// cluster of whole triangles, never enlarged furniture inside the overview.
// Join neighbours in a horizontal grid to group pieces of each lamp/arch.
// No source vertices are added or deformed; a side view can be sparse when the
// corresponding manually authored host is intentionally left out.
function cluster(data,cell){
 const {xyz,indices,tone,size,faces}=data
 const label=new Int32Array(size)
 const parent=[],cells=new Map()
 function find(i){let p=i;while(parent[p]!==p)p=parent[p];while(i!==p){let j=parent[i];parent[i]=p;i=j}return p}
 function join(i,j){const a=find(i),b=find(j);if(a!==b)parent[b]=a}
 for(let i=0;i<size;i++){
  const x=floor(xyz[3*i]/cell),z=floor(xyz[3*i+2]/cell),k=x*1048576+z
  let v=cells.get(k)
  if(v===undefined){
   v=parent.length;cells.set(k,v);parent.push(v)
   for(let r=-1;r<=1;r++)for(let t=-1;t<=1;t++){
    const n=cells.get(k+r*1048576+t);if(n!==undefined&&n!==v)join(v,n)
   }
  }
  label[i]=v
 }
 for(let f=0;f<faces;f++){
  const i=3*f,a=label[indices[i]]
  join(a,label[indices[i+1]]);join(a,label[indices[i+2]])
 }
 const groups=new Map()
 for(let f=0;f<faces;f++){
  const id=find(label[indices[f*3]])
  let row=groups.get(id)
  if(!row){row=[];groups.set(id,row)}
  row.push(f)
 }
 if(groups.size<2)return null
 const sel=[...groups.values()].sort((a,b)=>b.length-a.length)[0]
 const map=new Int32Array(size).fill(-1)
 const tri=new Uint32Array(sel.length*3),pig=new Uint8Array(sel.length)
 const a=[Infinity,Infinity,Infinity],b=[-Infinity,-Infinity,-Infinity]
 let count=0
 for(let i=0;i<sel.length;i++){
  const j=sel[i]
  pig[i]=tone[j]
  for(let n=0;n<3;n++){
   const k=indices[3*j+n]
   if(map[k]<0)map[k]=count++
   tri[3*i+n]=map[k]
  }
 }
 const raw=new Float64Array(count*3)
 for(let i=0;i<size;i++){
  const j=map[i]
  if(j<0)continue
  for(let c=0;c<3;c++){
   const v=xyz[3*i+c];raw[3*j+c]=v
   a[c]=min(a[c],v);b[c]=max(b[c],v)
  }
 }
 return {a,b,xyz:raw,indices:tri,tone:pig,faces:sel.length,size:count}
}
function side(data,id,a,el,front,back){
 const isFurn=id.includes('/fixtures:'),base=min(front.opaque,back.opaque)
 const separate=(data.b[0]-data.a[0]>60||data.b[2]-data.a[2]>60)
 if(base>7700&&!separate&&!isFurn)return null
 const local=cluster(data,isFurn ? .74 : 1.45)
 if(!local||local.faces<=20)return null
 const u=draft(local,a,el,544,334),v=draft(local,a+PI,el,544,334)
 if(min(u.opaque,v.opaque)<=base*1.25)return null
 return {min:local.a.map(x=>round(x*1000)/1000),max:local.b.map(x=>round(x*1000)/1000),
    faces:local.faces,front:u,back:v}
}
async function main(){
 const T=await import('three')
 const {decode}=await import(local('src/world.js'))
 const {prepareFocus}=await import(local('src/focus.js'))
 const {heritage}=await import(local('field/dot03-heritage/index.js'))
 const world=decode(fs.readFileSync(local('public/lake.bin')))
 prepareFocus(world)
 const mat=new T.MeshBasicMaterial(),mats=new Proxy({}, {get:()=>mat})
 const root=heritage(world,mats,{plates:false,finish:false})
 root.updateMatrixWorld(true)
 try{
  if(process.argv.includes('--check')){
   const result=testFlags(world,mats,heritage,root)
   console.log(JSON.stringify(result,null,2))
   return
  }
  const target=process.argv[2]
  const plates={}
  for(const full of root.children){
   const key=idOf(full)
   if(target&&target!==key)continue
   for(const g of [full,...groups(full)]){
    const id=full===g?key:key+'/'+idOf(g)
    const data=getMesh(T,g)
    assert.equal(data.faces,info(g).expanded)
    const a=36*PI/180,el=31*PI/180
    const front=draft(data,a,el,544,334)
    const back=draft(data,a+PI,el,544,334)
    const plan=draft(data,0,PI/2,480,310)
    const near=side(data,id,a,el,front,back)
    plates[id]={faces:data.faces,front,back,plan,...(near?{near}:{})}
   }
  }
  if(target)assert.ok(plates[target],'Expected one location ID')
  else assert.equal(Object.keys(plates).length,96)
  console.log(JSON.stringify(plates))
 }finally{root.userData.disposeHeritage();mat.dispose()}
}
main().catch(e=>{console.error(e);process.exitCode=1})

