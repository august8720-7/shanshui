import {shade,rng} from '../src/math.js'
import {Model} from '../src/mesh.js'

// 【推断】中景杉木。原始树点、树高、季节与碰撞半径都由原林木层提供。
// Arch the two wings of each shoot about a raised spine. Alternate sparse
// and full whorls so adjacent trees don't share a cut-paper silhouette.
export function cedar(variant){
  const m=new Model(),wood=m.mat('bark'),needles=m.mat('needles')
  const r=rng(10493+variant*89771)
  const lean=r(-.39,.39),curl=r(-.27,.27)
  const stem=t=>[lean*t*t+.061*Math.sin(7*t)*t,9.73*t,curl*t+.091*Math.sin(9*t)*t]
  const bark=shade(0x916851,r(.86,1.12))
  for(let i=0;i<6;i++){
    const a=stem(i/6),b=stem((i+1)/6)
    if(!i)a[1]=-.26
    wood.tube(a,b,i?.19-i*.026:.27,.19-(i+1)*.026,bark,5)
  }
  const [radius,first,sides]=[[2.76,.18,52],[2.17,.24,49],[2.47,.28,57]][variant%3]
  const hue=[0x99b383,0xb3bf96,0x919e6e][variant%3]
  for(let j=0;j<sides;j++){
    const t=(j+r(.07,.93))/sides,base=stem(first+(.98-first)*t)
    const angle=2.39996*j+variant*1.66+r(-.21,.21)
    const x=Math.cos(angle),z=Math.sin(angle)
    const length=radius*(.126+Math.pow(1-t,.53))*r(.68,1.17)
    const droop=r(-.45,-.03)*(1-t)+.19*t
    const point=(a,b,h)=>[base[0]+length*(x*a-z*b),base[1]+length*droop*a+h,base[2]+length*(z*a+x*b)]
    const root=point(.62,0,-.034)
    if(j%2===0)wood.tube(base,root,.047-.027*t,.016,bark,3)
    for(const flank of [-1,1]){
      const size=r(.41,.61)*flank,lift=r(.32,.82)
      const p=point(.13,0,-.2),q=point(.35,size,.03)
      const e=point(1.03,size*.41,lift),b=point(.84,-size*.25,lift*.61)
      const mid=point(.52,size*.26,lift+.16)
      const n=[.57*x,.77,.57*z],col=shade(hue,r(.71,1.19)*(.79+.27*t))
      const id=needles.vertex(p,n,shade(col,.45),0,0)
      needles.vertex(q,n,shade(col,.71),1,0)
      needles.vertex(e,n,shade(col,1.12),1,1)
      needles.vertex(b,n,col,0,1)
      needles.vertex(mid,n,shade(col,1.16),.46,.54)
      for(let k=0;k<4;k++)needles.ind.push(id+k,id+(k+1)%4,id+4)
    }
  }
  return m
}

// 【推断】近景柳条沿手工枝端垂落，枝梢分叉，叶束收尖。保留原贴图、种子与树木碰撞。
export function fineWillow(curtain,batch,top,base,side,angle,color,bend=1,segments=3){
  const phase=top[0]*17.3+top[1]*.941+top[2]*5.739
  const curl=Math.sin(phase),span=top[1]-base[1]
  const norm=Math.max(.02,Math.hypot(side[0],side[2]))
  if(segments<=2){
    curtain(batch,top,base,side,angle,color,bend,segments)
    return
  }
  for(let tier=-2;tier<=2;tier++){
    const q=phase+tier*2.46, hand=Math.sin(q), flip=hand>0?1:0
    const fall=span*(tier===0?.93+.07*curl:.72+.18*hand)
    const lean=(.49+.25*Math.cos(q))*tier
    const width=norm*(tier===0?.27:Math.abs(tier)===1?.201:.137)*(1+.21*hand)
    const length=tier===0?5:4
    let prev
    for(let j=0;j<=length;j++){
      const t=j/length,arch=Math.sin(t*Math.PI)
      const twist=angle+.63*tier+.41*arch*hand+.65*t*curl
      const nx=Math.cos(twist),nz=Math.sin(twist)
      const outward=arch*bend*(.25+.11*hand)+t*t*hand*.079
      const offset=t*lean+.12*arch*hand
      const x=top[0]+(base[0]-top[0])*t+Math.cos(angle)*outward+side[0]*offset
      const y=top[1]-fall*t
      const z=top[2]+(base[2]-top[2])*t+Math.sin(angle)*outward+side[2]*offset
      const w=width*(.52+.54*arch-.44*t*t)
      const tint=shade(color,(.78+.13*hand+.25*t)*(.95+.08*arch))
      const a=batch.vertex([x-nz*w,y,z+nx*w],[nx,.49-.31*t,nz],shade(tint,.93),flip,1-t)
      batch.vertex([x+nz*w,y+.047*arch,z-nx*w],[nx,.44-.30*t,nz],tint,1-flip,1-t)
      if(j)batch.ind.push(prev,prev+1,a+1,prev,a+1,a)
      prev=a
    }
  }
}

// Fine shoots follow their own woody axes, rooted at actual branch tips.
// New geometry gets a separate stream, leaving the original scatter intact.
export function silk(leaf,hook,base,angle,c){
  const seed=Math.floor(hook[0]*6431+hook[1]*31623+hook[2]*11191)
  const r=rng(seed)
  for(let n=0;n<2;n++){
    const a=angle+r(-1.28,1.21)+n*2.32,fall=r(.83,1.109)
    const dx=Math.cos(a),dz=Math.sin(a),span=r(.11,.45)
    const curve=t=>{
      const reach=span*(.23*t+.77*Math.sin(t*2.01))+.04*Math.sin(6*t)
      return [hook[0]+(base[0]-hook[0])*t+dx*reach,
        Math.max(.21,hook[1]+fall*(base[1]-hook[1])*t),hook[2]+(base[2]-hook[2])*t+dz*reach]
    }
    const count=22
    for(let i=1;i<=count;i++){
      const t=i/count,end=curve(t)
      const y=end[1]
      if(y<=.22)break
      const theta=a+(i%2?1:-1)*r(.69,1.54)+t*.76
      const reach=r(.057,.142),drop=r(.09,.211),w=r(.009,.019)
      if(!(i%2)){
        const v=curve((i-2)/count),side=[-dx*.006,0,dz*.006]
        leaf.quad(v,[v[0]+side[0],v[1],v[2]+side[2]],[end[0]+side[0],y,end[2]+side[2]],end,
          0x798050,1,1,[.42,.4,.73])
      }
      const col=shade(c,r(.71,1.03)*(.8+.24*t))
      const u=Math.cos(theta),v=Math.sin(theta),normal=[u*.22,.76,v*.34]
      const tip=[end[0]+u*reach,y-drop,end[2]+v*reach]
      const mid=[end[0]+u*reach*.72,y-drop*.39,end[2]+v*reach*.72]
      const j=leaf.vertex(end,normal,shade(col,.47),.5,0)
      leaf.vertex([mid[0]+v*w,mid[1],mid[2]-u*w],normal,col,0,.4)
      leaf.vertex(tip,normal,shade(col,1.11),.5,1)
      leaf.vertex([mid[0]-v*w,mid[1]-.011,mid[2]+u*w],normal,shade(col,.89),1,.4)
      leaf.ind.push(j,j+1,j+2,j,j+2,j+3)
    }
  }
}
