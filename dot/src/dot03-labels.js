// Dot03 • project the whole annotation, not a point, around the HUD.
// The pin hit target may slide up to the left or right on its own capsule;
// the hairline and dot remain exactly on the surveyed/author marker.
// Narrow spaces omit a pin instead of letting it cover a clickable control.
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const reserve=7
const forbidden=(a,b)=>a.left<b.right+reserve&&a.right>b.left-reserve&&a.top<b.bottom+reserve&&a.bottom>b.top-reserve
export function seat({x,y,width,height,step=27},W,H,rects){
 const half=.5*width
 const anchor={left:x-3,right:x+3,top:y-step,bottom:y+1}
 if(x<8||x>W-8||anchor.bottom>H-8||anchor.top<height+4)return null
 if(rects.some(q=>forbidden(anchor,q)))return null
 const max=Math.max(0,half-21)
 const minX=Math.max(half+5,x-max),maxX=Math.min(W-half-5,x+max)
 if(minX>maxX)return null
 let places=[clamp(x,minX,maxX)]
 const top=y-step-height,bottom=y-step
 for(const q of rects){
  if(q.bottom+reserve<=top||q.top-reserve>=bottom)continue
  const left=q.left-reserve-half-1,right=q.right+reserve+half+1
  if(left>=minX&&left<=maxX)places.push(left)
  if(right>=minX&&right<=maxX)places.push(right)
 }
 places=places.sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))
 for(const cx of places){
  const body={left:cx-half,right:cx+half,top,bottom}
  if(rects.some(q=>forbidden(body,q)))continue
  return {cx,cy:y,dx:x-cx,body,anchor}
 }
 return null
}
const group='#extra,.quick,#turn-home,#map-btn,.atlas-dock,#joystick,#mode-area,.right-controls,.voyage,.main-actions,.logotype,#time-switch'
export class LabelSafeZone{
 constructor(hud){
  this.boxes=[];this.stale=true
  this.elements=[...hud.querySelectorAll(group)]
  if(typeof ResizeObserver!=='undefined'){
   const resize=this.resize=new ResizeObserver(()=>{this.stale=true})
   for(const e of this.elements)resize.observe(e)
  }
  this.walker=hud.querySelector('#walker-focus')
  this.extra=hud.querySelector('#extra')
 }
 frame(w,h){
  // One layout read on control/viewport changes. No expensive query loop per
  // render. Moving "find me" is derived directly from its projected position.
  const next=w+':'+h+':'+[...this.extra.children].map(b=>b.hidden?'0':'1').join('')
  if(this.stale||this.current!==next){
   this.boxes=this.elements.map(q=>q.getBoundingClientRect()).filter(q=>q.width>0&&q.height>0)
   this.stale=false;this.current=next
  }
  const out=this.boxes.slice()
  if(!this.walker.hidden){
   const x=parseFloat(this.walker.style.left),y=parseFloat(this.walker.style.top)
   out.push({left:x-58,right:x+58,top:y-46,bottom:y+12})
  }
  return out
 }
}
export function boxFor(label,air,peaks,W,H){
 const width=Math.ceil((air?13.8:14.25)*Array.from(label).length+((air||peaks)?22:W<=740?54:106))
 return {width,height:air?32:36,step:air?12:27}
}
