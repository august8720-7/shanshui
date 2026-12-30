
import {clamp,gateKey,shortName} from './h-graph.mjs'
/* The overhead layer is an explicitly cartographic overlay on the same WebGL
   world. It never patches terrain or inserts a graph segment. */
const DEG=Math.PI/180,homeBox=[-5510,-5280,9030,5670],prior={gate:0,hotel:1,peak:2,sight:4,station:5,service:9,vignette:8}
const keys=new Set(['排云型旅','西海大峡谷','光明顶','丹霞峰','迎客松','飞来石','北海','始信峰','石笋矼','十八罗汉峰站','莲花峰','白鹅岭站','白亭站'])
const rank=(p)=>p.name==='排云型旅'?-4:p.name==='西海大峡谷'?-3:p.kind==='gate'?-2:(prior[p.kind]??7)
const dom=(tag,a={})=>Object.assign(document.createElement(tag),a)
const rowPos=(q,b)=>[clamp(q.x,b[0],b[2]),clamp(q.z,b[1],b[3])]
const posNear=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export function overlook({T,V,camera,height,graph,catalog,roads,lines,canvas,deck,markers,quieter,pickPlace,pickRoad,inspect,notify}){
  let on=false,hot=null,mapHere=null,changed=true,half=2600,goal=2600,fit=0,origin=V(),aimAt=V(),ray=V(),lastMatrix='',points=[],dots=[],ghost=null,arrival=null,fraction=1
  const buttons=new Map()
  let w=1,h=1,r=1,nextDraw=0,preview=null,commit=null,scrollTimer=0
  const painter=deck.getContext('2d')
  const names=catalog.filter(o=>o.kind!=='junction').sort((a,b)=>rank(a)-rank(b)||a.name.localeCompare(b.name,'zh-CN'))
  for(const p of names){
    const b=dom('button',{className:'hsH-pin',type:'button',title:'查看 '+p.name})
    b.dataset.point=p.name
    b.dataset.kind=p.kind
    b.setAttribute('aria-label','在三维中查看 '+p.name)
    b.textContent=shortName(p.name)
    b.onclick=()=>{if(on&&!preview?.painted&&!commit?.painted)pickPlace(p.name)}
    b.hidden=true
    markers.append(b);buttons.set(p.name,b)
  }
  function autofit(){
    const a=Math.max(.30,innerWidth/innerHeight)
    return Math.max((homeBox[2]-homeBox[0])/(2*a),(homeBox[3]-homeBox[1])*.51)+Math.min(710,420/a)
  }
  function home(reset=true){
    fit=autofit()
    const x=(homeBox[0]+homeBox[2])*.5,z=(homeBox[1]+homeBox[3])*.5,y=height(x,z)
    aimAt.set(x,Number.isFinite(y)?y:790,z);goal=fit
    if(reset){origin.copy(aimAt);half=goal}
    changed=true
  }
  function begin(where,prior=null){
    clearInput();ghost=null;mapHere=where;on=true;deck.hidden=markers.hidden=false;hot=null;nextDraw=0;home(true)
    arrival=prior&&!quieter.matches&&prior.target&&prior.eye&&Number.isFinite(prior.half)&&prior.half>0?{...prior,t:0}:null
    fraction=arrival ? .13 : 1
    deck.style.opacity=String(fraction);markers.style.opacity=String(fraction)
  }
  function end(){
    clearInput();on=false;hot=null;ghost=null;arrival=null;fraction=1
    deck.hidden=markers.hidden=true
    for(const button of buttons.values())button.hidden=true
    painter?.clearRect(0,0,deck.width,deck.height)
    lastMatrix='';changed=true
    canvas.classList.remove('hsH-overHit');points=[];dots=[]
  }
  function nearHere(){
    clearInput();if(!mapHere)return home(false)
    aimAt.set(mapHere.x,height(mapHere.x,mapHere.z),mapHere.z)
    goal=clamp(Math.min(fit*.2,610),145,fit)
    changed=true
  }
  function setDims(){
    const dpr=Math.min(2,devicePixelRatio||1);w=innerWidth;h=innerHeight
    if(deck.width!==Math.round(w*dpr)||deck.height!==Math.round(h*dpr)){deck.width=Math.round(w*dpr);deck.height=Math.round(h*dpr);changed=true}
    fit=autofit();r=dpr
  }
  function show(dt,aim){
    if(!on)return null
    const t=quieter.matches?1:1-Math.exp(-Math.max(.001,dt)/.115)
    if(commit){
      origin.copy(aimAt);half=goal
    }else if(!preview){
      const snap=Math.max(.057,half*.00018)
      if(origin.distanceToSquared(aimAt)<snap*snap)origin.copy(aimAt);else origin.lerp(aimAt,t)
      if(Math.abs(goal-half)<snap)half=goal;else half+=(goal-half)*t
    }
    let a=78*DEG,b=0,zoom=half;const center=origin.clone()
    if(arrival){
       const q=arrival,dtReal=Math.max(.001,dt)
       q.t+=dtReal
       fraction=clamp(.13+.87*q.t/.34)
       const t=fraction*fraction*(3-2*fraction),bend=clamp((fraction-.05)/.65)
       const dx=q.eye.x-q.target.x,dz=q.eye.z-q.target.z
       const pitch=Math.max(58*DEG,Math.atan2(q.eye.y-q.target.y,Math.hypot(dx,dz)))
       a=(1-t)*pitch+a*t
       b=(1-t)*Math.atan2(dx,dz)
       center.lerp(q.target,1-t)
       // The relief uses the survey grid. A single elevation cell fills
       // a walk-scale lens, so begin with a legible neighbourhood extent.
       const local=Math.min(half,Math.max(285,q.half))
       zoom=Math.exp(Math.log(local)*(1-t)+Math.log(half)*t)
       deck.style.opacity=String(bend);markers.style.opacity=String(bend)
       if(fraction>=1){arrival=null;deck.style.opacity=markers.style.opacity='1'}
    }
    const radius=zoom/Math.tan(17*DEG),flat=Math.cos(a)*radius
    const H=height(center.x,center.z)
    const target=V(center.x,Math.max(Number.isFinite(H)?H:center.y,center.y)+.55,center.z)
    const eye=V(target.x+Math.sin(b)*flat,target.y+Math.sin(a)*radius,target.z+Math.cos(b)*flat)
    aim(target,eye)
    return {iso:1,first:0,half:zoom,fov:34,distance:eye.distanceTo(target)}
  }
  function scrubStart(type='mouse'){
    if(!on||arrival||type!=='mouse'&&type!=='wheel')return false
    if(commit){preview=commit;commit=null}
    if(!preview){
       preview={type,target:origin.clone(),scale:half,painted:false}
       aimAt.copy(origin);goal=half
       canvas.style.transformOrigin=deck.style.transformOrigin=markers.style.transformOrigin='0 0'
    }
    preview.type=type
    clearTimeout(scrollTimer)
    return true
  }
  function applyPreview(){
    if(!preview)return
    const z=preview
    const scale=clamp(z.scale/goal,.51,1.93),sine=Math.sin(78*DEG),cosine=Math.cos(78*DEG),ppm=h/(2*goal)
    const xx=(1-scale)*w/2-(aimAt.x-z.target.x)*ppm
    const yy=(1-scale)*h/2+((aimAt.y-z.target.y)*cosine-(aimAt.z-z.target.z)*sine)*ppm
    const tr='matrix('+scale.toFixed(6)+',0,0,'+scale.toFixed(6)+','+xx.toFixed(2)+','+yy.toFixed(2)+')'
    canvas.style.transform=deck.style.transform=markers.style.transform=tr
    canvas.dataset.overlookPreview='true'
    z.painted=true
  }
  function clearPreviewStyles(){
    delete canvas.dataset.overlookPreview
    for(const el of [canvas,deck,markers]){
      el.style.removeProperty('transform')
      el.style.removeProperty('transform-origin')
    }
  }
  function scrubCommit(){
     clearTimeout(scrollTimer)
     if(!preview)return
     if(preview.painted){commit=preview;nextDraw=0;changed=true}
     else clearPreviewStyles()
     preview=null
  }
  function clearInput(){
     clearTimeout(scrollTimer)
     if(preview){aimAt.copy(origin);goal=half}
     preview=commit=null;clearPreviewStyles()
  }
  function zoom(f,at=null,source='auto'){
    if(!on||!Number.isFinite(f)||f<=0)return
    hot=null;canvas.classList.remove('hsH-overHit')
    const compositor=source==='wheel'&&scrubStart('wheel')
    const next=clamp(goal*f,59,Math.min(19500,fit*1.13))
    if(at&&h>1){
      const d=(goal-next)*2/h
      aimAt.x+=(at.x-w/2)*d;aimAt.z+=(at.y-h/2)*d/Math.sin(78*DEG)
      const [x,z]=rowPos(aimAt,[-5890,-5730,9490,6200]);aimAt.set(x,height(x,z),z)
    }
    goal=next;changed=true
    if(compositor){applyPreview();scrollTimer=setTimeout(scrubCommit,84)}
  }
  function pan(dx,dy){
    if(!on)return
    hot=null;canvas.classList.remove('hsH-overHit')
    if(arrival){arrival=null;fraction=1;deck.style.opacity=markers.style.opacity='1'}
    const m=2*goal/Math.max(80,innerHeight)
    aimAt.x-=dx*m;aimAt.z-=dy*m/Math.sin(78*DEG)
    const[x,z]=rowPos(aimAt,[-5890,-5730,9490,6200]);aimAt.set(x,height(x,z),z)
    changed=true
    if(preview)applyPreview()
  }
  function projection(X,Z,Y){
    ray.set(X,Y,Z).project(camera)
    return {x:(ray.x+.1e1)*w*.5,y:(1.-ray.y)*h*.5,z:ray.z}
  }
  function onStage(a,pad=45){return Number.isFinite(a.x+a.y)&&a.x>-pad&&a.y>-pad&&a.x<w+pad&&a.y<h+pad&&a.z>=-1.1&&a.z<=1.01}
  function outsideTogether(a,b){return a.x<0&&b.x<0||a.y<0&&b.y<0||a.x>w&&b.x>w||a.y>h&&b.y>h}
  function paint(){
    if(!on||!painter||fraction<.11||preview)return
    if(commit){clearPreviewStyles();commit=null;changed=true}
    setDims()
    const t0=performance.now()
    if(t0<nextDraw)return
    nextDraw=t0+28
    const k=[w,h,Math.round(half*100),...camera.matrixWorldInverse.elements.map(q=>Math.round(q*1e5)),...camera.projectionMatrix.elements.map(q=>Math.round(q*1e9))].join('/')
    if(!changed&&k===lastMatrix)return
    changed=false;lastMatrix=k
    const c=painter
    c.setTransform(r,0,0,r,0,0);c.clearRect(0,0,w,h)
    const paths=[],poly=[]
    let roadsVisible=0
    for(let [idx,line]of roads.entries()){
      const n=line.pts.length;if(n<2)continue
      const status=graph.closed(line)?'closed':graph.choices(line)?'open':'uncertain'
      const pts=line.pts.map(p=>projection(p.x,p.z,p.y+.28))
      const any=pts.some(p=>onStage(p))
      if(!any&&pts.every((p,i)=>!i||outsideTogether(pts[i-1],p)))continue
      // This projected guide is intentionally readable above the relief.
      const row={road:line,status,pts}
      paths.push(row);roadsVisible++
      for(let i=1;i<n;i++){
         const a=pts[i-1],b=pts[i]
         if(!outsideTogether(a,b))poly.push({idx,i,a,b,line,status})
      }
    }
    points=poly
    c.lineCap='round';c.lineJoin='round'
    function trace(path){
      c.beginPath();for(let i=0;i<path.length;i++){const q=path[i];if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y)}
      c.stroke()
    }
    const s=half>2000?1.8:half>550?2.25:3.05
    c.strokeStyle='rgba(8,36,31,.89)';c.lineWidth=s+1.7
    for(let a of paths)trace(a.pts)
    for(const type of ['uncertain','closed','open']){
      c.lineWidth=s
      c.setLineDash(type==='closed'?[3.5,3.6]:type==='uncertain'?[1.5,3.7]:[])
      c.strokeStyle=type==='closed'?'#e3876f':type==='open'?'#bbefcf':'#c4c4ae'
      for(const a of paths)if(a.status===type)trace(a.pts)
    }
    c.setLineDash([5,6]);c.lineWidth=1.5
    for(const l of lines){
       if(l.kind!=='lift')continue
       let a=l.xz.map(([x,z])=>projection(x,z,height(x,z)+2.8))
       c.strokeStyle=/(?:太平|西海)/.test(l.name)?'#d79075':'#e6c371'
       if(a.length>1)trace(a)
    }
    c.setLineDash([])
    if(mapHere){
      const H=height(mapHere.x,mapHere.z),x=projection(mapHere.x,mapHere.z,H+1),radius=7
      if(onStage(x)){c.beginPath();c.arc(x.x,x.y,radius,0,2*Math.PI);c.strokeStyle='#faf7e3';c.fillStyle='#22866c';c.lineWidth=2;c.fill();c.stroke()}
    }
    if(hot){
      const {a,b,status}=hot
      c.strokeStyle=status==='open'?'#ffe394':'#f3a38f';c.lineWidth=s+3
      c.setLineDash(status==='open'?[]:[3,3]);trace([a,b]);c.setLineDash([])
    }
    if(ghost){
      const p=projection(ghost.x,ghost.z,ghost.y+.68)
      c.strokeStyle='#fce49d';c.lineWidth=1.6;c.beginPath();c.arc(p.x,p.y,9,0,Math.PI*2);c.stroke()
    }
    relabel()
    markers.dataset.roads=String(roadsVisible)
  }
  function relabel(){
    const occupied=[],rendered=[]
    // Cross-reference the actual displayed HUD, not guessed screen corners.
    // Leader lines keep the UI away from the original projected coordinates.
    const cards=[...document.querySelectorAll('#simple25 .hTop,#simple25 .hRegion,#simple25 .hZoom,#simple25 .hOverBar')]
    for(const q of cards){
      const b=q.getBoundingClientRect()
      if(b.width>1&&b.height>1)occupied.push([b.left-1,b.top-1,b.right+1,b.bottom+1])
    }
    for(const p of names){
      const el=buttons.get(p.name)
      const y=height(...p.xz)
      const a=projection(p.xz[0],p.xz[1],y+2)
      const isHotel=p.name==='排云型旅',isWest=p.name==='西海大峡谷'
      const some=p.kind==='gate'||isHotel||isWest||p.name==='光明顶'||(keys.has(p.name)&&half<3100)||(half<1450&&['peak','sight','station'].includes(p.kind))||(half<470&&p.kind!=='service')||(half<220)
      const inside=some&&a.x>4&&a.x<w-4&&a.y>37&&a.y<h-46
      const width=clamp(16+shortName(p.name).length*12,44,155)
      const variants=[[0,-18],[28,3],[-28,5],[0,27],[42,35],[-42,-38],[0,58],[-24,-64],[31,76],[-63,0],[63,0],[-65,-52],[65,-52],[-65,52],[65,52],[-92,-26],[92,-26],[-92,26],[92,26],[0,98]]
      // Keep these two destination anchors at opposite label sides if they
      // cluster at mobile all-map scales.
      if(isWest)variants.unshift([-22,27],[-19,46],[12,56])
      if(isHotel)variants.unshift([9,-29],[23,-44])
      const spot=inside?variants.find(([sx,sy])=>{
        const x=a.x+sx,Y=a.y+sy,B=[x-width/2,Y-22,x+width/2,Y+22]
        return B[0]>5&&B[2]<w-5&&B[1]>56&&B[3]<h-41&&!occupied.some(o=>o[0]<B[2]+5&&o[2]>B[0]-5&&o[1]<B[3]+5&&o[3]>B[1]-5)
      }):null
      el.hidden=!spot
      if(inside){
        rendered.push({x:a.x,y:a.y,p})
        painter.beginPath();painter.arc(a.x,a.y,isHotel?4.9:3.0,0,2*Math.PI)
        painter.fillStyle=isHotel?'#fce0a4':isWest?'#e6997e':'#f4f1d8';painter.fill()
      }
      if(spot){
        const x=a.x+spot[0],z=a.y+spot[1]
        el.style.left=x+'px';el.style.top=z+'px'
        occupied.push([x-width/2,z-22,x+width/2,z+22])
        if(spot[0]||Math.abs(spot[1])>20){
          painter.strokeStyle=isHotel?'#fce0a4':'#f0edcc'
          painter.lineWidth=.85;painter.beginPath();painter.moveTo(a.x,a.y);painter.lineTo(x,z);painter.stroke()
        }
      }
    }
    dots=rendered
  }
  function hit(x,y,threshold=12){
    let road=null,gap=threshold
    for(const path of points){
       const {a,b}=path,dx=b.x-a.x,dy=b.y-a.y,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/(dx*dx+dy*dy||1))
       const d=Math.hypot(x-a.x-dx*t,y-a.y-dy*t)
       if(d<gap){road={...path,t};gap=d}
    }
    return road
  }
  function select(x,y){
    if(!on||arrival||preview?.painted||commit?.painted)return false
    const dh=15
    const candidates=dots.filter(p=>Math.hypot(p.x-x,p.y-y)<dh).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))
    if(candidates.length){pickPlace(candidates[0].p.name);return true}
    const r=hit(x,y,16)
    if(r){
       if(r.status!=='open'){notify(r.status==='closed'?'这里是受限步道，只看位置。':'未核实能从这个路段接入。请选择实线。');return false}
       const p=r.line.pts[r.i-1],q=r.line.pts[r.i],d=p.d+(q.d-p.d)*r.t
       return pickRoad(graph.edgeAt(r.idx,d/r.line.length))
    }
    // Clicking empty relief can pan the map or open its inspection hint, not
    // drop an avatar into a forest, on a roof or beyond a closed deck.
    notify('点景点名看中心，点浅绿实线到已绘步道。路外不落脚。');return false
  }
  function hover(x,y){
    if(!on||preview)return
    const p=hit(x,y,13)
    if(p?.idx===hot?.idx&&p?.i===hot?.i)return
    hot=p;changed=true;canvas.classList.toggle('hsH-overHit',p?.status==='open')
  }
  return {begin,end,show,paint,home:(set)=>{clearInput();home(set)},zoom,pan,nearHere,select,hover,scrubStart,scrubCommit,clearInput,get active(){return on}}
}

