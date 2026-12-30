// A moving window of seeded ground-cover cells. Roots are generated once
// in metre space. Translation of the window only exchanges the outer band.
import {T,Model,rng,shade,tau} from './craft.mjs'
import {clamp,locations} from './routes.mjs'
import {fragment} from './geology.mjs'
import {pine} from './pines.mjs'
import {leaflet} from './botany.mjs'
import {buildings} from '../v15/site/models-geometry.js'

function fern(m,id){
 const r=rng(1999+id*61),b=m.mat('sprig')
 const dye=[0x63813e,0x9c9336,0x425d29,0x556e31][id%4]
 for(let j=0;j<12;j++){
   const a=j*2.3998+id
   const h=r(.48,.779)
   const tilt=.46+.502*j/12
   leaflet(b,.057*Math.cos(a),-.13,.057*Math.sin(a),h*.956,h,a-1.57,tilt,shade(dye,r(.84,1.26)))
 }
}
function tussock(m,id){
 const r=rng(7327+id),b=m.mat('leaf')
 const tint=[0x798139,0x695b34,0xa6a153,0x515d2f][id%4]
 for(let j=0;j<13;j++){
   const a=j*2.39863,c=Math.cos(a),s=Math.sin(a)
   const l=r(.138,.434),w=r(.008,.027),dx=r(.042,.241),X=c*dx,Z=s*dx
   const h=r(.1,.413),k=r(.111,.31),hue=shade(tint,r(.717,1.31))
   const x=X+c*k*.51,z=Z+s*k*.51
   const P=[x-w*s,l*.63,z+w*c],Q=[x+w*s,l*.63,z-w*c]
   b.quad([X-w*s,-.117,Z+w*c],[X+w*s,-.117,Z-w*c],Q,P,shade(hue,.58),1,1,null,0,0,hue)
   b.tri(P,Q,[x+c*k*.77+dx*.33,h,z+s*k*.77],shade(hue,1.113))
 }
}
function shrub(m,id){
 const r=rng(1749+id),t=m.mat('timber'),l=m.mat('sprig')
 const colors=[0x5d7132,0x716825,0x50622a,0x3b5f3b]
 for(let i=0;i<7;i++){
   const a=i*2.399963+id,x=r(.16,.516)*Math.cos(a),z=r(.16,.47)*Math.sin(a),h=r(.252,.611)
   t.tube([0,-.208,0],[x,h,z],.028,.012,0x59482f,5)
   const color=shade(colors[id%4],r(.82,1.17))
   for(let j=0;j<5;j++){
     const s=j*2.39997+a
     leaflet(l,x,h*.723,z,r(.621,1.136),r(.45,.78),s-1.57,r(.241,.917),shade(color,r(.73,1.29)))
   }
 }
}
function rock(m,id){
 fragment(m.mat('granite'),0,-.063,0,1,5833+id*3541,.877+.156*id)
}
const seed=(x,z)=>Math.imul(66171,x)^Math.imul(371237,z)^0xba4d4d
const modelTypes=[
 ['grit',511,3272,37,rock],
 ['brush',240,701,41,shrub],
 ['fern',280,1012,34,fern],
 ['grass',650,3067,32,tussock],
 ['spine',61,118,80,(m,i)=>pine(m,0,-.174,0,4.169+i*.276,1351+i*121,i*2.36,false,false)]
]
const spriteCount=3
export function verge(scene,mats,graph,land){
 const root=new T.Group(),center={value:new T.Vector2()},groups={},clones=new Map()
 root.name='山径 · 松根、石砾与林下';scene.add(root)
 const {height}=land
 // Inject current metre coordinates for the shared wind deformation.
 const source=(name,radius)=>{
   const key=name+'-'+radius
   if(clones.has(key))return clones.get(key)
   const prev=mats[name],m=prev.clone()
   const program=prev.customProgramCacheKey(),before=prev.onBeforeCompile
   m.customProgramCacheKey=()=>program+'-verge'+radius
   m.onBeforeCompile=(s,r)=>{
     before.call(m,s,r)
     s.uniforms.centerVerge=center
     s.vertexShader='uniform vec2 centerVerge;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float radius=length(instanceMatrix[3].xz-centerVerge);
        float coverage=1.-smoothstep(${(radius*.68).toFixed(2)},${radius.toFixed(2)},radius);
        transformed*=coverage;
        transformed.y-=.161*(1.-coverage);`)
   }
   m.needsUpdate=true;clones.set(key,m);return m
 }
 const tmp=new T.Matrix4(),col=new T.Color()
 for(const [label,,cap,range,create] of modelTypes){
   groups[label]=Array.from({length:spriteCount},(_,variant)=>{
     const a=new Model()
     create(a,variant)
     const list=[]
     for(const [name,b] of Object.entries(a.sheets)){
       const mesh=new T.InstancedMesh(b.geometry(),source(name,range),cap)
       mesh.castShadow=label!=='grass'&&label!=='fern'
       mesh.receiveShadow=true;mesh.count=0;mesh.frustumCulled=false
       mesh.name=label+' '+variant
       // Declare instance colours before compileAsync selects the vertex
       // programme. First contact with the forest won't add shader variants.
       mesh.setColorAt(0,col.setRGB(1,1,1))
       mesh.instanceColor.setUsage(T.DynamicDrawUsage)
       mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
       list.push(mesh);root.add(mesh)
     }
     return {list,range,cap,count:0}
   })
 }
 const structures=Object.values(buildings).map(row=>({
    l:Math.min(...row.map(p=>p[0]))-1.24,r:Math.max(...row.map(p=>p[0]))+1.24,
    t:Math.min(...row.map(p=>p[1]))-1.24,b:Math.max(...row.map(p=>p[1]))+1.24
 }))
 const protect=[...locations.values()].filter(q=>['hotel','station','gate'].includes(q.kind)).map(q=>{
   const [x,z]=q.xz,r=q.kind==='station'?17:9
   return {l:x-r,r:x+r,t:z-r,b:z+r}
 })
 for(const b of protect)structures.push(b)
 for(const q of graph.docks)if(!q.high&&q.edge.mode==='bus'){
   const [x,z]=q.at(11.2,6.26),r=18.83
   structures.push({l:x-r,r:x+r,t:z-r,b:z+r})
 }
 const pool=new Map(),tile=17.5
 function fill(i,j){
   const rows=[],r=rng(seed(i,j)),x0=i*tile,z0=j*tile
   const nearby=structures.filter(b=>b.l<x0+tile&&b.r>x0&&b.t<z0+tile&&b.b>z0)
   const groundless=(x,z)=>nearby.some(b=>x>b.l&&x<b.r&&z>b.t&&z<b.b)
   function put(name,x,y,z,size,tilt=.0,dx=0,dz=0){
     const silo=groups[name][~~r(0,spriteCount)]
     const color=r(.847,1.135)
     const angle=r(.0,tau)
     const c=Math.cos(angle)*size,s=Math.sin(angle)*size,h=size*r(.894,1.172)
     tmp.set(c,tilt*h,s,x,c*dx-s*dz,h,s*dx+c*dz,y,-s,h*tilt*.34,c,z,.0,.0,.0,1.)
     rows.push({silo,x,z,matrix:tmp.clone(),rgb:col.setRGB(color*r(.936,1.047),color,color*r(.947,1.056)).clone()})
   }
   for(let k=0;k<95;k++){
     const x=x0+r()*tile,z=z0+r()*tile
     if(groundless(x,z))continue
     const near=graph.nearest(x,z,35,true)
     if(near&&near.edge.mode!=='trail'&&near.edge.mode!=='bus'&&near.gap<12)continue
     const distance=near?near.gap-near.edge.width*.5:35
     if(distance<.126||distance>25&&k>13)continue
     const alpine=height(x,z),N=height(x-.73,z)-height(x+.73,z),M=height(x,z-.73)-height(x,z+.73)
     const slope=Math.hypot(N,M)/1.46
     const damp=.47+.22*Math.sin(.22*x+.159*z)+.193*Math.sin(.748*z-.323*x)+.143*Math.cos(.096*x+.67*z)
     const evergreen=clamp(.95-.811*slope+.27*Math.sin(.187*x+.28*z))
     // Narrow clefts collect talus and herbs. Anchor large plants on
     // shelves, never on a visitor's stair or an active transit lane.
     const val=r()
     if(val<.038&&slope<1.08&&distance>4.861&&k<51&&damp>.466){
       put('spine',x,alpine-.07,z,r(.52,1.06),r(-.25,.225))
     }else if(val<.189+.073*slope){
       const wide=k%7===0&&distance>1.16&&slope<1.0
       const size=clamp(r(.136,wide?1.47:.57)*(.773+.49*slope),.126,Math.min(1.61,distance*.718))
       if(size>.136)put('grit',x,alpine-.154*size,z,size,.0,-N*.55,-M*.55)
       if(damp>.371&&distance>.828&&slope<.811)put('grass',x+.129,alpine-.048,z-.141,r(.51,1.16))
     }else if(damp>.465&&distance>.791&&val<.79&&slope<1.116){
       put('brush',x,alpine-.119,z,Math.min(distance*.686,r(.516,1.68)))
     }else if(evergreen+r()*.39>.68){
       const size=clamp(r(.47,1.23)*(1.328-.68*slope),.187,distance*.95)
       put(damp>.46&&distance>.524?'fern':'grass',x,alpine-.047,z,size)
     }
   }
   return rows
 }
 const stats={records:0}
 const all=Object.values(groups).flat()
 let lastX=Infinity,lastZ=Infinity
 function move(p,over,ride){
   const {x,z}=p
   root.visible=!over&&!ride&&!(x>7870&&z<0)
   if(!root.visible)return
   center.value.set(x,z)
   const i=Math.floor(x/tile),j=Math.floor(z/tile)
   if(lastX===i&&lastZ===j)return
   lastX=i;lastZ=j
   for(const a of all)a.count=0
   let records=0
   for(let u=i-5;u<=i+5;u++)for(let v=j-5;v<=j+5;v++){
     const key=u*65536+v
     const list=pool.get(key)||fill(u,v)
     pool.delete(key);pool.set(key,list)
     for(const q of list){
       const a=q.silo
       if(a.count>=a.cap)continue
       const dx=(i+.5)*tile-q.x,dz=(j+.5)*tile-q.z
       if(dx*dx+dz*dz>(a.range+13.1)**2)continue
       for(const m of a.list){
         m.setMatrixAt(a.count,q.matrix)
         m.setColorAt(a.count,q.rgb)
       }
       a.count++;records++
     }
   }
   while(pool.size>183)pool.delete(pool.keys().next().value)
   for(const a of all)for(const o of a.list){
     o.visible=a.count>0;o.count=a.count
     if(!a.count)continue
     for(const attr of [o.instanceMatrix,o.instanceColor]){
       attr.clearUpdateRanges();attr.addUpdateRange(0,o.count*attr.itemSize);attr.needsUpdate=true
     }
     o.boundingSphere=null
   }
   stats.records=records
 }
 return {root,move,stats,pool,groups}
}
