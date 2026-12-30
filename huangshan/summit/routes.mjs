// Metre coordinates, WGS84. Original closure flags are never inferred
// from a drawing or from distance. Survey data: © OpenStreetMap contributors.
import access from './approaches.json' with {type:'json'}
import catalogue from '../play/public-geo.json' with {type:'json'}
import database from '../play/scenic-local-data.json' with {type:'json'}
export const {ways}=access
export const {points,lines,bounds}=catalogue
export const source=database
export const locations=new Map(points.map(q=>[q.name,q]))
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x))
export const mix=(a,b,t)=>a+(b-a)*t
export const smooth=x=>(x=clamp(x),x*x*(3-2*x))
export const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export const rad=Math.PI/180
export const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const metres=n=>n<1000?Math.ceil(Math.max(0,n))+' 米':(n/1000).toFixed(2)+' 公里'
export const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export const geo=(lon,lat)=>({x:(lon-118.16)*96300,z:(30.14-lat)*110900})
export const toGeo=(x,z)=>[118.16+x/96300,30.14-z/110900]
export const entrances={
 east:{name:'东大门',zone:'谭家桥',from:'东门前庭',default:'白亭站',via:'东海索道',to:'石笋矼',caption:'步行至白亭站，乘东海索道上山'},
 south:{name:'南大门',zone:'汤口',from:'南门上客处',default:'温泉岔口',via:'玉屏索道',to:'迎客松',caption:'乘景交车，可选玉屏或云谷方向'},
 north:{name:'北大门',zone:'松谷',from:'北门上客处',default:'北门登山步道',via:'北门登山步道',to:'北海',caption:'乘景交车至登山口，再循阶上山'},
 west:{name:'西大门',zone:'西海',closed:true,caption:'本次维护范围，暂不进山'}
}
export const forecasts=['光明顶','迎客松','西海大峡谷','步仙桥','光明顶']
export const travelNames={trail:'步行',approach:'步行',platform:'站内步行',bus:'景交车',lift:'索道'}
export const modeLabel=e=>travelNames[e.mode]
export const walkable=e=>!['bus','lift'].includes(e.mode)
export const named=n=>!!n&&!/^路口\d+$/.test(n)
export function title(n){
 return n?.replace(/(?:吊厢|月台)$/,'').replace(/^(南门|北门)车位$/,'$1上客处').replace(/停车位$/,'车场').replace(/^黄山(?=[东南西北]大门)/,'').replace(/^路口\d+$/,'岔路口').replace('东门前庭','东大门 · 广场').replace('东门游客中心','游客中心入口').replace('温泉岔口','温泉岔口').replace('北门上客处','北大门').replace('南门上客处','南大门')||''
}
export const denied=new Map(database.points.filter(q=>q.closed).map(q=>[q.name,'本次游览受限']))
for(const q of database.lifts)if(q.limited)denied.set(q.name,'本次停运')
for(const n of ['松谷站','丹霞站','排云溪站','天海站'])denied.set(n,'本次不提供乘降')
denied.set('九天峰站','中间转角站，不上下客')
for(const n of ['西海大峡谷北口','西海大峡谷南口'])denied.set(n,'峡谷只可远望')
function highway(...codes){
 const path=[]
 let end
 for(const code of codes){
   const row=ways[Math.abs(code)]
   const [u,v]=code<0?[...row.nodes].reverse():row.nodes
   if(end&&end!==u)throw Error('disconnected OSM way '+code)
   const xz=code<0?[...row.xz].reverse():row.xz
   path.push(...xz.slice(end?1:0))
   end=v
 }
 return path
}

// A path is sampled by true distance, independent of the camera. Intermediates
// for the station interiors and the plaza are drawings, never navigation data.
export function measure(raw){
 let length=0
 for(let i=0;i<raw.length;i++){
   const v=raw[i],a=raw[i-1]
   if(i)length+=Math.hypot(v.x-a.x,v.y-a.y,v.z-a.z)
   v.d=length
 }
 if(!(length>.001))throw Error('empty section')
 function at(d){
   d=clamp(d,0,length)
   let a=0,b=raw.length-1
   while(b-a>1){const j=(a+b)>>1;if(raw[j].d<=d)a=j;else b=j}
   const l=raw[a],r=raw[b],t=(d-l.d)/(r.d-l.d||1)
   return {x:mix(l.x,r.x,t),z:mix(l.z,r.z,t),y:mix(l.y,r.y,t),d,i:a,t}
 }
 return {pts:raw,length,at}
}
function ground(line,height,mode,width){
 const raw=[],pace=mode==='bus'?3.6:1.72
 for(const [i,q] of line.entries()){
   const [x,z,y]=q
   const [u,v,h]=line[i-1]||q
   const n=i?Math.max(1,Math.ceil(Math.hypot(x-u,z-v)/pace)):1
   for(let j=1;j<=n;j++){
     const cx=mix(u,x,j/n),cz=mix(v,z,j/n)
     if(raw.length&&Math.hypot(cx-raw.at(-1).x,cz-raw.at(-1).z)<.002)continue
     raw.push({x:cx,z:cz,y:y!=null&&h!=null?mix(h,y,j/n):height(cx,cz)+.23})
   }
 }
 if(mode==='trail'||mode==='bus'){
   const cross=width*.47
   for(let i=1;i<raw.length-1;i++){
     const p=raw[i],a=raw[i-1],b=raw[i+1],d=gap(a,b)||1
     const sx=(b.z-a.z)*cross/d,sz=-(b.x-a.x)*cross/d
     const dh=Math.max(height(p.x+sx,p.z+sz),height(p.x-sx,p.z-sz))-p.y
     p.base=p.y+Math.max(0,dh+.115)
   }
   for(let j=1;j<raw.length-1;j++){
     const p=raw[j]
     p.y=Math.max(p.base,((raw[j-1].base||raw[j-1].y)+(raw[j+1].base||raw[j+1].y))*.5-.12)
   }
 }
 return measure(raw)
}
// Sag is illustrative. Raise spans to clear the Copernicus surface at the
// sampled locations; never identify an interpolated sample as a tower.
export function cableProfile(xz,height,low,high){
 const anchors=xz.map(([x,z],i)=>({x,z,y:i===0?low:i===xz.length-1?high:height(x,z)+25}))
 const list=[]
 for(let i=0;i<anchors.length-1;i++){
   const a=anchors[i],b=anchors[i+1],len=gap(a,b),dip=clamp(len*.03,1,28)
   const n=Math.ceil(len/7)
   for(let j=1;j<n;j++){
     const t=j/n,x=mix(a.x,b.x,t),z=mix(a.z,b.z,t)
     const goal=height(x,z)+Math.min(18,3+len*.35*Math.min(t,1-t))
     const rise=goal-(mix(a.y,b.y,t)-4*t*(1-t)*dip)
     if(rise<=0)continue
     if(i===0)b.y+=rise/t
     else if(i===anchors.length-2)a.y+=rise/(1-t)
     else {a.y+=rise;b.y+=rise}
   }
 }
 for(let i=1;i<anchors.length;i++){
   const a=anchors[i-1],b=anchors[i],len=gap(a,b)
   const n=Math.ceil(len/2.41),dip=clamp(len*.03,1,28)
   for(let j=i===1?0:1;j<=n;j++){
     const t=j/n
     list.push({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t)-4*t*(1-t)*dip})
   }
 }
 for(const end of [anchors[0],anchors.at(-1),...anchors.filter(v=>Math.hypot(v.x-3793.074,v.z+1081.286)<.1)]){
   for(const p of list){
     const r=gap(p,end)
     // Gentle transition from the flat platform to the span. End both
     // the height and the tangent at the same place (Hermite collar).
     if(r<51){
       const u=clamp((r-5.5)/45.5)
       const gain=u*u*(2.-u)
       p.y=mix(end.y,p.y,gain*51/Math.max(r,.01))
     }
   }
 }
 const path=measure(list)
 return {...path,anchors}
}
// On tight switchbacks the DSM includes treetops. A constrained upper
// envelope avoids projecting individual high samples straight into the bus.
// Shared road junctions are solved together; station platforms inherit the
// terminal height. These longitudinal profiles are visual, not surveyed.
// 【推断】The terrain raster contains a canopy, and sections of the vehicle
// road initially follow the upper edge of each cross-section. Round off
// those short crests over a bus length, retaining the horizontal alignment.
// A raised, smoothly decaying envelope never lowers a sampled road vertex.
function roadDecks(lanes,nodes){
 const pads=new Map(),weights=[]
 for(let k=-16;k<=16;k++)weights.push(Math.exp(-.5*(k/6.875)**2))
 const weight=weights.reduce((a,b)=>a+b,0)
 const ease=(d,len)=>len+4.5+Math.max(0,d-len)**2/18
 const pad=(id,n)=>pads.set(id,Math.max(n,pads.get(id)??-Infinity))
 for(const e of lanes){
   const v=e.pts,n=v.length,L=e.length
   const start=e.apronStart?15.1:6.4,end=e.apronEnd?15.1:6.4
   const u=v.map(({d})=>d<start+9?ease(d,start):d>L-end-9?L-ease(L-d,end):d)
   const base=u.map(t=>{
     let y=0
     for(let k=-16;k<=16;k++)y+=weights[k+16]*e.at(t+k).y
     return y/weight
   })
   const excess=v.map((p,i)=>Math.max(0,p.y-base[i]))
   for(let i=0;i<n;i++){
     let rise=excess[i]
     for(const step of [-1,1])for(let j=i+step;j>=0&&j<n;j+=step){
       const span=u[i]-u[j]
       if(Math.abs(span)>58)break
       rise=Math.max(rise,excess[j]*Math.exp(-span*span/538))
     }
     v[i].y=base[i]+rise
   }
   for(let k=0;k<2;k++){
     const ys=v.map(p=>Math.max(p.y,(e.at(p.d-4).y+2*p.y+e.at(p.d+4).y)*.25))
     for(let i=0;i<n;i++)v[i].y=ys[i]
   }
   for(const p of v){
     if(p.d<=start)pad(e.a,p.y)
     if(L-p.d<=end)pad(e.b,p.y)
   }
 }
 // Resolve shared heights together before creating the boarding ramps.
 for(const [id,y] of pads)nodes.get(id).y=y
 for(const e of lanes){
   for(const high of [false,true]){
     const id=high?e.b:e.a,y=pads.get(id)
     const span=(high?e.apronEnd:e.apronStart)?15.1:6.4
     const lift=y-e.pts.at(high?-1:0).y
     for(const p of e.pts){
       const d=high?e.length-p.d:p.d
       if(d<=span)p.y=y
       else if(d<span+54)p.y+=lift*(1-smooth((d-span)/54))
     }
   }
   Object.assign(e,measure(e.pts))
 }
}

function supports(edges,byNode){
 const lanes=edges.filter(e=>e.mode==='bus')
 for(let round=0;round<3;round++){
   for(const {pts,a,b} of lanes){
     const first=pts[0],last=pts.at(-1)
     first.y=Math.max(first.y,byNode.get(a).y)
     last.y=Math.max(last.y,byNode.get(b).y)
     for(let i=1;i<pts.length;i++)pts[i].y=Math.max(pts[i].y,pts[i-1].y-.185*gap(pts[i],pts[i-1]))
     for(let i=pts.length-2;i>=0;i--)pts[i].y=Math.max(pts[i].y,pts[i+1].y-.185*gap(pts[i],pts[i+1]))
     byNode.get(a).y=first.y;byNode.get(b).y=last.y
   }
 }
 for(const e of lanes){
   const copy=e.pts.map(p=>p.y)
   for(let i=2;i<copy.length-2;i++)e.pts[i].y=Math.max(copy[i],(copy[i-2]+copy[i-1]+copy[i]+copy[i+1]+copy[i+2])/5)
   Object.assign(e,measure(e.pts))
 }
 for(const e of lanes)for(const high of [false,true]){
   const name=high?e.b:e.a
   if(name==='温泉岔口')continue
   const end=e.pts.at(high?-1:0)
   const section=e.pts.filter(p=>gap(end,p)<6)
   const y=Math.max(...section.map(p=>p.y))
   for(const p of e.pts){
     const d=gap(p,end)
     if(d<6)p.y=y
     else if(d<62)p.y=Math.max(p.y,y-.185*(d-6))
   }
   byNode.get(name).y=y
   Object.assign(e,measure(e.pts))
 }
 // Set the common bearing surface once. Rise into it gradually from
 // all three branches of the recorded road, including the downhill one.
 const fork=byNode.get('温泉岔口')
 fork.y=Math.max(...fork.links.flatMap(({edge,sign})=>edge.pts.filter(p=>(sign>0?p.d:edge.length-p.d)<14).map(p=>p.y)))+.062
 for(const {edge,sign} of fork.links){
   const ordered=sign===1?edge.pts:edge.pts.toReversed()
   let s=0
   for(let j=0;j<ordered.length;j++){
     const current=ordered[j],prior=ordered[j-1]
     if(prior)s+=gap(current,prior)
     if(s<14.5)current.y=fork.y
     else if(s<132)current.y=Math.max(current.y,fork.y-.171*(s-14.5))
     else break
   }
   if(sign===1)edge.apronStart=true
   else edge.apronEnd=true
   Object.assign(edge,measure(edge.pts))
 }
 roadDecks(lanes,byNode)
 const up=byNode.get('北门登山步道')
 up.y=Math.max(up.y,byNode.get('松谷停车位').y+.086)
 const approach=up.links.find(q=>q.edge.mode==='trail').edge
 // Blend the loading bay into the hillside by accumulated distance.
 // A fixed-radius switch left a five-metre lip in the north approach.
 let walked=0,prev=up
 for(const q of approach.pts.toReversed()){
   walked+=gap(q,prev)
   q.y=Math.max(q.y,up.y-walked*.548)
   prev=q
 }
 Object.assign(approach,measure(approach.pts))
}

export function network(height){
 const edges=[],nodes=new Map(),byId=new Map()
 const vertex=(key,p)=>{
   let n=nodes.get(key)
   if(!n){n={key,x:p.x,z:p.z,y:p.y,links:[]};nodes.set(key,n)}
   if(gap(n,p)>.026)throw Error('node mismatch '+key+' '+gap(n,p))
   return n
 }
 const add=(a,b,mode,path,props)=>{
   const e={id:'s'+edges.length,a,b,mode,width:2.34,...path,...props}
   const left=vertex(a,e.pts[0]),right=vertex(b,e.pts.at(-1))
   if(byId.has(e.id))throw Error('duplicate section '+e.id)
   edges.push(e);byId.set(e.id,e)
   if(!e.limited){
     left.links.push({edge:e,from:a,to:b,sign:1})
     right.links.push({edge:e,from:b,to:a,sign:-1})
   }
   return e
 }
 for(const [i,t] of database.paths.entries()){
   const width=t.type==='cliff'?1.56:t.way===1454160712?2.24:t.type==='steps'?1.94:2.32
   add(t.a,t.b,'trail',ground(t.line,height,'trail',width),{id:'t'+i,type:t.type,width,way:t.way,limited:t.limited,
     label:t.way===1454160712?'轩辕云道':t.a==='北门登山步道'||t.b==='北门登山步道'?'北门登山步道':''})
 }
 const at=name=>nodes.get(name)
 const pin=n=>{const p=at(n);return [p.x,p.z,p.y]}
 const mark=(name,up=0)=>{const [x,z]=locations.get(name).xz;return [x,z,height(x,z)+up]}
 const leg=(id,a,b,mode,points,label,width=3.6,notes={})=>add(a,b,mode,ground(points,height,mode,width),{id,label,width,illustration:true,...notes})
 // 【推断】Outer stop → east forecourt → south-facing entrance promenade.
 // Keep the bus stop and the actual building reference as distinct points.
 const gate=[8405,-620,300.38],deck=[8387.45,-610,302.95]
 const stop=mark('黄山东大门',.23)
 const lane=ways[1454160703].xz.toReversed().slice(0,-1).map(([x,z])=>[x,z-6,height(x,z-6)+1.64])
 leg('busStop','东门交通点','东门前庭','approach',[stop,[8596,-603,274.1],...lane,[8448,-639,291.2],[8438,-632,295.98],[8432,-623,298.27],[8424,-620,300.38],[8418,-620,300.38],[8411,-620,300.38],gate],'东门迎宾路',5.6)
 leg('court','东门前庭','东门游客中心','approach',[gate,[8396,-620,300.38],[8390,-620,302.95],[8389.4,-619.4,302.95],[8388.1,-617,302.95],[8387.45,-614,302.95],deck],'东大门 · 广场',10)
 leg('arcade','东门游客中心','南廊','approach',[deck,[8387.45,-516,302.95],[8387,-509,302.95],[8385,-502,302.95],[8379,-498,302.95],[8373,-497,302.95],[8361,-497,302.95]],'游客中心 · 沿廊',6)
 leg('garden','南廊','林桥','approach',[pin('南廊'),[8355,-497,304.18],[8349,-495,305.2],[8344,-491,306.3],[8340,-486,306.6],[8340,-460,306.6],[8338,-451,305.5],[8335,-440,303.6]],'过街连廊',4.8)
 const base=[8247.488,-350.854,301.2]
 leg('forest','林桥','白亭站前','approach',[pin('林桥'),[8331,-431,302.1],[8325,-422,300.82],[8316,-412,300.18],[8306,-406,300.18],[8291,-399,300.7],[8281,-389,301.2],[8276,-378,301.2],[8274,-364,301.2]],'白亭山径',4.25)
 // Each terminal has a distinct roadside waiting position and cabin floor.
 // At a lift the reference coordinates remain at the centre of the picture.
 const terminal=(origin,heading)=>{
   const c=Math.cos(heading),s=Math.sin(heading)
   return (x,z,y=0)=>[origin[0]+c*x-s*z,origin[1]+s*x+c*z,origin[2]+y]
 }
 const docks=[]
 function transfer(edge,high,key,id,fromVehicle,landing){
   const side=edge.mode==='bus'?1:high?1:-1
   const extent=edge.mode==='bus'?5.33:2.87
   const a=high?edge.b:edge.a,c=pin(a)
   const yaw=high?bearing(edge.pts.at(-2),edge.pts.at(-1)):bearing(edge.pts[0],edge.pts[1])
   const at=terminal(c,yaw)
   const stop={id,key,high,yaw,side,edge,at,center:[c[0],c[2],c[1]],boundary:a}
   const flat=landing||at(side*extent,0,edge.mode==='bus'?.116:0)
   const steps=[c,at(side*.81,0),at(side*1.71,0,edge.mode==='bus'?.04:0),flat]
   if(!fromVehicle)steps.reverse()
   const ramp=leg(id,...(fromVehicle?[a,key]:[key,a]),'platform',steps,key+' · 乘降',1.27,{stop})
   stop.ramp=ramp
   edge[high?'upper':'lower']=stop
   docks.push(stop)
   return stop
 }
 // Driving occurs on recorded road centrelines. No free walking on motor roads.
 const bus=(id,a,b,label,codes,trim=0)=>{
   const road=highway(...codes)
   if(trim){
     const [u,v]=road.at(-1),[x,z]=road.at(-2)
     const ratio=trim/Math.hypot(u-x,v-z)
     if(ratio<=0||ratio>1)throw Error('invalid layby')
     road[road.length-1]=[mix(u,x,ratio),mix(v,z,ratio)]
   }
   return leg(id,a,b,'bus',road,label,7.4,{ways:codes.map(Math.abs),illustration:false})
 }
 const south=bus('spring','南门车位','温泉岔口','汤泉路',[-37095166,60095498,839197573,839197572])
 const jade=bus('ciguang','温泉岔口','慈光阁停车位','慈光阁方向',[60095486])
 const cloud=bus('cloudbus','温泉岔口','云谷寺停车位','云谷寺方向',[-297010898,-1077418155,-1077418156,-133585973,-704767868,-704767869])
 const pine=bus('pinebus','北门车位','松谷停车位','松谷方向',[288295147,1408394998,1408394997],10.56)
 supports(edges,nodes)
 transfer(south,false,'南门上客处','south-stop',false)
 transfer(pine,false,'北门上客处','north-stop',false)
 transfer(jade,true,'慈光阁车场','jade-stop',true)
 transfer(cloud,true,'云谷寺车场','cloud-stop',true)
 const footpath=transfer(pine,true,'松谷车场','pine-stop',true)
 leg('pine-walk','松谷车场','北门登山步道','approach',[pin('松谷车场'),footpath.at(5.2,-5.62,.151),footpath.at(4.31,-9.59,.102),footpath.at(2.32,-10.718,.024),pin('北门登山步道')],'登山口',2.25)
 const bottom={east:base,yuping:mark('慈光阁站',7.1),yungu:mark('云谷寺站',6)}
 for(const l of lines.filter(l=>l.kind==='lift')){
   const [lo,hi]=l.ends
   const restricted=database.lifts.find(q=>q.name===l.name)?.limited
   if(restricted||!bottom[l.id])continue
   const [x,z]=l.xz.at(-1),end=pin(hi)
   const high=[x,z,Math.max(height(x,z)+2.38,end[2])]
   const name=hi+'月台'
   const car=add(lo+'吊厢',hi+'吊厢','lift',cableProfile(l.xz,height,bottom[l.id][2],high[2]),{id:l.id,label:l.name,width:2.2,way:l.object})
   const turnStation=car.pts.find(v=>Math.hypot(v.x-3793.074,v.z+1081.286)<.1)
   if(turnStation)car.corner=turnStation.d
   car.returnLine=car.pts.map(q=>parallelCable(car,q.d))
   const lower=transfer(car,false,lo,l.id+'-board',false)
   const upper=transfer(car,true,name,l.id+'-door',true)
   if(l.id==='east'){
     leg('entry','白亭站前',lo,'platform',[pin('白亭站前'),lower.at(12.11,23.64),lower.at(8.23,22.17),lower.at(4.41,20.862),lower.at(2.338,20.312),lower.at(-.86,18.69),lower.at(-2.41,15.44),lower.at(-2.87,11.134),pin(lo)],'白亭站 · 候车台',4.2)
   }else if(l.id==='yuping'){
     leg('to-jade','慈光阁车场',lo,'approach',[pin('慈光阁车场'),[502.4,4073.2,756.9],[507.308,4070.451,756.9],[505.238,4050.123,756.9],[500.336,4022.842,755.2],[502,4011,754.9],lower.at(-11.35,15,.517),lower.at(-9.21,13.71),lower.at(-4.5,13.61),lower.at(-2.87,10.34),pin(lo)],'慈光阁 · 索道口',4.2)
   }else{
     leg('to-cloud','云谷寺车场',lo,'approach',[pin('云谷寺车场'),lower.at(-21.473,16.83, -3.382),lower.at(-13.7,14.45),lower.at(-5.39,13.62),lower.at(-2.87,10.4),pin(lo)],'云谷寺 · 索道口',4.1)
   }
   const mid=[upper.at(2.574,-8.998),upper.at(3.532,-10.641)]
   if(l.id==='east')mid.push(upper.at(6.99,-12.56),upper.at(10.713,-16.83))
   if(l.id==='yungu')mid.push(upper.at(7.24,-16.881))
   if(l.id==='yuping')mid.push(upper.at(5.91,-10.97))
   leg(l.id+'-exit',name,hi,'platform',[pin(name),...mid,end],hi+' · 出站',1.87)
 }
 // A vertex shared by two modes has exactly one physical endpoint.
 for(const e of edges)for(const [idx,key] of [[0,e.a],[-1,e.b]]){
   const node=nodes.get(key)
   const v=e.pts.at(idx)
   if(gap(v,node)>.000001||Math.abs(node.y-v.y)>.000001){
     v.x=node.x;v.z=node.z;v.y=node.y
     Object.assign(e,measure(e.pts))
   }
 }
 // Keep a level transfer walk on the loading bay before building
 // steps into the approach. Reuse the original plan coordinates.
 for(const id of ['to-jade','to-cloud']){
   const e=byId.get(id),start=e.pts[0]
   const flat=id==='to-jade'?12.65:2.37
   const blend=id==='to-jade'?9.5:7.19
   for(let i=1;i<e.pts.length-1;i++){
     const p=e.pts[i],s=gap(p,start)
     if(s>flat+blend)break
     p.y=mix(start.y,p.y,smooth((s-flat)/blend))
   }
   Object.assign(e,measure(e.pts))
 }
 const pads=alignForks(nodes,edges,height)
 const opened=edges.filter(e=>!e.limited)
 const fastest=(a,b,walkOnly=false)=>{
   if(a===b)return []
   if(!nodes.has(a)||!nodes.has(b))return null
   const cost=new Map([[a,0]]),via=new Map(),wait=new Set([a])
   while(wait.size){
     let v,min=Infinity
     for(const k of wait){if(cost.get(k)<min){v=k;min=cost.get(k)}}
     if(v===b)break
     wait.delete(v)
     for(const segment of nodes.get(v).links){
       const {edge,to}=segment
       if(walkOnly&&!walkable(edge))continue
       const time=min+edge.length/(edge.mode==='lift'?16:edge.mode==='bus'?9:1.72)
       if(time<(cost.get(to)??Infinity)){
         cost.set(to,time);via.set(to,segment);wait.add(to)
       }
     }
   }
   if(!via.has(b))return null
   const path=[]
   for(let v=b;v!==a;v=via.get(v).from)path.unshift(via.get(v))
   return path
 }
 return {edges,nodes,opened,byId,at,fastest,docks,pads}
}

export function parallelCable(edge,d,offset=4.8){
 const p=edge.at(d)
 const span=12
 const a=edge.at(d-span),b=edge.at(d+span)
 const heading=bearing(a,b)
 return {...p,x:p.x+Math.cos(heading)*offset,z:p.z+Math.sin(heading)*offset,heading}
}
export function wirePoint(e,d,other=false){
 const p=e.at(d)
 const q=e.returnLine
 if(other){
   const a=q[p.i],b=q[p.i+1]
   p.x=mix(a.x,b.x,p.t)
   p.z=mix(a.z,b.z,p.t)
   p.heading=a.heading+turn(a.heading,b.heading)*p.t
 }else{
   p.heading=bearing(e.at(d-7.2),e.at(d+7.2))
 }
 return p
}

// 【推断】Join treads at one shared elevation. No extra road or edge. All
// original junction coordinates are retained and grade changes are applied
// through the same continuous centreline used to sample the rail and feet.
function alignForks(nodes,edges,height){
 const pads=[]
 const railEnd=name=>/站$|吊厢$|月台$/.test(name)
 for(const node of nodes.values()){
   if(!node.links.length||!node.links.every(v=>v.edge.mode==='trail')||railEnd(node.key))continue
   const branches=node.links.length
   const end=branches===1
   let needs=branches>2||end
   if(!needs&&branches===2){
     const heading=node.links.map(({edge:e,sign})=>bearing(node,e.at(sign>0?1.85:e.length-1.85)))
     needs=Math.cos(heading[0]-heading[1])>-.476
   }
   if(!needs)continue
   const reach=Math.min(...node.links.map(v=>v.edge.length))
   const limit=Math.max(.546,Math.min(1.81,reach*.426))
   const radius=Math.min(limit,end?1.61:1.312)
   const skirt=radius+.319
   const {x,z}=node
   let y=node.y
   for(let j=0;j<12;j++){
     const d=j*Math.PI/6
     y=Math.max(y,height(x+Math.cos(d)*skirt,z+Math.sin(d)*skirt)+.064)
   }
   node.y=Math.min(y,node.y+1.228)
   node.pad={x,z,y:node.y,name:node.key,radius,skirt,end,links:node.links}
   pads.push(node.pad)
 }
 // Two very short spurs may be one landing. Resolve their levels before
 // sampling either side. No terminal is merged in the routing graph.
 for(const e of edges){
   const a=nodes.get(e.a).pad,b=nodes.get(e.b).pad
   if(a&&b&&a.radius+b.radius+.62>e.length){
     a.y=b.y=Math.max(a.y,b.y)
     nodes.get(e.a).y=a.y;nodes.get(e.b).y=b.y
   }
 }
 for(const e of edges){
   if(e.mode!=='trail')continue
   const a=nodes.get(e.a).pad,b=nodes.get(e.b).pad
   if(!a&&!b)continue
   const length=e.length,values=[0,length]
   for(const q of e.pts)if(q.d>0&&q.d<length)values.push(q.d)
   if(a&&a.radius<length)values.push(a.radius)
   if(b&&b.radius<length)values.push(length-b.radius)
   values.sort((x,y)=>x-y)
   const array=[]
   for(const d of values){
     const p=e.at(d)
     const lift=(n,v)=>{
       if(!n)return
       const delta=v-n.radius
       if(delta<=.01)p.y=n.y
       else p.y=Math.max(p.y,n.y-delta*.562)
     }
     lift(a,d);lift(b,length-d)
     const settle=(pad,span)=>{
       if(!pad||span<pad.radius||span-pad.radius>.383)return
       const horiz=Math.max(0,Math.hypot(p.x-pad.x,p.z-pad.z)-pad.radius)
       p.y=clamp(p.y,pad.y-.72*horiz,pad.y+.72*horiz)
     }
     settle(a,d);settle(b,length-d)
     const v={x:p.x,z:p.z,y:p.y}
     if(!array.length||gap(array.at(-1),v)>.003)array.push(v)
     else if(d===length)array[array.length-1]=v
   }
   array[0].y=nodes.get(e.a).y
   array.at(-1).y=nodes.get(e.b).y
   Object.assign(e,measure(array))
   e.apronA=a?.radius||0;e.apronB=b?.radius||0
 }
 return pads
}
