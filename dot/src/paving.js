// Clip a paving polygon to all DEM triangle boundaries crossing it. This preserves
// both the local grade and the original texture coordinates on steep hillsides.
const axis=(a,i)=>i===0?a[0]:i===1?a[1]:a[0]+a[1]
function halves(poly,k,level){
 const hi=[],lo=[]
 let p=poly.at(-1),u=axis(p,k)-level
 for(const v of poly){
  const t=axis(v,k)-level
  if((u>0&&t<0)||(u<0&&t>0)){
   const s=u/(u-t)
   const b=[p[0]+(v[0]-p[0])*s,p[1]+(v[1]-p[1])*s,p[2]+(v[2]-p[2])*s,p[3]+(v[3]-p[3])*s,p[4]+(v[4]-p[4])*s]
   lo.push(b);hi.push(b)
  }
  if(t>=0)hi.push(v)
  if(t<=0)lo.push(v)
  p=v;u=t
 }
 return [lo,hi]
}
function tessellate(w,mesh,poly,key,step,col){
 for(let k=key;k<3;k++){
  let low=Infinity,high=-Infinity
  for(const p of poly){
   const d=axis(p,k)
   if(d<low)low=d
   if(d>high)high=d
  }
  const level=Math.ceil((low+.00001)/step)*step
  if(level<high-.00001){
   const [a,b]=halves(poly,k,level)
   if(a.length>=3)tessellate(w,mesh,a,k+1,step,col)
   if(b.length>=3)tessellate(w,mesh,b,k,step,col)
   return
  }
 }
 const p=poly.map(v=>[v[0],w.ground(v[0],v[1])+v[4],v[1]])
 let n=[0,0,0]
 for(let i=0;i<p.length;i++){
  const a=p[i],b=p[(i+1)%p.length]
  n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])
 }
 if(Math.abs(n[1])<1e-7)return
 const q=(n[1]<0?-1:1)/Math.hypot(...n)
 n[0]*=q;n[1]*=q;n[2]*=q
 const start=mesh.pos.length/3
 for(let j=0;j<p.length;j++){
  mesh.vertex(p[j],n,col,poly[j][2],poly[j][3])
  if(j>1)mesh.ind.push(start,start+j-1,start+j)
 }
}
export function conform(w,mesh,pts,uv,col,offset){
 const poly=pts.map(([x,,z],i)=>[x,z,uv[2*i],uv[2*i+1],typeof offset==='number'?offset:offset[i]])
 tessellate(w,mesh,poly,0,w.info.step,col)
}
export function pave(w,batch,a,b,c,d,col,u=1,v=1,tx=0,ty=0){
 if(a[1]<1.25&&b[1]<1.25&&c[1]<1.25&&d[1]<1.25){
  batch.quad(a,b,c,d,col,u,v,null,tx,ty)
  return
 }
 const pts=[a,b,c,d]
 conform(w,batch,pts,[tx,ty,tx+u,ty,tx+u,ty+v,tx,ty+v],col,pts.map(([x,y,z])=>y-w.ground(x,z)))
}
