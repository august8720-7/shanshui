// A single hollow locator, never a fabricated user or GPS pin. Optional
// directional arrowheads follow the tangent of the actual selected trail.
export function roadPointer({$,camera}){
 const el=document.createElement('span')
 el.id='pointOnTrail';el.setAttribute('aria-hidden','true')
 el.innerHTML='<i></i><em></em><em></em>';el.hidden=true
 $('#labels').prepend(el)
 const arrows=[...el.querySelectorAll('em')]
 let data=null
 function draw(){
   if(!data||!data.body.isConnected||$('aside').hidden){
      el.hidden=true;data=null;return null
   }
   const {p,r,d,opposite}=data
   const W=innerWidth,H=innerHeight
   function place(point){
     const q=point.clone().project(camera)
     return {x:(q.x+1)*W*.5,y:(1-q.y)*H*.5,vis:q.z> -1&&q.z<1}
   }
   const {x,y,vis}=place(p)
   el.hidden=!vis||x<7||x>W-7||y<7||y>H-7
   if(el.hidden)return null
   el.style.transform='translate('+x.toFixed(2)+'px,'+y.toFixed(2)+'px)'
   const arc=r?Math.min(8,.0121*p.distanceTo(camera.position)):0
   for(let [k,a] of arrows.entries()){
      a.hidden=true
      if(!r||!k&&!opposite)continue
      const u=Math.min(r.length,Math.max(0,d+(k?1:-1)*Math.max(.35,arc)))
      if(Math.abs(u-d)<.21)continue
      const other=place(r.at(u))
      if(!other.vis)continue
      const angle=Math.atan2(other.y-y,other.x-x)*180/Math.PI+90
      a.style.transform='rotate('+angle.toFixed(2)+'deg) translateY(-17px)';a.hidden=false
      const icon=$('[data-way="'+k+'"] .wayArrow')
      if(icon)icon.style.transform='rotate('+angle.toFixed(2)+'deg)'
   }
   return {left:x-22,right:x+22,top:y-22,bottom:y+22,x:x-22,y:y-22,width:44,height:44}
 }
 function show(hit,context){
    data={p:context.r?context.r.at(context.d):hit.point.clone(),body:$('section h2'),...context}
    el.classList.toggle('blocked',!context.r)
    el.dataset.name=context.r?'点选步道':'受限路段'
 }
 return {show,draw}
}

