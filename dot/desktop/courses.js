// 【推断】取自原铺石的砂浆缝，按原来的铺地尺寸和缝位做抗锯齿。
// The old inset exposed subpixel slivers of a dark second plane. Blend
// the joint into the top slab with a shallow bevel. Use the same DEM
// clipping function on every face, including short end courses.
export function stoneCourses(w,batch,point,conform,x0,x1,d0,d1,h,c,s,ty){
  const margin=h>.01?.008:.006
  const west=x0-margin,east=x1+margin
  const end=h>.01?.008:.007
  const start=d0-end,stop=d1+end
  const width=east-west,length=stop-start
  if(Math.min(width,length)<.055)throw Error('铺石尺寸已变化')
  const gx=Math.min(.038,width*.15),gz=Math.min(.039,length*.15)
  const u=[0,gx/width,1-gx/width,1],v=[0,gz/length,1-gz/length,1]
  const tone=[c>>16,(c>>8)&255,c&255]
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    const at=(a,b)=>point(west+width*a,start+length*b,h)
    const a=at(u[i],v[j]),b=at(u[i+1],v[j])
    const q=at(u[i+1],v[j+1]),r=at(u[i],v[j+1])
    const prior=batch.tex.length
    conform(w,batch,[a,b,q,r],[u[i],v[j],u[i+1],v[j],u[i+1],v[j+1],u[i],v[j+1]],c,.06+h)
    for(let k=prior;k<batch.tex.length;k+=2){
      const x=batch.tex[k],z=batch.tex[k+1]
      const edge=Math.min(Math.min(x,1-x)*width/gx,Math.min(z,1-z)*length/gz)
      const value=.71+.29*Math.max(0,Math.min(1,edge))
      batch.tex[k]=s+.118*z;batch.tex[k+1]=ty-.248*x
      for(let m=0;m<3;m++)batch.col[k/2*3+m]=Math.round(tone[m]*value)
    }
  }
}
