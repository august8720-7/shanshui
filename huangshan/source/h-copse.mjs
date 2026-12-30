// 【推断】林缘杜鹃、矮松和落叶灌丛。根脚由原有地形取样，
// 不向步道或建筑内添加可走面。每个枝簇依次分生，叶片沿枝梢收束。
export function thicket(T,maker,rng,n,close=false){
  const {tri,v,finish}=maker(T),r=rng(512816+n*13409)
  const green=[0x5a782f,0x6b783c,0x406032,0x587146,0x62773b,0x86913d]
  const bark=new T.Color(0x48382c)
  const base=v(0,-.18,0)
  const forks=5+(n%3)
  for(let i=0;i<forks;i++){
    const theta=i*2.39996+r()*.57
    const reach=.21+.36*r(),dx=Math.cos(theta),dz=Math.sin(theta)
    const height=.37+.38*r()-.14*reach
    const knee=v(dx*reach*.39,height*.49,dz*reach*.39)
    const tip=v(dx*reach,height,dz*reach)
    const wide=v(-dz,.07,dx)
    const branch=knee.clone().addScaledVector(wide,.049)
    tri(base,branch,knee,bark,.28);tri(knee,branch,tip,bark,.67)
    const light=new T.Color(green[(n*2+i%2)%green.length])
    // Low, folded fans enclose a dark interior. Edges and the odd
    // raised shoot catch light separately at eye level.
    for(let j=0;j<3;j++){
      const a=theta+1.714*(j-1)+.52*r()
      const u=Math.cos(a),w=Math.sin(a)
      const end=tip.clone().add(v(u*(.19+.24*r()),.05+r()*.17,w*(.2+.18*r())))
      const heel=knee.clone().lerp(tip,.28+r()*.37)
      const left=tip.clone().add(v(.046*u-.19*w,.06,.046*w+.19*u))
      const right=tip.clone().add(v(.088*u+.178*w,.015,.088*w-.178*u))
      const peak=tip.clone().lerp(end,.43);peak.y+=.115
      const c=light.clone().multiplyScalar(.62+.40*r()+.28*height)
      if(close){
        // In reach of the eye, unfold a twig with paired leaves and a
        // terminal bud. Its base is inside the same fork as the outer fan.
        const twig=tip.clone().lerp(end,.24)
        const normal=v(-w,0,u)
        tri(heel,twig,heel.clone().addScaledVector(normal,.014),bark,.34)
        tri(twig,twig.clone().addScaledVector(normal,.013),end,bark,.62)
        const leafRandom=rng(1690371*n+131*i+27*j)
        for(let l=1;l<=9;l++){
          const alt=l%2===1?-1:1
          const roll=a+alt*(.57+.93*leafRandom())*(1.-.031*l)
          const length=.057+.086*leafRandom()
          const stalk=twig.clone().lerp(end,l*.11)
          stalk.y+=Math.sin(l*.35)*.038
          const along=v(Math.cos(roll),.35+.44*leafRandom(),Math.sin(roll))
          const cross=v(-along.z,.23*alt,along.x)
          const endLeaf=stalk.clone().addScaledVector(along,length)
          const midpoint=stalk.clone().lerp(endLeaf,.49);midpoint.y+=length*.15
          const width=length*(.19+.093*leafRandom())
          const front=midpoint.clone().addScaledVector(cross,width)
          const rear=midpoint.clone().addScaledVector(cross,-width)
          front.y-=width*.22;rear.y-=width*.25
          const leaf=c.clone().multiplyScalar(.47+.054*l+.27*leafRandom())
          tri(stalk,front,midpoint,leaf,.43);tri(front,endLeaf,midpoint,leaf,.94)
          tri(midpoint,rear,stalk,leaf,.81);tri(midpoint,endLeaf,rear,leaf,.68)
        }
        for(let k=0;k<3;k++)r()
        continue
      }
      tri(heel,left,peak,c,.11);tri(heel,peak,right,c,.13)
      tri(left,end,peak,c,.58);tri(peak,end,right,c,.98)
      for(let j=0;j<3;j++){
        const axis=left.clone().lerp(right,r())
        const p=axis.lerp(end,r()*.75)
        const leaf=p.clone().add(v(.146*u,.1+r()*.113,.146*w))
        const side=leaf.clone().add(v(-.086*w,-.061,.086*u))
        tri(p,leaf,side,c,.56)
      }
    }
  }
  return finish()
}

// Tangled woody growth is concentrated in sheltered belts, with breaks
// on convex shoulders. Use continuous world-space intervals for the mass
// and independent cell seeds for the individual clumps.
export function timberline({graph,height,clear,camera},seed,rng,put,aroundGate){
  return function* shrubs(cx,cz,scenic){
    const reach=scenic?76:44
    for(let i=cx-reach;i<=cx+reach;i+=4){
      if(i!==cx-reach)yield
      for(let j=cz-reach;j<=cz+reach;j+=4){
        const r=rng(seed(i+384,j-1141))
        const x=i-1.95+3.9*r(),z=j-1.95+3.9*r()
        const dist=Math.hypot(x-cx,z-cz)
        if(dist>reach||aroundGate(x,z)<7.3)continue
        const y=height(x,z)
        if(y<615)continue
        const grade=(height(x-1,z)+height(x+1,z)+height(x,z-1)+height(x,z+1))*.25-y
        const low=.48+.27*Math.sin(.133*x+.074*z+.59*Math.cos(.049*x))+
          .21*Math.cos(.23*z-.157*x)+.17*Math.sin(.487*x+.27*z)
        const vigor=Math.min(1,Math.max(0,low+.56*grade))
        if(r()>.16+vigor*.88)continue
        const near=graph.look(x,z,6.4,{allowRestricted:true})
        const gap=near?near.gap-near.r.width*.5:6
        if(gap<1.04||!clear(x,z,y))continue
        const edge=Math.min(1,(reach-dist)*.115)
        const size=.79+1.28*r()+vigor*.87
        const n=Math.floor(1+vigor*4.72)
        for(let k=0;k<n;k++){
          const u=k*2.4+r(),q=k===0?0:Math.min(1.8,gap*.48)*(.58+.46*r())
          const a=x+q*Math.cos(u),b=z+q*Math.sin(u)
          const s=Math.min((gap-q-.33)*1.02,size*(k===0?1:.38+.53*r()))
          if(s<.32||Math.abs(height(a,b)-y)>1.44||k&&!clear(a,b))continue
          const {x:px,y:py,z:pz}=camera.position
          const nearEye=scenic?Math.hypot(a-px,b-pz,height(a,b)-py):Infinity
          const lift=.72+r()*.68
          if(nearEye<Math.max(3.7,s*(1.2+lift)))continue
          put(nearEye<24?'brush':'copse',r,a,b,edge*s,lift)
        }
      }
    }
  }
}
