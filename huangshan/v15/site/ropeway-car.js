// Painted miniature cabins. Only the livery families and the choice between
// small cars, two larger cars and a rail carriage are inferred from exterior
// pictures. Windows, door placement, dimensions and seating are illustrative.
import {kit,finish,surfaces} from './models-kit.js'
const {iron,lamp}=finish
const exterior=[0x198569,0x356e85,0x4c8066,0x39878e,0x374345]
const capColour=[0xa6aca6,0x697b83,0x899695,0xe1e2d8,0x526367]
const dark=0x14272a,alloy=0xb1bdb7,seal=0x172023,shoe=0x38484a,white=0xe4e4db
export function carExtent(i){
 const tram=i===4,wide=i===3
 return {w:tram?1.71:wide?3.201:1.359,d:tram?6.066:wide?4.701:1.284,h:wide?1.466:tram?1.354:1.162,
   r:tram?.227:wide?.408:i===0?.588:.405,tram,wide}
}
function outline(w,d,r,N){
 const points=[]
 for(let q=0;q<4;q++){
   let cx=q===0||q===3?w-r:-w+r,cz=q<=1?d-r:-d+r
   for(let j=0;j<=N;j++){
      let a=(q+j/N)*Math.PI/2
      points.push([cx+r*Math.cos(a),cz+r*Math.sin(a)])
   }
 }
 return points
}
export function cabinGeometry(T,i){
 const K=kit(T),{V,box:B,quad:Q,tri,beam}=K
 const {w,d,h,r,tram,wide}=carExtent(i)
 const loop=outline(w,d,r,tram||wide?2:3)
 const paint=exterior[i],silver=wide?white:i===0?0x9bafa3:0x9eafa7
 const rows=tram?
   [[-h,.952,seal],[-h+.235,1,dark],[-h+.339,1,0x677577],[-h+.536,1,dark],[h-.213,1,0x243e44,16],[h-.128,1,dark],[h-.077,.987,alloy],[h,.95,shoe]]:
   [[-h,.746,seal],[-h+.166,.887,dark],[-h+.248,.959,paint],[-h+.38,.993,paint],[-h+.439,1,silver],
    [-h+.519,1,dark],[h-.379,1,wide?0x355557:0x253d40,16],[h-.284,1,seal],[h-.203,.977,paint],[h-.116,.945,wide?white:paint],[h-.079,.91,silver],[h,.801,capColour[i]]]
 let old
 for(let [y,f,col,k=iron] of rows){
   const top=loop.map(([x,z])=>V(x*f,y,z*f))
   for(let j=0;j<loop.length;j++){
     const n=(j+1)%loop.length
     if(old){
       const a=old[j],b=old[n],width=a.distanceTo(b)
       Q(a,top[j],top[n],b,col,k===16?k+i/16:k,k===16?[0,0,0,1,width,1,width,0]:null)
     }
     if(!old||y===h)tri(top[j],top[n],V(0,y,0),old?capColour[i]:seal,iron)
   }
   old=top
 }
 if(!tram){
   const y=wide?5.6:3.4
   beam(V(0,h+.05,0),V(-.224,y-.387,.019),wide?.157:.107,wide?.126:.084,shoe,iron,6)
   beam(V(-.224,y-.387,.019),V(0,y-.071,0),.093,.083,alloy,iron,6)
   B(0,y-.054,0,.209,.171,wide?4.546:1.171,shoe,iron)
   B(0,h+.087,0,.469,.174,.449,0x435159,iron)
 }else{
   for(let s of [-1,1]){
      B(s*.855,-h-.135,0,.137,.293,d*1.86,shoe,iron)
      for(let j=-1;j<=1;j++)B(s*.855,-h-.201,j*3.521,.209,.336,1.509,seal,iron)
   }
 }
 return K.geometry()
}
function trim(T,i){
 const K=kit(T),{V,box:B,beam,quad:Q}=K,{w,d,h,r,tram,wide}=carExtent(i)
 const paint=exterior[i],rise=wide?5.6:3.4
 const bottom=-h+(tram?.503:.423),top=h-(tram?.13:.254)
 const end=tram?2:wide?4:2,side=tram?11:wide?7:2
 for(let s of [-1,1]){
    const dz=(w-r)*2/end,dx=(d-r)*2/side
    for(let n=0;n<=side;n++){
       const z=-d+r+dx*n
       B(s*(w+.013),(bottom+top)*.5,z,.044,top-bottom,.061,seal,iron)
       if(n>0&&n<side){
          B(s*(w+.036),(bottom+top)*.5,z+.022,.027,top-bottom,.018,shoe,iron)
       }
       if(!n)continue
       // Narrow quarter-light at the top of a smoked sliding pane. The
       // strong dark framing also reads in the full-bridge portrait view.
       B(s*(w+.019),top-.208,z-.5*dx,.042,.046,dx-.035,seal,iron)
       if(n%3===1||!wide&&!tram)B(s*(w+.018),top-.104,z-.5*dx,.046,.031,dx*.81,alloy,iron)
       if(tram){
         B(s*(w+.016),bottom-.142,z-.5*dx,.043,.09,dx*.79,n%2===1?0x728681:0x34474a,iron)
       }
    }
    for(let n=0;n<=end;n++){
       let x=-w+r+dz*n
       B(x,(top+bottom)*.5,s*(d+.011),.063,top-bottom,.034,seal,iron)
       if(!n)continue
       B(x-dz*.5,top-.191,s*(d+.016),dz-.02,.052,.045,seal,iron)
       if(!tram&&wide)B(x-dz*.5,bottom-.121,s*(d*.99+.01),dz*.81,.064,.039,white,iron)
    }
    if(!tram){
       for(let e of [-1,1]){
          B(s*(w+.041),bottom+.244,e*.106,.069,.040,.139,alloy,iron)
          B(s*(w+.036),top-.293,e*.155,.056,.073,.093,shoe,iron)
          B(s*w*.61,h+.041,e*d*.396,.108,.073,d*.685,shoe,iron)
          B(s*w*.61,h+.08,e*d*.589,.069,.065,d*.193,alloy,iron)
          B(s*w*.356,-h+.115,e*d*.854,w*.224,.037,.081,seal,iron)
       }
       for(let j=-2;j<=2;j++)B(s*w*.359,h+.019,j*.098,w*.217,.041,.056,seal,iron)
       B(s*w*.394,-h-.019,0,w*.178,.079,d*.89,shoe,iron)
       for(let j of [-1,1]){
          B(s*w*.433,-h+.186,j*d*.883,w*.167,.052,d*.041,alloy,iron)
          B(s*w*.433,-h+.244,j*d*.934,w*.128,.05,d*.028,s>0?0x8a3b2e:0xe5d4a8,iron)
       }
    }else{
       B(s*(w-.049),h+.059,0,.089,.169,2*d*.87,shoe,iron)
       for(let j=-3;j<=3;j++){
          B(0,h+.039,j*1.491,1.68*w,.096,.097,seal,iron)
          B(s*.729,h+.047,j*1.491+.701,1.34,.091,1.311,0x20373d,16+i/16)
       }
       for(let j of [-1,1]){
          B(s*.811,bottom-.173,j*d,.581,.139,.052,0xcfc7b0,iron)
          B(s*.742,bottom-.127,j*(d+.041),.16,.093,.042,0xccc5ac,iron)
       }
    }
 }
 if(!tram){
    for(let z of [-.27,.27]){
       B(0,h+.053,z,1.355*w,.093,.151,shoe,iron)
       B(-.174,rise-.323,z,.193,.118,.399,shoe,iron)
       beam(V(-.135,h+.164,z),V(-.201,rise-.389,z),.034,.029,alloy,iron,6)
       beam(V(-.178,h+.221,z),V(-.702,h+.047,z),.054,.046,alloy,iron,6)
       beam(V(-.178,h+.221,z),V(.627,h+.047,z),.046,.043,alloy,iron,6)
    }
    B(0,h+.216,0,.511,.133,.601,shoe,iron)
    B(-.203,rise-.261,0,.114,.072,1.084,alloy,iron)
    for(let z of [-.513,0,.513]){
       beam(V(-.23,rise-.093,z),V(.23,rise-.093,z),.146,.146,edgeColour(i),iron,8,true)
       beam(V(-.251,rise-.093,z),V(.251,rise-.093,z),.088,.088,alloy,iron,8,true)
    }
    if(wide){
       for(let z of [-1.86,1.86]){
          beam(V(.036,h+.19,z),V(.036,rise-.19,z),.108,.101,shoe,iron,8)
          beam(V(.036,h+.19,z),V(.036,rise-.19,0),.126,.087,paint,iron,6)
          B(0,h+.088,z,1.441*w,.182,.342,shoe,iron)
       }
    }
 }
 return K.geometry()
}
function edgeColour(i){return i===0?0x1b3335:0x2e4144}
export function carDress(T,group,i,n){
 const m=new T.InstancedMesh(trim(T,i),surfaces(T),Math.min(n,11))
 m.name='近景吊厢细部 · '+i;m.castShadow=m.receiveShadow=true;m.frustumCulled=false
 m.userData.line=i;m.userData.role='trim';m.count=0;m.visible=false
 group.add(m)
 const point=new T.Vector3(),mat=new T.Matrix4()
 return (observer,cars)=>{
    if(!observer){m.visible=false;return}
    let j=0
    for(let k=0;k<n&&j<m.instanceMatrix.count;k++){
       cars.getMatrixAt(k,mat);point.setFromMatrixPosition(mat)
       if(point.distanceToSquared(observer)>147*147)continue
       m.setMatrixAt(j++,mat)
    }
    m.visible=j>0;m.count=j
    if(j)m.instanceMatrix.needsUpdate=true
 }
}
export const cabinMaterial=surfaces
