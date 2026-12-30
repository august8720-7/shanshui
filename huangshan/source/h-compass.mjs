// The inset uses the same positions, closure policy and route cursor as the full map.
import {forkHere,nextFork,remainingLabel,shortName} from './h-graph.mjs'
export function compass({root,buttons,graph,catalog,route,network,ctrl,camera,land,frost,openAtlas,tell,scene,choose}) {
  const inset=document.createElement('section')
  inset.className='hsInset'
  inset.innerHTML='<div><b>山行图</b><button type="button" aria-expanded="true">收起</button></div><button type="button" title="打开全山地图 M" aria-label="展开全山地图"><canvas width="408" height="288"></canvas></button>'

  const title=inset.querySelector("b")
  title.textContent="山行图"
  root.append(inset)
  const [fold,map]=inset.querySelectorAll('button')
  map.onclick=openAtlas
  fold.onclick=()=>{map.hidden=!map.hidden;fold.textContent=map.hidden?'展开':'收起';fold.setAttribute('aria-expanded',String(!map.hidden))}
  const ctx=map.firstChild.getContext('2d'),relief=new Image()
  const placeNames=catalog.filter(q=>!['junction','service'].includes(q.kind))
  let traced,trace
  function activeTrace(route){
    if(traced===route)return trace
    const path=new Path2D(),junctions=[]
    for(let s=0;s<route.length;s+=5){const v=route.at(s);path.lineTo(v.x,v.z)}
    const end=route.at(route.length)
    path.lineTo(end.x,end.z)
    for(const pt of route.stops)if(pt.exits?.length>2)junctions.push(route.at(pt.d))
    traced=route
    return trace={path,junctions,end}
  }
  relief.src='./public-relief.webp'
  const routes=graph.roads.map(road=>{
    const path=new Path2D()
    for(const q of road.pts)path.lineTo(q.x,q.z)
    return {road,path}
  })
  const create=(id,title,parent)=>{
    const el=document.createElement('button')
    el.id=id;el.type='button';el.textContent=title;parent.append(el)
    return el
  }
  const modes=document.createElement('select')
  modes.setAttribute('aria-label','光景示意')
  modes.id='hsSky'
  for(const label of ['晴昼','日出','雾凇'])modes.add(new Option(label))
  root.querySelector('.hMenu').prepend(modes)
  let pointing=false
  modes.addEventListener('pointerdown',()=>{pointing=true})
  modes.addEventListener('blur',()=>{pointing=false})
  modes.addEventListener('keydown',e=>{
    if(e.key==='Escape'||e.key==='Enter')modes.blur()
  })
  modes.onchange=()=>{
    frost.apply(modes.selectedIndex===2)
    land.sunDisplay(modes.selectedIndex===1?{azimuth:110,elevation:14}:null)
    land.clouds.visible=modes.selectedIndex===1
    scene.userData.sky=modes.selectedIndex
    tell(modes.value+' · 光景模拟，非实时天气')
    if(pointing)modes.blur()
  }
  const line=create('hsLine','路线提示',root.querySelector('.hSegmentButtons'))
  const auto=create('hsAuto','自动走',line.parentNode)
  buttons.hsAuto=auto
  let target=null,show=false,last=-Infinity,prev
  const toggle=(el,on)=>el.setAttribute('aria-pressed',String(on))
  line.onclick=()=>{show=!show;toggle(line,show);network.guidance(show)}
  toggle(line,false)
  function stop(){
    if(target!==null)route.cancelH()
    target=null;auto.textContent='自动走';toggle(auto,false)
  }
  // Pause only the user's active destination. Browsing the map must not
  // convert a previously paused walk into an automatic one or continue
  // through a changed route. The original fork/stop bound is retained.
  function pauseForMap(){
    if(!target)return null
    const saved=target,d=route.cursor.d
    stop()
    return ()=>{
      const now=route.cursor
      if(!target&&now.route===saved.path&&Math.abs(now.d-d)<.02&&saved.end>now.d)
        walk(saved.end,saved.fork)
    }
  }
  function walk(end,fork){
    const {route:path,d}=route.cursor
    if(!path||end<=d||!route.walkToH(end))return
    target={end,fork,path}
    auto.textContent='暂停';toggle(auto,true)
    tell(fork?'前方岔口 · '+remainingLabel(end-d)+' · 到达后选路':'步行前往 · 方向键可接管')
  }
  auto.onclick=()=>{
    if(target!==null){stop();return}
    const {route:r,d}=route.cursor
    if(!r)return
    const here=forkHere({route:r,d})
    if(here&&here.d>0&&d>=here.d){choose();return}
    const fork=nextFork({route:r,d})
    walk(fork?.d??r.length,fork)
  }
  function paint(pos,kind,c){
    const walk=kind==='walk',size=walk?610:kind==='gate'||kind==='station'||kind==='rail'?2700:1100,k=204/size
    const {x,z}=pos
    ctx.setTransform(2,0,0,2,0,0)
    ctx.fillStyle='#e3e8d8';ctx.fillRect(0,0,204,144)
    ctx.save();ctx.translate(102,72);ctx.scale(k,k);ctx.translate(-x,-z)
    if(relief.naturalWidth)ctx.drawImage(relief,-11800,-11800,23600,23600)
    ctx.lineJoin=ctx.lineCap='round'
    for(const {road,path} of routes){
      const a=road.pts[0]
      if(Math.abs(a.x-x)>size+road.length||Math.abs(a.z-z)>size+road.length)continue
      ctx.lineWidth=1.4/k;ctx.strokeStyle=graph.closed(road)?'#a5554b':'#4a7568';ctx.stroke(path)
    }
    if(walk){
      const {path,junctions}=activeTrace(c.route)
      ctx.strokeStyle='#fff8df';ctx.lineWidth=5/k;ctx.stroke(path)
      ctx.strokeStyle='#b97324';ctx.lineWidth=2.6/k;ctx.stroke(path)
      for(const v of junctions){
        ctx.fillStyle='#ad591e';ctx.beginPath();ctx.arc(v.x,v.z,4/k,0,Math.PI*2);ctx.fill()
      }
    }
    ctx.restore()
    ctx.font='bold 11px Microsoft YaHei';ctx.lineWidth=3;ctx.lineJoin='round'
    const reserved=[[88,58,116,86],[166,0,204,22]]
    ctx.fillStyle='#244f43';ctx.strokeStyle='#fffbed';ctx.strokeText('↑ 北',171,16);ctx.fillText('↑ 北',171,16)
    let legend='位置示意 · 非导航'
    if(walk){
      const {end}=activeTrace(c.route),dx=(end.x-x)*k,dz=(end.z-z)*k
      const scale=Math.max(1,Math.abs(dx)/92,Math.abs(dz)/(dz>0?40:41))
      const u=102+dx/scale,v=72+dz/scale
      if(Math.hypot(dx,dz)>12){
        reserved.push([u-9,v-9,u+9,v+9])
        ctx.save();ctx.translate(u,v)
        ctx.fillStyle='#9d491e';ctx.beginPath()
        if(scale>1){
          ctx.rotate(Math.atan2(dz,dx))
          ctx.moveTo(6,0);ctx.lineTo(-4,-5);ctx.lineTo(-4,5);ctx.closePath()
        }else ctx.arc(0,0,4,0,Math.PI*2)
        ctx.stroke();ctx.fill();ctx.restore()
      }
      legend='终点 · '+shortName(c.chosen.at(-1))+(scale>1?'（图外）':'')
    }
    const legendWidth=Math.min(194,ctx.measureText(legend).width+12)
    reserved.push([2,118,8+legendWidth,144])
    ctx.fillStyle='#fffcf0eb';ctx.fillRect(5,121,legendWidth,19)
    ctx.fillStyle='#37574a';ctx.fillText(legend,11,134,180)
    for(const {name,xz} of placeNames){
      const u=102+(xz[0]-x)*k,v=72+(xz[1]-z)*k
      if(u<6||u>198||v<6||v>138)continue
      const width=ctx.measureText(name).width
      const xx=Math.min(198-width,Math.max(6,u-width/2))
      for(const y of [v-7,v+16]){
        const box=[Math.min(u-5,xx-3),Math.min(v-5,y-13),Math.max(u+5,xx+width+3),Math.max(v+5,y+4)]
        if(box[1]<2||box[3]>142||reserved.some(b=>b[0]<box[2]&&b[2]>box[0]&&b[1]<box[3]&&b[3]>box[1]))continue
        reserved.push(box)
        ctx.fillStyle='#31564b';ctx.strokeStyle='#fffbed'
        ctx.beginPath();ctx.arc(u,v,2.4,0,Math.PI*2);ctx.stroke();ctx.fill()
        ctx.strokeText(name,xx,y);ctx.fillText(name,xx,y)
        break
      }
    }
    ctx.save();ctx.translate(102,72);ctx.rotate(Math.atan2(ctrl.target.x-camera.position.x,camera.position.z-ctrl.target.z))
    ctx.fillStyle='#b64527';ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(7,8);ctx.lineTo(0,5);ctx.lineTo(-7,8);ctx.closePath();ctx.stroke();ctx.fill();ctx.restore()
  }
  function update(kind,pos,time){
    const c=route.cursor
    if(kind==='walk'){
      if(prev!==c.route){network.guidance(show);prev=c.route}
      if(target&&target.path!==c.route)stop()
      // walkToH clamps at the destination even if one frame crosses it. Release
      // the target only after arrival, before the modal can trigger another HUD pass.
      if(target&&c.d>=target.end){
        const {end,fork}=target
        stop()
        if(c.d>end)route.seekH(end)
        if(fork)choose()
        else if(c.d>=c.route.length-.035)tell('已到路端 · 可选择方向或原路返回')
        else tell('已到所选位置')
      }
      const here=forkHere(c)
      if(!target){
        const text=here&&here.d>0&&c.d>=here.d?'选路':'自动走'
        if(auto.textContent!==text)auto.textContent=text
      }
      auto.disabled=c.d>=c.route.length-.035&&!target&&!here&&!nextFork(c)
    }else prev=null
    inset.hidden=kind==='overlook'||!pos
    if(!inset.hidden&&!map.hidden&&!root.hasAttribute('data-quiet')&&(time-last>.19||time===0)){
      const label=buttons.simplePlaceName.textContent||"山行图"
      if(title.textContent!==label)title.textContent=label
      paint(pos,kind,c);last=time
    }
  }
  return {stop,update,walk,pauseForMap}
}
