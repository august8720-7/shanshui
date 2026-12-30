// Fine branches grow from the same measured-in-model knots as the base card
// geometry. All heights, foliage and the placement of individual non-landmark
// trees are artistic. This layer never enters the route or ground sampler.
export function pineSprays({T,id,shape,card,limb,quad,horiz,lite}){
 let word=(610136+(id+1)*21719)>>>0
 const rand=()=>((word=(Math.imul(word,1664525)+1013904223)>>>0)/4294967296)
 const V=(...v)=>new T.Vector3(...v),up=(h)=>V(0,h,0)
 const tau=Math.PI*2,K=shape.knots
 // Bark at the rooted collar, splitting into a few flattened buttresses.
 for(let j=0;j<5;j++){
    const a=j*2.3999+rand()*.59
    const start=K[0].clone().add(horiz(a,.038))
    const elbow=horiz(a,.312+.167*rand()).add(up(-.067+rand()*.148))
    limb(start,elbow,.11,.074,4)
    limb(elbow,horiz(a+.12,.58+.297*rand()).add(up(-.423)),.078,.04,3)
 }
 // Short, often dead, low twigs give scale to an otherwise even trunk.
 for(let j=0;j<3;j++){
    const a=j*2.281+id*1.44
    const root=K[Math.floor(j/2)+1]
    const knee=root.clone().add(horiz(a,.31+.283*rand())).add(up(-.065))
    const tip=knee.clone().add(horiz(a-.32,.13+.36*rand())).add(up(.142+.156*rand()))
    limb(root,knee,.054,.027,4);limb(knee,tip,.031,.012,3)
 }
 function needleFan(origin,az,r,age){
    const x=horiz(az+1.57,r),z=horiz(az,r*(.62+.32*rand()))
    z.y=.16*r+rand()*.43*r
    x.y=(rand()-.5)*.36*r
    const k=Math.floor(rand()*3)
    quad(origin.clone().addScaledVector(x,-.5).addScaledVector(z,-.09),
         origin.clone().addScaledVector(x,.5).addScaledVector(z,-.09),
         origin.clone().addScaledVector(x,.5).addScaledVector(z,.91),
         origin.clone().addScaledVector(x,-.5).addScaledVector(z,.91),k,
         .523+.154*age,.973+.238*age+.138*rand())
 }
 for(let {base,join,tip,a,t} of shape.arms){
    const num=lite?2:(t<.56?5:4)
    const span=.43*(.99-.37*t)
    for(let j=0;j<num;j++){
      const s=j%2?-1:1,linear=(j+rand())/num
      const anchor=linear<.24?base.clone().lerp(join,.46+.36*rand()):join.clone().lerp(tip,.098+.87*linear)
      const az=a+s*(.492+1.141*rand())
      const reach=span*(.39+.78*rand())
      const elbow=anchor.clone().add(horiz(az,reach*.64)).add(up((rand()-.45)*.138))
      const end=elbow.clone().add(horiz(az-.17*s,reach*.43)).add(up(.091+.211*rand()))
      limb(anchor,elbow,.035*(1.19-t*.42),.021,3)
      limb(elbow,end,.022,.011,3)
      needleFan(end,az,.677-.174*t+rand()*.35,t)
      if(!lite){
         const split=elbow.clone().add(horiz(az-.43*s,reach*.56)).add(up(.154+.31*rand()))
         limb(elbow,split,.017,.007,3)
         needleFan(split,az-.49*s,.57-.167*t+rand()*.391,t)
      }
    }
 }
 for(let i=0;i<4;i++){
    const a=tau*(i/4+.328)
    const root=K[K.length-1],tip=root.clone().add(horiz(a,.52+.33*rand())).add(up(.19+.42*rand()))
    limb(root,tip,.036,.013,4);needleFan(tip,a,.73+.16*rand(),.96)
 }
}

