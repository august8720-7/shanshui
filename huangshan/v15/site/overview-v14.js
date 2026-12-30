// Huangshan V14 | north-up locator for the existing walk. No route inference.
// Coordinates are metres in the same local tangent plane used by main.js:
// +X east, +Z south. All linework is supplied by the OSM graph or lifts-ways.
// A place pin and its trail access point are deliberately NOT snapped together.
import './field-plate.js'
import liftWays from './lifts-ways.js'
import {extraPOIs} from './poi-v14-data.js'
import {edgeName,gapEnd,gapWarning} from './boundaries.js'

const {min,max,hypot,atan2,round,abs,PI}=Math
const TAU=2*PI
const cream='#fffdf5',ink='#183f35',jade='#08614c',brick='#b34431',wire='#375d70'
const directions=['北','东北','东','东南','南','西南','西','西北']
const bearing=a=>directions[(round(a*4/PI)+8)%8]
const compass=(x,z)=>bearing(atan2(x,-z))
const modes=['全山','路线','近处']
// The shared gazetteer brings in mapped place references, never the
// undimensioned guide pins. Region centroids are unsuitable at walking scale.
const references=extraPOIs.filter(p=>p.geom==='point'&&p.kind!=='hotel'&&
  !String(p.how).startsWith('片区参考点')&&Number.isFinite(p.x)&&Number.isFinite(p.z))
const clamp=(n,l,h)=>min(h,max(l,n))
const metres=m=>m>=1000?(m/1000).toFixed(1)+' km':round(m)+' m'
const setText=(node,value)=>{if(node.textContent!==value)node.textContent=value}
const hidden=(el,bool)=>{if(el.hidden!==bool)el.hidden=bool}
const icon=(d,cls)=>'<svg viewBox="0 0 20 20" class="'+cls+'" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'
const popIn='M2 8V2h6m4 0h6v6m0 4v6h-6m-4 0H2v-6'
const popOut='M2 8h6V2m4 0v6h6m0 4h-6v6m-4 0v-6H2'
const fillBounds=(box,p)=>{
  box.x0=min(box.x0,p.x);box.x1=max(box.x1,p.x)
  box.z0=min(box.z0,p.z);box.z1=max(box.z1,p.z)
  return box
}
function bounds(points){
  return points.reduce(fillBounds,{x0:Infinity,z0:Infinity,x1:-Infinity,z1:-Infinity})
}
function cameraFrame(ext,W,H,pad){
  const dx=max(ext.x1-ext.x0,2),dz=max(ext.z1-ext.z0,2)
  const k=min((W-2*pad)/dx,(H-2*pad)/dz)
  return {x:(ext.x0+ext.x1)/2,z:(ext.z0+ext.z1)/2,k}
}
function stroke(c,style,n,dash=[]){
  c.lineWidth=n;c.strokeStyle=style;c.setLineDash(dash);c.stroke()
  if(dash.length)c.setLineDash([])
}
function circle(c,x,y,r,fill,border=cream,n=1.35){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=fill;c.fill()
  if(n)stroke(c,border,n)
}
function path(c,pts,x,z,k){
  c.beginPath()
  for(const p of pts)c.lineTo(x+p.x*k,z+p.z*k)
}
function text(c,word,x,y,size,color=ink,weight=600,align='center'){
  c.font=weight+' '+size+'px system-ui,"Microsoft YaHei",sans-serif'
  c.textAlign=align;c.textBaseline='middle';c.lineJoin='round'
  c.lineWidth=3;c.strokeStyle='#fffdf3ed';c.strokeText(word,x,y)
  c.fillStyle=color;c.fillText(word,x,y)
}
function lineOfSight(c,x,y,theta,scale){
  c.save();c.translate(x,y);c.rotate(theta);c.scale(scale,scale)
  const fan=c.createRadialGradient(0,0,3,0,0,30)
  fan.addColorStop(0,'#e45213b5');fan.addColorStop(.65,'#fa802946');fan.addColorStop(1,'#ffa42700')
  c.beginPath();c.moveTo(0,0);c.arc(0,0,30,-PI*.71,-PI*.29);c.closePath()
  c.fillStyle=fan;c.fill()
  // The pin centre is exact even when the camera pans around a still hiker.
  c.shadowColor='#5e2e2452';c.shadowBlur=4;c.shadowOffsetY=1
  circle(c,0,0,8.7,cream,'#783015',.9)
  c.shadowColor='transparent'
  c.beginPath();c.moveTo(0,-12.5);c.lineTo(6.8,6.2);c.lineTo(0,3.9);c.lineTo(-6.8,6.2);c.closePath()
  stroke(c,cream,2.7);c.fillStyle='#d44919';c.fill()
  c.restore()
}
function ornaments(c,w,h,k,small,big){
  const x=w-(small?12:16),y=small?11:15
  c.beginPath();c.moveTo(x,y-7);c.lineTo(x-4.1,y+4);c.lineTo(x,y+2);c.lineTo(x+4.1,y+4);c.closePath()
  stroke(c,cream,3);c.fillStyle=ink;c.fill()
  text(c,'北',x,y+12.5,small?9:10,ink,650)
  const fit=w*(big?.16:.23)/k
  const m=[5000,3000,2000,1000,500,300,200,100,50,30,20,15,10,5,2,1].find(l=>l<=fit)||1
  const sx=small?7:10,sy=h-(small?7:10),n=m*k
  c.beginPath();c.moveTo(sx,sy-3);c.lineTo(sx,sy);c.lineTo(sx+n,sy);c.lineTo(sx+n,sy-3)
  stroke(c,cream,3.8);stroke(c,ink,1.3)
  const caption=m>=1000?m/1000+' km':m+' m'
  text(c,caption,sx-.3,sy-10,small?9:10,ink,550,'left')
  return caption
}
function mark(c,x,y,kind,closed,scale=1){
  const color=closed?brick:kind==='station'?wire:kind==='hotel'?'#a66b1f':ink
  c.save();c.translate(x,y);c.scale(scale,scale)
  if(kind==='gate'||kind==='station'||kind==='hotel'){
    const s=kind==='station'?3.1:4.2
    c.lineWidth=1.4;c.strokeStyle=cream;c.fillStyle=color
    c.beginPath()
    if(kind==='hotel'){
      c.moveTo(-s,s);c.lineTo(-s,0);c.lineTo(0,-s*1.16);c.lineTo(s,0);c.lineTo(s,s);c.closePath()
    }else c.rect(-s,-s,s*2,s*2)
    c.fill();c.stroke()
    if(kind==='gate'&&closed){c.fillStyle=cream;c.fillRect(-2.1,-.7,4.2,1.4)}
  }else if(kind==='reference'){
    circle(c,0,0,2.95,cream,closed?brick:'#567065',1.35)
  }else if(kind==='peak'){
    c.beginPath();c.moveTo(-4,3);c.lineTo(0,-4);c.lineTo(4,3);c.closePath()
    c.fillStyle=color;c.fill();stroke(c,cream,1.2)
  }else circle(c,0,0,2.65,color)
  c.restore()
}
function cartography(c,view,player,big,flags){
  // One compact, collision-checked label layer. Leaders are thin and never
  // used to fill a gap between two trails. The walk itself emits no new POIs.
  const {w,h}=view,tiny=w<186,pico=w<126||h<79,sz=tiny?(pico?8.6:10):big?12:11.5
  const icons=[],labels=[]
  const {x,y}=player
  const hot=big?16:pico?7:tiny?10:13
  const occupied=[
    [x-hot,y-hot,x+hot,y+hot],[w-(pico?18:30),0,w,pico?26:34],
    [0,h-(pico?19:25),max(w*(big?.19:.245),pico?21:35),h]
  ]
  if(!pico)occupied.push([w-33,h-32,w,h])
  const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1]
  const canvasFont=t=>{c.font='600 '+t+'px system-ui,"Microsoft YaHei",sans-serif'}
  function pin(p,kind,closed=false,s=1){
    const q=view.at(p)
    if(q.x<3||q.y<3||q.x>w-3||q.y>h-3||hypot(q.x-x,q.y-y)<hot*.76)return
    const r=kind==='gate'&&!pico?5:3
    const box=[q.x-r,q.y-r,q.x+r,q.y+r]
    if(occupied.slice(1).some(b=>overlap(box,b)))return
    if(icons.some(a=>hypot(a.q.x-q.x,a.q.y-q.y)<r*1.4))return
    icons.push({q,kind,closed,s})
    occupied.push(box)
    return true
  }
  function word(p,name,order,color=ink,size=sz,leader=false){
    const q=view.at(p),space=tiny?1:2
    if(!view.inside(q,0))return
    canvasFont(size)
    const half=c.measureText(name).width/2,r=size*.6
    const gaps=leader==='anchor'?[8,19,32,43,54]:leader?[tiny?5:8,tiny?14:19,tiny?22:32]:[5.8,10]
    for(const gap of gaps){
      for(const a of order.split(' ')){
        const sx=a.includes('l')?-1:a.includes('r')?1:0
        const sy=a.includes('u')?-1:a.includes('d')?1:0
        const edge=pico?2.5:tiny?4:7
        const tx=clamp(q.x+sx*(half+gap),half+edge,w-half-edge)
        const ty=clamp(q.y+sy*(r+gap),r+edge,h-r-edge)
        const box=[tx-half-space,ty-r-space,tx+half+space,ty+r+space]
        if(occupied.some(v=>overlap(v,box)))continue
        const ax=clamp(q.x,tx-half,tx+half),ay=clamp(q.y,ty-r,ty+r)
        if(hypot(q.x-ax,q.y-ay)<3.6)continue
        labels.push({tx,ty,name,size,color,q,ax,ay,leader:leader&&hypot(q.x-ax,q.y-ay)>10})
        occupied.push(box)
        flags.push(name)
        return true
      }
    }
  }
  function paint(){
    for(const a of labels)if(a.leader){
      c.beginPath();c.moveTo(a.q.x,a.q.y);c.lineTo(a.ax,a.ay)
      stroke(c,'#fffdf3cc',2);stroke(c,'#31564690',.75)
    }
    for(const a of icons)mark(c,a.q.x,a.q.y,a.kind,a.closed,a.s)
    for(const a of labels)text(c,a.name,a.tx,a.ty,a.size,a.color)
  }
  return {pin,word,paint,tiny,sz}
}

// Re-use the existing Copernicus relief and its registered bounds. Only one
// reduced, decoded atlas is kept. A missing texture never disables the map.
function loadPlate(ready){
  const [src,x,z,w,h]=window.HS_PLATES[0],a=new Image()
  a.decoding='async'
  a.onload=()=>{
    const b=document.createElement('canvas')
    b.width=1368;b.height=round(1368*h/w)
    const c=b.getContext('2d');c.imageSmoothingQuality='high'
    c.drawImage(a,0,0,b.width,b.height)
    ready({bitmap:b,x,z,w,h})
  }
  a.src=window.__HH?.blob?.(src)||'./'+src
}

export function trailLocator({$,V,network,by,geo,lines,blocked,camera}){
  const hint=$('#sectionHint'),map=$('#map'),canvas=map.querySelector('canvas'),screen=canvas.getContext('2d')
  const drawing=document.createElement('canvas'),ctx=drawing.getContext('2d')
  map.classList.add('track')
  map.setAttribute('role','region');map.setAttribute('aria-label','步行定位图')
  map.innerHTML='<button class="track-title" aria-controls="trackContent" aria-expanded="true">'+
    icon('M10 18S3 11 3 7.5a7 7 0 0 1 14 0C17 11 10 18 10 18ZM12.5 7.6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0','track-pin')+
    '<span class="track-place"></span><span class="track-bearing"></span>'+icon('M5 7.5l5 5 5-5','track-fold')+
    '</button><div class="track-content" id="trackContent">'+
    '<button class="track-face" aria-expanded="false">'+icon(popIn,'track-zoom')+'</button>'+
    '<div class="track-keys" role="group" aria-label="地图范围">'+
    modes.map((label,i)=>'<button data-map-range="'+i+'" '+(i===2?'id="markScale" ':'')+'aria-pressed="'+(i===0)+'">'+label+'</button>').join('')+
    '</div><div class="track-note"><div class="track-distance"></div><span>行程</span><span>索道 / 地轨</span><span>受限或待核</span><div class="track-safety"></div></div></div>'
  const shade=document.createElement('div');shade.id='trackShade';shade.hidden=true;shade.setAttribute('aria-hidden','true')
  map.before(shade)
  const title=map.querySelector('.track-title'),nearest=map.querySelector('.track-place')
  const heading=map.querySelector('.track-bearing'),face=map.querySelector('.track-face')
  const info=map.querySelector('.track-distance'),warning=map.querySelector('.track-safety')
  const keys=[...map.querySelectorAll('[data-map-range]')]
  canvas.setAttribute('aria-hidden','true');face.prepend(canvas)
  const base=document.createElement('canvas'),back=base.getContext('2d')
  const targets=[...by.values()].filter(p=>p.kind!=='junction'&&
    (p.kind!=='hotel'||p.name==='排云型旅')&&p.kind!=='service').map(p=>({...p,...geo(p.lon,p.lat)}))
  const point=new Map(targets.map(p=>[p.name,p]))
  const gates=targets.filter(p=>p.kind==='gate')
  const anchors=targets.filter(p=>!p.closed&&p.kind!=='gate')
  const entrances=[...by.values()].filter(p=>p.kind==='service'&&/登山步道$/.test(p.name)&&!p.closed)
    .map(p=>({...p,...geo(p.lon,p.lat)}))
  const wideRefs=references.filter(a=>['sight','peak'].includes(a.kind))
    .map(a=>({a,dist:min(...targets.map(q=>hypot(a.x-q.x,a.z-q.z)))}))
    .filter(v=>v.dist>290).sort((a,b)=>b.dist-a.dist).map(v=>v.a)
  const segments=network.roads.map(r=>{
    const pts=r.e.points.map(v=>geo(...v))
    return {r,pts,...bounds(pts)}
  })
  const geometry=new Map(segments.map(a=>[a.r,a]))
  const tracks=lines.map((a,i)=>{
    const pts=liftWays[a.index??i].map(p=>geo(...p))
    return {a,pts,...bounds(pts)}
  })
  const all=bounds([...targets,...segments.flatMap(s=>s.pts),...tracks.flatMap(s=>s.pts)])
  const sight=V(0,0,-1)
  let current=null,steps=[],extent=null,routeRoads=[],waymarks=[],sections=[]
  let visible=false,folded=false,big=false,slim=false,pop=false,autoFold=false,level=0,restoreLevel=null
  let pending=0,w=0,h=0,pixel=0,k=0,state=null,lastNear=null,lastPosition=null
  let plate=null,requested=false,tile=null,changed=true,lastDir=NaN,lastDraw=null
  let routeAllowed=true,closures='',knownCount=-1
  let lastContent='',lastPositionWord='',lastSafety='',headerSize=0
  const attr=(n,on)=>map.toggleAttribute('data-'+n,!!on)
  function invalidate(){changed=true;tile=null}
  // Every simulated closure must affect all three scales. Check the short Set
  // only if steps are in use. No gazetteer scans or network requests per tick.
  function restrictions(){
    const token=blocked.size?[...blocked].join(';'):''
    if(knownCount===blocked.size&&closures===token)return
    closures=token;knownCount=blocked.size
    routeAllowed=!routeRoads.some(r=>network.excluded(r.e,blocked))
    lastSafety=steps.some(r=>gapEnd(r.name))?gapWarning:blocked.size?'含模拟管制，非实时通告':'游览预演，非实时导航'
    setText(warning,lastSafety)
    invalidate()
  }
  function requestLayout(){if(visible&&!pending)pending=requestAnimationFrame(layout)}
  function build(route,records){
    current=route;steps=records;state=null;lastNear=null;lastDraw=null;lastPosition=null
    routeRoads=[...new Set(route._roads)]
    extent=bounds(routeRoads.flatMap(r=>geometry.get(r).pts))
    knownCount=-1;restrictions()
    if(restoreLevel!==null){const n=restoreLevel;restoreLevel=null;setLevel(n,false)}
    // On a long approach the closest building can be on another ridge.
    // Use the actual trail/section, not e.g. “near Yuping” from the Yungu path.
    waymarks=[...anchors,...entrances].filter(a=>records.some(r=>r.name===a.name))
    const regionOf=n=>by.get(n)?.region?.split(' · ').at(-1)||''
    sections=route._roads.map(({e})=>{
      const a=regionOf(e.a),b=regionOf(e.b)
      if(e.way===1454160712)return '东海 · 轩辕云道'
      if([e.a,e.b].includes('后山登山步道'))return '后山 · 云谷步道'
      if([e.a,e.b].includes('前山登山步道'))return '前山 · 玉屏步道'
      if(a&&b&&a!==b)return a+'—'+b+'山径'
      return (a||b)+' · 山径'
    })
    invalidate()
  }
  function show(){
    visible=true
    // trailArrival appends this panel after the locator has been built.
    const landing=$('#landing')
    if(landing)observer.observe(landing)
    if(!requested){
      requested=true;loadPlate(img=>{plate=img;invalidate();if(visible)paint()})
    }
    layout()
  }
  function hide(){
    visible=false;big=false;state=null
    if(restoreLevel!==null){const n=restoreLevel;restoreLevel=null;setLevel(n,false)}
    attr('pop',false);hidden(shade,true)
    hint?.removeAttribute('data-above-track')
    if(pending)cancelAnimationFrame(pending)
    pending=0
  }
  function setLevel(n,manual=true){
    if(manual)restoreLevel=null
    level=n
    keys.forEach((a,i)=>a.setAttribute('aria-pressed',String(i===n)))
    map.dataset.scale=['mountain','route','near'][n]
    invalidate()
    if(visible)paint()
  }
  function enlarge(on){
    if(!visible)return
    big=on;folded=false;layout()
    ;(autoFold?title:face).focus({preventScroll:true})
  }
  keys.forEach((a,i)=>a.onclick=()=>setLevel(i))
  title.onclick=()=>{
    if(autoFold&&!big)enlarge(true)
    else if(big)enlarge(false)
    else{folded=!folded;layout()}
  }
  face.onclick=()=>enlarge(!big)
  shade.onclick=()=>enlarge(false)
  addEventListener('keydown',e=>{
    if(!visible||!big||map.hidden||document.body.classList.contains('trailScenic'))return
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();enlarge(false)}
    else if(pop&&e.key==='Tab'){
      const order=[title,face,...keys],i=order.indexOf(document.activeElement)
      if(i<0||(!e.shiftKey&&i===order.length-1)||(e.shiftKey&&i===0)){
        e.preventDefault();order[e.shiftKey?order.length-1:0].focus({preventScroll:true})
      }
    }
  },true)
  addEventListener('resize',requestLayout)
  const observer=new ResizeObserver(requestLayout)
  for(const node of document.querySelectorAll('#play,#sectionHint,#tools,#cue,#landing,#branch,#top,nav,header')){
    observer.observe(node)
  }
  new MutationObserver(requestLayout).observe(document.body,{attributes:true,attributeFilter:['class']})
  function layout(){
    pending=0
    if(!visible)return
    // Measure on a layout change, never for every animation frame. The play
    // bar can wrap, a second row of view controls can appear, and the fork
    // chooser can completely replace it. No fixed "bottom = 233px" assumption.
    const W=innerWidth,H=innerHeight,touch=W<=850||matchMedia('(pointer:coarse)').matches
    const tap=touch?44:35
    const margin=W<860?9:20
    const box=el=>{
      if(!el||el.hidden)return null
      const b=el.getBoundingClientRect()
      return b.width>1&&b.height>1?b:null
    }
    const flat=H<=460&&W>H
    const upper=[...document.querySelectorAll('header,#top,#tools,#cue,#landing')].map(box).filter(Boolean)
    const branch=box($('#branch')),play=box($('#play')),navigation=box($('nav'))
    const lowBranch=branch&&branch.top>H*.32
    // The cross-section notice protects a known overlap at the Xihai Hotel.
    // Keep it above the live bar even if the map itself is folded/hidden.
    // Reserve the centre of the scene for the walker, other hikers and stairs.
    // Prime the offset while hidden; on entering the zone it is correct on
    // the first frame, rather than jumping after a delayed intersection test.
    const forkSlot=!!(flat&&branch&&!lowBranch)
    const sideSlot=forkSlot||!!(flat&&box($('#landing'))&&W<610)
    if(hint){
      const dock=play||(lowBranch?branch:navigation)
      const inTrail=!!dock&&!document.body.classList.contains('trailScenic')
      hint.toggleAttribute('data-above-track',inTrail)
      if(inTrail){
        hint.style.setProperty('--walk-console-bottom',Math.ceil(H-dock.top+7)+'px')
        hint.toggleAttribute('data-side-slot',sideSlot)
        hint.toggleAttribute('data-fork-slot',forkSlot)
      }
    }
    const lower=[play,navigation].filter(Boolean)
    const note=box(hint)
    if(note)(sideSlot?upper:lower).push(note)
    if(branch)(lowBranch?lower:upper).push(branch)
    const right=W-margin,baseBottom=W<=850?12:26
    let free=W-margin*2
    for(const b of lower){
      if(flat&&navigation&&b.top===navigation.top)continue
      free=min(free,right-b.right-(flat?6:9))
    }
    
    const phone=W<596
    // Preserve the torso and the uphill sightline in portrait. On very
    // narrow phones, tapping the map opens the full-size control strip.
    const portrait=min(.405*W,W/2-margin-min(54,H*.053))
    let cw=flat?clamp(free,106,158):phone?clamp(round(portrait),112,192):clamp(round(.177*W),210,280)
    if(free>=(flat?73:150))cw=min(cw,free)
    // In a very short landscape window, a side shelf beats blocking the centre.
    cw=round(min(cw,W-2*margin))
    let ch=round(cw*.746),bottom=baseBottom
    const limits=(width)=>{
      const overlap=b=>b.right>right-width-(flat?5:8)&&b.left<right+5
      return [
        max(8,...upper.filter(overlap).map(b=>b.bottom+7)),
        max(baseBottom,...lower.filter(overlap).map(b=>H-b.top+7))
      ]
    }
    slim=false;pop=false;autoFold=false
    let side=0
    if(big){
      cw=round(min(W-margin*2,max(368,min(540,free)),(H-158)/.75))
      if(cw<302)cw=min(W-2*margin,365)
      ch=round(cw*.755)
      const [top,low]=limits(cw),need=ch+2*tap+75
      if(H-top-low<need){
        pop=true
        // Portrait: remain above the walk panel when it fits. Short landscape:
        // a single deliberate popover rather than several layered tap targets.
        if(H<=460&&W>=466){
          side=166
          cw=round(min(560,W-2*margin-side,(H-18)/.745))
          ch=round(min(H-18,max(cw*.745,min(H-18,236))))
          bottom=round((H-ch-2)/2)
        }else{
          cw=round(min(568,W-margin*2,max(258,(H-2*tap-106)/.72)))
          ch=max(76,min(round(cw*.755),H-2*tap-98))
          bottom=round(max(6,(H-ch-2*tap-66)/2))
        }
      }else bottom=low
    }else{
      const [top,low]=limits(cw)
      bottom=low
      const avail=H-top-low-2
      slim=cw<134||ch+2*tap>avail
      if(slim)ch=min(ch,avail-tap)
      if(ch<50||cw<73){autoFold=true;ch=78}
    }
    const collapse=folded||autoFold
    let rightInset=pop?round((W-cw-side)/2):margin
    if(collapse&&limits(cw)[0]+bottom+tap+2>H)rightInset=max(rightInset,W-(box($('#tools'))?.left??W)+5)
    const oldW=w,oldH=h,oldPixel=pixel
    headerSize=side||cw
    w=max(70,cw-2);h=ch;pixel=clamp(devicePixelRatio||1,1.65,2.3)
    map.style.setProperty('--track-right',rightInset+'px')
    map.style.setProperty('--track-bottom',bottom+'px')
    map.style.setProperty('--track-width',(cw+side)+'px')
    map.style.setProperty('--track-side',side+'px')
    map.style.setProperty('--track-h',ch+'px')
    attr('touch',touch);attr('side',side);attr('compact',cw<207||side);attr('mini',cw<156)
    attr('folded',collapse);attr('big',big);attr('slim',slim);attr('pop',pop);attr('pico',w<126||h<79)
    hidden(shade,!pop);hidden(heading,cw<206||collapse||!!side)
    face.querySelector('path').setAttribute('d',big?popOut:popIn)
    title.title=collapse?'展开定位图':big?'还原小图':'收起定位图'
    title.setAttribute('aria-expanded',String(!collapse))
    face.setAttribute('aria-expanded',String(big))
    face.title=big?'还原小图 · Esc':'点开放大地图'
    if(w!==oldW||h!==oldH||pixel!==oldPixel){
      canvas.width=drawing.width=round(w*pixel)
      canvas.height=drawing.height=round(h*pixel)
    }
    if(pop){
      // Include the actual wrapped legend at narrow widths.
      map.style.setProperty('--track-bottom',max(4,round((H-map.offsetHeight)/2))+'px')
    }
    lastContent=''
    invalidate()
    paint()
  }
  function profile(p){
    // Use real place locations for orientation, not a schematic label dragged
    // into a convenient position. A few metres of hysteresis avoids flicker.
    if(lastPosition&&lastNear&&lastPosition.i===state.i&&hypot(p.x-lastPosition.x,p.z-lastPosition.z)<2)return lastNear
    let d=Infinity,q=null
    for(const a of anchors){
      const n=hypot(a.x-p.x,a.z-p.z)
      if(n<d){d=n;q=a}
    }
    const far=d>(lastNear?.far?145:165)
    if(far&&waymarks.length){
      d=Infinity
      for(const a of waymarks){
        const n=hypot(a.x-p.x,a.z-p.z)
        if(n<d){d=n;q=a}
      }
    }
    if(lastNear&&far===lastNear.far){
      const r=lastNear.q,m=hypot(r.x-p.x,r.z-p.z)
      if(m<d+min(9,d*.085)){q=r;d=m}
    }
    const region=q.region.split(' · ').at(-1)
    const name=q.name.replace('西海大峡谷','峡谷').replace('后山登山步道','后山步道')
    const label=far?sections[state.i]:region===name?region+'景区':region+' · '+name
    const dir=compass(p.x-q.x,p.z-q.z)
    const landmark=q.kind==='service'?q.name+'口':q.name
    const area=d<=10?landmark+'附近':landmark+dir+'侧 · 直线约 '+metres(d)
    lastNear={q,d,region,name,label,area,far,offset:d<28?'附近':dir+'侧'}
    lastPosition={x:p.x,z:p.z,i:state.i}
    return lastNear
  }
  function locate(p,angle){
    const {q,region,name,label,area,far,offset}=profile(p)
    const dir=bearing(angle),aim='望'+dir
    const full=(far?label:region+'景区')+'，'+area+'，视线朝'+dir
    const titleLabel=title.title+'。'+full
    if(title.getAttribute('aria-label')!==titleLabel)title.setAttribute('aria-label',titleLabel)
    // Heading and landmark are distinct: the traveller may face east
    // while standing west of the peak. Never truncate a place into a fake name.
    const compact=headerSize<207,mini=headerSize<156
    const room=headerSize-(mini?36:compact?52:66)-(heading.hidden?0:34)
    const units=room/(mini?11:compact?12:13)
    const fullName=compact?label.replaceAll(' ',''):label
    const longer=!far&&region!==name?fullName+offset:fullName
    const alternatives=[longer,fullName,region+'·'+name,name,region+'景区',region]
    if(far){
      const [zone,road]=label.split(' · ')
      if(road)alternatives.splice(2,4,road==='山径'?zone:road,zone)
      else alternatives.splice(2,4,label.replace('山径',''))
    }
    const fit=v=>v.replace(/[ ·]/g,'').length+(v.includes('·')?(compact?.28:.8):0)<=units
    setText(nearest,alternatives.find(fit)||region)
    setText(heading,aim)
    setText(info,area+(heading.hidden?'　视线朝'+dir:'　箭头随视线转动'))
    const content=modes[level]+'定位 · '+full+'。上北下南，橙色箭头表示玩家和视线。'+face.title
    if(content!==lastContent){
      lastContent=content
      face.setAttribute('aria-label',content)
    }
    return q
  }
  function context(p){
    let a
    if(level===0)a=cameraFrame(all,w,h,h<86?8:w<185?11:16)
    if(level===1){
      a=cameraFrame(extent,w,h,h<86?12:w<185?17:27)
      // A tiny segment should not zoom closer than the near-junction lens.
      a.k=min(a.k,min(w,h)/116)
    }
    if(level===2)a={x:p.x,z:p.z,k:min(w,h)/86}
    const {x,z,k}=a,tx=.5*w-x*k,tz=.5*h-z*k
    const at=q=>({x:tx+q.x*k,y:tz+q.z*k})
    const inside=(q,pad=3)=>q.x>=pad&&q.x<=w-pad&&q.y>=pad&&q.y<=h-pad
    const hit=o=>o.x1*k+tx>=-6&&o.x0*k+tx<=w+6&&o.z1*k+tz>=-6&&o.z0*k+tz<=h+6
    return {x,z,k,w,h,tx,tz,at,inside,hit}
  }
  function prep(c){
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    c.lineJoin='round';c.lineCap='round';c.globalAlpha=1
  }
  const cableClosed=l=>!!(l.closed||l.sim||blocked.has(l.name))
  function ground(view,leg){
    // The close-up pans across a slightly larger cached atlas. Walking 1 m
    // moves the crop, not the full DEM, trails, lifts and route draw pass.
    const {k}=view,near=level===2,whole=level===0,tiny=w<186
    const c=back,px=canvas.width/w,py=canvas.height/h
    if(tile&&tile.leg===leg&&tile.k===k){
      const sx=(tile.tx-view.tx)*px,sy=(tile.tz-view.tz)*py
      if(sx>=0&&sy>=0&&sx+canvas.width<=base.width&&sy+canvas.height<=base.height){
        tile.sx=sx;tile.sy=sy;return tile
      }
    }
    const mx=near?round(canvas.width*.43):0,my=near?round(canvas.height*.43):0
    const tx=view.tx+mx/px,tz=view.tz+my/py
    const gw=w+2*mx/px,gh=h+2*my/py
    const hit=o=>o.x1*k+tx>=-8&&o.x0*k+tx<=gw+8&&o.z1*k+tz>=-8&&o.z0*k+tz<=gh+8
    if(base.width!==canvas.width+2*mx)base.width=canvas.width+2*mx
    if(base.height!==canvas.height+2*my)base.height=canvas.height+2*my
    prep(c)
    c.fillStyle='#e8eedf';c.fillRect(0,0,gw,gh)
    if(plate){
      const {bitmap:b,x,z,w:pw,h:ph}=plate
      c.globalAlpha=near?.22:whole?.83:.56
      c.imageSmoothingQuality='medium'
      c.drawImage(b,(-tx/k-x)*b.width/pw,(-tz/k-z)*b.height/ph,gw*b.width/pw/k,gh*b.height/ph/k,0,0,gw,gh)
      c.globalAlpha=1
    }
    const ways=segments.filter(hit)
    for(const shut of [false,true]){
      for(const {r,pts} of ways){
        if(!!network.excluded(r.e,blocked)!==shut)continue
        path(c,pts,tx,tz,k)
        if(!whole)stroke(c,'#fffdf6ae',near?4.9:3.6)
        const weight=whole?(big?1.26:tiny?.82:.99):near?2.8:1.9
        if(shut)stroke(c,brick,weight+.35,whole?[2.3,2.3]:[5,4.4])
        else stroke(c,whole?'#577766c9':'#6a8a7a',weight)
      }
    }
    for(const {a,pts} of tracks.filter(hit)){
      const shut=cableClosed(a)
      path(c,pts,tx,tz,k)
      stroke(c,'#fffdf6ed',whole&&!big?2.9:4.2)
      stroke(c,shut?brick:wire,whole&&!big?1.45:2.2,shut?[4,3]:[])
      for(const q of [pts[0],pts.at(-1)])mark(c,tx+q.x*k,tz+q.z*k,'station',shut,whole&&!big?.66:1)
    }
    if(routeAllowed){
      const group=routeRoads.map(r=>geometry.get(r)).filter(hit)
      for(const pass of [0,1]){
        for(const o of group){
          path(c,o.pts,tx,tz,k)
          if(pass===0)stroke(c,cream,whole?5.2:near?10.4:7.9)
          else stroke(c,jade,whole?3:near?6.5:4.8)
        }
      }
      for(let j=0;j<leg;j++){
        const o=geometry.get(current._roads[j])
        if(!hit(o))continue
        path(c,o.pts,tx,tz,k)
        stroke(c,'#8d9f88',whole?2.1:near?4.5:3.5)
      }
    }
    const relevant=a=>a.x*k+tx>=0&&a.x*k+tx<=gw&&a.z*k+tz>=0&&a.z*k+tz<=gh
    tile={tx,tz,k,leg,sx:mx,sy:my,marks:targets.filter(relevant),
      refs:big?(level===0?wideRefs:references).filter(relevant):[]}
    return tile
  }
  function progress(c,view,st){
    const {d,p,i,arm}=st,{k,tx,tz,at,inside}=view
    const near=level===2,whole=level===0
    const player=at(p)
    if(near)for(const m of [15,30]){
      c.beginPath();c.arc(w/2,h/2,m*k,0,TAU);stroke(c,'#486e5a38',1)
    }
    if(!routeAllowed)return player
    // Respect the traversal direction. The active edge is tiled from its
    // actual vertices, not from a chord between labels or a distance sample.
    const r=current._roads[i],leg=current.legs[i],rev=r.e.a!==leg.a
    const off=rev?r.length-(d-leg.d):d-leg.d
    c.beginPath();c.moveTo(player.x,player.y)
    // Walk back from the current vertex, using a binary search even on very
    // long single edges. Whole/route draw the full trail; near also respects
    // switchbacks by clipping each primitive, never jumping across a bend.
    const pts=r.pts
    let a=0,b=pts.length-1
    while(a+1<b){const j=(a+b)>>1;if(pts[j].d<=off)a=j;else b=j}
    for(let j=rev?b:a;rev?j<pts.length:j>=0;j+=rev?1:-1){
      const q=pts[j]
      c.lineTo(tx+q.x*k,tz+q.z*k)
    }
    stroke(c,'#8d9f88',whole?2.1:near?4.5:3.5)
    const alt=!!arm&&!arm.planned
    const follow=alt?arm.next:null
    if(!alt||follow&&!arm.shut&&!network.excluded(arm.road.e,blocked)){
      const trail=follow?follow.r:current,from=follow?follow.d:d
      const to=min(trail.length,from+(near?84:whole?900:max(w,h)/k*.72))
      const step=near?.9:clamp(.75/k,.75,8)
      c.beginPath()
      for(let t=from;t<to;t+=step){
        const q=at(trail.at(t));c.lineTo(q.x,q.y)
      }
      const end=at(trail.at(to));c.lineTo(end.x,end.y)
      if(alt){stroke(c,cream,near?10:6.5);stroke(c,'#95542a',near?6.5:4.5)}
      stroke(c,'#ffdb83',near?2.65:whole?1.5:2.1,[3,4])
    }
    const seen=[]
    for(const s of [steps.at(-1),steps[0],...steps.slice(1,-1)]){
      if(s!==steps[0]&&s!==steps.at(-1)&&!s.choice)continue
      const q=at(s.p)
      if(!inside(q)||seen.some(a=>hypot(q.x-a.x,q.y-a.y)<7))continue
      seen.push(q)
      const end=s===steps.at(-1)
      circle(c,q.x,q.y,end?4:2.9,end?'#925332':jade,cream,1.5)
    }
    return player
  }
  function labels(view,player,closest){
    const tags=[]
    let mapped=false
    const layer=cartography(ctx,view,player,big,tags)
    const {pin,word,paint,tiny,sz}=layer
    function reference(a){
      if(!view.inside(view.at(a),6)||!pin(a,'reference',!!a.closed))return
      mapped=true
      word(a,a.name,'r l u d ur dl ul dr',a.closed?brick:'#425f55',sz-1)
    }
    if(level===0){
      for(const a of gates)pin(a,'gate',a.closed,tiny?.78:1)
      const placement={'东':'u ul d dl r l dr ur','南':'r ur l ul u','西':'d dr u ur l r','北':'r dr l dl d'}
      for(const a of gates){
        const side=a.name[2]
        const short=side+'门'
        const label=(tiny?short:side+'大门')+(a.closed?(tiny?'':'·限行'):'')
        word(a,label,placement[side],a.closed?brick:ink,sz)
      }
      const cable=(t)=>{
        const {a,pts}=t
        const middle=a.index===0?pts[8]:pts[round((pts.length-1)*.5)]
        const shut=cableClosed(a)
        const opts=['u ur ul d','r dr ur','r l dl dr','r l ul ur','l dl u'][a.index]
        word(middle,a.name+(shut&&big?' · 停':''),opts,shut?brick:wire,sz-.5,true)
      }
      if(w>=139&&h>=98)cable(tracks[0])
      const special=[
        ['排云型旅','l dl ul u'],['北海','ur u r'],['光明顶','dl l d'],
        ['迎客松','r dr d'],['石笋矼','r ur u'],['丹霞峰','ul u l'],
        ['西海大峡谷','l dl ul'],['始信峰','ur r u'],['云谷寺站','r dr ur'],
        ['慈光阁站','l ul r'],['松谷站','l u r']
      ]
      if(big)for(const t of tracks.slice(1))cable(t)
      for(const [name,placement] of special.slice(0,big?special.length:tiny?(w<124||h<86?0:3):5)){
        const a=point.get(name)
        if(!a)continue
        pin(a,a.kind,!!a.closed,tiny?.66:.89)
        const color=a.closed?brick:a.kind==='hotel'?'#874e19':ink
        const placed=word(a,name,placement,color,sz-.3,true)
        // Keep the user's sole overnight stop readable even where the
        // Taiping and Xihai labels already occupy its north and south.
        // The leader moves only the type; it never relocates the pin.
        if(!placed&&big&&a.kind==='hotel')word(a,name,'l dl ul u r ur dr d',color,sz-.3,'anchor')
      }
      // Sparse secondary labels in the expanded overview only. A hollow pin
      // is a sourced reference point, never a junction or a suggested detour.
      for(const a of tile.refs.slice(0,w>=500?5:w>=360?3:1))reference(a)
    }else{
      const last=steps.at(-1),first=steps[0]
      const same=first.name===last.name
      for(const a of same?[last]:[last,first]){
        if(!view.inside(view.at(a.p),0))continue
        const label=edgeName(a.name).replace(/^路口(\d+)$/,'岔路 $1')
        const prefix=same?'起终点':a===last?'终':'起'
        const pos=view.at(a.p)
        const sides=pos.x<w/2?'l r':'r l'
        const order=pos.y<h*.38?'u '+sides+' d':pos.y>h*.62?'d '+sides+' u':sides+' u d'
        word(a.p,prefix+'·'+label,order+' ur ul dr dl',a===last?'#8a4526':ink,sz,true)
      }
      const points=tile.marks.filter(a=>view.inside(view.at(a),3)&&a.name!==first.name&&a.name!==last.name)
      const rank=a=>a.name==='排云型旅'?0:a===closest?1:a.kind==='peak'?2:a.kind==='station'?3:a.closed?5:4
      points.sort((a,b)=>rank(a)-rank(b))
      for(const a of points){
        pin(a,a.kind,!!a.closed,.88)
        word(a,a.name,'r l u d ur dl ul dr',a.closed?brick:a.kind==='hotel'?'#874e19':ink,sz-.4)
      }
      // A hollow reference mark only orients the walker. It is never a
      // stop, a routing endpoint, or the named nearest-place announcement.
      for(const a of tile.refs)reference(a)
      for(const t of tracks)if(view.hit(t)){
        const middle=t.pts.find(q=>view.inside(view.at(q),12))
        if(!middle)continue
        const shut=cableClosed(t.a)
        word(middle,t.a.name+(shut?' · 停':''),'u d r l',shut?brick:wire,sz-.5)
      }
    }
    paint()
    // Keep the same currently visible key labels available to assistive tech.
    const summary=tags.join('、')
    if(lastPositionWord!==summary){lastPositionWord=summary;face.setAttribute('aria-description',summary)}
    return mapped
  }
  function paint(){
    if(!visible||!state||!w||!current)return
    const {p,d,theta,arm}=state
    const nearest=locate(p,theta)
    if(folded||autoFold)return
    // The compass can turn every frame. Do not repaint the entire set of
    // typography and shaded trails for a rotation around a stationary walker.
    const steady=!changed&&lastDraw&&lastDraw.arm===arm&&lastDraw.leg===state.i&&lastDraw.nearest===nearest&&
      abs(d-lastDraw.d)*k<.17&&hypot(p.x-lastDraw.x,p.z-lastDraw.z)*k<.17
    if(steady&&abs(theta-lastDir)<.006)return
    if(!steady){
      const view=context(p)
      k=view.k
      const crop=ground(view,state.i)
      ctx.setTransform(1,0,0,1,0,0)
      ctx.drawImage(base,crop.sx,crop.sy,canvas.width,canvas.height,0,0,canvas.width,canvas.height)
      prep(ctx)
      const player=progress(ctx,view,state)
      const showReference=labels(view,player,nearest)
      setText(warning,(showReference?'○ 参考点，非入口 · ':'')+lastSafety)
      const caption=ornaments(ctx,w,h,k,w<186,big)
      if(canvas.title!==caption)canvas.title=caption
      lastDraw={x:p.x,z:p.z,d,arm,nearest,player,leg:state.i};changed=false
    }
    const {player}=lastDraw
    screen.setTransform(1,0,0,1,0,0)
    screen.drawImage(drawing,0,0)
    prep(screen)
    lineOfSight(screen,player.x,player.y,theta,big?1.16:w<126||h<79?.65:w<170?.83:1)
    lastDir=theta
  }
  function update(d,p,u,i,arm){
    if(!visible||!current)return
    restrictions()
    camera.getWorldDirection(sight)
    const dir=hypot(sight.x,sight.z)>.001?sight:u
    const theta=atan2(dir.x,-dir.z)
    const fork=!!arm,was=!!state?.arm
    state={d,p,u,i,arm,theta}
    if(fork&&!was){
      // A temporary close-up while choosing at a fork. Stepping back restores
      // the previous map extent unless the user picked a different one.
      restoreLevel=level;setLevel(2,false)
    }else if(!fork&&was&&restoreLevel!==null){
      const n=restoreLevel;restoreLevel=null;setLevel(n,false)
    }else paint()
  }
  setLevel(0)
  return {build,show,hide,invalidate,update}
}
