import {glidePoint,locomotion} from './motion-v14.js'
import {walkCompany} from './trail-company.js'
import {trailGates} from './trail-gates.js'
import {stoneSpan} from './stone-span.js'
import {roadside} from './roadside.js'
import {flagstone} from './flagstone.js'
import {makeHiker} from './v13-hiker.js'
// Trails are built exclusively from supplied edge polylines. No snapping across gaps.
// Modelled tread counts, railings, signs & paving are illustrative, not surveyed.
export function walk({T,scene,geo,height,places,edges,soil}){
 const group=new T.Group();group.name='山径 · 示意构件';scene.add(group)
 const v=(x,y,z)=>new T.Vector3(x,y,z), clamp=(n,a,b)=>Math.min(b,Math.max(a,n)), mix=(a,b,t)=>a+(b-a)*t
 const adj=new Map(),chunks=[],lookup=new Map(places.map(p=>[p.name,p])),roads=[]
 const connect=(a,b,road,rev)=>{if(!adj.has(a))adj.set(a,[]);adj.get(a).push({a,b,road,rev})}
 const point=(p,q,f)=>v(mix(p.x,q.x,f),mix(p.y,q.y,f),mix(p.z,q.z,f))
 const blocked=(e,set)=>e.closed||set.has(e.a+'|'+e.b)||set.has(e.b+'|'+e.a)
 const indexAt=(pts,d)=>{let i=0,j=pts.length-1;while(j-i>1){let m=(i+j)>>1;if(pts[m].d>d)j=m;else i=m}return i}
 function along(pts,d,deck=true){
   const i=indexAt(pts,d),p=pts[i],q=pts[i+1],f=clamp((d-p.d)/(q.d-p.d),0,1)
   const a=point(p,q,f)
   if(deck&&p.steps)a.y=mix(p.y,q.y,(Math.min(p.steps-1,Math.floor(f*p.steps))+.5)/p.steps)
   return a
 }
 // A shared half-edge cross-section seals a corner without a raised round cap.
 // Intersections are the supplied OSM nodes. Neither the polyline positions
 // nor the distance/time calculations read any visual shoulder information.
 const joints=new Map()
 function breadth(e){return e.way===1454160712?2.2:e.type==='cliff'?1.48:e.type==='steps'?1.82:e.type==='bridge'?1.7:2.15}
 for(const e of edges)for(const side of [0,1]){
   const n=side?e.b:e.a,here=geo(...e.points.at(side?-1:0)),there=geo(...e.points.at(side?-2:1))
   const a=joints.get(n)||{d:0,w:0,x:here.x,z:here.z,arms:[]}
   const run=Math.hypot(there.x-here.x,there.z-here.z)
   a.d++;a.w=Math.max(a.w,breadth(e)/2)
   a.arms.push({e,side,w:breadth(e)*.5,run:run/Math.max(1,Math.ceil(run/2.8)),theta:Math.atan2(there.z-here.z,there.x-here.x)})
   joints.set(n,a)
 }
 for(const [n,a] of joints){
   const c=height(a.x,a.z),arms=a.arms.sort((l,r)=>l.theta-r.theta)
   let rise=0
   if(arms.length>1)for(let i=0;i<arms.length;i++){
     const s=arms[i],t=arms[(i+1)%arms.length],delta=(t.theta-s.theta+2*Math.PI)%(2*Math.PI)
     const dir=s.theta+delta*.5,margin=Math.max(.16,Math.abs(Math.cos(delta*.5)))
     const w0=Math.min(s.w,t.w)/Math.max(.79,Math.sin(delta*.5))
     const w=Math.min(w0,Math.max(.27,.73*Math.min(s.run,t.run)/margin))
     const cut={x:Math.cos(dir)*w,z:Math.sin(dir)*w}
     s[s.side?'plus':'minus']=t[t.side?'minus':'plus']=cut
     rise=Math.max(rise,height(a.x+cut.x,a.z+cut.z)-c)
   }
   if(arms.length===1){
     let h=arms[0].theta
     for(let w of [a.w,-a.w])rise=Math.max(rise,height(a.x-Math.sin(h)*w,a.z+Math.cos(h)*w)-c)
   }
   a.rise=n==='排云型旅'?0:Math.max(0,Math.min(1.76,rise-.042))
 }

 function roadFrom(e){
   if(!Array.isArray(e.points)||e.points.length<2)return
   let pts=[],length=0
   function add(x,z){
      const h=height(x,z),p=pts.at(-1)
      if(!Number.isFinite(h))return false
      if(p){
        const delta=Math.hypot(x-p.x,z-p.z);if(delta<.001)return true
        length+=Math.hypot(delta,h-p.h)
      }
      pts.push({x,z,h,y:h+.17,d:length});return true
   }
   let a
   for(const [lon,lat] of e.points){
      const b=geo(lon,lat);if(!Number.isFinite(b.x+b.z))return
      if(a){
        const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/2.8)
        for(let j=1;j<n;j++)if(!add(mix(a.x,b.x,j/n),mix(a.z,b.z,j/n)))return
      }
      if(!add(b.x,b.z))return
      a=b
   }
   if(length<.01)return
   const width=breadth(e)
   // Lay the paving on the higher shoulder. Foundations reach the downslope edge.
   for(let i=0;i<pts.length;i++){
     const p=pts[i],l=pts[Math.max(0,i-1)],r=pts[Math.min(i+1,pts.length-1)]
     const dir=Math.atan2(r.x-l.x,r.z-l.z),nx=Math.cos(dir),nz=-Math.sin(dir)
     p.nx=nx;p.nz=nz
     // This bend passes within 0.514 m of the measured east wing. Taper the
     // illustrative south shoulder only. All centreline coordinates stay fixed.
     if(e.way===1504804512){
       const distance=Math.hypot(p.x+167.30,p.z+275.83),u=clamp((distance-2.63)/4.1,0,1)
       p.taper=.339+.661*u*u*(3-2*u)
     }
     const dh=Math.max(0,height(p.x+nx*width*.5,p.z+nz*width*.5)-p.h,height(p.x-nx*width*.5,p.z-nz*width*.5)-p.h)
     const start=joints.get(e.a),end=joints.get(e.b)
     if(i===0||i===pts.length-1){
       const j=i===0?start:end,arm=j.arms.find(u=>u.e===e&&u.side===(i?1:0))
       if(arm?.plus&&arm?.minus)p.port=arm
     }
     let wa=1-clamp(p.d/2.72,0,1),wb=1-clamp((length-p.d)/2.72,0,1)
     let lift=Math.max(wa*start.rise,wb*end.rise,dh*(e.a==='排云型旅'?1-wa:e.b==='排云型旅'?1-wb:1))
     if(!i)lift=start.rise
     if(i===pts.length-1)lift=end.rise
     p.y+=lift
     if(i){
       const q=pts[i-1],rise=p.y-q.y,run=Math.hypot(p.x-q.x,p.z-q.z)
       if((e.type==='steps'||e.type==='cliff')&&Math.abs(rise)>.08)q.steps=Math.max(1,Math.min(Math.ceil(Math.abs(rise)/.163),Math.ceil(run/.19)))
     }
   }
   let up=0,down=0,grade=0
   for(let i=1;i<pts.length;i++){
     let p=pts[i],q=pts[i-1],dh=p.h-q.h
     up+=Math.max(0,dh);down+=Math.max(0,-dh)
     if(i===pts.length-1||p.d>=12){
       let b=pts[indexAt(pts,Math.max(0,p.d-12))],rise=Math.abs(p.h-b.h)
       grade=Math.max(grade,100*rise/Math.sqrt(Math.max(.1,(p.d-b.d)**2-rise**2)))
     }
   }
   const r={e,pts,width,length,up,down,grade:Math.round(grade)}
   roads.push(r);connect(e.a,e.b,r,false);connect(e.b,e.a,r,true)
   for(let i=0;i<pts.length-1;){
      let j=i+1;while(j<pts.length-1&&pts[j].d-pts[i].d<38)j++
      chunks.push({r,i,j,center:along(pts,(pts[i].d+pts[j].d)/2),object:null});i=j
   }
 }
 edges.forEach(roadFrom)
 const gates=trailGates({T,group,adj,roads,along,blocked})
 const plant=roadside({T,height,group,roads,places,geo,soil})
 function shortest(a,b,set){
   if(!adj.has(a)||!adj.has(b))return null
   const q=new Map([[a,0]]),seen=new Set(),pred=new Map()
   while(q.size){
     let cost=Infinity,node
     for(const [name,c] of q)if(c<cost){cost=c;node=name}
     if(node===b)break
     q.delete(node);seen.add(node)
     for(const c of adj.get(node)){
       if(seen.has(c.b)||blocked(c.road.e,set))continue
       const w=cost+c.road.length
       if(w<(q.get(c.b)??Infinity)){q.set(c.b,w);pred.set(c.b,c)}
     }
   }
   let out=[]
   for(let name=b;name!==a;){const c=pred.get(name);if(!c)return null;out.unshift(c);name=c.a}
   return out
 }
 function plan(names,set=new Set()){
   if(!Array.isArray(names)||names.length<2)return null
   const chain=[]
   for(let i=1;i<names.length;i++){
      const part=shortest(names[i-1],names[i],set);if(!part)return null;chain.push(...part)
   }
   if(!chain.length)return null
   let length=0,minutes=0,up=0,down=0
   const exits=name=>Array.from(new Set(adj.get(name).filter(c=>!blocked(c.road.e,set)).map(c=>c.b)))
   const stops=[{name:names[0],d:0,exits:exits(names[0])}],legs=[]
   for(const {a,b,road:r,rev} of chain){
      const U=rev?r.down:r.up,D=rev?r.up:r.down,M=r.length/(r.e.type==='steps'?48:r.e.type==='cliff'?43:61)+U/10+D/25
      legs.push({a,b,d:length,end:length+r.length,length:r.length,up:U,down:D,minutes:M,grade:r.grade,type:r.e.type,turn:0})
      up+=U;down+=D;minutes+=M;length+=r.length;stops.push({name:b,d:length,exits:exits(b)})
   }
   function at(d){
     d=clamp(d,0,length)
     const i=indexAt(stops,d),{road:r,rev}=chain[i],off=d-stops[i].d
     return along(r.pts,rev?r.length-off:off)
   }
   for(let i=1;i<legs.length;i++){
      const l=legs[i],b=at(l.d),before=b.clone().sub(at(l.d-Math.min(9,legs[i-1].length))),after=at(l.d+Math.min(9,l.length)).sub(b)
      l.turn=Math.round(Math.atan2(before.x*after.z-before.z*after.x,before.x*after.x+before.z*after.z)*180/Math.PI)
   }
   const route={length,minutes:Math.ceil(minutes),up,down,at,stops,legs,_roads:chain.map(c=>c.road)}
   route.glide=(d,halfSpan)=>glidePoint(route,d,halfSpan)
   return route
 }
 // Distant paths are cartographic marks, not inflated paving. The vertex shader
 // expands a pair of vertices in screen space and fades marks at street level.
 const paths=new T.Group();group.add(paths)
 const viewport=new T.Vector2(1280,720)
 function ribbon(list,color,weight,tint=false){
   let xyz=[],normal=[],dir=[],idx=[]
   for(const r of new Set(list)){
     let last=-1
     for(const p of r.pts){
       const i=xyz.length/3
       xyz.push(p.x,p.y+.03,p.z,p.x,p.y+.03,p.z)
       normal.push(p.nx,p.nz,-p.nx,-p.nz)
       dir.push(-1,1)
       if(last>=0)idx.push(last,last+1,i,i,last+1,i+1)
       last=i
     }
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   g.setAttribute('side',new T.Float32BufferAttribute(normal,2));g.setAttribute('s',new T.Float32BufferAttribute(dir,1));g.setIndex(idx)
   const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{viewport:{value:viewport},ink:{value:new T.Color(color)},weight:{value:weight},highlight:{value:tint?1:0}},vertexShader:`
    attribute vec2 side;attribute float s;uniform vec2 viewport;uniform float weight;uniform float highlight;
    varying float fade;varying float bound;
    void main(){
      vec4 view=modelViewMatrix*vec4(position,1.0);
      vec4 clip=projectionMatrix*view;
      vec4 adj=projectionMatrix*(view+modelViewMatrix*vec4(side.x,0.,side.y,0.));
      vec2 n=(adj.xy*clip.w-clip.xy*adj.w)*viewport;
      clip.xy+=n/max(0.000001,length(n))*weight/viewport*clip.w;
      fade=mix(.68*smoothstep(50.,240.,-view.z),.98*smoothstep(6.,26.,-view.z),highlight);
      // Compensate only for local terrain depth/width when viewed at a distance.
      clip.z-=clip.w*.000001*min(5.,max(0.,-view.z*.004));
      bound=s;gl_Position=clip;
    }`,fragmentShader:`
    uniform vec3 ink;varying float fade;varying float bound;
    void main(){ gl_FragColor=vec4(ink,fade*(1.-smoothstep(.58,1.,abs(bound))));
    #include <colorspace_fragment>
    }`})
   const mesh=new T.Mesh(g,m);mesh.renderOrder=tint?7:5;mesh.frustumCulled=false;paths.add(mesh);return mesh
 }
 let baseLines=[],closedNow=new Set(),blockKey=''
 function cartography(){
    for(const obj of baseLines){paths.remove(obj);obj.geometry.dispose();obj.material.dispose()}
    baseLines=[ribbon(roads.filter(r=>!blocked(r.e,closedNow)),0xfff1cb,2.5),ribbon(roads.filter(r=>blocked(r.e,closedNow)),0xb65c4d,3.6)]
 }
 cartography()
 let active=null,marks=[],showRouteInk=true
 function activate(route){
   if(route===active)return
   for(const mark of marks){paths.remove(mark);mark.geometry.dispose();mark.material.dispose()}
   marks=[];active=route
   if(route){
     const rim=ribbon(route._roads,0x61402c,7.6,true);rim.renderOrder=6
     marks.push(rim,ribbon(route._roads,0xffcc60,5.2,true))
     for(const mark of marks)mark.visible=showRouteInk
   }
 }
 const paving=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 // Repeatable grain derived from world coordinates, no external imagery.
 const tile=256, pixels=new Uint8Array(tile*tile*4)
 let seed=12751
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const fields=[4,16,64].map(n=>({n,grid:Array.from({length:n*n},rand)}))
 for(let i=0;i<tile*tile;i++){
   let noise=.74+rand()*.21
   for(const {n,grid} of fields){
      const u=(i%tile)*n/tile,w=Math.floor(i/tile)*n/tile,x=Math.floor(u),y=Math.floor(w)
      const at=(dx,dy)=>grid[((y+dy)%n)*n+(x+dx)%n]
      noise+=.16*(mix(mix(at(0,0),at(1,0),u-x),mix(at(0,1),at(1,1),u-x),w-y)-.5)
   }
   const lum=Math.round(clamp(noise,0,1)*255)
   pixels.set([lum,lum,lum,255],4*i)
 }
 const grain=new T.DataTexture(pixels,tile,tile)
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.generateMipmaps=true;grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter;grain.needsUpdate=true;paving.map=grain;flagstone(T,paving)
 function batch(){
   const P=[],C=[],I=[],tread=[],c=new T.Color()
   function quad(a,b,d,e,hex,shade=1,finish=0){
     tread.push(0,0,finish,1,0,finish,1,1,finish,0,1,finish)
     let n=P.length/3
     c.set(hex).multiplyScalar(shade)
     for(const p of [a,b,d,e]){P.push(p.x,p.y,p.z);C.push(c.r,c.g,c.b)}
     I.push(n,n+1,n+2,n,n+2,n+3)
   }
   function post(a,b,width,hex,finish=0){
     const forward=b.clone().sub(a).normalize(),rt=v(1,0,0)
     if(Math.abs(forward.x)<.92)rt.crossVectors(forward,rt.clone()).normalize()
     else rt.crossVectors(forward,v(0,1,0)).normalize()
     const up=v().crossVectors(forward,rt).multiplyScalar(width*.5)
     rt.multiplyScalar(width*.5)
     const ring=p=>[p.clone().add(rt).add(up),p.clone().sub(rt).add(up),p.clone().sub(rt).sub(up),p.clone().add(rt).sub(up)]
     const l=ring(a),r=ring(b)
     for(let i=0;i<4;i++)quad(l[i],l[(i+1)%4],r[(i+1)%4],r[i],hex,1,finish)
     const cap=finish>=10?10:0
     quad(...r,hex,1,cap);quad(...l.reverse(),hex,1,cap)
   }
   function mesh(){
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('hsTrail',new T.Float32BufferAttribute(tread,3));g.setAttribute('color',new T.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals()
     const uv=new Float32Array(2*P.length/3);for(let j=0,k=0;j<P.length;j+=3){uv[k++]=(P[j]+P[j+1]*.4)*.58;uv[k++]=(P[j+2]+P[j+1]*.31)*.58}
     g.setAttribute('uv',new T.BufferAttribute(uv,2))
     const m=new T.Mesh(g,paving);m.receiveShadow=m.castShadow=true;return m
   }
   return {quad,post,mesh}
 }
 const deckBase=batch()
 const off=(a,s,dh=0)=>{
   if(a.port){const c=s<0?a.port.minus:a.port.plus,f=Math.abs(s)/a.port.w;return v(a.x+f*c.x,a.y+dh,a.z+f*c.z)}
   if(a.taper&&s<0)s*=a.taper
   return v(a.x+s*a.nx,a.y+dh,a.z+s*a.nz)
 }
 for(const r of roads){
   const w=r.width*.5
   for(let i=0;i<r.pts.length-1;i++){
     const p=r.pts[i],q=r.pts[i+1]
     const bands=p.port||q.port?[[-w,0],[0,w]]:[[-w,w]]
     for(const [a,b] of bands)deckBase.quad(off(p,a,-.13),off(q,a,-.13),off(q,b,-.13),off(p,b,-.13),r.e.closed?0x856657:0xa89c83)
   }
 }
 const deck=deckBase.mesh();deck.castShadow=false;group.add(deck)
 const stones=[0xc3b8a5,0xaca696,0xbbb6ab,0xb2ac9d,0xa6a392,0xb1a896,0xbfb7a3]
 function detail({r,i,j}){
    const {quad,post,mesh}=batch(),w=r.width*.5,bridge=r.e.type==='bridge',cliff=r.e.type==='cliff'
    // OSM 586364887 is the short stone span of 步仙桥, not a boardwalk.
    // Key, bar spacing and railing are illustrative and fit the exact same
    // two surveyed endpoints. This depiction does not unlock either approach.
    const stoneArch=bridge&&r.e.way===586364887
    if(stoneArch&&i===0)stoneSpan({quad,post,r,w,along,indexAt,off,point,v})
    let rng=(Math.round(r.pts[i].x*711+r.pts[i].z*821)*119)>>>0
    const random=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296)
    function curb(p,u,s,w,h,shade){
      const a=p(0,s),b=p(1,s),c=p(1,s+u*w),d=p(0,s+u*w)
      const q=pt=>pt.clone().add(v(0,h,0))
      quad(a,q(a),q(b),b,shade,.83,3)
      quad(q(a),q(b),q(c),q(d),shade,1.02,1)
      quad(q(d),q(c),c.clone().add(v(0,-.72,0)),d.clone().add(v(0,-.72,0)),shade,.66,3)
      quad(a,d,q(d),q(a),shade,.83,3)
      quad(b,c,q(c),q(b),shade,.81,3)
    }
    function endFace(p,id){
      const joint=joints.get(id)
      // Close only the end riser (or the foundation face at a terminal).
      // Nothing extends beyond the mapped end or floats above the next segment.
      const depth=joint.d>1?.276:Math.max(.625,joint.rise*2+.43)
      for(let side of [-w,w])quad(off(p,0),off(p,side),off(p,side,-depth),off(p,0,-depth),0x867d6c,.881,3)
    }
    if(i===0)endFace(r.pts[0],r.e.a)
    if(j===r.pts.length-1)endFace(r.pts[j],r.e.b)
    const railing=k=>{
       if(k<0||k>=r.pts.length-1)return false
       const a=r.pts[k],b=r.pts[k+1]
       return r.e.handrail!=='no'&&(r.e.handrail==='yes'||cliff||bridge||a.steps&&Math.abs(a.y-b.y)>.48)
    }
    for(let k=i;k<j;k++){
      const a=r.pts[k],b=r.pts[k+1],n=a.steps||Math.ceil((b.d-a.d)/(bridge?.27:.84))
      const q=(u,s,dh=0)=>point(off(a,s,dh),off(b,s,dh),u)
      for(let m=0;m<n;m++){
        const f=m/n,g=(m+1)/n,mid=(f+g)*.5
        function surf(u,s,h=0){const p=q(u,s,h);if(a.steps)p.y=mix(a.y,b.y,mid)+h;return p}
        const left=surf(f,-w),right=surf(f,w),endL=surf(g,-w),endR=surf(g,w)
        const tone=bridge&&!stoneArch?0x927556:stones[(k*13+m*3)%stones.length]
        if(a.port||b.port){
          const m0=surf(f,0),m1=surf(g,0)
          quad(left,endL,m1,m0,tone,.991,bridge&&!stoneArch?2:1)
          quad(m0,m1,endR,right,tone,1,bridge&&!stoneArch?2:1)
        }else quad(left,endL,endR,right,tone,1,bridge&&!stoneArch?2:1)
        const dr=Math.abs(b.y-a.y)/n+.025
        if(a.steps){
          const t=a.y>b.y?g:f
          quad(surf(t,-w),surf(t,w),surf(t,w,-dr),surf(t,-w,-dr),0x847e73,1,4)
          quad(surf(t,-w,.006),surf(t+(t===g?-1:1)*.075/n,-w,.006),surf(t+(t===g?-1:1)*.075/n,w,.006),surf(t,w,.006),0xd4c9b4)
        }else{
          quad(left,surf(f+.017/n,-w,.005),surf(f+.017/n,w,.005),right,0x736d63)
          if(!bridge){
            const s=((k+m)%3-1)*.39
            quad(surf(f,s,.004),surf(g,s,.004),surf(g,s+.012,.004),surf(f,s+.012,.004),0x776f60)
          }
        }
        if(!bridge){
           for(let side of [-1,1]){
             const u=side*w
             const lip=cliff?.095:.043
             const path=(t,s)=>surf(t?g:f,s,-.029)
             if(!(a.d<1.06||r.length-b.d<1.06||Math.abs(a.nx*b.nx+a.nz*b.nz)<.785))curb(path,side,u,.085,lip,cliff?0x7d7664:0x95917e)
           }
        }
        for(const side of [-w,w]){
           const h=bridge?(stoneArch?.254:.3):Math.max(.4,dr+.45,surf(f,side).y-height(surf(f,side).x,surf(f,side).z)+.38,surf(g,side).y-height(surf(g,side).x,surf(g,side).z)+.38)
           quad(surf(f,side),surf(g,side),surf(g,side,-h),surf(f,side,-h),cliff?0x887f73:0x706e64,.94,3)
        }
      }
      const rail=!stoneArch&&railing(k)
      if(rail){
        // Explicit material tag: never cut a deck or tread to show the person.
        const railPost=(p,f,w,c,finish=0)=>post(p,f,w,c,finish+10)
        for(const s of [-w+.07,w-.07]){
          const count=Math.max(1,Math.ceil((b.d-a.d)/2.14))
          for(let l=0;l<(k===j-1||!railing(k+1)?count+1:count);l++){
             let at=l/count
             const inset=at===0?.013:at>=1?-.013:0
             const pointY=a.steps?mix(a.y,b.y,(Math.min(a.steps-1,Math.floor((at+inset)*a.steps))+.5)/a.steps):mix(a.y,b.y,at)
             const foot=pointY-mix(a.y,b.y,at)
             railPost(q(at,s,foot-.173),q(at,s,1.035),.085,0x394344)
             railPost(q(at,s,foot-.067),q(at,s,foot+.037),.153,0x68716d)
             railPost(q(at,s,foot+.038),q(at,s,foot+.062),.147,0x918067)
             railPost(q(at,s,-.05),q(at,s,.14),.131,0x55554c)
             railPost(q(at,s,.143),q(at,s,.178),.112,0x86745e)
             railPost(q(at,s,.927),q(at,s,1.056),.115,0x594837)
          }
          railPost(q(0,s,1.033),q(1,s,1.033),.087,0x855942,5)
          railPost(q(0,s,1.073),q(1,s,1.073),.061,0x9a6f4d,5)
          railPost(q(0,s,.836),q(1,s,.836),.046,0x4d514b)
          railPost(q(0,s,.296),q(1,s,.296),.044,0x50534b)
          if(cliff||bridge){
            const n=Math.max(2,Math.ceil((b.d-a.d)/.342))
            for(let i=1;i<n;i++)railPost(q(i/n,s,.288),q(i/n,s,.849),.025,0x4b4f45)
            railPost(q(0,s,.558),q(1,s,.558),.027,0x535749)
          }
        }
      }
    }
    return mesh()
 }
 // Direction posts only at graph junctions. Branch names and bearings come
 // from the same graph as the planner; plaques are not replicas of site signs.
 const signposts=[]
 for(const [name,nodes] of adj){
   const open=nodes.filter(n=>!n.road.e.closed)
   if(open.length<3||typeof document==='undefined')continue
   let c=open[0],p=c.road.pts[c.rev?c.road.pts.length-1:0],anchor=off(p,c.road.width*.5+.2)
   const dirs=open.map(n=>{
      const pts=n.road.pts,step=Math.min(2,n.road.length)
      const q=along(pts,n.rev?n.road.length-step:step)
      return Math.atan2(q.z-p.z,q.x-p.x)
   }).sort((a,b)=>a-b)
   let gap=0,bearing=0
   dirs.forEach((a,i)=>{const b=dirs[i+1]??dirs[0]+Math.PI*2;if(b-a>gap){gap=b-a;bearing=(b+a)/2}})
   anchor.x=p.x+1.66*Math.cos(bearing);anchor.z=p.z+1.66*Math.sin(bearing)
   signposts.push({anchor,open,object:null})
 }
 function signs({anchor,open}){
   open=open.filter(c=>!blocked(c.road.e,closedNow))
   const g=new T.Group(),b=batch(),base=anchor.clone()
   base.y=height(base.x,base.z)
   b.post(base,base.clone().add(v(0,2.45,0)),.13,0x624d39)
   const known=new Set()
   for(let j=0;j<Math.min(4,open.length);j++){
      const branch=open[j],pts=branch.road.pts
      let node=branch
      for(let k=0;k<16&&/^路口[0-9]/.test(node.b);k++){
         const next=adj.get(node.b).filter(c=>c.b!==node.a&&!blocked(c.road.e,closedNow))
         if(next.length!==1)break;node=next[0]
      }
      if(known.has(node.b)||!lookup.has(node.b)||/^路口[0-9]/.test(node.b))continue
      known.add(node.b)
      const u=Math.min(4,branch.road.length)
      const to=along(pts,branch.rev?branch.road.length-u:u),from=along(pts,branch.rev?branch.road.length:0)
      const x=to.x-from.x,z=to.z-from.z,y=base.y+2.26-.255*j
      const angle=-Math.atan2(z,x)
      const can=document.createElement('canvas');can.width=384;can.height=80
      const ctx=can.getContext('2d');ctx.fillStyle='#344636';ctx.fillRect(0,0,384,80)
      ctx.strokeStyle='#d4c187';ctx.lineWidth=3;ctx.strokeRect(4,4,376,72);ctx.fillStyle='#fff2ce'
      ctx.font='bold 44px sans-serif';ctx.textAlign='center';ctx.fillText(node.b,175,56,290);ctx.fillText('›',346,54)
      const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace
      const sideMaterial=new T.MeshLambertMaterial({color:0x364635}),faceMaterial=new T.MeshLambertMaterial({map})
      const backMap=new T.CanvasTexture(document.createElement('canvas'));backMap.colorSpace=T.SRGBColorSpace;backMap.image.width=384;backMap.image.height=80
      const back=backMap.image.getContext('2d');back.fillStyle='#344636';back.fillRect(0,0,384,80);back.strokeStyle='#d4c187';back.lineWidth=3;back.strokeRect(4,4,376,72);back.fillStyle='#fff2ce';back.font='bold 44px sans-serif';back.textAlign='center';back.fillText(node.b,205,56,290);back.fillText('‹',38,54);backMap.needsUpdate=true
      const board=new T.Mesh(new T.BoxGeometry(1.15,.24,.056),[sideMaterial,sideMaterial,sideMaterial,sideMaterial,faceMaterial,new T.MeshLambertMaterial({map:backMap})])
      board.rotation.y=angle;board.position.set(base.x+.61*Math.cos(angle),y,base.z-.61*Math.sin(angle));g.add(board)
   }
   if(known.size){g.add(b.mesh());group.add(g)}
   return g
 }
 const hiker=(color,hero=false,variant=0)=>makeHiker(T,scene,color,hero,variant)
 const person=hiker(0xe33123,true),visitors=[0x366d83,0xb46431,0x3c675c,0x92734d].map((c,i)=>hiker(c,false,i))
 const guests=walkCompany({roads,along,indexAt,blocked,walkers:visitors})
 const motion=locomotion(person,guests,()=>closedNow)
 function move(route,d=0,options){
   if(route!==active)activate(route)
   motion.move(route,d,options)
 }
 let lastCheck=v(1e6,0,0),nearby=[]
 function restrict(set){
   const key=[...set].filter(x=>x.includes('|')).sort().join(';')
   if(key===blockKey)return
   blockKey=key;closedNow=new Set(set);cartography();gates.restrict(closedNow);lastCheck.set(1e6,0,0)
   for(const sign of signposts){
     if(!sign.object)continue
     group.remove(sign.object)
     sign.object.traverse(o=>{
       if(!o.isMesh)return
       o.geometry.dispose()
       for(const m of Array.isArray(o.material)?o.material:[o.material])if(m!==paving){m.map?.dispose();m.dispose()}
     })
     sign.object=null
   }
 }
 function update(camera,t=0,follow=false){
   const pos=camera.position
   plant(pos,camera);gates.show(camera,person,follow)
   motion.pose(t)
   paving.userData.setWalker(person,follow)
   if(typeof window!=='undefined')viewport.set(window.innerWidth,window.innerHeight)
   if(pos.distanceToSquared(lastCheck)>16){
     lastCheck.copy(pos);nearby=[]
     for(const chunk of chunks){
       const sq=pos.distanceToSquared(chunk.center)
       if(sq<145*145&&!chunk.object){chunk.object=detail(chunk);group.add(chunk.object)}
       if(sq>195*195&&chunk.object){group.remove(chunk.object);chunk.object.geometry.dispose();chunk.object=null}
       if(sq<82*82&&!blocked(chunk.r.e,closedNow)&&chunk.r.length>25&&!nearby.includes(chunk.r))nearby.push(chunk.r)
     }
     for(const sign of signposts){
        const d=pos.distanceToSquared(sign.anchor)
        if(!sign.object&&d<75**2)sign.object=signs(sign)
        if(sign.object)sign.object.visible=d<83**2
     }
   }
   guests(nearby,motion.time(),camera,person,active,closedNow,group.visible)
 }
 let paired=[]
 function compare(rs){
    for(const mark of paired){paths.remove(mark);mark.geometry.dispose();mark.material.dispose()}
    paired=[]
    if(rs.length){
      move(null)
      rs.forEach((r,i)=>{if(!r)return;let set=new Set(r._roads)
        if(i===1&&rs[0])for(const edge of rs[0]._roads)set.delete(edge)
        if(!set.size)return
        const rim=ribbon(set,0x152e26,8.2,true);rim.renderOrder=6
        paired.push(rim,ribbon(set,i===0?0xffcb64:0x6adcdf,5.3,true))
      })
    }
 }
 return {group,person,paving,guidance:on=>{showRouteInk=!!on;for(const mark of marks)mark.visible=showRouteInk},alongRoad:(r,d)=>along(r.pts,d),plan,update,move,steering:motion.steering,restrict,gates,roads,adj,excluded:blocked,compare}
}
