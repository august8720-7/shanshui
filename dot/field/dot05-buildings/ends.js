// Vitreous tile ends belonging to the existing pavilion eaves, derived
// from unpaired indexed edges with the first course at v=0. This is an
// independent low-LOD adornment: never applies to imported GLBs or roofs
// with different UV conventions, and never moves the outline or pivot.
import {Model} from '../../src/mesh.js'
import {shade,rng} from '../../src/math.js'

// All of these are original procedural hip roofs built with architecture.roof()
// and have the border v=0. They are not slots for a handbook's asset copy.
export const capEnds=new Set(['湖心亭','集贤亭','风雨亭','圣塘闸亭','慕才亭','观乐楼','南屏晚钟','四望亭',
 '藏山阁','三台阁','我心相印亭','开网亭','南舒亭','月波亭','御碑亭','曲院风荷水榭','花港观鱼亭','洪春桥 · 双峰插云'])
const key=q=>q.map(a=>Math.round(a*8192)).join(',')
const at=(array,i)=>[array.getX(i),array.getY(i),array.getZ(i)]
const UV=(array,i)=>[array.getX(i),array.getY(i)]
const len=([a,,c])=>Math.hypot(a,c)
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k)
const dir=(a,b)=>b.map((v,i)=>v-a[i])
const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)

export function outerCourses(mesh){
 const g=mesh.geometry,a=g.getAttribute('position'),v=g.getAttribute('uv'),index=g.index
 if(!a||!v||!index||index.count>100000)return []
 const edges=new Map()
 for(let i=0;i<index.count;i+=3){
  const points=[0,1,2].map(j=>at(a,index.getX(i+j)))
  const uv=[0,1,2].map(j=>UV(v,index.getX(i+j)))
  for(let j=0;j<3;j++){
   const next=(j+1)%3,last=(j+2)%3
   const A=points[j],B=points[next],C=points[last],U=uv[j],V=uv[next],W=uv[last]
   // An inner (shared) edge cannot reach v=0 on only one of two matching
   // surfaces with this schema. Store every boundary seen either way.
   const ks=[key(A),key(B)].sort().join('/')
   const prev=edges.get(ks)
   if(prev){prev.count++;continue}
   edges.set(ks,{A,B,C,U,V,W,count:1})
  }
 }
 return [...edges.values()].filter(({U,V,W,A,B,C,count})=>count===1&&Math.max(Math.abs(U[1]),Math.abs(V[1]))<.000018&&W[1]>.011
   &&len(dir(A,B))>.22&&len(dir(A,C))>.24)
}
export function tiledEnds(w,group,mesh,design,mats){
 if(!capEnds.has(group.name)||mesh.userData.key!=='tile'||!mesh.geometry)return null
 if(!group.position||group.rotation.x!==0||group.rotation.y!==0||group.rotation.z!==0||
  group.scale.x!==1||group.scale.y!==1||group.scale.z!==1||mesh.position.lengthSq()>1e-12)return null
 const model=new Model(),shell=model.solid,seed=rng(12491+design[4]*31),edges=outerCourses(mesh)
 const [gx,gy,gz]=group.position.toArray()
 let count=0,maxOut=0,edgeCount=0,minHeight=Infinity
 for(const {A,B,C,U,V} of edges){
  const span=dir(A,B),l=len(span)
  if(Math.abs(span[1]/l)>.63)continue
  const a=span.map(q=>q/l),ac=dir(A,C)
  const off=ac[0]*a[0]+ac[2]*a[2]
  const inward=add(ac,a,-off),depth=len(inward)
  if(depth<.24||Math.abs(inward[1]/depth)>1.45)continue
  const b=inward.map(q=>q/depth)
  const [low,hi]=[U[0],V[0]].map(x=>x*design[2]).sort((x,y)=>x-y)
  const cells=Math.ceil(hi-low)
  if(cells>27||cells===0)continue
  let good=0
  for(let k=Math.ceil(low-.5)+.5;k<hi-.008;k++){
   const t=(k/design[2]-U[0])/(V[0]-U[0])
   const step=l/(hi-low),radius=Math.min(.102,.329*step)*seed(.93,1.07)
   if(!(t>radius/l*.76&&t<1.-radius/l*.76))continue
   const overhang=.051+seed(.002,.027),embed=Math.min(.178,depth*.52)
   const base=lerp(A,B,t)
   const end=add(base,b,-overhang)
   const yWorld=gy+end[1],xWorld=gx+end[0],zWorld=gz+end[2]
   // Screen any model whose roof should be a tunnel obstruction. Bounds
   // only describe it in this input scene; rendering does not alter physics.
   const vertical=yWorld-Math.max(.012,w.ground(xWorld,zWorld))
   if(vertical<2.17)continue
   const tint=shade(design[5]>.33?0x88785d:0x565e64,seed(.84,1.14))
   const fill=shade(tint,.84),edge=shade(tint,1.28)
   const drop=radius*.17,rise=radius*.71
   const curve=(theta,d,shift=0,r=radius)=>{
    const p=add(add(base,b,d),a,r*Math.cos(theta))
    p[1]+=r/radius*rise*Math.sin(theta)+shift+drop
    return p
   }
   const N=7
   for(let j=0;j<N;j++){
    const u=Math.PI*j/N,v=Math.PI*(j+1)/N
    shell.quad(curve(u,-overhang),curve(v,-overhang),curve(v,embed),curve(u,embed),
     shade(tint,j===2||j===3?1.17:.94+j*.012),.218,.285)
    const P=curve(u,-overhang-.007,-.012,radius*.92),Q=curve(v,-overhang-.007,-.012,radius*.92)
    shell.quad(curve(u,-overhang),curve(v,-overhang),Q,P,edge)
    shell.tri(P,Q,curve(Math.PI/2,-overhang-.007,-rise-.024),fill)
   }
   // Dark glazed terminal, very close to the original eave (5–8 cm);
   // the back shares the slope not another sheet above a whole roof.
   const R=base.map((p,i)=>i===1?p-drop:p)
   shell.tri(add(R,a,-radius),add(R,a,radius),curve(Math.PI/2,-overhang-.007,-rise-.024),fill)
   good++;count++;maxOut=Math.max(maxOut,overhang+.007);minHeight=Math.min(minHeight,vertical)
  }
  if(good)edgeCount++
 }
 if(!count)return null
 const root=model.build(mats,'筒瓦端 · '+group.name,false)
 root.userData.finish05Overlay=true
 root.traverse(o=>{
  if(!o.isMesh)return
  o.userData.finish05Overlay=true
  o.userData.range=99
 })
 return {object:root,count,edgeCount,maxOut,minHeight}
}

