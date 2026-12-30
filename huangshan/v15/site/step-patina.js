// Original tile relief, generated once locally. Four unrelated bands share a
// single sampler: split mica flecks, granular wear, pine litter, open fissures.
// It only shades the illustrative treads; no guessed steps are fed to routing.
export function weatherMask(T){
  const n=512,N=n*n,v=new Uint8Array(4*N)
  let state=4815762
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)*2.3283064365386963e-10)
  const idx=(x,y)=>((x&511)+((y&511)<<9))<<2
  for(let i=0,k=0;i<N;i++,k+=4){
    v[k]=Math.min(255,Math.max(0,123+124*(random()-.5)+61*(random()-.5)+44*(random()-.5)))
    v[k+1]=Math.round((random()+random())*127.5)
  }
  function splat(x,y,r,x2,y2,channel,value){
    const dx=x2-x,dy=y2-y,t2=1/(dx*dx+dy*dy+.0001)
    const x0=Math.floor(Math.min(x,x2)-r),x1=Math.ceil(Math.max(x,x2)+r)
    const y0=Math.floor(Math.min(y,y2)-r),y1=Math.ceil(Math.max(y,y2)+r)
    for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
       const u=i-x,w=j-y,f=Math.max(0,Math.min(1,(u*dx+w*dy)*t2))
       const d=(u-dx*f)**2+(w-dy*f)**2
       if(d>r*r)continue
       let k=idx(i,j)+channel
       let z=1-d/(r*r)
       if(channel<2)v[k]+=Math.round((value-v[k])*z)
       else v[k]=Math.max(v[k],value*z)
    }
  }
  for(let i=0;i<7800;i++){
    const x=random()*n,y=random()*n,length=.22+2.91*random()**2,theta=-.493+.86*(random()-.5)
    splat(x,y,.61+random()*.981,x+Math.cos(theta)*length,y+Math.sin(theta)*length,0,random()>.45?245:7)
  }
  for(let i=0;i<760;i++){
    const x=random()*n,y=random()*n,h=.875+random()*2.406
    splat(x,y,h,x+h*.71,y+.428*h,1,random()>.47?202:28)
  }
  for(let i=0;i<123;i++){
    let x=random()*n,y=random()*n,theta=random()*6.283185
    for(let k=0;k<Math.floor(2+random()*7);k++){
      x+=(random()-.5)*67;y+=(random()-.5)*53
      let a=theta+(random()-.5)*2.5,d=8+random()*15
      splat(x,y,.777+random()*.69,x+Math.cos(a)*d,y+Math.sin(a)*d,2,246)
      if(k%3===1)splat(x,y,2.4+random()*1.7,x+Math.cos(a)*.418*d,y+Math.sin(a)*.418*d,2,177)
    }
  }
  function fissure(x,y,a,d,r,branch){
    const heading=a
    for(let s=0;s<d;s+=3.8){
      a=.81*a+.19*heading+(random()-.5)*1.072
      const x1=x+Math.cos(a)*4.45,y1=y+Math.sin(a)*4.45
      let weight=.242+.758*Math.sin(Math.PI*s/d)
      splat(x,y,Math.max(.63,r*weight),x1,y1,3,215*weight)
      if(branch&&random()>.87)fissure(x,y,a+(random()>.5?.88:-.94),d*.41,r*.679,false)
      x=x1;y=y1
    }
  }
  for(let i=0;i<36;i++)fissure(random()*n,random()*n,random()*6.283,23+random()*109,.86+random()*1.041,true)
  const tx=new T.DataTexture(v,n,n,T.RGBAFormat)
  tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;tx.generateMipmaps=true
  tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=2;tx.needsUpdate=true
  return tx
}

