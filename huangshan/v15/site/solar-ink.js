// The hollow sight mark is a mathematical projection, not a second drawn sun.
// Project after camera.setViewOffset so it stays exact on narrow screens.
import {solarAt} from './solar-math.js'
export function solarInk({V,$,panel,lat,lon}){
 const layer=document.createElement('canvas')
 layer.id='sunTrace';layer.setAttribute('aria-hidden','true');panel.prepend(layer)
 const ctx=layer.getContext('2d'),rad=Math.PI/180
 function vector({azimuth,elevation}){
   const x=azimuth*rad,y=elevation*rad,c=Math.cos(y)
   return V(Math.sin(x)*c,Math.sin(y),-Math.cos(x)*c)
 }
 const nodes=Array.from({length:46},(_,i)=>vector(solarAt(390+i*2,lat,lon)))
 let choice=0,token='',button=$('#sunInk')
 const modes=['自动标注','显示轨迹','隐藏轨迹']
 function refresh(){
   token='';button.dataset.choice=choice
   button.setAttribute('aria-label',modes[choice]+'；切换到'+modes[(choice+1)%3])
   button.title=modes[choice]+'；点按切换到'+modes[(choice+1)%3]
   button.textContent=['轨迹·自动','轨迹·开','轨迹·关'][choice]
 }
 button.onclick=()=>{choice=(choice+1)%3;refresh()}
 refresh()
 const world=V()
 return function paint(camera,reading){
   if(!reading)return
   const {ray,mask}=reading,auto=choice===0
   const show=choice===1||auto&&ray.elevation<mask.horizon-.17
   layer.hidden=!show
   if(!show)return
   const W=innerWidth,H=innerHeight,k=Math.min(devicePixelRatio||1,2)
   const f=[W,H,k,camera.fov,ray.minute,camera.quaternion.x,camera.quaternion.y,camera.quaternion.z,mask.horizon,choice].join('/')
   if(token===f)return;token=f
   if(layer.width!==Math.round(W*k)||layer.height!==Math.round(H*k)){layer.width=Math.round(W*k);layer.height=Math.round(H*k)}
   ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,W,H)
   function project(v){
     world.copy(camera.position).addScaledVector(v,120).project(camera)
     return world.z>1||world.z< -1?null:[(world.x+1)*.5*W,(1-world.y)*.5*H]
   }
   const p=project(vector(ray))
   if(!p)return
   const [x,y]=p
   const hue=ray.elevation<mask.horizon?'#ffe8ae':'#59401a'
   let live=false
   ctx.save();ctx.strokeStyle=hue;ctx.lineWidth=1.25;ctx.setLineDash([3,5])
   ctx.shadowColor='#102c31cc';ctx.shadowBlur=3;ctx.globalAlpha=auto?.66:.82
   ctx.beginPath()
   for(const q of nodes){
     const pt=project(q)
     if(pt){live?ctx.lineTo(...pt):ctx.moveTo(...pt);live=true}else live=false
   }
   ctx.stroke();ctx.restore()
   if(x<7||x>W-7||y<8||y>H-10)return
   const r=Math.max(6.2,H*.00495/2/Math.tan(camera.fov*rad*.5)+2)
   ctx.save();ctx.strokeStyle=hue;ctx.lineWidth=1.3;ctx.shadowColor='#0d2038';ctx.shadowBlur=4
   ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.stroke();ctx.restore()
   // Place the label opposite the southeast drift so it does not obscure the ridge.
   const flip=x<107,offset=flip?1:-1
   const label=ray.elevation<mask.horizon?'日心投影':'理论日心',tw=62
   let xx=x+offset*(22+tw/2),yy=y+(flip?24:-24)
   if(yy<92||yy>H-196)yy=y
   if(xx<tw/2+4||xx>W-tw/2-4||yy<38||yy>H-75)return
   const a=Math.atan2(yy-y,xx-x)
   ctx.save();ctx.strokeStyle=hue;ctx.globalAlpha=.85;ctx.lineWidth=.9
   ctx.beginPath();ctx.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);ctx.lineTo(xx,yy);ctx.stroke()
   ctx.fillStyle='rgba(17,43,48,.88)';ctx.beginPath();ctx.roundRect(xx-tw/2,yy-10,tw,20,6);ctx.fill()
   ctx.globalAlpha=1;ctx.fillStyle='#ffefd0';ctx.font='11px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,xx,yy);ctx.restore()
 }
}
