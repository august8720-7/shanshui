// A full cable is not just its straight endpoint span. Fit all sampled
// supports and sag points in the visible gap *beside* the active sheet.
import {mapSafe} from './route-lens.js'
export function fitLine(V,line,box,h,side=false,fov=40){
 const a=line.at(0),b=line.at(1),u=b.clone().sub(a);u.y=0;u.normalize()
 let z=side?V(u.z,.45,-u.x):V(.18,1.1,.82)
 if(side&&z.z<0){z.x=-z.x;z.z=-z.z}
 z.normalize()
 const x=V(z.z,0,-z.x).normalize(),y=z.clone().cross(x)
 // Local right, up and depth; projection extrema may occur mid-span.
 const q=[...line.samples,...line.anchors,a,b].map(p=>[x.dot(p),y.dot(p),z.dot(p)])
 const mean=k=>{let b=q.map(v=>v[k]);return (Math.min(...b)+Math.max(...b))/2}
 const i=mean(0),j=mean(1),k=mean(2)
 const at=x.multiplyScalar(i).addScaledVector(y,j).addScaledVector(z,k)
 const dx=Math.max(15,box.width/2-Math.min(46,box.width*.147)),dy=Math.max(14,box.height/2-Math.min(57,box.height*.197))
 const scale=h*.5/Math.tan(fov*Math.PI/360)
 let d=570
 for(let [u,v,w] of q)d=Math.max(d,w-k+scale*Math.max(Math.abs(u-i)/dx,Math.abs(v-j)/dy))
 d+=Math.max(9,d*.012)
 return {at,offset:z.multiplyScalar(d),distance:d}
}
export function lineLens({$,V,fly,active}){
 let subject=null,profile=false,rect=null,key=''
 const current=()=>subject&&active(subject)&&!$('aside').hidden&&$('#entire')
 function create(immediate=false){
   if(!current())return
   const b=mapSafe(innerWidth,innerHeight,...['header','#top','nav','aside','#tools'].map(k=>$(k).getBoundingClientRect()))
   const signature=[innerWidth,innerHeight,b.left,b.right,b.ceiling,b.bottom].map(Math.round).join()
   if(immediate&&signature===key)return
   key=signature;rect=b
   const {at,offset}=fitLine(V,subject,b,innerHeight,profile)
   fly(at,offset,immediate?0:1.22)
 }
 function resize(){if(current())create(true)}
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe($('aside'))
 addEventListener('resize',resize)
 return {open(line,side){subject=line;profile=side;create()},get box(){return current()?rect:null}}
}

// 2D corridor along the actually painted cable. The rectangle and segment
// are convex; testing the two box axes plus the segment normal is exact.
// Keep active stops readable first, then reserve the whole visible run.
export function keepWire(points,pad=5){
 const spans=[]
 for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1], [u,v]=points[i]
   const nx=v-y,ny=x-u
   spans.push({x,y,nx,ny,l:Math.min(x,u),r:Math.max(x,u),t:Math.min(y,v),b:Math.max(y,v)})
 }
 return (x,y,w,h)=>{
   const cx=x+w*.5,cy=y+h*.5,rx=w*.5+pad,ry=h*.5+pad
   for(const p of spans){
     if(p.l>cx+rx||p.r<cx-rx||p.t>cy+ry||p.b<cy-ry)continue
     if(Math.abs(p.nx*(p.x-cx)+p.ny*(p.y-cy))<=Math.abs(p.nx)*rx+Math.abs(p.ny)*ry)return true
   }
   return false
 }
}
