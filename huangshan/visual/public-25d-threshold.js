
// Outdoor stage for the public 2.5D showcase. This is set dressing around the
// existing East Gate *transport marker*, NOT a surveyed gate, ticket desk,
// pedestrian link, road, route waypoint, or information about current access.
// All geometry is anchored to the supplied original height() and stays in one
// small patch. The project can omit this module without changing navigation.
const TAU=Math.PI*2
const mix=(a,b,q)=>a+(b-a)*q
const clamp=(q,a=0,b=1)=>Math.max(a,Math.min(q,b))
function rng(seed){
 let s=seed>>>0
 return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
}
const area=(a,b,c)=>(b.u-a.u)*(c.v-a.v)-(b.v-a.v)*(c.u-a.u)
function cut(poly,hull){
 let a=poly
 for(let i=0;i<hull.length&&a.length;i++){
    const s=hull[i],t=hull[(i+1)%hull.length],b=[]
    for(let j=0;j<a.length;j++){
       const p=a[j],q=a[(j+1)%a.length],d=area(s,t,p),e=area(s,t,q)
       if(d>=0)b.push(p)
       if((d<0)!==(e<0)){
          const f=d/(d-e);b.push({u:mix(p.u,q.u,f),v:mix(p.v,q.v,f)})
       }
    }
    a=b
 }
 return a
}
export function gateStage({T,scene,height,geo,places}){
 const group=new T.Group()
 group.name='黄山东门方向｜漫游场景示意（非检票口）'
 group.userData.sceneryOnly=true
 scene.add(group)
 const place=places?.find(o=>o.name==='黄山东大门')
 const p=place&&geo(place.lon,place.lat)
 if(!p||!Number.isFinite(p.x+p.z+height(p.x,p.z)))return {clearings:[],group}
 // The surveyed marker remains in place. The uneven pad is biased toward
 // the existing camera, with a rail *only* along the lower/right side.
 const u0={x:.852524522,z:.522687229},v0={x:-.522687229,z:.852524522}
 const cx=p.x+v0.x*1.35,cz=p.z+v0.z*1.35,H=height(cx,cz)
 const rand=rng(158317249),fresh=(u,v,lift=0)=>{
    const x=cx+u*u0.x+v*v0.x,z=cz+u*u0.z+v*v0.z
    return new T.Vector3(x,height(x,z)+lift,z)
 }
 const withY=(x,y,z)=>new T.Vector3(x,y,z)
 const hue=(hex)=>new T.Color(hex)
 const rock=[0x7c7868,0x878477,0x8f8993,0x8e8572,0x9d977f,0x767b76,0x807d72,0x908a80]
 const gravel=[0x686554,0x6e705a,0x8a8067,0x84816f,0x737560,0x7b6c56]
 const greens=[0x536946,0x66784b,0x6c7951,0x546242,0x8b845a]
 const soft=[[-5.3,-2.96],[-4.06,-4.25],[-2.03,-4.61],[.49,-4.69],[2.97,-4.08],[4.86,-2.84],[5.74,-.75],[5.64,1.37],[4.66,3.25],[2.88,4.12],[.45,4.43],[-1.88,4.28],[-3.97,3.72],[-5.09,2.49],[-5.61,.61],[-5.57,-1.42]]
 const shape=soft.map(([u,v])=>({u,v})),outer=shape.map(({u,v},i)=>({u:u*(1.043+rand()*.046),v:v*(1.06+rand()*.057)}))
 const positions=[],normals=[],colours=[],finishes=[]
 const temp=new T.Color()
 function tri(a,b,c,colour,kind=0,s=1){
   const ax=b.x-a.x,ay=b.y-a.y,az=b.z-a.z,bx=c.x-a.x,by=c.y-a.y,bz=c.z-a.z
   const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,k=Math.hypot(x,y,z)
   if(k<1e-8)return
   for(let [idx,q] of [a,b,c].entries()){
      positions.push(q.x,q.y,q.z);normals.push(x/k,y/k,z/k)
      temp.copy(colour).multiplyScalar(s*(idx===0?.971:idx===1?.994:1.024))
      colours.push(temp.r,temp.g,temp.b);finishes.push(kind)
   }
 }
 function quad(a,b,c,d,col,kind=0,s=1){tri(a,b,c,col,kind,s);tri(a,c,d,col,kind,s*.985)}
 function top(a,b,c,col,kind=0,s=1){
   const y=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)
   if(y>0)tri(a,b,c,col,kind,s);else tri(a,c,b,col,kind,s)
 }
 const midpoint=(a,b)=>({u:(a.u+b.u)/2,v:(a.v+b.v)/2})
 // A joint bed below inset paving. Subdivide so it follows the same subtle
 // DEM breaks and the rocky perimeter drapes beneath the surrounding ground.
 const mortar=hue(0x655f50),duff=hue(0x6d6654)
 for(let i=0;i<outer.length;i++){
   const a=outer[i],b=outer[(i+1)%outer.length],c=shape[i],d=shape[(i+1)%shape.length]
   const A=fresh(a.u,a.v,-.012),B=fresh(b.u,b.v,-.012),C=fresh(c.u,c.v,.016),D=fresh(d.u,d.v,.016)
   top(A,B,C,duff,1,.83+.20*rand());top(C,B,D,duff,1,.86+.16*rand())
   // Split the spoke once so sparse terrain triangulation cannot lift a corner.
   const h0={u:c.u*.52,v:c.v*.52},h1={u:d.u*.52,v:d.v*.52}
   const O=fresh(0,0,.016),E=fresh(h0.u,h0.v,.016),F=fresh(h1.u,h1.v,.016)
   top(E,F,C,mortar,1);top(C,F,D,mortar,1);top(O,E,F,mortar,1)
 }
 // Independently hewn, staggered flagstones, each with a 1–3 cm joint
 // and small bevel; stones stop at the silhouette instead of drawing a route.
 let row=0
 for(let v=-5.05;v<5.02;v+=.71,row++){
   const st=row%2?.48:0
   for(let x=-6.4+st;x<6.23;x+=.96){
      const a=x+.01+.105*rand(),b=x+.924-.096*rand()
      const q=v+.018+.125*rand(),w=v+.694-.117*rand()
      const corners=[{u:a+.06*rand(),v:q+.05*rand()},{u:b-.06*rand(),v:q+.068*rand()},{u:b-.068*rand(),v:w-.055*rand()},{u:a+.057*rand(),v:w-.048*rand()}]
      const hull=cut(corners,shape)
      if(hull.length<3)continue
      const u=hull.reduce((s,q)=>s+q.u,0)/hull.length,t=hull.reduce((s,q)=>s+q.v,0)/hull.length
      const variation=rand(),lift=.024+.032*variation
      const natural=.93+.14*Math.sin(.79*u-.92*t)+.14*rand()
      const wear=1-clamp((Math.hypot(u*.90,t+.41)-2.24)/4.65)
      const col=hue(rock[Math.min(rock.length-1,Math.floor(rand()*rock.length))]).lerp(hue(0x989078),.14+.22*wear)
      const mid=fresh(u,t,lift+.004)
      for(let j=0;j<hull.length;j++){
        const q=hull[j],z=hull[(j+1)%hull.length]
        const A=fresh(q.u,q.v,.018),B=fresh(z.u,z.v,.018)
        const C=fresh(mix(q.u,u,.121),mix(q.v,t,.172),lift),D=fresh(mix(z.u,u,.121),mix(z.v,t,.172),lift)
        top(A,B,D,col,0,natural*.77);top(A,D,C,col,0,natural*.845)
        top(C,D,mid,col,0,natural)
      }
   }
 }
 // Three shallow broken footing ledges dissolve into forest duff. These
 // short stones have no exit, arrows or directional continuation.
 function stone(u,v,rx,rz,up,hex,theta){
   const N=5+(rand()>.53),a=[],b=[],col=hue(hex),topside=fresh(u+.2*rx,v-.08*rz,up*.88)
   for(let i=0;i<N;i++){
      const t=(i+.07+.18*rand())*TAU/N+theta
      const x=Math.cos(t)*rx*(.66+.34*rand()),z=Math.sin(t)*rz*(.68+.32*rand())
      a.push(fresh(u+x,v+z,-.094-.045*rand()))
      b.push(fresh(u+x*.71+rx*.093,v+z*.68,up*(.59+.40*rand())))
   }
   for(let i=0;i<N;i++){
      const n=(i+1)%N
      quad(a[n],a[i],b[i],b[n],col,2,.74+.23*rand())
      top(b[i],b[n],topside,col,2,.86+.22*rand())
   }
 }
 for(let i=0;i<83;i++){
   const at=rand()*outer.length,j=Math.floor(at),f=at-j,a=outer[j],b=outer[(j+1)%outer.length],t=1.004+.248*rand()
   const U=mix(a.u,b.u,f)*t,V=mix(a.v,b.v,f)*t
   const broad=.076+.173*rand(),rise=.026+.121*rand()
   stone(U,V,broad,broad*(.69+.64*rand()),rise,gravel[i%gravel.length],rand()*TAU)
 }
 for(const [u,v,a,b,h] of [[4.81,-3.44,.63,.44,.21],[5.42,2.63,.56,.36,.22],[4.87,3.25,.81,.35,.19],[-3.51,4.16,.67,.43,.16],[-4.66,3.94,.79,.49,.19],[-5.65,1.01,.53,.34,.34],[-4.59,-3.88,.61,.34,.24],[.42,4.43,1.02,.26,.093],[-.7,4.63,.48,.27,.108],[1.57,4.29,.46,.26,.12]])stone(u,v,a,b,h,rock[(a*41|0)%rock.length],.481)
 // The low larch rail is only a side edge. No overhead beam, opening or booth.
 function beam(A,B,wide,deep,hex,k){
   const m=B.clone().sub(A).normalize(),s=new T.Vector3().crossVectors(m,new T.Vector3(0,1,0)).normalize()
   if(s.lengthSq()<.01)s.set(1,0,0)
   const v=new T.Vector3().crossVectors(m,s).normalize()
   const c=hue(hex);const corners=Q=>[
     Q.clone().addScaledVector(s,-wide).addScaledVector(v,-deep),Q.clone().addScaledVector(s,wide).addScaledVector(v,-deep),
     Q.clone().addScaledVector(s,wide).addScaledVector(v,deep),Q.clone().addScaledVector(s,-wide).addScaledVector(v,deep)]
   const a=corners(A),b=corners(B)
   for(let i=0;i<4;i++)quad(a[i],a[(i+1)%4],b[(i+1)%4],b[i],c,k,.73+.128*i)
   quad(...b,c,k,.94);quad(...a.reverse(),c,k,.83)
 }
 const posts=[[4.62,-3.28],[5.31,-2.04],[5.68,-.68],[5.69,.73],[5.41,2.075]]
 for(let j=0;j<posts.length;j++){
   const [u,v]=posts[j];const a=fresh(u,v,.021),b=fresh(u,v,.703)
   stone(u,v,.24,.21,.136,0x817967,.51)
   beam(a,b,.092,.073,0x6f5741,3)
   beam(fresh(u,v,.66),fresh(u,v,.728),.109,.086,0x4f4636,3)
   if(j){
     const [U,V]=posts[j-1]
     beam(fresh(U,V,.592),fresh(u,v,.592),.068,.058,0x786248,3)
     beam(fresh(U,V,.308),fresh(u,v,.308),.038,.026,0x574b3b,3)
   }
 }
 // A few individually modelled fine leaves, not crossing paint cards.
 for(const [u,v,K] of [[-5.81,-2.21,14],[-4.21,-4.53,18],[.81,-4.91,12],[3.46,-4.24,18],[-5.91,.81,16],[-3.23,4.433,14],[-4.11,4.06,17],[5.88,2.18,15],[2.89,4.37,12],[5.88,-.75,8]]){
   for(let k=0;k<K;k++){
      const q=u+.68*(rand()-.5),m=v+.68*(rand()-.5),a=rand()*TAU,h=.14+.38*rand(),len=.08+.22*rand(),lean=.16+.24*rand()
      const v0=fresh(q,m,.014),v1=fresh(q+Math.sin(a)*len,m+Math.cos(a)*len,h*.61),v2=fresh(q+lean*Math.sin(a),m+lean*Math.cos(a),h)
      const side=.027+.023*rand(),dx=Math.cos(a)*side,dz=-Math.sin(a)*side
      const tint=hue(greens[(k+(u*67|0)+99)%greens.length])
      const v3=withY(v1.x+dx,v1.y-.027,v1.z+dz),v4=withY(v1.x-dx,v1.y-.025,v1.z-dz)
      tri(v0,v3,v1,tint,4,.84);tri(v0,v1,v4,tint,4,.76)
      tri(v1,v3,v2,tint,4,1.04);tri(v4,v1,v2,tint,4,.96)
   }
 }
 const g=new T.BufferGeometry()
 for(const [n,a,s] of [['position',positions,3],['normal',normals,3],['color',colours,3],['hsCourt',finishes,1]])g.setAttribute(n,new T.Float32BufferAttribute(a,s))
 g.computeBoundingSphere()
 const mat=new T.MeshStandardMaterial({name:'松谷石片与木栏｜布景示意',vertexColors:true,side:T.DoubleSide,roughness:.918,metalness:0})
 mat.customProgramCacheKey=()=> 'public-huangshan-threshold-granite-1'
 mat.onBeforeCompile=s=>{
    s.vertexShader='attribute float hsCourt; varying vec3 hsStageWorld; varying float hsStageKind;\n'+ s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhsStageWorld=position;hsStageKind=hsCourt;')
    s.fragmentShader='varying vec3 hsStageWorld; varying float hsStageKind;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',[
        '#include <normal_fragment_maps>',
        'vec3 q=hsStageWorld;',
        'float foot=length(fwidth(q));',
        'float micro=1.-smoothstep(.024,.20,foot);',
        'float crystal=sin(dot(q,vec3(26.43,31.22,-21.816))+2.34*sin(dot(q,vec3(5.31,1.916,6.49))));',
        'float band=sin(dot(q,vec3(6.24,9.51,.244))+.81*sin(dot(q,vec3(.92,.52,2.11))));',
        'float stain=smoothstep(.12,.823, .56*sin(q.x*1.61+q.z*1.354)+.33*sin(q.z*.941+q.y*.461));',
        'if(hsStageKind<2.5){',
        '  float mica=1.-smoothstep(.044,.099,foot);',
        '  diffuseColor.rgb*=.935+.14*micro*crystal+.092*band+.10*stain;',
        '  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.167,.206,.108),stain*(hsStageKind>.5?.259:.123));',
        '  diffuseColor.rgb+=.063*vec3(.916,.859,.728)*mica*smoothstep(.766,.988,crystal);',
        '}else if(hsStageKind<3.5){float growth=sin(q.y*42.+q.x*8.1+q.z*11.2+.93*band);diffuseColor.rgb*=.911+.162*micro*growth+.089*stain;}',
    ].join('\n'))
 }
 const mesh=new T.Mesh(g,mat);mesh.name='起点石坪、花岗岩碎缘及单侧低木栏｜非设施'
 mesh.castShadow=true;mesh.receiveShadow=true
 group.add(mesh)
 group.userData.bounds={marker:[p.x,p.z],hint:[cx,H,cz],largestRadius:g.boundingSphere.radius,triangles:positions.length/9,sceneryOnly:true}
 return {clearings:[[cx,cz,13.45]],group}
}

