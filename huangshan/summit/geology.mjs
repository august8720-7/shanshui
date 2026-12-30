import {T,Model,finish,vec,tau,shade,rng} from './craft.mjs'
import {mix,clamp,smooth,gap} from './routes.mjs'
import {pine} from './pines.mjs'
import {tufts} from './botany.mjs'
import {finishMaps} from '../v15/site/alpine-finish.js'

// Reuse the three optical scales of the surveyed terrain. The same mineral
// grain bridges the isolated blocks, the escarpment and loose stream stones.
export function rockFinish(materials,land){
 const sources=finishMaps(T),ground=land.ground.material.uniforms
 const {onBeforeCompile:decode}=materials.plain
 const mineral=materials.granite=materials.plain.clone()
 mineral.roughness=.967
 mineral.customProgramCacheKey=()=> 'granitic-faces'
 mineral.onBeforeCompile=(s,r)=>{
   decode.call(mineral,s,r)
   Object.assign(s.uniforms,{detailRock:sources.hsQuartz,detailMoss:sources.hsLichen,bodyRock:ground.uRock,iceStone:ground.hsRime||{value:0}})
   s.vertexShader='varying vec3 slabPosition,slabNormal;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 pBlock=vec4(transformed,1.);
      vec3 nBlock=normal;
      #ifdef USE_INSTANCING
        pBlock=instanceMatrix*pBlock;
        nBlock=mat3(instanceMatrix)*nBlock;
      #endif
      slabPosition=(modelMatrix*pBlock).xyz;
      slabNormal=normalize(mat3(modelMatrix)*nBlock);`)
   s.fragmentShader='uniform sampler2D detailRock,detailMoss,bodyRock;uniform float iceStone;varying vec3 slabPosition,slabNormal;\n'+s.fragmentShader
     .replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 wp=slabPosition,wn=normalize(slabNormal);
      vec3 weight=pow(abs(wn),vec3(3.71));
      weight/=max(.01,dot(weight,vec3(1.)));
      vec2 high=wp.zy+wp.x*vec2(.192,.237);
      vec2 low=wp.xy+wp.z*vec2(.31,-.057);
      vec2 ledge=wp.xz+wp.y*vec2(.231,-.174);
      vec3 grit=texture2D(detailRock,high*.436).rgb*weight.x+
        texture2D(detailRock,ledge*.464).rgb*weight.y+
        texture2D(detailRock,low*.453).rgb*weight.z;
      vec4 frost=texture2D(bodyRock,high*vec2(.114,.031)).rgba*weight.x+
        texture2D(bodyRock,ledge*.094).rgba*weight.y+
        texture2D(bodyRock,low*vec2(.153,.028)).rgba*weight.z;
      vec2 seam=vec2(.178*wp.x+.251*wp.z-.052*wp.y,.164*wp.y+.163*wp.z-.081*wp.x);
      vec4 wash=texture2D(bodyRock,seam*vec2(.71,.253)+frost.ga*.072);
      float pit=dot(grit,vec3(.271,.558,.171));
      float water=frost.a*.48+.29*wash.g+.23*wash.r;
      float line=abs(wash.r*.79+.21*frost.b-.495);
      float fissure=(1.-smoothstep(.005,.009+fwidth(line),line))*(.41+.53*wash.a);
      float run=smoothstep(.47,.696,.54*wash.b+.46*water);
      float life=smoothstep(.44,.81,.65*water+.45*max(0.,wn.y)+.16*wash.g);
      vec2 fault=vec2(dot(wp.xz,vec2(.813,-.769))+.237*wp.y,dot(wp.xz,vec2(.312,.342))+wp.y);
      fault*=vec2(.204,.12);
      fault+=.15*vec2(frost.r,water)+.093*vec2(wash.g,wash.b);
      float joints=min(abs(fract(fault.x)-.5),abs(fract(fault.y)-.5));
      float slot=(1.-smoothstep(.002,.012+fwidth(joints),joints))*smoothstep(.22,.63,water);
      float grain=texture2D(bodyRock,wp.xy*.497+wp.z*vec2(.52,.201)).g;
      float value=clamp(.801+1.47*(pit-.55)+.83*(frost.r-.479)+.48*(grain-.47)-.158*fissure-.277*run-.417*slot,.105,1.51);
      vec3 moss=texture2D(detailMoss,(ledge+.57*low)*.448).rgb;
      float crust=life*smoothstep(.27,.642,.93*moss.g+.21*wash.r);
      vec3 skin=diffuseColor.rgb*vec3(1.058,1.057,1.008);
      float vein=abs(texture2D(bodyRock,wp.xy*vec2(.051,.033)+wp.z*.026+wash.rg*.061).r-.517);
      float wet=(1.-smoothstep(.006,.015+fwidth(vein),vein))*smoothstep(.24,.59,frost.g);
      skin*=1.055-.21*wet-.089*smoothstep(.55,.69,wash.g);
      skin=mix(skin,vec3(.085,.125,.053)+vec3(.19,.17,.061)*moss,.744*crust);
      skin=mix(skin,vec3(.783,.841,.883),iceStone*smoothstep(.24,.88,wn.y+.19*wash.g)*.7);
      diffuseColor.rgb=skin*value;`)
     .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      float pigment=.46*pit+.22*frost.g+.18*wash.b;
      vec3 ddU=dFdx(-vViewPosition),ddV=dFdy(-vViewPosition);
      vec3 U=cross(ddV,normal),V=cross(normal,ddU);
      float area=max(1e-7,abs(dot(ddU,U)));
      vec3 gradient=(dFdx(pigment)*U+dFdy(pigment)*V)/area;
      normal=normalize(normal-.091*gradient);`)
 }
 const stone=materials.stairs=materials.stone.clone()
 const original=materials.stone.onBeforeCompile
 stone.customProgramCacheKey=()=> 'tread-aggregate'
 stone.onBeforeCompile=(s,r)=>{
   original.call(stone,s,r)
   s.uniforms.aggregate=sources.hsQuartz
   s.fragmentShader='uniform sampler2D aggregate;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 grit=texture2D(aggregate,vMapUv*1.407).rgb;
      float dust=dot(grit,vec3(.278,.557,.165));
      diffuseColor.rgb*=clamp(.947+1.69*(dust-.511),.45,1.4);`)
 }
}

function stratum(batch,r,X,Z,floor,height,angle,a,b,tone,sheer){
 // Vary both radii and the grain axes. Adjacent ribs share the broad
 // direction of the parent outcrop, with a distinct split on each edge.
 const sides=sheer?15:10,arcs=[]
 const c=Math.cos(angle),s=Math.sin(angle)
 for(let i=0;i<sides;i++){
   const az=(i+r(-.24,.24))*tau/sides
   const k=r(.793,1.064)*(i%5===3?.713:1)
   arcs.push({u:Math.cos(az)*k,v:Math.sin(az)*k,rise:r(-.036,.036),light:r(.811,1.144)})
 }
 const leanA=r(-.462,.386),leanB=r(-.28,.318)
 const sharp=r(.741,.913),large=r(.881,1.06)
 const rings=sheer?[[-.03,1.03,.43],[.35,large,.568],[.534,1.017,.694],[.625,.999,.884],[sharp-.103,.826,.913],[sharp,large*.806,.999],[.961,.698,1.121],[.979,.311,1.147],[1,.062,1.18]]:
   [[-.056,.31,.508],[.29,.751,.746],[.532,.967,.888],[.708,.886,1.032],[.893,.614,1.138],[.976,.314,1.153],[1,.109,1.146]]
 const nodes=[]
 for(const [t,k] of rings){
   const row=[]
   for(const q of arcs){
     const u=(q.u*k+leanA*(t-.43)+r(-.067,.064))*a
     const v=(q.v*k+leanB*(t-.43)+r(-.065,.049))*b
     const y=floor+height*(t+q.rise*k*(sheer?.79:.63)+r(-.025,.025)*(1-t))
     row.push(vec(X+u*c-v*s,y,Z+v*c+u*s))
   }
   nodes.push(row)
 }
 const count=nodes.length,normal=vec(),u=vec(),v=vec()
 for(let j=0;j<count;j++){
   const row=nodes[j]
   for(let i=0;i<sides;i++){
     const next=(i+1)%sides,prev=(i+sides-1)%sides
     const a0=row[i]
     u.subVectors(row[next],row[prev])
     v.subVectors(nodes[Math.min(count-1,j+1)][i],nodes[Math.max(0,j-1)][i])
     normal.crossVectors(v,u).normalize()
     if(j===count-1)normal.lerp(vec(0,1,0),.681).normalize()
     const index=batch.vertex(a0.toArray(),normal.toArray(),shade(tone,rings[j][2]*arcs[i].light),i/sides,rings[j][0])
     if(j){
       const far=index+(next-i),near=index-sides
       batch.ind.push(near,index,far,near,far,far-sides)
     }
   }
 }
 const top=nodes.at(-1)
 for(let j=1;j<sides-1;j++)batch.tri(top[0].toArray(),top[j+1].toArray(),top[j].toArray(),shade(tone,1.164))
 return top[2]
}
const grey=[0x9e9c96,0x949393,0x9f9e9b,0xa9a598,0x939490,0x878479]
export function fragment(batch,x,y,z,size,s,scale=1){
 const r=rng(s)
 const a=size*r(.63,1.137),b=size*r(.676,1.03)
 return stratum(batch,r,x,z,y-size*.53,size*scale*r(.787,1.391),r(0,tau),a,b,grey[~~r(0,grey.length)],false)
}

export function flank(e,d,height,look=5.9){
 const p=e.at(d),a=e.at(d-look),b=e.at(d+look)
 const length=gap(a,b)||1
 const tx=(b.x-a.x)/length,tz=(b.z-a.z)/length
 const bias=(m)=>height(p.x-tz*m,p.z+tx*m)
 const grade=(bias(7.3)-bias(-7.3))*.039+(bias(14.7)-bias(-14.7))*.0146
 const side=grade>0?1:-1
 return {p,tx,tz,nx:-tz*side,nz:tx*side,grade,side}
}
// 【推断】The height field controls the broad fall line. The towers are
// close-range fissures on its uphill verge. No marker or route is displaced.
export function crags(scene,mats,graph,land){
 const root=new T.Group(),surfaces=[]
 root.name='花岗岩节理与石隙松';scene.add(root)
 const {height}=land
 const cells=new Map(),clear={allowRestricted:true},counts={plates:0,pines:0}
 const cluster=(e,d,r,exposure)=>{
   const {p,tx,tz,nx,nz,grade,side}=flank(e,d,height,9.5)
   if(Math.min(d,e.length-d)<31)return
   const amount=Math.abs(grade)
   if(amount<(exposure?.18:.52))return
   const broad=r(.74,1.241)*clamp(.66+amount*.842,.85,2.13)
   const rise=r(3.35,10.694)*broad*(exposure?1:.598)
   const size=r(2.3,4.563)*broad,reach=e.width*.51+size*1.368+r(.49,2.78)
   const X=p.x+nx*reach,Z=p.z+nz*reach
   const key=Math.floor(X/122)*65536+Math.floor(Z/122)
   let cell=cells.get(key)
   if(!cell){cell=new Model();cells.set(key,cell)}
   const angle=Math.atan2(tz,tx)+r(-.431,.447)
   const n=~~r(4,9),slab=cell.mat('granite')
   for(let i=0;i<n;i++){
     const offset=(i-n*.5)*size*r(.36,.686)
     const step=size*r(-.253,.77)
     const x=X+tx*offset+nx*step,z=Z+tz*offset+nz*step
     const a=size*r(.34,1.212),b=size*r(.671,1.02)
     if(graph.look(x,z,e.width*.5+.355+1.305*Math.max(a,b),clear))continue
     const base=height(x,z)
     const H=Math.max(base,p.y+rise*.36)+r(.173,.884)*rise
     const floor=Math.min(base-b*2.4,p.y-1.24*b-1.91)
     const crown=stratum(slab,r,x,z,floor,H-floor,angle,a,b,grey[~~r(0,grey.length)],true)
     counts.plates++
     if(i===1&&r()<.527&&crown.y>base+1.21){
       const h=r(2.4,5.22)
       const azimuth=angle-side*1.54+r(-.4,.4)
       pine(cell,crown.x,crown.y-.61,crown.z,h,~~r(1,399987),azimuth)
       counts.pines++
     }else if(r()<.535)tufts(cell,crown.x,crown.y-.113,crown.z,r(.34,1.03),~~r(1,478735))
   }
 }
 for(const [idx,e] of graph.opened.entries()){
   if(e.type==='cliff')escarpment(e,height,graph,cells)
   if(e.mode!=='trail'||e.length<36)continue
   const r=rng(4917+idx*91)
   const cliff=e.type==='cliff'
   for(let d=16;d<e.length-14;d+=(cliff?r(8.31,21.42):r(27,69))){
     if(!cliff&&e.at(d).y<880)continue
     cluster(e,d,r,cliff)
   }
 }
 for(const cell of cells.values()){
   if(!cell.sheets.granite.ind.length)continue
   const obj=finish(cell,mats,root,'山岩')
   const mesh=obj.getObjectByName('granite')
   surfaces.push(mesh)
 }
 return {root,surfaces,counts}
}

// A broken skirt below exposed ribs. Each profile leans into the higher
// side of the natural surface. End a run where another trail, a reversal
// of slope or a hairpin would fold the rock across a tread.
// Roll each exposed end back into the slope. The same metre-space grain
// continues round the edge. Keep a conservative clearance to any path.
function returnWall(q,dir,graph,height,lim){
 const {wall,rock,tx,tz,nx,nz,side,dye}=q
 let last=wall
 for(const along of [.217,.57,1]){
   const arc=wall.map((o,j)=>{
     const k=Math.sin(j/7*Math.PI)
     const ease=along*(1.581-.581*along)
     const f=dir*along*(.368+.56*k)
     const step=ease*(.156+.903*k)
     const x=o.x+tx*f+nx*step,z=o.z+tz*f+nz*step
     const y=mix(o.y,height(x,z)-.803,ease*ease)
     return {x,y,z,tint:o.tint}
   })
   if(arc.some(v=>graph.look(v.x,v.z,lim+.054,{allowRestricted:true})))break
   for(let j=1;j<arc.length;j++){
     const points=[arc[j-1],last[j-1],last[j],arc[j]]
     if(side*dir===-1)points.reverse()
     const [a,b,c,d]=points.map(p=>[p.x,p.y,p.z])
     const color=shade(dye,.929*arc[j].tint)
     rock.tri(a,b,c,color)
     rock.tri(c,d,a,color)
   }
   last=arc
 }
}

// Use a continuous normal field across the coarse survey profiles.
// Small displacements in the granite shader supply the sharp fissures.
function cliffStrip(rock,prev,row,tx,tz,side,dye,r){
 const mixDye=(a,b,t)=>[16,8,0].reduce((q,k)=>q+(Math.round(mix(a>>k&255,b>>k&255,t))<<k),0)
 const normal=vec(),along=vec(tx,clamp((row[2].y-prev.wall[2].y)*.164,-.27,.27),tz)
 const vertex=(data,j,stone,a,b)=>{
   const p=data[j],lo=data[Math.max(0,j-1)],hi=data[Math.min(data.length-1,j+1)]
   normal.set(hi.x-lo.x,hi.y-lo.y,hi.z-lo.z).cross(along).multiplyScalar(side).normalize()
   const k=shade(mixDye(0x98958b,stone,.38),(.944+.087*Math.sin(p.y*.713)+.037*Math.sin(p.z*1.713+p.x))*(.67+p.tint*.34))
   return rock.vertex([p.x,p.y,p.z],normal.toArray(),k,a,b)
 }
 let first,second
 for(let j=0;j<row.length;j++){
   const u=vertex(prev.wall,j,prev.dye,0,j),v=vertex(row,j,dye,1,j)
   if(j){
     if(side>0)rock.ind.push(second,first,u,u,v,second)
     else rock.ind.push(first,second,v,v,u,first)
     // Preserve the placement stream of the existing profiles.
     r();r()
   }
   first=u;second=v
 }
}

function escarpment(e,height,graph,cells){
 const r=rng(910437+Math.floor(e.length)),lim=e.width*.5
 let last=null
 function end(){
   if(last?.joined)returnWall(last,1,graph,height,lim)
   last=null
 }
 for(let d=17.364;d<e.length-15;d+=r(.586,1.673)){
   const {p,tx,tz,nx,nz,side,grade}=flank(e,d,height,3.86)
   const norm=Math.abs(grade),bias=smooth((norm-.071)/.655)
   const angular=(a,b)=>a*tx+b*tz
   if(norm<.104||last&&(side!==last.side||angular(last.tx,last.tz)<.86)){
     end();continue
   }
   const key=Math.floor(p.x/122)*65536+Math.floor(p.z/122)
   let m=cells.get(key)
   if(!m){m=new Model();cells.set(key,m)}
   const rock=m.mat('granite')
   const rise=.443+.313*Math.sin(d*.153)+.211*Math.sin(.048*d+1.679)+.313*Math.sin(.347*d+.8)
   const tall=(1.21+6.57*bias)*clamp(rise,.143,1.139)
   const delta=.527+.353*Math.sin(.88*d)+r(-.028,.154)
   const dist=lim+delta
   const elongate=.829+.169*Math.cos(.44*d)
   const wide=(1.75+1.617*rise)*elongate
   const rim=r(.88,1.11)
   const section=(out,hue,hard,offset,follow=0)=>{
     const x=p.x+nx*(dist+out)+tx*offset,z=p.z+nz*(dist+out)+tz*offset
     const terrain=height(x,z)
     let y=terrain+follow
     if(hard!=null)y=Math.max(y,p.y+hard)
     return {x,y,z,tint:hue}
   }
   const wall=[
     section(.51,.52,null,0,-1.39),
     section(.012,.652,.129*tall-.21,0,.11),
     section(.038+r(-.015,.164),.898,.379*tall,r(-.215,.196),.42),
     section(.116+r(.071,.447),1.031,(.451+.137*Math.sin(d*.731))*tall,r(-.163,.214),.541),
     section(wide*.24,1.007,(.706+.127*Math.cos(d*.593))*tall,r(-.2,.19),.865),
     section(wide*.359,1.147,rim*tall,r(-.243,.272),.681),
     section(wide*1.353,.921,.768*tall,r(-.135,.215),.357),
     section(wide*1.745,.77,null,0,-2.991)
   ]
   if(wall.some((q,j)=>j!==0&&j!==7&&graph.look(q.x,q.z,lim+.063,{allowRestricted:true}))){
     end();continue
   }
   const dye=grey[~~r(0,grey.length)]
   if(last){
     if(!last.joined)returnWall(last,-1,graph,height,lim)
     cliffStrip(rock,last,wall,tx,tz,side,dye,r)
   }
   // Root plants in a broad crack ON the rock face. Use a barycentric
   // point of the last upper triangle, never a separate hanging clod.
   const spread=r()
   if(r()<.687){
     const size=r(.51,1.236),seed=~~r(1,574229)
     if(last&&spread<.437){
       const w=wall[5],a=last.wall[5],b=last.wall[6]
       const x=w.x*.473+a.x*.319+b.x*.208,z=w.z*.473+a.z*.319+b.z*.208
       const y=w.y*.473+a.y*.319+b.y*.208
       if(!graph.look(x,z,lim+1.08,{allowRestricted:true})){
         const angle=Math.atan2(-nz,-nx)
         const n=m.mat('timber'),low=[x+nx*.157,y-.174,z+nz*.157]
         for(let i=-1;i<=1;i++){
           const d=i*.553+.265*Math.cos(seed+1.21*i)
           const X=x+Math.cos(angle+d)*.338*size,Z=z+Math.sin(angle+d)*.338*size
           n.tube(low,[X,y+.115,Z],.049,.018,0x493d2a,5)
           tufts(m,X,y-.066,Z,size*(.35+.124*Math.sin(i*1.227+seed)),seed+17*i)
         }
       }
     }
   }
   if(r()<.106&&tall>1.6){
     const seed=~~r(1,817733),high=r(2.24,4.239)
     const a=wall[5],b=wall[6]
     if(last&&!graph.look(a.x,a.z,lim+1.184,{allowRestricted:true})){
       const x=a.x*.68+b.x*.19+last.wall[5].x*.13
       const z=a.z*.68+b.z*.19+last.wall[5].z*.13
       const y=a.y*.68+b.y*.19+last.wall[5].y*.13
       pine(m,x,y-.089,z,high,seed,Math.atan2(-nz,-nx))
     }
   }
   last={wall,side,tx,tz,nx,nz,rock,dye,joined:!!last}
 }
 end()
}
