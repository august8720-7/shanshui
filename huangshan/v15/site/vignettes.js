import {landmarkVignettes} from './landmark-views.js'
import {bearingText,meters} from './transit-policy.js'
// Photographic details kept apart from the graph. No line, cost, turn,
// walking target or fabricated transport link is generated for these points.
export const details=Object.values(landmarkVignettes).map(p=>({...p,kind:'vignette',region:p.near+' · 仅观景'}))
export const detailAt=n=>details.find(p=>p.name===n)
export function neighbours(n,go){
 const objects=details.filter(p=>p.near===n)
 if(!objects.length)return
 const block=document.createElement('details')
 block.className='vignetteDetails'
 block.innerHTML='<summary>附近还有 '+objects.length+' 处小景</summary><div>'+objects.map(p=>'<button data-extra="'+p.name+'">'+p.name+'</button>').join('')+'</div><small>仅观景，不作为行走起终点。</small>'
 const next=document.querySelector('section .sceneLinks')||document.querySelector('section .row')
 if(next)next.after(block)
 for(let b of block.querySelectorAll('[data-extra]'))b.onclick=()=>go(b.dataset.extra)
}
export function detailCard({obj,by,geo,go,visit,look,bias,height,desktop,panel,$,V,angle=0}){
 const m=by.get(obj.near),base=geo(m.lon,m.lat),dir=bearingText(obj.x-base.x,obj.z-base.z)
 const other=details.filter(p=>p!==obj&&obj.near===p.near)
 const dist=meters(Math.hypot(obj.x-base.x,obj.z-base.z))
 const label='在'+obj.near+dir.word+'侧，直线约 '+dist+'。'
 const text='<h2>'+obj.name+'</h2><p>'+obj.desc+'</p>'+
   '<div class="row"><button class="solid" id="angle">换角度</button><button id="miniMain">看'+obj.near+'</button><button id="locate">全山定位</button></div>'+
   '<p>'+label+'</p><p class="note">只供看景。图中位置来自地图点，不代表入口或步行距离。</p>'+
   (other.length?'<div class="scenicSiblings"><h3>附近也可以看</h3>'+other.map(q=>'<button data-extra="'+q.name+'">'+q.name+'</button>').join('')+'</div>':'')+
   '<p><a href="https://www.openstreetmap.org/node/'+obj.id+'" target="_blank" rel="noreferrer">查看地图点来源 ↗</a></p>'
 panel(obj.near+'　/　周边小景',text)
 let current=0
 function change(k){
    const targets=[obj.target,obj.approachTarget,obj.leaveTarget],offsets=[(!desktop&&obj.portrait)||obj.detail,obj.approach,obj.leave]
    const [x,y,z]=targets[k]||obj.target
    const eye=V(...(offsets[k]||obj.detail)).multiplyScalar(bias())
    look(V(x,height(x,z)+y,z),eye)
    $('#angle').textContent='换角度 '+(k+1)+'/3';current=k
 }
 $('#angle').onclick=()=>change((current+1)%3)
 $('#miniMain').onclick=()=>go(obj.near)
 for(let b of document.querySelectorAll('[data-extra]'))b.onclick=()=>visit(b.dataset.extra)
 change([0,1,2].includes(angle)?angle:0)
}

