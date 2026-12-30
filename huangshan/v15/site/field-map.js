/* 北向晕渲、道路与三维端同源。官图原方位单独展示，不强行配准经纬度。
 * 静态图与实时游标分层绘制；手势锚点在两指中点，手动拖动即解除跟随。 */
(function(root){
'use strict'
const F=root.HS_FIELD,P=root.HS_PLAN,{cap,dist}=P,TAU=Math.PI*2
const INK='#173f3a',J='#006857',O='#ad4a23',B='#215b87',D='#9a5c09',RED='#9d3025',CREAM='#fffcf2'
const style={sat:J,lift:B,down:B,sun:D,sun2:O,other:'#6853a4'}
const ui="'PingFang SC','Microsoft YaHei','Noto Sans CJK SC',sans-serif"
const labels='黄山东大门 排云型旅 光明顶 东海索道 玉屏索道 太平索道 云谷索道 黄山南大门 黄山北大门 黄山西大门 丹霞峰 西海地轨 西海大峡谷 迎客松 天都峰 莲花峰 十八罗汉峰站 石笋矼 北海 飞来石 白亭站 九天峰站 始信峰 黑虎松 百步云梯 玉屏站 白鹅岭站 慈光阁站 松谷站 丹霞站 云谷寺站 猴子观海 排云亭 鳌鱼峰 鳌鱼洞 海心亭 团结松 一线天 步仙桥 曙光亭'.split(' ')
const rank=Object.fromEntries(labels.map((n,i)=>[n,i]))
// 以 1639×2200 预览图为逻辑画布，原图比例映射，手查符号中心，不把示意图当航测数据。
// 东/西门分别认游客中心 i 与钓桥庵步行入口附近；北海认北海宾馆片区。均非检票闸口。
const paperDots={
 '黄山东大门':[1456,704],'东门游客中心':[1456,704],'黄山南大门':[1045,1759],'黄山西大门':[269,957],'黄山北大门':[655,242],
 '白亭站':[1454,758],'九天峰站':[1147,681],'十八罗汉峰站':[1071,736],'排云型旅':[608,808],'丹霞峰':[572,735],
 '北海':[777,780],'始信峰':[868,778],'黑虎松':[821,808],'猴子观海':[746,686],'排云亭':[574,810],'飞来石':[621,918],
 '光明顶':[743,989],'鳌鱼峰':[727,1131],'迎客松':[896,1238],'莲花峰':[772,1180],'天都峰':[986,1351],
 '玉屏站':[813,1215],'慈光阁站':[777,1560],'白鹅岭站':[879,882],'云谷寺站':[1088,1166],'松谷站':[674,424],'丹霞站':[540,786],
 '排云溪站':[491,894],'天海站':[621,1000],'海心亭':[710,1070],'梦笔生花':[807,774]
}
const book=root.HS_PAPER_BOOK
Object.assign(paperDots,book.positions.paper)
const sheets={figure2:['./v14-reference-map.png',1264,1263],paper:['./official-full-preview.jpg',1639,2200],reference:['./ref-2026.png',1231,1204],lines:['./ref-lines.png',1294,890],ink:['./official-route.png',2160,4500]}
function sample(points,u=.5){
 let ds=[0]
 for(let i=1;i<points.length;i++)ds.push(ds[i-1]+dist(points[i-1],points[i]))
 const d=ds.at(-1)*u
 let j=1;while(j<ds.length-1&&ds[j]<d)j++
 const t=(d-ds[j-1])/(ds[j]-ds[j-1]||1),a=points[j-1],b=points[j]
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
}
const tags=Object.fromEntries(P.names.map((k,i)=>[k,sample(F.lifts[i],[.53,.45,.56,.42,.5][i])]))
function create(stage,canvas,cb={}){
 const bg=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),c=bg.getContext('2d',{alpha:false,willReadFrequently:true})
 const screen={w:0,h:0,q:1}
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
 let view={x:0,z:0,k:.05},mode='relief',plate=[],scene='all',plan,st,raf=0,viewFx=null,selected='',lock=false,focused=false
 let twins=[],lastSpots=[],dirty=true,boxes=[],tagsOn=[],pins=[],areas=[],finger=new Map(),origin,picked,baseView,drag=false,lastClick=-1000,overlay={more:false,closure:true,road:true,ridge:true,contours:true,milestones:true,satellite:false}
 const detail=root.HS_DETAIL?.create(wake,t=>cb.error?.(t))
 let sat=false,cut=0,wasSat=false
 const cached={},viewMemo={},pic=()=>cached[mode],q=()=>screen.q
 const narrow=()=>screen.w<600, W=()=>screen.w,H=()=>screen.h
 const point=p=>[(p[0]-view.x)*view.k+W()/2,(p[1]-view.z)*view.k+H()/2]
 const world=(x,y)=>[(x-W()/2)/view.k+view.x,(y-H()/2)/view.k+view.z]
 const position=n=>book.viewPlaces[n]?.c||tags[n]
 let spotlight='',micro=[]
 function spot(name){
   spotlight=name
   cb.book?.(mode,spotlight)
 }
 function circle(c,x,y,r,color,stroke,w=1){
  c.beginPath();c.arc(x,y,r,0,TAU)
  if(color){c.fillStyle=color;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 function round(c,x,y,w,h,r,color,stroke){
  c.beginPath()
  if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)
  if(color){c.fillStyle=color;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke()}
 }
 function text(c,txt,x,y,size,color=INK,weight=600,align='center',halo=null){
  c.font=weight+' '+size+'px '+ui;c.textBaseline='middle';c.textAlign=align
  if(halo){c.strokeStyle=halo;c.lineWidth=3.4;c.lineJoin='round';c.strokeText(txt,x,y)}
  c.fillStyle=color;c.fillText(txt,x,y)
 }
 let indicated=null,restorePoint=null,inkLines=[]
 function locateRule(animate=true){
   if(!indicated||!inkLines.length)return
   // Keep both ends away from the compass, zoom bar and return button.
   // A restriction is traced only on the corresponding source polylines.
   // A tight crop of a shuttered stair tells nothing about its place in the
   // mountain. Include the nearest decision landmarks; west gate is a point,
   // not a fabricated connector to the 12 held approach edges.
   const relate={steps:['鳌鱼洞','莲花亭'],slot:['鳌鱼峰','百步云梯'],north:['排云型旅'],canyon:['排云型旅'],west:['黄山西大门'],tiandu:['迎客松'],lotus:['迎客松']}
   const anchors=(relate[indicated.key]||[]).map(n=>F.p[n]?.c).filter(Boolean)
   const h=H(),w=W(),region=bound(inkLines.flat().concat(anchors))
   const limits=id=>{const n=stage.querySelector('#'+id);return n&&n.offsetHeight?n.getBoundingClientRect():null}
   const bounds=stage.getBoundingClientRect(),tray=limits('ruleTray'),bar=limits('mapbar'),zoom=limits('zoom')
   const top=Math.max(bar?bar.bottom-bounds.top+16:40,Math.min(82,h*.21))
   const bottom=Math.max(tray?bounds.bottom-tray.top+19:54,Math.min(114,h*.26))
   const left=Math.min(w*.17,116),right=Math.max(zoom?bounds.right-zoom.left+16:42,Math.min(w*.23,132))
   let v=fitBox(region,{top,bottom,left,right,max:1.86})
   if(h-top-bottom<80){
     const k=Math.min(v.k,Math.max(21,h-top-bottom)/Math.max(1,region[3]-region[1]))
     v={x:(region[2]+region[0])/2+(right-left)/2/k,z:(region[3]+region[1])/2+(bottom-top)/2/k,k}
   }
   move(v,animate?360:0)
 }
 function focusRule(row){
    if(mode!=='relief')show('relief')
    const pp=row.roads.map(id=>F.net[id].p).concat(row.lines.map(i=>F.lifts[i]))
    if(!pp.length)return
    if(!indicated)restorePoint={view:{...(viewFx?.to||view)},scene,lock,focused,selected,w:W(),h:H()}
    selected='';viewFx=null;lock=false;focused=false;scene='restrictions'
    indicated=row;inkLines=pp
    cb.follow?.(false);cb.rule?.(row);measure();locateRule();wake(true)
 }
 function endRule(back=false){
    if(!indicated)return
    const prior=restorePoint
    inkLines=[];restorePoint=indicated=null;cb.rule?.(null);measure()
    if(back&&prior){
      scene=prior.scene;lock=prior.lock;focused=prior.focused;selected=prior.selected
      cb.follow?.(lock)
      if((W()!==prior.w||H()!==prior.h)&&scene in frames)frameTo(scene,false)
      else move(prior.view,0)
    }else{viewFx=null;if(scene==='restrictions')scene='free'}
    wake(true)
 }
 function drawRule(){
    if(!indicated)return
    const tone={amber:'#9c5306',red:'#a32616',sim:'#72509b'}[indicated.tint]
    const dash=indicated.tint==='amber'?[2,6]:indicated.tint==='sim'?[8,4,2,4]:[8,5]
    c.save();c.fillStyle=sat?'rgba(246,239,199,.32)':'rgba(250,249,229,.405)';c.fillRect(0,0,W(),H())
    // Use the true projected vertices; do not close gaps or round off turns.
    for(const p of inkLines)stroke(c,p,tone+'42',15)
    for(const p of inkLines)stroke(c,p,CREAM,9)
    for(const p of inkLines)stroke(c,p,tone,4.7,dash)
    if(indicated.key==='west'){
       const [x,y]=point(F.p['黄山西大门'].c)
       circle(c,x,y,16,tone+'22',CREAM,3)
       circle(c,x,y,16,'',tone,2.5)
    }
    c.restore()
 }
 // Build a small summed-area table only while a restriction is being
 // inspected. This keeps even the Danxia label clear of the north cable.
 let traceTouch=null
 function reserveTraces(){
    if(!indicated||!inkLines.length)return null
    const size=4,nx=Math.ceil(W()/size)+3,ny=Math.ceil(H()/size)+3
    const sat=new Uint32Array(nx*ny)
    for(const line of inkLines){
      let a=point(line[0])
      for(let j=1;j<line.length;j++){
         const b=point(line[j])
         if(!(Math.max(a[0],b[0])<0||Math.max(a[1],b[1])<0||Math.min(a[0],b[0])>W()||Math.min(a[1],b[1])>H())){
            const dx=b[0]-a[0],dy=b[1]-a[1],m=Math.max(1,Math.ceil(Math.hypot(dx,dy)/3))
            for(let k=0;k<=m;k++){
               const x=Math.floor((a[0]+dx*k/m)/size)+1,y=Math.floor((a[1]+dy*k/m)/size)+1
               if(x>=1&&x<nx&&y>=1&&y<ny)sat[x+nx*y]=1
            }
         }
         a=b
      }
    }
    for(let j=1;j<ny;j++){
       let tally=0
       for(let i=1; i<nx;i++){const pos=i+nx*j;tally+=sat[pos];sat[pos]=sat[pos-nx]+tally}
    }
    return box=>{
       const x0=cap(Math.floor((box[0]-4)/size),0,nx-1),x1=cap(1+Math.floor((box[2]+4)/size),0,nx-1)
       const y0=cap(Math.floor((box[1]-4)/size),0,ny-1)*nx,y1=cap(1+Math.floor((box[3]+4)/size),0,ny-1)*nx
       return sat[x1+y1]+sat[x0+y0]>sat[x1+y0]+sat[x0+y1]
    }
 }
 function ruleState(){
    const bounds=indicated?bound(inkLines.flat().map(point)):[]
    return {traceOverlaps:indicated&&traceTouch?tagsOn.filter(t=>traceTouch(t.box)).map(t=>t.name):[],rule:indicated?.key||'',markedRoads:indicated?.roads||[],markedLifts:indicated?.lines||[],ruleBounds:bounds,displaySize:[W(),H()]}
 }
 function on(p,pad=0){return p[0]>-pad&&p[1]>-pad&&p[0]<W()+pad&&p[1]<H()+pad}
 function bound(line){
  let l=Infinity,b=l,r=-l,t=-b
  for(const a of line){l=Math.min(l,a[0]);b=Math.min(b,a[1]);r=Math.max(r,a[0]);t=Math.max(t,a[1])}
  return [l,b,r,t]
 }
 const bbox=new WeakMap()
 function seen(line,pad=0){
  if(!bbox.has(line))bbox.set(line,bound(line))
  const b=bbox.get(line),a=point(b),d=point(b.slice(2))
  return a[0]<W()+pad&&a[1]<H()+pad&&d[0]>-pad&&d[1]>-pad
 }
 function stroke(c,points,color,width,dashed=[],end=null,upto=-1){
  if(points.length<2||!seen(points,width))return
  c.save();c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dashed);c.lineCap='round';c.lineJoin='round'
  c.beginPath()
  const v=view,dx=W()/2-v.x*v.k,dz=H()/2-v.z*v.k
  const last=upto<0?points.length-1:upto
  let x_,y_
  for(let i=0;i<=last;i++){
   const pt=points[i],x=pt[0]*v.k+dx,y=pt[1]*v.k+dz
   if(i===0)c.moveTo(x,y)
   else if(i===last||Math.abs(x-x_)+Math.abs(y-y_)>.65)c.lineTo(x,y)
   else continue
   x_=x;y_=y
  }
  if(end)c.lineTo(...point(end))
  c.stroke();c.restore()
 }
 function fitBox(box,pad={}) {
  const [x1,z1,x2,z2]=box,{w,h}=screen
  const L=pad.left??(w<520?36:78),R=pad.right??(w<520?48:80),T=pad.top??56,B=pad.bottom??60
  let k=Math.min(Math.max(95,w-L-R)/Math.max(1,x2-x1),Math.max(80,h-T-B)/Math.max(1,z2-z1))
  k=Math.min(k,pad.max||1.8)
  return {x:(x1+x2)/2+(R-L)/2/k,z:(z1+z2)/2+(B-T)/2/k,k}
 }
 const frames={all:[-5300,-4920,8720,5200],core:[-1130,-1080,2100,2220],stay:[-545,-562,60,-112],first:[-514,-1280,8690,310],second:[-730,-630,1450,4130],hotel:[-580,-540,160,-185],city:[1200,2920,3220,5560],canyon:[-1650,-460,90,960]}
 function fullSheet(){
   const p=pic(),f=sheets[mode],w=p?.naturalWidth||f[1],h=p?.naturalHeight||f[2]
   return fitBox([0,0,w,h],{left:12,right:12,top:14,bottom:14,max:1.6})
 }
 function adjust(v){
   const paper=mode!=='relief',min=paper?fullSheet().k:fitBox(frames.all).k*.94
   const k=cap(v.k,min,paper?Math.max(4,fullSheet().k*9):2.3)
   if(paper){
    const img=pic(),f=sheets[mode],w=img?.naturalWidth||f[1],h=img?.naturalHeight||f[2]
    const x=Math.min(w/2,W()/k*.26),z=Math.min(h/2,H()/k*.26)
    return {k,x:cap(v.x,x,w-x),z:cap(v.z,z,h-z)}
   }
   return {x:cap(v.x,-6600,9200),z:cap(v.z,-5500,9300),k}
 }
 function wake(redraw=false){if(redraw)dirty=true;if(!raf)raf=requestAnimationFrame(frame)}
 function move(newView,ms=0){
   if(!newView)return
   const v=adjust(newView)
   if(!ms||reduced()){viewFx=null;view=v}
   else viewFx={from:view,to:v,time:performance.now(),ms}
   wake(true)
 }
 function frame(t){
   raf=0
   if(viewFx){
     const f=viewFx,p=cap((t-f.time)/f.ms,0,1),u=p*p*(3-2*p),a=f.from,b=f.to
     const k=Math.exp(Math.log(a.k)*(1-u)+Math.log(b.k)*u)
     view={x:a.x+(b.x-a.x)*u,z:a.z+(b.z-a.z)*u,k};dirty=true
     if(p>=1){view=b;viewFx=null}else wake()
   }
   if(dirty){paint();dirty=false}
   display()
 }
 function measure(){
   const rr=canvas.getBoundingClientRect()
   areas=Array.from(stage.querySelectorAll('[data-map-block]')).filter(e=>e.offsetWidth&&e.offsetHeight).map(e=>{const r=e.getBoundingClientRect();return [r.left-rr.left-3,r.top-rr.top-3,r.right-rr.left+3,r.bottom-rr.top+3]})
 }
 function resize(){
   const r=stage.getBoundingClientRect(),w=Math.max(1,r.width),h=Math.max(1,r.height),d=Math.min(devicePixelRatio||1,2.3)
   if(w===W()&&h===H()&&screen.q===d)return
   const prior=W()>20;screen.w=w;screen.h=h;screen.q=d
   for(const a of [canvas,bg]){a.width=Math.round(w*d);a.height=Math.round(h*d)}
   measure()
   if(indicated)locateRule(false)
   else if(!prior||scene==='all'||scene==='core'||scene==='stay')frameTo(scene,false)
   else if(lock)leg(false)
   else move(view)
   wake(true)
 }
 function frameTo(which='all',animate=true){
   endRule(false)
   if(spotlight&&mode==='relief')spot('')
   scene=which;focused=false;lock=false;cb.follow?.(false)
   if(mode!=='relief'){
     if(which==='core'&&mode==='paper')move(fitBox([504,659,1020,1285],{left:25,right:29,top:21,bottom:34,max:2}),animate?420:0)
     else move(fullSheet(),animate?360:0)
     return
   }
   let pad={}
   if(which==='all')pad={top:Math.min(73,H()*.17),bottom:Math.min(94,H()*.27),left:Math.min(78,W()*.14),right:Math.min(106,W()*.21)}
   else if(which==='core')pad={top:60,bottom:50,left:52,right:58}
   else if(which==='stay'||which==='hotel')pad={top:68,bottom:66,left:71,right:85}
   let v=fitBox(frames[which]||frames.all,pad)
   if(which==='all')v.x=cap(Math.min(v.x,Math.max(0,11380-W()/v.k/2)),8720-(W()/2-pad.right)/v.k,-5300+(W()/2-pad.left)/v.k)
   move(v,animate?420:0)
 }
 function locate(name,animate=true){
   endRule(false)
   lock=false;scene='locate';cb.follow?.(false)
   if(mode==='paper'||mode==='figure2'){
     const xy=book.source(name,mode)||(mode==='paper'&&paperDots[name])
     if(xy){spot(name);move({x:xy[0],z:xy[1],k:Math.max(1.52,Math.min(mode==='paper'?1.85:1.93,W()/437))},animate?410:0)}
     return
   }
   if(mode==='relief'){
     spot(book.by.has(name)?name:'')
     if(book.isAxis(name)){
       move(fitBox(bound(book.axis.p),{left:46,right:58,top:61,bottom:61,max:1.42}),animate?410:0);return
     }
   }
   if(mode!=='relief')return
   if(P.names.includes(name)){move(fitBox(bound(F.lifts[P.names.indexOf(name)]),{left:76,right:92,top:67,bottom:64}),animate?430:0);return}
   const pos=position(name);if(!pos)return
   move({x:pos[0],z:pos[1],k:Math.max(view.k,Math.min(W()/660,H()/485,1.3))},animate?390:0)
 }
 // 打开地名卡时只平移已定位的点，给短屏上的图钉留空；不改经纬度、
 // 行程跟随、官图、管制高亮或自选步道，也不按卡片位置修改地图方位。
 function clearCardPin(name,card){
   if(!name||!card?.open||scene!=='locate'||indicated||mode!=='relief'||lock||!selected||name!==selected||P.names.includes(name)||!F.p[name])return
   const p=position(name),a=stage.getBoundingClientRect(),b=card.getBoundingClientRect()
   if(!p||!a.width||Math.abs(W()-a.width)>1||Math.abs(H()-a.height)>1)return
   const [x,z]=point(p),rx=b.right-a.left,lx=b.left-a.left,ty=b.top-a.top,by=b.bottom-a.top
   if(x<lx-31||x>rx+31||z<ty-32||z>by+45)return
   let dx=x,dz=z
   if(ty>=116&&(b.width>.65*W()||ty>H()*.29))dz=Math.max(85,Math.min(z,ty-48))
   else if(lx>185)dx=Math.max(80,Math.min(x,lx-65))
   else if(W()-rx>185)dx=Math.min(W()-80,Math.max(x,rx+65))
   else return
   if(Math.hypot(dx-x,dz-z)>.7)move({x:view.x+(x-dx)/view.k,z:view.z+(z-dz)/view.k,k:view.k})
 }
 function manual(){scene='free';lock=false;viewFx=null;cb.follow?.(false)}
 function zoomBy(m,x=W()/2,y=H()/2){
   const p=world(x,y);manual()
   const k=adjust({...view,k:view.k*m}).k
   move({x:p[0]-(x-W()/2)/k,z:p[1]-(y-H()/2)/k,k})
 }
 function guide(a){
   if(!a)return ''
   const b=a.s
   if(b.key==='east'||b.key==='eastdown'){
     const down=b.key==='eastdown',turn=b.track?.turn
     if(!Number.isFinite(turn))return ''
     return a.u<turn*.5?(down?'十八罗汉峰站':'白亭站'):a.u<.5+turn*.5?'九天峰站':down?'白亭站':'十八罗汉峰站'
   }
   if(b.key==='yungu')return a.u<.5?'白鹅岭站':'云谷寺站'
   if(b.key==='yuping')return a.u<.55?'玉屏站':'慈光阁站'
   if(b.where)return b.where
   if(b.names){
    let pts=b.names.filter(n=>paperDots[n]&&F.p[n])
    if(pts.length&&a.pt)return pts.sort((x,y)=>dist(a.pt,F.p[x].c)-dist(a.pt,F.p[y].c))[0]
   }
   return ''
 }
 function leg(animate=true,close=false){
   endRule(false)
   if(spotlight)spot('')
   lock=true;focused=close;scene='leg';cb.follow?.(true)
   if(!st)return
   const {s,pt}=st
   let newView
   if(mode==='paper'){
     const p=paperDots[guide(st)]
     newView=p?{x:p[0],z:p[1],k:Math.max(fine?1.72:.58,Math.min(1.6,W()/535))}:fullSheet()
   }else if(mode!=='relief'){newView=fullSheet()}
   else if(['hotel','check','drop','morning','sleepIn'].includes(s.key))newView=fitBox(frames.hotel,{left:63,right:72,top:65,bottom:58,max:1.55})
   else if(s.key==='sun'||s.key==='firstlight')newView=fitBox([-497,-641,715,116],{left:42,right:65,top:64,bottom:54,max:.97})
   else if(s.key==='south')newView=fitBox([70,1020,1170,1855],{left:35,right:61,top:61,bottom:54})
   else if(s.track){
     const max=s.foot?(narrow()? .94:1.38):.28
     let v=fitBox(bound(s.track.p),{left:narrow()?48:94,right:narrow()?59:97,top:69,bottom:62,max})
     if(close&&pt)v={x:pt[0],z:pt[1],k:s.foot?Math.max(v.k,narrow()? .92:1.22):Math.max(v.k,narrow()? .10:.18)}
     newView=v
   }else if(pt||s.focus){
     const p=pt||s.focus
     newView={x:p[0],z:p[1],k:(s.kind==='接驳'||s.kind==='停')? .15:Math.min(.69,Math.max(.27,Math.min(W()/850,H()/620)))}
   }else newView=fitBox(frames.all,{left:48,right:70,top:66,bottom:60})
   move(newView,animate?410:0)
 }
 function place(a,{fly=false,instant=false}={}){
   if(indicated&&(fly||a?.s!==st?.s||Math.abs((a?.t||0)-(st?.t||0))>.00001||Math.abs((a?.d||0)-(st?.d||0))>.001))endRule(!fly)
   const prior=st,change=prior?.s!==a.s;st=a
   if(change||(a.s?.key==='sun'||a.s?.key==='firstlight')&&Math.floor(prior?.t)!==Math.floor(a.t))dirty=true
   if(fly)leg(!instant,false)
   else if(change&&lock)leg(!instant,focused)
   else if(lock&&!viewFx&&st.pt&&mode==='relief'&&focused){view={x:st.pt[0],z:st.pt[1],k:view.k};dirty=true}
   else if(mode==='paper'&&lock&&guide(prior)!==guide(st))leg(!instant,false)
   wake()
 }
 function select(name){
   if(!indicated&&name===selected)name=''
   if(!indicated&&book.by.has(name)&&(book.source(name,mode)||mode==='relief'&&!st))spot(name)
   selected=name;cb.inspect?.(name);wake(true)
 }
 function update(p){endRule(true);twins=[];plan=p;wake(true)}
 function show(k){
   if(k!==mode){
    endRule(true)
    if(mode==='paper')releasePaper()
    viewMemo[mode]={view,scene,lock};mode=k;selected='';spotlight='';micro=[];cb.inspect?.('')
    if(k!=='relief'&&!cached[k])loadSheet(k)
    const s=viewMemo[k]
    if(s){lock=s.lock;cb.follow?.(lock);scene=s.scene;move(s.view)}
    else frameTo('all',false)
   }
   cb.mode?.(mode);strong();measure();wake(true)
 }
 function loadSheet(k){
   const p=new Image();cached[k]=p
   p.onload=()=>{if(mode===k){if(scene==='all')frameTo('all',false);wake(true)}}
   p.onerror=()=>cb.error?.('此图未能打开，请回到离线地形图。')
   p.src=sheets[k][0]
 }
 // 只在用户主动点「高清」时从同一张官图按 1/4 解码；不做 AI 增强或改动套准。
 // 逻辑坐标仍是 1639 × 2200。重画仅提交可见裁片，切换底图即释放。
 const canRead=!!(root.ImageDecoder&&root.createImageBitmap&&navigator.deviceMemory>=8&&!navigator.connection?.saveData&&root.isSecureContext)
 let fine=null,current=null
 const strong=()=>cb.paper?.({available:canRead,ready:!!fine,loading:!!current})
 function releasePaper(){
   const old=current;current=null
   old?.abort.abort();if(old?.decoder){old.decoder.close();old.decoder=null}
   fine?.close();fine=null;strong()
 }
 root.addEventListener('pagehide',releasePaper)
 async function readPaper(){
   if(mode!=='paper'||!canRead)return
   if(current||fine){releasePaper();wake(true);return}
   const job={abort:new AbortController(),decoder:null};current=job;strong()
   let frame=null,bitmap=null
   try{
     const uri=root.__HH?.blob?.('official-original.jpg')||'./official-original.jpg'
     const response=await fetch(uri,{signal:job.abort.signal,credentials:'same-origin',cache:'force-cache'})
     if(!response.ok)throw Error('response')
     const data=await response.arrayBuffer()
     if(job!==current)return
     if(data.byteLength!==4497750)throw Error('edition')
     const decoder=job.decoder=new ImageDecoder({type:'image/jpeg',data,desiredWidth:3272,desiredHeight:4392})
     frame=(await decoder.decode({frameIndex:0})).image
     if(job!==current)return
     if(frame.displayWidth!==3272||frame.displayHeight!==4392)throw Error('size')
     bitmap=await createImageBitmap(frame)
     if(job!==current||mode!=='paper')return
     fine=bitmap;bitmap=null
     // 全幅时优先让用户看见本段地点；已缩放或正在拖图时不抢焦点。
     if(scene==='leg'&&lock&&!finger.size&&view.k<1.2&&paperDots[guide(st)]){
       leg(true,false)
     }else if(scene==='all'&&!finger.size&&view.k<1.2){
       const [x,z]=paperDots[spotlight||guide(st)]||[705,847]
       manual();move({x,z,k:W()>620?2:1.82},reduced()?0:310)
     }
   }catch(e){
     if(job===current&&mode==='paper')cb.error?.('当前无法解码高清。仍可缩放预览，或保存原图。')
   }finally{
     frame?.close();bitmap?.close();if(job.decoder)job.decoder.close()
     if(job===current){current=null;strong();wake(true)}
   }
 }
 function drawFine(p){
   if(mode!=='paper'||!fine||view.k*q()<1.04)return false
   const [x,z]=point([0,0]),w=p.naturalWidth*view.k,h=p.naturalHeight*view.k
   const left=Math.max(0,x),top=Math.max(0,z),right=Math.min(W(),x+w),bottom=Math.min(H(),z+h)
   if(right<=left||bottom<=top)return false
   const fx=fine.width/w,fz=fine.height/h
   c.drawImage(fine,(left-x)*fx,(top-z)*fz,(right-left)*fx,(bottom-top)*fz,left,top,right-left,bottom-top)
   return true
 }


 function drawSheet(){
   const p=pic()
   c.fillStyle='#e8e5d5';c.fillRect(0,0,W(),H())
   if(p?.naturalWidth){if(!drawFine(p))c.drawImage(p,...point([0,0]),p.naturalWidth*view.k,p.naturalHeight*view.k)}
   else text(c,'在展开底图…',W()/2,H()/2,14)
 }

 function paintRelief(){
   c.fillStyle='#e6ecde';c.fillRect(0,0,W(),H())
   for(const [im,x,z,w,h,i] of plate){
     if(!im.naturalWidth||i>0&&view.k<.13)continue
     const p=point([x,z]);if(p[0]>W()||p[1]>H()||p[0]+w*view.k<0||p[1]+h*view.k<0)continue
     c.globalAlpha=i?cap((view.k-.13)/.12,0,1):1
     const sx=Math.max(0,-p[0]),sy=Math.max(0,-p[1]),sw=Math.min(W()-p[0],w*view.k)-sx,sh=Math.min(H()-p[1],h*view.k)-sy
     if(sw>0&&sh>0){
       const fx=im.naturalWidth/(w*view.k),fz=im.naturalHeight/(h*view.k)
       c.drawImage(im,sx*fx,sy*fz,sw*fx,sh*fz,p[0]+sx,p[1]+sy,sw,sh)
     }
     c.globalAlpha=1
   }
   // Fade at the actual edge of the numerical surface instead of inventing terrain beyond it.
   const tl=point([-11400,-10080]),br=point([11400,10080]),fade=54
   for(const [x,y,xx,yy,l,t,w,h] of [
     [tl[0],0,tl[0]+fade,0,tl[0],0,fade,H()],[br[0],0,br[0]-fade,0,br[0]-fade,0,fade,H()],
     [0,tl[1],0,tl[1]+fade,0,tl[1],W(),fade],[0,br[1],0,br[1]-fade,0,br[1]-fade,W(),fade]]){
      if(l+w<0||t+h<0||l>W()||t>H())continue
      const grad=c.createLinearGradient(x,y,xx,yy);grad.addColorStop(0,'#e6ecde');grad.addColorStop(1,'#e6ecde00');c.fillStyle=grad;c.fillRect(l,t,w,h)
   }
   c.fillStyle=overlay.ridge?'rgba(245,241,219,.058)':'rgba(249,248,230,.84)';c.fillRect(0,0,W(),H())
   if(cut>0){c.save();c.beginPath();c.rect(W()*cut,0,W()*(1-cut),H());c.clip()}
   sat=!!(overlay.satellite&&detail?.satellite(c,view,point,W(),H()))
   if(cut>0){
     c.restore()
     if(sat){
       c.save()
       c.fillStyle='#102e284a';c.fillRect(W()*cut-1,0,4,H())
       c.fillStyle='#f6fbef';c.fillRect(W()*cut,0,2,H())
       c.restore()
     }
   }
   if(sat!==wasSat){cb.satelliteReady?.(sat);wasSat=sat}
   if(overlay.satellite)cb.cloudCenter?.(view.x,view.z,view.k)
   detail?.paint({c,point,seen,view,overlay,st,w:W(),h:H(),sat})
   if(overlay.road){
     for(const p of F.roads){
       stroke(c,p,'rgba(255,255,247,.64)',cap(view.k*5,1,4));stroke(c,p,'rgba(154,123,71,.61)',cap(view.k*3,.62,2))
     }
   }
   const scale=view.k,active=plan?.used||new Set(),ban=new Set(plan?.o.bans||[])
   for(const e of F.net){
     if(e.closed||ban.has(e.id)||active.has(e.id)||!seen(e.p,10))continue
     if(scale<.065&&!overlay.more){
       stroke(c,e.p,'#fffdf1ea',2)
       stroke(c,e.p,sat?'#295c49':'#385f50',.98,scale<.033?[1.6,2.4]:[2.6,2.4])
       continue
     }
     stroke(c,e.p,'rgba(255,255,248,.83)',cap(1+scale*2.8,1.1,4))
     stroke(c,e.p,e.type==='steps'?'#7c7b64':'#5c7664',cap(.85+scale*1.04,.75,2.5),e.type==='steps'?[1.5,3.7]:[3.5,3.3])
   }
   for(let i=0;i<F.lifts.length;i++){
     const p=F.lifts[i],stopped=i>2||plan?.o.stops.includes(P.lifts[i])
     if(stopped&&!overlay.closure&&!indicated)continue
     stroke(c,p,'rgba(255,255,248,.93)',scale>.13?5.2:4.1)
     stroke(c,p,stopped?RED:B,stopped?2.2:(i===0?3.2:2.5),stopped?[6,4]:[])
     if(!stopped)stroke(c,p,'#f7f1db',.72,[2,6])
   }
   if(plan)for(const s of plan.list){
     if(!s.track||!s.foot||s.key==='back')continue
     const color=style[s.flag],line=s.track.p,sw=cap(3.1+view.k*4,3.2,7.3)
     stroke(c,line,'rgba(255,252,231,.96)',sw+3)
     stroke(c,line,color,sw,s.future?[7,5]:[])
     if(plan?.custom&&plan.list.length===2&&s===plan.list[1]){
       const other=plan.list[0],legs=other.track?.legs||[]
       const common=new Set(legs.map(l=>l[4]))
       for(const k of s.track?.legs||[])if(common.has(k[4])){
          const e=F.net[k[4]]
          stroke(c,e.p,color,sw)
          stroke(c,e.p,style[other.flag],sw,[5,7])
       }
     }
     if(view.k>=.1&&s.foot)markDir(line,color)
   }
   if(overlay.closure){
     for(const e of F.net){
       if(!e.closed&&!ban.has(e.id)||!seen(e.p,6))continue
       const unknown=/待核|限向/.test(e.closed)
       stroke(c,e.p,'rgba(255,248,227,.97)',cap(view.k*3+3.1,3.1,7))
       stroke(c,e.p,unknown?'#ac6419':RED,cap(view.k*1.8+1.6,1.7,4.8),unknown?[1.4,4]:[4,3])
       if(ban.has(e.id)||unknown&&view.k>.35){
        const [x,y]=point(sample(e.p))
        circle(c,x,y,8,unknown?'#975619':RED,CREAM,1.7);text(c,unknown?'?':'×',x,y-.5,12,CREAM,700)
       }
     }
   }
   if(st?.s.key==='sun'||st?.s.key==='firstlight')drawBearing()
   micro=indicated?[]:book.marks(c,point,W(),H(),overlay,view.k)
   drawRule();paintLabels()
 }
 function markDir(line,color){
   const pa=sample(line,.58),pb=sample(line,.62),p=point(pa),t=point(pb)
   if(!on(p)||dist(t,p)<2)return
   c.save();c.translate(...p);c.rotate(Math.atan2(t[1]-p[1],t[0]-p[0]))
   c.beginPath();c.moveTo(-4,-3.5);c.lineTo(1,0);c.lineTo(-4,3.5)
   c.lineCap='round';c.lineJoin='round';c.lineWidth=4;c.strokeStyle=color;c.stroke()
   c.lineWidth=1.9;c.strokeStyle=CREAM;c.stroke();c.restore()
 }
 function sunAzimuth(){
   const model=root.HS_DAWN.sky[Math.floor(cap((st?.t??1859)-1440,390,480))-390],r=model[1]*Math.PI/180,d=model[5]
   const a=F.p['丹霞峰'].c
   return {a,p:[a[0]+d*Math.sin(r),a[1]-d*Math.cos(r)],label:Math.round(model[1])+'° · 邻脊'}
 }
 function drawBearing(){
   const {a,p}=sunAzimuth()
   const start=point(a),end=point(p);c.save()
   if(dist(start,end)<47){c.restore();return}
   c.beginPath();c.moveTo(...start);c.lineTo(...end);c.setLineDash([7,5]);c.lineWidth=2;c.strokeStyle='#c88922';c.stroke()
   c.setLineDash([]);circle(c,...end,5,'#c88922',CREAM,2)
   c.restore()
 }
 function icon(c,x,y,k,col,primary=true){
   c.save();c.translate(x,y);c.strokeStyle=col;c.lineWidth=1.5;c.lineCap='round';c.lineJoin='round'
   const fg='#fffdf2'
   const outline=(fill=col,r=9)=>circle(c,0,0,r,fill,'#fffcf1',1.9)
   const path=p=>{c.beginPath();p.forEach(([a,b],i)=>i?c.lineTo(a,b):c.moveTo(a,b));c.stroke()}
   switch(k){
     case 'hotel':
      outline(col,11);c.strokeStyle=fg
      path([[-6,0],[0,-5],[6,0]]);path([[-4,0],[-4,4],[4,4],[4,0]]);path([[0,4],[0,1]]);break
     case 'gate':
      outline(col,8.8);c.strokeStyle=fg
      path([[-5,-3],[5,-3]]);path([[-4,-1],[4,-1]]);path([[-3,-3],[-3,4]]);path([[3,-3],[3,4]]);break
     case 'station':
      round(c,-5.4,-5.4,10.8,10.8,2,col,CREAM);round(c,-2,-2,4,4,.7,CREAM);break
     case 'closure':case 'maybe':
      outline(col,8);text(c,k==='closure'?'×':'?',0,-.6,13,CREAM,800);break
     case 'cable':
      outline(col,9);c.strokeStyle=CREAM
      path([[-5,-4],[5,-5]]);path([[0,-4],[0,-2]])
      round(c,-4.5,-2,9,6.3,1.5,'#fffbea');round(c,-3,-.7,6,2.2,.3,col);break
     case 'peak':
      c.beginPath();c.moveTo(0,-6);c.lineTo(5,4.5);c.lineTo(-5,4.5);c.closePath()
      c.strokeStyle='#fffdf2';c.lineWidth=3.5;c.stroke();c.fillStyle=col;c.fill();break
     case 'junction':circle(c,0,0,3.2,CREAM,col,1.3);break
     case 'sunrise':
      outline(col,9);c.strokeStyle=CREAM;c.lineWidth=1.4
      path([[-5,2],[5,2]]);c.beginPath();c.arc(0,2,3,Math.PI,2*Math.PI);c.stroke()
      path([[0,-5],[0,-3]]);path([[-4,-3],[-3,-2]]);path([[4,-3],[3,-2]]);break
     default:circle(c,0,0,primary?4.6:3.2,col,CREAM,1.65)
   }
   c.restore()
 }
 function intersect(a,b,margin=2){return a[2]+margin>b[0]&&b[2]+margin>a[0]&&a[3]+margin>b[1]&&b[3]+margin>a[1]}
 function inside(b){return b[0]>=7&&b[1]>=7&&b[2]<=W()-7&&b[3]<=H()-6}
 function drawLabel(row){
  const {x,y,w,h,sz,col,k,r,txt}=row,shadow=sat&&x+w>cut*W()
  if(row.name==='光明顶'&&scene==='all'){
    round(c,x,y,w,h,4,'#fff9e6f7','#53736399');text(c,txt,x+w/2,y+h/2-.7,sz,'#183f32',800)
  }else if(k==='hotel'){
    round(c,x,y,w,h,6,col,'#fcfaef');text(c,txt,x+w/2,y+h/2-.7,sz,'#fffbea',700)
  }else if(k==='cable'||k==='gate'){
    round(c,x,y,w,h,5,'rgba(255,253,242,.96)',col+'88')
    text(c,txt,x+w/2,y+h/2-.7,sz,col,750)
  }else if(k==='closure'||k==='maybe'||k==='sunrise'){
    round(c,x,y,w,h,5,k==='closure'?'rgba(255,240,228,.97)':'rgba(255,245,213,.96)',col+'66')
    text(c,txt,x+w/2,y+h/2-.7,sz,col,750)
  }else if(k==='section'){
    text(c,txt,x+w/2,y+h/2-.9,sz,shadow?'#fffbe8':'#40675a',720,'center',shadow?'#18392ce7':'#fffbebd8')
  }else if(shadow){round(c,x,y,w,h,5,'#fffdf0ec');text(c,txt,x+w/2,y+h/2-.7,sz,col,k==='peak'||r<16?800:630)
  }else text(c,txt,x+w/2,y+h/2-.7,sz,col,k==='peak'||r<16?800:630,'center','#fffef0ee')
 }
 function paintLabels(){
  traceTouch=reserveTraces()
  const bucket=[],det=overlay.more,m=screen.w<550,s=view.k,low=s<.08
  const portrait=m&&scene==='all'&&H()>=365&&W()>=300&&s<.035
  // At phone size, keep west-side annotations to the left of the tourism spine.
  // Proposed offsets are in display pixels only. The measured pin never moves.
  const sticky=portrait?{
    '黄山东大门':[-18,27],'黄山西大门':[1,-27],'黄山南大门':[42,0],'黄山北大门':[41,0],
    '排云型旅':[-57,15],'光明顶':[30,-20],'丹霞峰':[35,-39],
    '东海索道':[12,-34],'玉屏索道':[-70,28],'太平索道':[-64,-45],'云谷索道':[49,23],'西海地轨':[-63,42],
    '西海片区':[-38,-12],'北海片区':[47,-61],'东海':[99,-50],'后山':[70,49],'前山':[-34,56]
  }:{}
  const priority=st?.s.where||'',activeCue=st?.s.key
  const inPath=root.HS_NEAR?.lines[P.names.indexOf(selected)]|| (['east','eastdown'].includes(activeCue)?['白亭站','九天峰站','十八罗汉峰站']:activeCue==='yungu'?['白鹅岭站','云谷寺站']:activeCue==='yuping'?['玉屏站','慈光阁站']:st?.s.names||[])
  const picked=plan?.custom?new Set(plan.list.flatMap(a=>a.names)):new Set()
  for(const [name,entry] of Object.entries(book.viewPlaces)){
    let {type,c:p,closed}=entry
    const highlighted=name===selected||name===spotlight&&!selected,station=type==='station',gate=type==='gate'
    if(book.extras[name]&&!highlighted&&s<.16&&!det)continue
    if(type==='hotel'&&name!=='排云型旅'&&!det&&!highlighted&&!picked.has(name))continue
    if(type==='junction'&&s<.90&&!highlighted)continue
    if(type==='service'&&s<.35&&!highlighted&&!det)continue
    const [px,py]=point(p);if(!on([px,py],-5))continue
    if(name==='九天峰站')closed=''
    if(['丹霞站','松谷站'].includes(name))closed='年检停运'
    if(name==='西海大峡谷北口'||name==='西海大峡谷南口')closed='冬封，不进入'
    const liftIndex=station?F.lifts.findIndex(way=>dist(way[0],p)<2||dist(way.at(-1),p)<2):-1
    if(liftIndex>=0&&plan?.o.stops.includes(P.lifts[liftIndex]))closed='模拟停运'
    const pending=closed&&/待核|限向/.test(closed)
    const k=closed?(pending?'maybe':'closure'):name==='丹霞峰'?'sunrise':type
    const r=rank[name]??(type==='peak'?40:type==='station'?45:type==='service'?72:type==='junction'?80:55)
    const pri=indicated?.names.includes(name)?-200+indicated.names.indexOf(name):highlighted?-105:priority===name?-80:inPath.includes(name)||picked.has(name)?-60:r
    if(!overlay.closure&&closed&&!indicated)continue
    if(low&&!det&&!gate&&!highlighted&&pri>(m?12:18))continue
    if(s<.17&&!det&&pri>(m?33:52))continue
    const ink=closed?(pending?'#955309':RED):type==='hotel'?J:station?B:k==='sunrise'?D:INK
    let txt={
      '黄山西大门':'西大门 · 关','百步云梯':'主梯待核','一线天':'一线天 · 限向','莲花峰':'莲花峰 · 轮休','天都峰':'天都峰 · 冬封',
      '西海大峡谷':'西海大峡谷 · 冬封','排云型旅门前岔路':'门前岔路','排云亭方向岔路':'排云亭方向','排云亭东侧岔路':'亭东岔路'
    }[name]||name.replace(/^黄山(.)大门$/, '$1大门')
    if(name==='黄山东大门')txt=m?'东门方向':'东大门方向'
    if(name==='东门游客中心')txt='东门游客中心 · 区域'
    if(name==='九天峰站'&&(s>.15||activeCue==='east'||selected==='东海索道'))txt='九天峰 · 转角'
    if(name==='丹霞站'&&s>.10)txt='丹霞站 · 停'
    if(name==='松谷站'&&s>.10)txt='松谷站 · 停'
    if(low&&m&&name==='黄山西大门')txt='西门·关'
    const size=name==='排云型旅'?(m?13:15):gate?(m?12:14):pri<20?(m?11.8:13.5):(m?11.3:12.5)
    bucket.push({name,k,pri,r,txt,sz:size,col:ink,px,py,type,closed})
  }
  for(const [i,name] of P.names.entries()){
    const pos=tags[name],[px,py]=point(pos)
    if(!on([px,py],-6))continue
    const stopped=i>2||plan?.o.stops.includes(P.lifts[i])
    if(stopped&&!overlay.closure&&!indicated)continue
    const r=rank[name],pri=indicated?.names.includes(name)?-200+indicated.names.indexOf(name):selected===name?-103:priority===name?-75:r
    const txt=stopped?name+(m&&low?'·停':' · 停'):name
    bucket.push({name,k:stopped?'closure':'cable',pri,r,txt,sz:m?11.8:13.2,col:stopped?RED:B,px,py,closed:stopped})
  }
  if(activeCue==='sun'||activeCue==='firstlight'){
    const solar=sunAzimuth(),p=point(solar.p)
    if(on(p))bucket.push({name:'观测方向',k:'maybe',pri:-65,r:0,txt:solar.label,sz:12,col:'#a06213',px:p[0],py:p[1]})
  }
  for(const [name,x,z] of [['北海片区',819,-1085],['西海片区',-1122,-901],['东海',2370,-130],['后山',2014,970],['前山',-353,2052]]){
    const p=point([x,z])
    if(!on(p)||s>.28)continue
    const compass={'北海片区':[1,-1],'西海片区':[-1,-1],'东海':[1,-1],'后山':[1,1],'前山':[-1,1]}[name]
    const txt=name.slice(0,2)
    bucket.push({name,k:'section',r:86,pri:86,txt:txt[0]+' '+txt[1],sz:m?12.3:15,col:INK,px:p[0],py:p[1],compass})

  }
  if(detail)bucket.push(...detail.markers)
  if(indicated){
    // Local context remains, but ancillary minor facilities no longer cover the traced line.
    for(let i=bucket.length-1;i>=0;i--){
      const b=bucket[i]
      if(b.pri< -190)continue
      if(b.type==='junction'||b.k==='section'||b.noninteractive||b.pri>61&&view.k<.36)bucket.splice(i,1)
    }
  }
  bucket.sort((a,b)=>a.pri-b.pri)
  let used=areas.concat([[4,H()-36,130,H()-3],[W()-207,H()-20,W()-4,H()-3]])
  const icons=[],draw=[]
  for(const o of bucket){
   const x=o.px,y=o.py
   const rad=o.k==='hotel'?11:['gate','cable','closure','sunrise','maybe'].includes(o.k)?9:o.type==='station'?5:4
   const box=[x-rad-1,y-rad-1,x+rad+1,y+rad+1]
   const blocked=used.some(q=>intersect(q,box,0))
   const iconVisible=o.k!=='section'&&!blocked&&!icons.some(p=>intersect(p.box,box,-1))
   if(iconVisible){icons.push({box,o});o.drawIcon=true}
   else if(o.pri>15&&o.k!=='section')continue
   if(blocked&&o.pri>2&&o.k!=='section'&&o.type!=='gate')continue
   draw.push(o)
  }
  const wanted={
    '排云型旅':'lt','丹霞峰':'t','黄山东大门':'t','黄山南大门':'r','黄山北大门':'r','黄山西大门':'t','光明顶':'r','天都峰':'r','迎客松':'r','玉屏站':'l','玉屏索道':'l','云谷索道':'r','西海地轨':'l','西海大峡谷':'l','东海索道':'t','太平索道':'l','十八罗汉峰站':'t','白亭站':'b','黑虎松':'r','北海':'t','飞来石':'l','莲花峰':'l','始信峰':'t','石笋矼':'r','丹霞站':'l','九天峰站':'t'
  }
  const order=['r','l','t','b','rt','lt','rb','lb']
  for(const o of draw){
   c.font='700 '+o.sz+'px '+ui
   const compact=['sight','peak','junction','station','service','section','aux'].includes(o.k)
   const w=Math.ceil(c.measureText(o.txt).width)+(compact?7:15),h=Math.ceil(o.sz)+(compact?6:12),px=o.px,py=o.py
   let dirs=[wanted[o.name]||'r',...order],choice=null
   if(sticky[o.name]){
     const [ox,oy]=sticky[o.name]
     let best=null
     for(const i of [0,-6,6,-14,14,-25,25,-39,39,-56,56])for(const j of [0,-6,6,-14,14,-25,25,-39,39]){
       const x=Math.round(cap(px+ox-w/2+i,8,W()-8-w)),y=Math.round(cap(py+oy-h/2+j,8,H()-7-h))
       const box=[x,y,x+w,y+h],ex=cap(px,x,x+w),ey=cap(py,y,y+h)
       if(!inside(box)||traceTouch?.(box)||used.some(a=>intersect(a,box,2)))continue
       if(o.k!=='section'&&intersect(box,[px-8,py-8,px+8,py+8],0))continue
       if(icons.some(({box:a,o:z})=>z!==o&&intersect(a,box,2)))continue
       let cross=0
       if(o.k!=='section')for(let f=.1;f<.96;f+=.1){
        const q=[px+(ex-px)*f,py+(ey-py)*f]
        if(used.some(a=>q[0]>a[0]&&q[0]<a[2]&&q[1]>a[1]&&q[1]<a[3]))cross++
       }
       const penalty=Math.hypot(i,j)+.13*Math.hypot(px-ex,py-ey)+cross*24
       if(!best||best.penalty>penalty)best={...o,x,y,h,w,box,penalty,ex,ey}
       if(penalty<4)break
     }
     if(best){
       tagsOn.push(best);used.push(best.box)
       if(best.k!=='section'&&!o.noninteractive)boxes.push([best.box,o.name])
       continue
     }
   }
   if(o.k==='section'){
     const [a,b]=o.compass
     const gap=low?m?16:34:0
     // One label per broad area, not a point, and never above an active marker or control.
     for(const [nx,ny] of [[a,b],[a,b*.6],[a*.45,b],[a,.07*b],[a*.08,b]]){
       let blocked=false
       for(let r=gap;r<(low?m?102:116:45);r+=6){
         const x=Math.round(px+r*nx-w/2),y=Math.round(py+r*ny-h/2),box=[x,y,x+w,y+h]
         if(!inside(box)||used.some(q=>intersect(q,box,5))||icons.some(i=>intersect(i.box,box,4)))continue
         const score=r+2.8*(1-Math.abs(nx*ny))
         if(!choice||score<choice.penalty)choice={...o,x,y,h,w,box,penalty:score,ex:x+w/2,ey:y+h/2}
         break
       }
     }
     if(choice){tagsOn.push(choice);used.push(choice.box)}
     continue
   }
   const first=o.k==='section'?0:o.k==='hotel'?15:compact?10:12
   const radii=o.k==='section'?[0]:o.pri<4?[first,25,45,67,89,115,142]:o.pri<15?[first,24,42,58,74,86,102,112,127]:o.pri<31?[first,24,43]:[first,22]
   for(const radius of radii){
    for(const d of dirs){
     let left=d.includes('r')?px+radius:d.includes('l')?px-radius-w:px-w/2,top=d.includes('t')?py-radius-h:d.includes('b')?py+radius:py-h/2
     if(o.k==='section'){left=px-w/2;top=py-h/2}
     if(o.pri<15||o.type==='gate'){left=cap(left,8,W()-8-w);top=cap(top,8,H()-7-h)}
     const x=Math.round(left),y=Math.round(top),box=[x,y,x+w,y+h]
     if(!inside(box)||traceTouch?.(box)||used.some(a=>intersect(a,box,2)))continue
     if(o.k!=='section'&&intersect(box,[px-8,py-8,px+8,py+8],0))continue
     if(icons.some(({box:a,o:z})=>z!==o&&intersect(a,box,2)))continue
     const ex=cap(px,x,x+w),ey=cap(py,y,y+h)
     let cross=0
     for(let f=.1;f<.98;f+=.13){
       const q=[px+(ex-px)*f,py+(ey-py)*f]
       if(used.some(a=>q[0]>a[0]-1&&q[0]<a[2]+1&&q[1]>a[1]-1&&q[1]<a[3]+1))cross++
     }
     const orient=low&&m&&((o.name==='西海地轨'||o.name==='玉屏索道')&&ex>=px?150:(o.name==='云谷索道'||o.name==='东海索道')&&ex<px?64:0)
     const penalty=orient+cross*82+Math.hypot(px-ex,py-ey)+(d===dirs[0]?0:4)+((d.length===2&&d!==dirs[0])?1:0)
     if(!choice||penalty<choice.penalty)choice={...o,x,y,h,w,box,penalty,ex,ey}
     if(!cross&&d===dirs[0])break
    }
    if(choice&&choice.penalty<=radius+8)break
   }
   if(!choice||choice.penalty>130&&o.pri>4&&o.type!=='gate'&&o.name!=='西海地轨')continue
   tagsOn.push(choice);used.push(choice.box)
   if(choice.k!=='section'&&!choice.noninteractive)boxes.push([choice.box,o.name])
  }
  detail?.finish({c,w:W(),h:H(),text,round,circle,used:used.concat(icons.map(i=>i.box)),intersect,sat,point,st})
  for(const o of tagsOn){
    if(o.k==='section'||o.name!=='光明顶'&&Math.hypot(o.ex-o.px,o.ey-o.py)<14&&o.drawIcon)continue
    c.beginPath();c.moveTo(o.px,o.py);c.lineTo(o.ex,o.ey)
    c.strokeStyle='#fbfaeaed';c.lineWidth=2.8;c.stroke();c.strokeStyle=o.col;c.lineWidth=.95;c.stroke()
    if(!o.drawIcon)circle(c,o.px,o.py,2.1,o.col,CREAM,1)
  }
  for(const {o} of icons){
   const shown=tagsOn.some(t=>t.name===o.name)
   if(!shown&&low&&o.type!=='gate'&&o.k!=='cable')continue
   if(o.name===selected)circle(c,o.px,o.py,17,'#fff3bf7d',o.col,1.2)
   icon(c,o.px,o.py,o.k,o.col,o.pri<30)
   if(!o.noninteractive)pins.push([[o.px,o.py],o.name])
  }
  for(const o of tagsOn)drawLabel(o)
 }

 function paint(){
   c.setTransform(q(),0,0,q(),0,0)
   boxes=[];pins=[];tagsOn=[];c.clearRect(0,0,W(),H())
   if(mode==='relief')paintRelief();else drawSheet()
   if(mode==='relief'){
    const scale=[10,20,25,50,75,100,200,250,500,750,1000,2000,3000,5000].filter(v=>v*view.k<=Math.min(96,W()*.19)).at(-1)||10
    const width=scale*view.k
    round(c,11,H()-36,width+16,29,4,'rgba(253,251,239,.81)')
    text(c,(scale>=1000?scale/1000+' km':scale+' m'),19+width/2,H()-25,10,INK,700)
    c.strokeStyle=INK;c.lineWidth=1.5;c.beginPath();c.moveTo(19,H()-17);c.lineTo(19,H()-13);c.lineTo(19+width,H()-13);c.lineTo(19+width,H()-17);c.stroke()
   }
 }
 function display(){
  lastSpots=[]
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(bg,0,0)
  ctx.setTransform(q(),0,0,q(),0,0)
  if(indicated)return
  if(spotlight){
    book.highlight(ctx,point,spotlight,mode)
    if(mode!=='relief')return
  }
  if(!st){
   if(twins.length&&mode==='relief'){
     const markers=twins.filter(Boolean).map(x=>({...x,p:point(x.pt)})).filter(x=>on(x.p,30))
     const together=markers.length===2&&dist(markers[0].p,markers[1].p)<29
     const used=tagsOn.map(t=>t.box).concat(areas)
     const spots=[]
     for(const [i,m] of markers.entries()){
       const [x,y]=m.p,w=style[m.flag]
       const dx=i?1:-1
       const candidates=together?[]:[[0,0]]
       for(const radius of [24,34,46,58]){
         for(const theta of [-45,-90,0,45,90,-135,135,180]){
            const a=theta*Math.PI/180
            candidates.push([dx*Math.cos(a)*radius,Math.sin(a)*radius])
         }
       }
       const score=([a,b])=>{
          const d=[x+a-14,y+b-14,x+a+14,y+b+14]
          let s=inside(d)?0:500
          if(Math.hypot(a,b)>0&&Math.min(...markers.map(t=>dist(t.p,[x+a,y+b])))<19)s+=400
          s+=used.reduce((n,z)=>n+(intersect(d,z)?85:0),0)
          if(spots.some(t=>dist(t.b,[x+a,y+b])<30))s+=500
          return s+Math.hypot(a,b)
       }
       let v=Infinity,best=[0,0]
       for(const p of candidates){const s=score(p);if(s<v){v=s;best=p;if(s===0)break}}
       const [a,b]=best
       spots.push({a:m.p,b:[x+a,y+b],w,key:m.key})
     }
     for(const {a,b,w} of spots)if(dist(a,b)>1){
       ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=CREAM;ctx.lineWidth=3.8;ctx.stroke()
       ctx.strokeStyle=w;ctx.lineWidth=1.7;ctx.stroke()
       circle(ctx,...a,3.5,w,CREAM,1.5)
     }
     for(const {b,w,key} of spots){
       circle(ctx,...b,12,w,CREAM,2.2)
       text(ctx,key,b[0],b[1]+.6,13,CREAM,850)
     }
     lastSpots=spots.map(t=>[t.key,...t.b])
   }
   return
  }
  if(mode!=='relief'){
    if(mode==='paper'){
      const p=paperDots[guide(st)]
      if(p){const xy=point(p);circle(ctx,...xy,14,'#f9b84329','#fffbea',5);circle(ctx,...xy,14,null,J,2.4)}
    }
    return
  }
  if(!st.pt||st.s.halt||st.s.gap)return
  const [x,y]=point(st.pt)
  if(st.s.track)stroke(ctx,st.s.track.p,'rgba(255,255,234,.91)',1.65,[],st.pt,st.idx)
  if(!on([x,y],25))return
  const col=style[st.s.flag]||INK
  circle(ctx,x,y,15,'#fffbe197','#ffffffb0',1.3)
  circle(ctx,x,y,10.5,col,'#fffcf1',2.2)
  if(st.s.track){
   ctx.save();ctx.translate(x,y);ctx.rotate(st.angle);ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5.5,5);ctx.lineTo(0,2.6);ctx.lineTo(-5.5,5);ctx.closePath();ctx.fillStyle='#fff8d8';ctx.fill();ctx.restore()
  }else circle(ctx,x,y,4.4,'#ffcb60')
 }
 function find(x,y){
  if(mode!=='relief')return book.symbols(mode,point,x,y,view.k,spotlight)
  if(indicated){
    for(const id of indicated.roads)if(near(F.net[id].p))return '!'+id
    for(const i of indicated.lines)if(near(F.lifts[i]))return P.names[i]
  }
  const b=boxes.find(([b])=>x>=b[0]-2&&x<=b[2]+2&&y>=b[1]-2&&y<=b[3]+2)
  if(b)return b[1]
  let closest=17,hit=''
  for(const [p,n] of pins){const d=Math.hypot(x-p[0],y-p[1]);if(d<closest){closest=d;hit=n}}
  if(hit&&closest<6)return hit
  for(const [p,n] of micro){
   const d=Math.hypot(x-p[0],y-p[1])
   if(d<Math.min(closest,view.k<.1?7:10)){hit=n;closest=d}
  }
  if(hit)return hit
  function near(line){
   if(!seen(line,13))return false
   for(let i=0;i<line.length-1;i++){
     const [ax,ay]=point(line[i]),[bx,by]=point(line[i+1]),dx=bx-ax,dy=by-ay
     const t=cap(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1)
     if(Math.hypot(x-ax-t*dx,y-ay-t*dy)<8)return true
   }
   return false
  }
  if(overlay.closure){
    for(const e of F.net)if((e.closed||plan.o.bans.includes(e.id))&&near(e.p))return '!'+e.id
  }
  for(let i=0;i<F.lifts.length;i++)if(near(F.lifts[i])&&(!plan?.o.stops.includes(P.lifts[i])&&i<3||overlay.closure))return P.names[i]
  if(view.k>=.15||plan?.custom)for(const e of F.net)if(!e.closed&&!plan?.o.bans.includes(e.id)&&near(e.p))return ':'+e.id
  return ''
 }
 function gesture(e){
  const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]
 }
 function resetDrag(){
  const [a,b]=[...finger.values()]
  if(!a)return
  origin=b?[(a[0]+b[0])/2,(a[1]+b[1])/2,dist(a,b)]:a
  picked=world(...origin);baseView={...view}
 }
 canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||finger.size>=2)return
    canvas.setPointerCapture(e.pointerId);finger.set(e.pointerId,gesture(e))
    if(finger.size===1)drag=false;else{drag=true;manual()}
    resetDrag()
 })
 canvas.addEventListener('pointermove',e=>{
   if(!finger.has(e.pointerId)){
     if(e.pointerType==='mouse'){
       const n=find(...gesture(e))
       canvas.style.cursor=n?'pointer':'grab'
       const label=book.by.get(n)?.name||''
       if(canvas.title!==label)canvas.title=label
     }
     return
   }
   const p=gesture(e);finger.set(e.pointerId,p);const [a,b]=[...finger.values()]
   if(!drag&&dist(p,origin)<4)return
   if(!drag){drag=true;manual();canvas.style.cursor='grabbing'}
   const now=b?[(a[0]+b[0])/2,(a[1]+b[1])/2]:p
   const k=b?adjust({...view,k:baseView.k*dist(a,b)/(origin[2]||1)}).k:baseView.k
   move({x:picked[0]-(now[0]-W()/2)/k,z:picked[1]-(now[1]-H()/2)/k,k})
 })
 function release(e){
   if(!finger.has(e.pointerId))return
   const p=gesture(e)
   if(finger.size===1&&!drag&&e.type==='pointerup'){
     const n=find(...p)
     if(n)select(n)
     else if(performance.now()-lastClick<315)zoomBy(1.8,...p)
     else {if(selected){selected='';cb.inspect?.('');wake(true)}lastClick=performance.now()}
   }
   finger.delete(e.pointerId);resetDrag();canvas.style.cursor='grab'
 }
 for(const key of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(key,release)
 canvas.addEventListener('wheel',e=>{
   if(e.ctrlKey){e.preventDefault();zoomBy(Math.exp(-cap(e.deltaY,-80,80)*.006),...gesture(e));return}
   if(cb.wheel?.(e)){e.preventDefault();return}
   e.preventDefault();zoomBy(Math.exp(-cap(e.deltaY*(e.deltaMode===1?16:1),-120,120)*.0025),...gesture(e))
 },{passive:false})
 canvas.addEventListener('keydown',e=>{
  if(e.key==='+'||e.key==='=')zoomBy(1.5)
  else if(e.key==='-')zoomBy(1/1.5)
  else if(e.key==='Home')frameTo('all')
  else if(e.key.startsWith('Arrow')){
   e.preventDefault();manual()
   const p=world(W()/2+(e.key==='ArrowLeft'?-66:e.key==='ArrowRight'?66:0),H()/2+(e.key==='ArrowUp'?-66:e.key==='ArrowDown'?66:0))
   move({x:p[0],z:p[1],k:view.k})
  }
 })
 new ResizeObserver(resize).observe(stage)
 plate=root.HS_PLATES.map(([src,x,z,w,h],i)=>{
   const a=new Image()
   a.onload=()=>wake(true);a.onerror=()=>cb.error?.('晕渲底图读取失败，仍可查看路网。')
   a.src='./'+src;return [a,x,z,w,h,i]
 })
 resize()
 function blank(r){
   endRule(false)
   st=null;selected='';spotlight='';lock=false;focused=false;viewFx=null;scene='free';plan=r
   cb.follow?.(false);wake(true)
 }
 function fitRoutes(routes){
   endRule(false)
   if(!routes.length){frameTo('all',false);return}
   scene='routes';lock=false;cb.follow?.(false)
   move(fitBox(bound(routes.flat()),{left:narrow()?54:100,right:narrow()?68:113,top:88,bottom:94,max:1.42}),0)
 }
 return {readPaper,clearCardPin,paperGuide:(pos=st)=>spotlight||guide(pos),focusRule,endRule,blank,fitRoutes,resize,show,choose:select,locate,leg,frameTo,zoom:zoomBy,draw:place,setPlan:update,
  get spotlight(){return spotlight},duo:cells=>{twins=cells;wake()},clear:()=>{selected='';wake(true)},unlock:manual,
  swipe:value=>{cut=cap(value||0,0,.92);measure();wake(true)},layer:(k,b)=>{overlay[k]=!!b;wake(true)},get mode(){return mode},get lock(){return lock},get focus(){return focused},get scene(){return scene},
  diagnostics:()=>({...ruleState(),paperSymbol:mode==='paper'?spotlight||guide(st):'',spotlight,paper:fine?[fine.width,fine.height]:null,mode,view,scene,sat,cut,spots:lastSpots,twins:twins.filter(Boolean).map(t=>[t.key,...point(t.pt)]),labels:tagsOn.map(z=>[z.name,z.box]),pins,pointer:st?.pt?point(st.pt):null,areas,loaded:plate.map(r=>!!r[0].naturalWidth)}),
  paneAt:n=>position(n)?point(position(n)):null,update:()=>{measure();wake(true)}}
}
root.HS_MAP={create,style,labels,paperDots}
})(window);

