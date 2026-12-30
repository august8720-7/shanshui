import {T,Model,finish,rng,shade,caption} from './craft.mjs'
import {gap,clamp,mix,smooth,title} from './routes.mjs'


const point=(v,side,dy=0)=>[v.x+v.u*side,v.y+dy,v.z+v.v*side]
const joined=(v,before,after)=>{
 const dx=after.x-before.x,dz=after.z-before.z,len=Math.hypot(dx,dz)||1
 v.u=-dz/len;v.v=dx/len
}
function joints(e){
 const {pts}=e
 for(let i=0;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],c=pts[i+1]
   if(!a||!c){joined(b,a||b,c||b);continue}
   const d1=gap(b,a)||1,d2=gap(c,b)||1
   const nx=(a.z-b.z)/d1,nz=(b.x-a.x)/d1
   let x=nx+(b.z-c.z)/d2,z=nz+(c.x-b.x)/d2
   const size=Math.hypot(x,z)
   if(size<.04){b.u=nx;b.v=nz;continue}
   x/=size;z/=size
   const miter=1/Math.max(.794,x*nx+z*nz)
   b.u=x*miter;b.v=z*miter
 }
}
function surface(batch,a,b,w,color,scale=1,off=0,dy=0){
 batch.quad(point(a,off-w,dy),point(a,off+w,dy),point(b,off+w,dy),point(b,off-w,dy),color,w*2/scale,(b.d-a.d)/scale,null,0,a.d/scale)
}
function wall(batch,a,b,d,lo,hi,c,scale=1){
 batch.quad(point(a,d,lo),point(b,d,lo),point(b,d,hi),point(a,d,hi),c,(b.d-a.d)/scale,(hi-lo)/scale,null,a.d/scale,0)
}
function slice(e,s){
 const p=e.at(s),a=e.pts[p.i],b=e.pts[p.i+1]
 return {...p,u:mix(a.u,b.u,p.t),v:mix(a.v,b.v,p.t)}
}
export function grade(e){
 const stairs=e.mode==='trail'&&['steps','cliff','walk'].includes(e.type)||e.id==='court'||e.mode==='approach'&&['garden','to-jade','to-cloud','pine-walk'].includes(e.id)
 for(let i=1;i<e.pts.length;i++){
   const a=e.pts[i-1],b=e.pts[i],h=b.y-a.y
   if(stairs&&Math.abs(h)>.108&&Math.abs(h)/gap(a,b)>.127)a.treads=Math.min(18,Math.max(1,Math.round(Math.abs(h)/.158)))
 }
}
export function foot(e,d){
 if(e.stop?.edge.mode==='bus'){
   const local=e.stop.high?d:e.length-d
   return e.stop.center[1]+.144*smooth((local-3.48)/.69)+.248*(1-smooth((local-1.07)/.768))
 }
 const point=e.at(d),a=e.pts[point.i],b=e.pts[point.i+1]
 const y=point.y
 if(!a.treads)return y
 return mix(a.y,b.y,(Math.min(a.treads-1,Math.floor(point.t*a.treads))+.5)/a.treads)
}
function draw(top,e,i,r,ground){
 const a=e.pts[i-1],b=e.pts[i],w=e.width*.5
 if(e.id==='court'||e.id==='arcade'||e.id==='busStop'&&a.x<=8424)return
 const street=e.mode==='bus'
 if(street&&(e.apronStart&&b.d<10.79||e.apronEnd&&a.d>e.length-10.79))return
 const deck=e.type==='cliff'||e.type==='bridge'||['garden','forest','busStop','to-cloud','to-jade'].includes(e.id)
 const path=top.mat(street?'stone':'tile'),base=top.mat('stone'),bar=top.solid
 const c=street?0x686966:e.mode==='platform'?0xb7af9e:e.mode==='trail'?0xb8af9f:0xe3d8c2
 if(deck||street)surface(base,a,b,w,0x72695f,2.8,0,street?-1.047:-.436)
 if(!a.treads)surface(path,a,b,w,shade(c,.942+.052*r()),street?3.4:e.mode==='trail'?2.64:4.7)
 for(const side of [-1,1]){
   const s=side*w
   if(e.mode==='trail'&&((a.d+b.d)*.5<e.insetA||e.length-(a.d+b.d)*.5<e.insetB))continue
   const x=point(a,s),z=point(b,s),H=street?1.05:.442
   const down=v=>v[1]-ground(v[0],v[2])
   const cut=Math.max(down(x),down(z))
   wall(base,a,b,s,-H,.006,street?0x8c877e:0x918778,1.5)
   if(!deck&&(cut<5.66||!street)||e.id==='to-jade'||e.id==='to-cloud'){
     const toe=v=>{
       const [x,y,z]=point(v,s)
       const inset=side*Math.min(street?1.65:.47,Math.max(0,y-ground(x,z))*.242)
       const out=point(v,s+inset)
       out[1]=Math.min(y-H,ground(out[0],out[2])-.32)
       return out
     }
     if(cut>H*.62)top.mat('tile').quad(point(a,s,-H+.051),point(b,s,-H+.051),toe(b),toe(a),0x847e70,(b.d-a.d)/2.87,Math.max(.13,cut/2.71),null,a.d/2.87,0)
   }
   if(deck||street){
     wall(base,a,b,s+side*.022,-H,-H+.097,0x777064,1.83)
     wall(base,a,b,s+side*.029,-.183,-.041,0x726959,1.22)
   }
   if(street){
     if(e.apronStart&&a.d<11.54||e.apronEnd&&b.d>e.length-11.54)continue
     surface(bar,a,b,.05,0xf2eee4,1,s-side*.32,.016)
     surface(base,a,b,.105,0xaaa797,1,s-side*.123,.059)
     if(Math.floor(a.d/4.8)%2===0&&side===1)surface(bar,a,b,.058,0xefc26f,1,0,.019)
   }else{
     surface(base,a,b,.087,0xc4b9a7,1.5,s,.045)
     wall(base,a,b,s+side*.087,-.18,.043,0xa29782)
   }
 }
}
function closeWork(e,start,end,model,ground,rail,r){
 const w=e.width*.5,plate=model.mat('stairs'),bar=model.mat('bronze'),wood=model.mat('timber')
 for(let i=1;i<e.pts.length;i++){
   const a=e.pts[i-1],b=e.pts[i]
   if(a.d<start||a.d>=end||!a.treads||e.id==='court')continue
   for(let k=0;k<a.treads;k++){
     const f=k/a.treads,l=(k+1)/a.treads
     const x=slice(e,mix(a.d,b.d,f)),z=slice(e,mix(a.d,b.d,l))
     const dy=(b.y-a.y)/a.treads*.5
     x.y+=dy;z.y-=dy
     surface(plate,x,z,w-.046,shade(0xcfc7b6,.87+.145*r()),1.4)
     plate.quad(point(x,-w,-dy),point(x,w,-dy),point(x,w),point(x,-w),0x998f7a,w*2,.13)
     plate.quad(point(z,w,dy),point(z,-w,dy),point(z,-w),point(z,w),0x998f7a,w*2,.13)
     const face=dy>0?x:z
     if(Math.abs(dy)>.056)bar.tube(point(face,w,.002),point(face,-w,.002),.009,.009,0xd6cbb5,4)
   }
 }
 if(!rail)return
 const trestle=['forest','garden','busStop','to-jade','to-cloud'].includes(e.id)
 const cliff=e.type==='cliff'
 const street=e.mode==='bus'
 const spacing=street?3.85:trestle?2.31:cliff?1.88:2.18
 const n=Math.max(1,Math.ceil(e.length/spacing)),stride=e.length/n
 const lo=Math.max(0,Math.floor(start/stride)),hi=Math.min(n,Math.floor(end/stride))
 for(const side of [-1,1]){
   let prev=null
   const s=side*(w-.083)
   for(let k=lo;k<=hi;k++){
     const v=slice(e,k*stride),[x,y,z]=point(v,s)
     const base=ground(x,z)
     const raised=y-base>2.2
     if(e.id==='busStop'&&v.x<8424){prev=null;continue}
     if((e.id==='to-jade'||e.id==='to-cloud')&&v.d>e.length-19.32){prev=null;continue}
     if(e.mode==='trail'&&(v.d<e.insetA||v.d>e.length-e.insetB)){prev=null;continue}
     if(street){
       if((e.apronStart&&v.d<11.62||e.apronEnd&&v.d>e.length-11.62)){prev=null;continue}
       if((e.lower&&v.d<9||e.upper&&v.d>e.length-9)){prev=null;continue}
       if(base<y-.069){
         bar.post(x,y-.09,z,.069,.87,0x747470,.059,6)
         if(prev)bar.tube(point(prev,s,.63),[x,y+.63,z],.12,.12,0xbebdb3,5)
         if(raised&&(k%5===0||y-base>4.6&&y-base<7.1)){
           const [X,Y,Z]=point(v,s*.81)
           const soil=ground(X,Z)
           if(soil<Y-.82){
             plate.post(X,soil-.58,Z,.738,Y-soil+.182,0x988f81,.626,10)
             plate.post(X,Y-2.078,Z,.641,1.117,0x827c71,1.038,9)
             for(const j of [-1,1]){
               const f=slice(e,clamp(k+j,0,n)*stride)
               bar.tube([X,Y-Math.min(3.716,Y-soil+.42),Z],point(f,s*.874,-.87),.203,.221,0x746f66,6)
             }
           }
         }
       }
     }else{
       const solid=trestle?0x363f40:cliff?0x765037:0x695343
       const timber=trestle?0x99552d:cliff?0x8c5136:0x806041
       const size=cliff?.082:.068
       bar.post(x,y-.134,z,size*1.192,1.198,solid,size,trestle?4:7,true,false)
       plate.box(x,y+.081,z,.189,.148,.185,0x706456)
       if(!trestle){
         bar.post(x,y+.106,z,.105,.079,0x42362d,.106,7)
         bar.post(x,y+.941,z,.097,.084,0x594232,.103,7)
       }
       if(prev){
         const left=point(prev,s),right=point(v,s)
         const rod=(t,h)=>left.map((u,i)=>mix(u,right[i],t)+(i===1?h:0))
         wood.tube(rod(0,1.036),rod(1,1.036),.077,.077,timber,9,true,false,.73)
         bar.tube(rod(0,.46),rod(1,.46),.039,.039,solid,6)
         bar.tube(rod(0,.176),rod(1,.176),.034,.034,solid,5)
         const n=trestle?8:cliff?6:5
         for(let j=1;j<n;j++){
           const t=j/n,l=trestle?.018:cliff?.031:.023
           bar.tube(rod(t,.174),rod(t,1.032),l,l*.936,shade(solid,trestle?1.25:.884),5)
         }
         if(trestle)wood.tube(rod(0,-.218),rod(1,-.218),.162,.162,0x70432e,6,true)
         if(cliff)bar.tube(rod(0,-.36),rod(1,-.36),.064,.064,0x5b4c44,5,true)
       }
       if(cliff&&k%2===0){
         const end=point(v,-s*.713,-.38)
         // Anchor the diagonal into the actual uphill slope instead
         // of attaching it to the air below a projecting tread.
         const bed=ground(end[0],end[2])
         if(bed>base+.33){
           const low=Math.min(y-1.18,bed-.391)
           const anchor=[end[0],low,end[2]]
           plate.tube([x,y-.392,z],anchor,.18,.226,0x787266,6,true,false)
           plate.tube([x,y-.424,z],end,.146,.143,0x948676,6,true,false)
           bar.box(x,y-.509,z,.429,.298,.416,0x736757)
         }
       }
       if(raised&&k%3===0&&!cliff&&!(e.id==='garden'&&Math.abs(z+473.65)<5.7)){
         plate.post(x,base-.27,z,.293,y-base+.225,0x867d6d,.24,9)
         bar.box(x,y-.51,z,.81,.42,.72,0x8a7960)
         for(const shift of [-1,1]){
           const near=slice(e,clamp(k+shift,0,n)*stride)
           bar.tube([x,y-1.96,z],point(near,s,-.13),.115,.115,0x604336,6)
         }
       }
     }
     prev=v
   }
 }
}
export function trailWorks(scene,mats,graph,land){
 const root=new T.Group()
 root.name='山径与景交 · 依路段加载';scene.add(root)
 const platform=new Model()
 for(const node of graph.nodes.values())if(node.links.length>2&&node.links.every(a=>a.edge.mode==='bus'))turnout(platform,node,land.height,root)
 finish(platform,mats,root,'景交车 · 岔口')
 const chunks=[],rngFor=v=>rng(Math.floor(v*173)+5768)
 for(const e of graph.edges){
   if(e.mode==='lift'||e.stop)continue
   joints(e);grade(e)
   e.insetA=e.apronA||0;e.insetB=e.apronB||0
   const rail=e.mode==='bus'||e.mode==='trail'&&e.type!=='walk'&&e.way!==174709173||['garden','forest','busStop','to-jade','to-cloud'].includes(e.id)
   for(let k=0;k<e.length;k+=96){
     const end=Math.min(e.length,k+96)
     const c=e.at((end+k)*.5)
     chunks.push({e,k,end,rail,c})
   }
 }
 const cache=new Map()
 const make=slot=>{
   const {k,end,e,rail}=slot
   const m=new Model(),r=rngFor(e.pts[0].x+k)
   if(e.id==='court'||e.id==='arcade'||e.id==='busStop')slot.venue=true
   for(let i=1;i<e.pts.length;i++){
     const a=e.pts[i-1]
     if(a.d<k||a.d>=end)continue
     draw(m,e,i,r,land.height)
   }
   closeWork(e,k,end,m,land.height,rail,r)
   const obj=finish(m,mats,root,e.label||e.mode)
   cache.set(slot,obj)
   return obj
 }
 let x=-1e6,z=-1e6
 function update(focus,wide=false){
   if(Math.hypot(x-focus.x,z-focus.z)<10&&root.visible===!wide)return
   x=focus.x;z=focus.z;root.visible=!wide
   if(wide)return
   const wanted=[]
   for(const q of chunks){
     const d=(x-q.c.x)**2+(z-q.c.z)**2
     q.d=d
     if(d<205**2)wanted.push(q)
   }
   for(const [q,m] of cache)m.visible=q.d<205**2
   for(const q of wanted.sort((a,b)=>a.d-b.d)){
     const m=cache.get(q)||make(q)
     cache.delete(q);cache.set(q,m)
   }
   while(cache.size>Math.max(wanted.length,64)){
     const [slot,m]=cache.entries().next().value
     cache.delete(slot);root.remove(m)
     m.traverse(o=>o.geometry?.dispose())
   }
 }
 return {root,update,cache,ground:foot}
}

// 【推断】A single paved apron at the common road vertex. The three
// centrelines remain unchanged. Continuous kerbs occupy only the outer arc,
// closing all gaps without running a rail across a departing bus.
function turnout(m,node,ground,root){
 const a=m.mat('stone'),b=m.mat('bronze'),foot=m.mat('tile')
 const {x,y,z}=node,n=84,radius=11.45
 const lanes=node.links.map(({edge,sign})=>{
   const p=edge.at(sign>0?11.3:edge.length-11.3)
   return Math.atan2(p.z-z,p.x-x)
 })
 const open=az=>lanes.some(dir=>Math.cos(az-dir)>.911)
 const p=(j,r,h)=>[x+Math.cos(j*2*Math.PI/n)*r,y+h,z+Math.sin(j*2*Math.PI/n)*r]
 for(let i=0;i<n;i++){
   const u=p(i,radius,.023),v=p(i+1,radius,.023)
   a.tri([x,y+.023,z],v,u,0x666964,[0,0,(v[0]-x)/4,(v[2]-z)/4,(u[0]-x)/4,(u[2]-z)/4])
   const c=p(i,radius-.41,-1.613),d=p(i+1,radius-.41,-1.613)
   a.quad(u,v,d,c,0x8e887b,.32,.66)
   if(open((i+.5)*2*Math.PI/n))continue
   b.quad(p(i,radius-.42,.046),p(i+1,radius-.42,.046),p(i+1,radius-.58,.046),p(i,radius-.58,.046),0xe3decc)
   b.tube(p(i,radius-.142,.641),p(i+1,radius-.142,.641),.107,.107,0xadb0a8,6,true)
   if(i%2===0)b.post(...p(i,radius-.142,-.036),.071,.853,0x6e7972,.074,6)
   if(i%9===3)b.post(...p(i,radius-.142,.748),.075,.143,0xedad5a,.059,6)
 }
 // Painted centreline ends in three separate give-way markings.
 const amber=0xdfb854,chalk=0xf3eadd
 for(const turn of lanes){
   const c=Math.cos(turn),s=Math.sin(turn)
   const road=(u,v)=>[x+c*u-s*v,y+.053,z+s*u+c*v]
   const stripe=(u,v,w,d,tint)=>a.quad(road(u,v),road(u+w,v),road(u+w,v+d),road(u,v+d),tint)
   for(let i=0;i<4;i++)stripe(7.13+i*1.22,-.051,.7,.108,amber)
   for(const side of [-1,1])stripe(9.24,side*3.18,3.81,.135,chalk)
   stripe(8.628,.142,.331,2.946,chalk)
   for(let i=0;i<4;i++)stripe(7.937,.19+.689*i,.137,.398,chalk)
   stripe(6.94,-2.07,2.538,.171,chalk)
   a.tri(road(10.448,-1.978),road(9.32,-1.543),road(9.32,-2.426),chalk)
 }
 // One direction board for each arm, beside the parapet, never over
 // the driving lane. Leave a clear sight line through the junction.
 const outside=lanes.map((t,j)=>[t,node.links[j]]).sort((a,b)=>a[0]-b[0])
 for(let i=0;i<outside.length;i++){
   const [angle,v]=outside[i],next=outside[(i+1)%outside.length][0]+(i===outside.length-1?Math.PI*2:0)
   if(next-angle<1.24)continue
   const arm=angle+.62
   const cx=x+10.49*Math.cos(arm),cz=z+10.49*Math.sin(arm)
   const yaw=Math.PI*1.5-arm
   b.post(cx,y-.06,cz,.091,3.421,0x4c5551,.059,9)
   a.box(cx,y+.174,cz,.409,.343,.409,0x908e82)
   const f=(name,h,ink)=>{
     b.box(cx,y+h,cz,3.287,.836,.171,ink,-yaw)
     const s=Math.sin(yaw),c=Math.cos(yaw)
     caption(root,name,[cx+.097*s,y+h,cz+.097*c],3.165,.693,yaw,{fg:'#fff7df',size:99})
   }
   const w=outside[(i+1)%outside.length][1]
   const text=q=>q.edge.id==='spring'?'南大门':title(q.to).replace('车场','')
   f(text(w)+'  →',3.097,0x235d50)
   f('←  '+text(v),2.223,0x285b51)
 }
 a.post(x,y-1.621,z,radius-.427,.446,0x867f72,radius-.27,32,true)
 for(let i=0;i<7;i++){
   const [u,,v]=p(12*i,radius*.652,0)
   const h=ground(u,v)
   if(h>y-1.72)continue
   foot.post(u,h-.77,v,.724,y-h-.347,0x8e8b81,.674,12)
   a.post(u,y-2.643,v,.617,1.395,0x857f73,1.632,11)
   b.post(u,h-.71,v,.886,1.28,0x6a6d68,.821,10)
 }
}
