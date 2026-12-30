import {T,Model,finish,caption,rng,shade} from './craft.mjs'
import {welcomeRelief} from './pines.mjs'
import {fragment} from './geology.mjs'
import {tree,tufts,boulder} from './botany.mjs'
import {sign,bench,planter} from './architecture.mjs'
import {bearing,mix} from './routes.mjs'

// 【推断】Station interiors, number of bays, materials and timber joinery.
// All fixtures live in the same frame as the gondola track or bus berth.
// Local -Z points up the line, X goes across the two wire ropes.
const ivory=0xf0e8da,slate=0x3a4549,copper=0xab6c3d,iron=0x374645,
      rock=0xb6aa97,deep=0x213133,sand=0xddd1bc,gold=0xc99957
function assembly(root,ref){
 const frame=new T.Group(),m=new Model()
 frame.position.fromArray(ref.center)
 frame.rotation.y=-ref.yaw
 frame.name=ref.key
 root.add(frame)
 const stone=m.mat('stone'),wood=m.mat('timber'),metal=m.mat('bronze'),tiles=m.mat('tile'),glass=m.mat('glass')
 const lamp=m.mat('light')
 const box=(x,y,z,w,h,d,c=rock)=>stone.box(x,y,z,w,h,d,c)
 function text(label,x,y,z,w,h,dir=0,opts={}){
   return caption(frame,label,[x,y,z],w,h,dir,{font:'SimSun',fg:'#fff2c1',weight:700,...opts})
 }
 function platform(x,z,w,d,h=-.036,down=14){
   tiles.box(x,h-down*.5-.125,z,w-.08,down,d-.08,0x978e83,0,3.06)
   stone.box(x,h-.12,z,w+.15,.172,d+.15,0x777064)
   tiles.box(x,h-.027,z,w,.054,d,sand,0,4.12)
 }
 function post(x,y,z,h,w=.34){
   box(x,y+h*.5,z,w,h,w,ivory)
   wood.box(x,y+h*.49,z,w+.057,h*.88,w+.057,0x8a5230)
   box(x,y+.285,z,w+.119,.57,w+.119,rock)
   metal.box(x,y+.615,z,w+.085,.103,w+.085,slate)
   metal.box(x,y+h-.23,z,w+.28,.457,w+.28,slate)
   wood.box(x,y+h-.46,z,w+.17,.124,w+.17,copper)
 }
 function windows(x,y,z,n,w,h,angle=0){
   const c=Math.cos(angle),s=Math.sin(angle),pt=(side,d)=>[x+side*c+s*d,z-side*s+c*d]
   function strip(a,d,level,span,height,depth,col,material=metal){
     const [X,Z]=pt(a,d)
     material.box(X,level,Z,span,height,depth,col,-angle)
   }
   strip(0,-.14,y+h/2,n*w+.39,h+.29,.358,deep)
   for(let j=0;j<n;j++){
     const k=(j-(n-1)/2)*w
     strip(k,.055,y+h*.49,w-.073,h-.144,.077,j%5?0x3f6566:0x4c6765,glass)
     strip(k-w*.5,.157,y+h*.5,.072,h+.08,.13,slate)
     if(j%4===0)strip(k-w*.5,.23,y+h*.5,.135,h+.29,.279,copper,wood)
   }
   strip(0,.135,y+h*.76,n*w,.096,.145,slate)
   strip(0,.16,y-.085,n*w+.32,.211,.43,rock,stone)
   strip(0,.08,y+h,n*w+.42,.133,.59,slate)
 }
 // Rows of slate seams, exposed rafters and a small bronze ridge.
 function roof(x,y,z,w,d,rise=.86,glazed=false){
   const gap=.627,n=Math.ceil(w/gap)
   for(const s of [-1,1]){
     const point=(u,t,h=0)=>[x+u*w*.5,y+h+rise*(1-t),z+t*s*d*.5]
     const a=point(-1,1),b=point(1,1),c=point(1,0),q=point(-1,0)
     metal.quad(a,b,c,q,0x505c60,w*.64,d*.55)
     wood.quad(point(-1,1,-.18),point(1,1,-.18),point(1,0,-.18),point(-1,0,-.18),0x654834,w*.32,d*.22)
     metal.box(x,y-.11,z+s*d/2,w+.18,.23,.22,slate)
     wood.box(x,y-.29,z+s*(d/2-.33),w,.2,.31,copper)
     metal.box(x,y-.178,z+s*(d/2+.132),w+.09,.057,.056,0xb79568)
     for(let i=0;i<=n;i++){
       const u=i*2/n-1
       metal.tube(point(u,1,.026),point(u,0,.026),.037,.038,0x657075,5)
       wood.box(x+u*w*.5,y-.16,z+s*(d/2-.41),.115,.172,.87,0x795338)
       if(glazed&&i>1&&i<n-3&&i%4!==2){
         const v=u+1.9/n
         glass.quad(point(u,.78,.057),point(v,.78,.057),point(v,.16,.057),point(u,.16,.057),0x72959b)
       }
     }
     for(const t of [-1,1]){
       stone.tri(point(t,1,-.17),point(t,0,-.17),[x+w*t/2,y-.21,z],ivory)
       metal.tube(point(t,1),point(t,0),.132,.127,slate,6)
     }
   }
   metal.box(x,y+rise+.091,z,w+.32,.206,.278,slate)
 }
 function rail(x,z,X,Z,y=0){
   const n=Math.max(1,Math.ceil(Math.hypot(X-x,Z-z)/1.47))
   for(const [h,r,c] of [[.14,.03,iron],[.86,.037,iron],[1.078,.064,copper]])
     metal.tube([x,y+h,z],[X,y+h,Z],r,r,c,6,true)
   for(let i=0;i<=n*5;i++){
     const u=i/(n*5),a=mix(x,X,u),b=mix(z,Z,u),post=i%5===0
     metal.post(a,y+(post?-.16:.15),b,post?.058:.018,post?1.235:.729,iron,undefined,5)
   }
 }
 function arch(x,y,z,w,h,width,front=1){
   // Round-headed opening through a lime-washed screen, facing local +X.
   const n=18,r=w*.5,crown=h-r-.38
   const a=(i,dx,lift=0)=>[x+front*dx,y+crown+Math.sin(i*Math.PI/n)*(r+lift),z+Math.cos(i*Math.PI/n)*(r+lift)]
   for(const s of [-1,1]){
     box(x,y+h*.5,z+s*(r+.33),width,h,.663,ivory)
     box(x,y+.324,z+s*(r+.34),width+.091,.657,.746,rock)
     stone.box(x+front*width*.51,y+crown*.5,z+s*(r+.091),.151,crown,.164,sand)
   }
   for(let i=0;i<n;i++){
     const u=i+1,half=width*.5,b=a(i,half),c=a(u,half)
     stone.quad(b,c,a(u,-half),a(i,-half),0xb4aa93)
     stone.quad(a(i,half+.068),a(u,half+.068),a(u,half+.068,.18),a(i,half+.068,.18),sand)
     for(const s of [half,-half]){
       const q=a(i,s),f=a(u,s)
       stone.quad(q,f,[f[0],y+h,f[2]],[q[0],y+h,q[2]],ivory)
     }
   }
   stone.box(x,y+h+.064,z,width+.17,.171,w+1.42,slate)
   metal.box(x,y+h+.201,z,width+.24,.125,w+1.48,0x4f5858)
 }
 return {frame,m,metal,glass,wood,lamp,stone,tiles,post,text,platform,windows,box,roof,rail,arch}
}

function machinery(k,high,edge){
 const {metal,stone,lamp,platform,post,rail,text}=k
 const dir=high?-1:1
 const y=-.073
 for(const [a,b] of [[-7.36,-1.269],[1.269,3.53],[6.069,9.83]]){
   platform((a+b)*.5,0,b-a,17.52,y,11)
   for(const v of [a,b]){
     if(v===-7.36||v===9.83)continue
     const side=v===a?1:-1
     metal.box(v+side*.12,y+.052,0,.21,.055,17.48,0xceb048)
     for(let j=-22;j<=22;j++)stone.box(v+side*.53,y+.059,j*.383,.32,.041,.092,0xeee3c4)
     metal.box(v,y-.334,0,.08,.511,17.48,0x343d39)
   }
 }
 platform(1.043,dir*10.95,16.92,4.43,y,14)
 // The machinery sits above the hanger, leaving the full load gauge open.
 for(const x of [0,4.8]){
   metal.box(x,4.31,0,1.414,.86,17.1,0xd2d4cc)
   for(const side of [-1,1]){
     metal.box(x+side*.639,4.714,0,.214,.294,17.26,iron)
     metal.box(x+side*.62,4.21,0,.201,.266,17.44,0x087896)
   }
   for(let j=-14;j<=14;j++){
     const z=j*.559
     metal.tube([x-.318,3.94,z],[x+.318,3.94,z],.204,.204,0x37403f,9,true)
   }
 }
 for(let j=-2;j<=2;j++){
   const z=j*3.62
   for(const x of [-6.41,8.66]){
     post(x,-.06,z,6.02,.378)
     metal.tube([x,4.29,z],[x+(x<0?1:-1)*1.67,5.79,z],.114,.101,slate)
   }
   metal.box(1.1,5.92,z,15.46,.331,.277,slate)
   for(const x of [-4.14,2.5,7.16])lamp.box(x,5.693,z,1.402,.087,.235,0xffebc3)
 }
 for(const x of [-1.54,6.38,1.575]){
   rail(x,dir*1.63,x,dir*7.88)
   rail(x,-dir*1.24,x,-dir*8.22)
   for(const z of [1.49,-1.15])metal.post(x,-.09,z*dir,.087,1.22,0x56554a,.081,9)
 }
 rail(-1.63,-dir*8.2,-7.1,-dir*8.2)
 rail(6.4,-dir*8.2,9.73,-dir*8.2)
 if(high){
   // A low sign fixed to the platform guard, beside the boarded
   // lane. Suspended text in the exit turn would fill the camera.
   const z=-5.33
   for(const x of [1.298,2.063])metal.post(x,-.128,z,.044,2.328,slate,.041,6)
   metal.box(1.68,1.863,z,1.317,.632,.099,0x1c3935)
   metal.box(1.68,2.192,z,1.38,.045,.165,0xc0995d)
   text('出站  ↗',1.68,1.869,z+.058,1.26,.556,0,{small:'EXIT',font:'Microsoft YaHei'})
 }else{
   const mark=-4.171
   metal.box(-3.88,2.89,mark,3.2,.93,.113,0x1c3935)
   for(const t of [-1,1])metal.post(-3.88+t*1.194,3.33,mark,.023,2.61,slate)
   text(edge.label,-3.88,2.89,mark+.07,3.09,.791,0,{small:'ROPEWAY',font:'Microsoft YaHei'})
 }
}

function baiting(k){
 const {frame,m,wood,tiles,metal,lamp,post,text,platform,windows,box,roof,rail,arch}=k
 // The incoming garden path passes a raised courtyard and rounded gates.
 platform(9.81,22.58,18.9,19.2,-.063)
 platform(13.32,15.33,21.24,9.7,-.059)
 platform(5.3,33.94,28.3,18.42,-.072)
 platform(-1.95,15.06,11.72,8.13,-.051)
 platform(-6.98,22.36,10.42,10.57,-.063)
 const w=4.94
 for(let i=-2;i<2;i++){
   arch(4.26,-.06,20.84+i*(w+.66),w,5.73,.6)
   post(3.72,-.06,20.84+i*(w+.66)+2.65,5.82)
 }
 // Foreground portico, side-by-side screens and a covered station wing.
 const stoneWall=0xeae4d8
 box(-15.92,1.713,-.21,15.9,22.82,16.38,stoneWall)
 tiles.box(-15.96,-2.28,14.26,15.87,16.58,14.18,rock,0,3.6)
 box(-6.98,2.02,34.217,25.78,17.22,18.076,stoneWall)
 box(-5.28,2.83,52.23,45.91,19.15,20.12,ivory)
 box(-13.43,3.13,3.47,7.32,14.25,3.28,ivory)
 windows(-7.91,1.39,2.2,11,1.26,3.84,Math.PI/2)
 windows(-8.97,6.51,.61,10,1.44,2.31,Math.PI/2)
 windows(-1.8,1.034,25.15,11,1.157,3.29,Math.PI)
 windows(5.992,3.334,34.17,11,1.295,3.18,Math.PI/2)
 windows(4.53,7.022,17.32,15,1.051,2.58,Math.PI/2)
 windows(17.876,3.81,52.37,12,1.384,4.71,Math.PI/2)
 roof(-15.9,13.13,-.24,17.49,18.47,3.46)
 roof(-.98,10.73,30.27,16.84,24.97,3.06)
 roof(-3.02,12.759,51.97,48.78,22.57,4.06)
 roof(-1.58,10.02,17.68,15.96,20.01,2.17)
 // The hall's freestanding pine is a sculpture, not another landmark pin.
 const screen=0xf1e6cf
 box(-7.82,3.663,15.48,.355,7.606,15.33,screen)
 tiles.box(-7.67,.243,15.48,.449,.49,15.35,0x837762,0,3.27)
 for(let j=0;j<18;j++){
   const z=8.47+j*.84
   wood.box(-7.625,3.726,z,.072,6.712,.037,0xac9780)
   if(j%3===1){
     wood.box(-7.357,7.12,z,.861,.39,.34,0x8d5a34)
     lamp.box(-7.021,6.875,z,.253,.26,.237,0xffdea5)
   }
 }
 for(const z of [8.213,22.853])post(-7.225,-.026,z,7.45,.485)
 wood.box(-7.464,7.31,15.51,.773,.39,15.56,copper)
 const stone=k.stone
 for(const [span,H,color] of [[3.657,.108,0x615347],[3.58,.177,0x967a54],[3.49,.223,0xceb98c]]){
   stone.box(-5.87,H-.104,16.382,2.163,.193,span*2,color)
 }
 const art=rng(23233)
 const slab=m.mat('granite')
 for(const [u,v,k] of [[-2.3,.11,.582],[-1.66,-.271,.723],[-.55,.095,1.117],[.629,-.179,.796],[1.67,.12,.502],[2.33,-.33,.716]]){
   fragment(slab,-5.921+v,.219,16.15-u,k,~~art(1,91388),art(.973,1.617))
 }
 for(let j=0;j<39;j++)fragment(slab,-5.94+art(-.639,.761),.267,13.477+.143*j,art(.13,.323),2291+j*732,art(1.124,1.89))
 welcomeRelief(m,-5.196,.81,16.31)
 metal.box(-7.561,3.78,21.671,.111,4.782,1.232,0x32504b)
 for(const [i,t] of Array.from('迎客松').entries())text(t,-7.495,5.041-1.14*i,21.69,1.07,1.13,Math.PI/2,{font:'STXingkai'})
 metal.box(-7.477,1.97,21.68,.116,.393,.394,0x994633)
 metal.box(-6.68,3.73,10.372,.202,1.13,3.37,0x243733)
 text('乘索道  →',-6.558,3.751,10.372,3.127,.926,Math.PI/2,{small:'BOARDING',font:'Microsoft YaHei'})
 for(const z of [9.23,13.66])post(-6.796,-.077,z,6.5,.237)
 // Clay plaster at the gable pediment, ridged tiles and clerestory.
 box(-.26,8.07,17.69,9.26,4.35,20.02,ivory)
 box(.39,5.929,16.85,10.03,.252,20.38,slate)
 for(let i=0;i<5;i++){
   const z=6.86+i*5.66
   wood.box(4.739,7.72,z,.282,4.031,.202,copper)
   box(4.57,5.37,z,.564,1.054,.457,sand)
 }
 for(let i=0;i<12;i++){
   const z=26.28+i*1.34
   wood.box(6.139,2.21,z,.34,4.72,.134,0x885735)
   if(i%3===1)lamp.box(6.38,3.163,z,.44,1.13,.69,0xffdb97)
 }
 tiles.box(6.09,.38,33.93,.093,.72,17.453,rock,0,2.513)
 for(let j=0;j<5;j++){
   const z=36.45+j*.86
   tufts(m,6.53,.13,z,.73,9392+j)
 }
 wood.box(6.23,1.54,32.116,.28,2.691,6.852,0x36463f)
 metal.box(6.398,2.915,32.11,.133,.108,7.01,gold)
 text('白亭  ·  东海',6.399,1.82,32.19,6.13,1.246,Math.PI/2,{gap:.103,font:'STXingkai',fg:'#efd098'})
 text('登黄山    看云海',6.408,.853,32.17,3.94,.425,Math.PI/2,{fg:'#ebd8b9'})
 metal.box(5.117,7.14,20.68,.276,1.832,9.97,0x283e3c)
 metal.box(5.302,8.068,20.68,.229,.109,10.12,gold)
 text('东海索道 · 白亭站',5.296,7.124,20.68,9.14,1.712,Math.PI/2,
    {small:'DONGHAI ROPEWAY    ·    BAITING',font:'STXingkai',gap:.076,fg:'#ffe2a0'})
 for(let i=-1;i<=1;i++){
   const z=9.47+i*2.72
   box(7.044,2.68,z,4.59,5.36,2.727,stoneWall)
 }
 roof(7.29,5.42,9.42,5.41,8.84,1.53)
 for(let i=0;i<10;i++){
   const x=8.642+.33*i,y=2.49+.201*i
   box(x,y*.5,6.58,.34,y,6.918,ivory)
   box(x,y,6.58,.36,.094,6.98,slate)
 }
 for(const side of [-1,1]){
   for(let j=0;j<11;j++){
     const z=-.73+j*1.923,x=side<0?-5.89:8.55
     metal.box(x,5.938,z,2.4,.16,.183,slate)
   }
 }
 roof(-6.75,6.35,-.18,4.53,19.5,.97,true)
 roof(8.19,6.32,.1,4.31,18.93,.96,true)
 // 【推断】The old honey locust is a landmark. Branch form, precise centre
 // and planter dimensions are illustrative, not an individual tree survey.
 planter(m,19.21,-.047,14.27,6.71,6.5,507)
 tree(m,19.61,.51,14.25,14.76,4234,'green',2.42)
 for(const x of [13.91,15.38,20.74]){
   boulder(m,x,-.09,13.39,1.23,732+x,x<17?1.4:1.87)
 }
 for(const x of [4.11,7.95,11.79]){
   for(let j=0;j<3;j++){
     const z=33.42+j*2.5
     planter(m,x,-.057,z,3.43,2.38,8801+j)
     if(j===2)tree(m,x,.48,z,6.62+.11*x,5170+x)
   }
 }
 rail(18.814,25.37,18.814,31.62)
 rail(9.68,-8.23,9.68,4.32)
 rail(23.76,10.635,23.76,19.83)
 bench(m,9.92,-.04,27.29,Math.PI/2)
 bench(m,16.63,-.03,27.287,Math.PI/2)
 for(let j=0;j<11;j++){
   const x=-3+j*.722
   wood.box(x,5.88,16.85,.096,.169,16.42,copper)
 }
 for(let i=0;i<5;i++)lamp.box(2.6,5.732,7.6+i*4.1,.74,.149,.448,0xffe5ab)
 sign(m,frame,11.83,-.043,18.75,Math.PI/2,'↖  乘索道','BOARD HERE')

}

function terraces(k,stop){
 const {metal,glass,wood,tiles,box,platform,post,roof,rail,windows,text}=k
 const {edge,high}=stop
 const east=edge.id==='east'
 const range=east?22.3:13.6
 const inner=east?-16:-11.49
 const out=east?16:7.66
 const label=(high?edge.b:edge.a).replace('吊厢','')
 const depth=east?42:high?22:17.13
 const wing=east?18.6:8.38
 const backed=0xada79b
 const mid=high?-3:1
 platform(1.22,mid,2*range-1,depth,east?-4.48:-3.008,33)
 // Split a taller uphill shoulder and a glazed valley wall. The
 // boarding island and its two lift gauges are always left intact.
 tiles.box(inner,-.91,.34,wing,18.02,depth-.46,backed,0,3.91)
 const face=inner+wing/2
 for(let i=0;i<3;i++)windows(face+.071,-4.02+i*4,.21,east?24:12,1.32,2.89,Math.PI/2)
 windows(inner,1.62,depth/2+.19,east?10:4,1.53,3.57,0)
 for(const s of [-1,1]){
   const z=depth*s*.5
   box(inner,7.91,z-.15,wing+.15,.237,.646,slate)
   wood.box(inner,7.71,z-.19,wing,.22,.54,copper)
 }
 roof(inner,8.134,1,wing+2.29,depth+4.23,3.52,true)
 // Outer wing along the drop is low, leaving the mountain skyline visible.
 if(east){
   tiles.box(out,-4.793,5.47,12.51,17.79,28.71,0xa8a198,0,4.8)
   for(let j=0;j<2;j++)windows(out,-6.714+j*4,19.973,8,1.37,2.47,0)
   for(let j=0;j<3;j++)windows(22.341,-8.22+j*4,4.87,16,1.42,2.91,Math.PI/2)
   windows(9.671,1.013,5.94,15,1.46,2.5,-Math.PI/2)
   roof(out,4.331,5.93,14.26,30.23,2.38,true)
   platform(9.44,-15.61,20.72,9.82,-.025,12)
   platform(7.18,-11.41,13.43,7.71,-.086,7.118)
   rail(18.893,-10.14,18.893,-20.42)
   rail(18.893,-20.42,15.61,-20.42)
   rail(10.61,-20.34,1,-20.34)
   for(let i=0;i<=7;i++)metal.box(18.62,1.694,-10.7-i*1.269,.266,3.42,.123,iron)
   for(let i=0;i<=14;i++){
     const z=-10.44-i*.67
     glass.box(16.88,3.46,z,3.84,.118,.654,0x449ab5)
     metal.box(16.88,3.389,z+.14,4.11,.117,.058,slate)
   }
   metal.box(16.92,3.45,-20.161,4.18,.319,.192,0x5a9cab)
   metal.box(14.937,3.44,-15.256,.162,.28,9.98,slate)
   text('轩辕云道  ↑',16.03,2.931,-18.321,3.47,.792,0,{font:'Microsoft YaHei',bg:'#24443e'})
   for(let i=0;i<12;i++){
     const z=-20.58+i*3.86
     metal.box(22.11,-8.68,z,1.13,16.38,.45,0x766957)
   }
   for(let j=0;j<3;j++){
     const y=-7.16-4.12*j
     box(-.213,y,18.37,43.81,.42,6.31,0xbfb3a3)
     metal.box(-.2,y+.081,21.595,44.08,.336,.188,slate)
     rail(-22.14,21.364,21.798,21.364,y+.18)
     for(const x of [-16.5,-10.46,-4.386,2.765,9.58,16.72])box(x,y-1.88,20.2,.684,4.86,.638,rock)
   }
   for(const x of [-3.86,7.78])post(x,-7.26,17.14,15.38,.521)
   roof(1.36,8.181,18.48,18.08,8.24,1.71,true)
 }else if(!high){
   platform(-5.67,14.172,14.94,10.433,-.163,16.91)
   rail(-12.76,9.64,-7.448,9.64,-.148)
   for(let i=0;i<4;i++){
     const x=-9.37+3.37*i
     post(x,-.146,18.927,4.65,.41)
   }
   roof(-4.91,4.794,19.494,18.185,4.12,.91,true)
 }else if(high){
   platform(4.616,-8.7,9.15,8.23,-.12,12.7)
   if(edge.id==='yungu')platform(10.3,-20.31,11.08,19.842,-.134,17.7)
 }
 for(let j=-2;j<=2;j++){
   const z=j*4.18
   for(const x of [-5.8,8.61]){
     metal.box(x,6.96,z,.27,2.218,.269,slate)
     metal.tube([x,6.22,z],[x+(x<0?2:-2),8.097,z],.107,.117,slate,6)
   }
 }
 roof(-5.452,8.142,0,4.49,20.36,1.06,true)
 roof(8.741,8.142,0,4.12,20.36,1.09,true)
 const x=high?2.26:1.62,z=high?-8.62:8.66
 metal.box(x,6.354,z,13.283,1.637,.279,0x313f39)
 metal.box(x,6.993,z+.15,13.273,.083,.067,0xdeb47a)
 const en={east:'SHIBA LUOHAN FENG',yungu:'YUNGU ROPEWAY',yuping:'YUPING ROPEWAY'}
 text(label,x,6.273,z+.151,10.47,1.31,0,{small:en[edge.id],fg:'#f3d290',gap:.15})

}

function angleStation(root,mats,e,height){
 const i=e.anchors.findIndex(a=>Math.hypot(a.x-3793.074,a.z+1081.286)<.1)
 if(i<1||i>=e.anchors.length-1)return
 const p=e.anchors[i]
 const ref={key:'九天峰站',center:[p.x,p.y,p.z],yaw:bearing(e.anchors[i-1],e.anchors[i+1])}
 const k=assembly(root,ref),{frame,m,metal,box,post,text,roof,windows,tiles,rail,platform}=k
 const foundation=Math.max(12,p.y-height(p.x,p.z)+11.1)
 platform(.866,0,27.31,24.617,-5.41,foundation)
 for(const x of [-8.89,11.73]){
   tiles.box(x,-1.94,0,5.46,17.13,22.73,ivory,0,4.67)
   roof(x,6.68,0,7.19,25.14,2.117)
   for(const s of [-1,1]){
     windows(x,1.228,11.406*s,4,1.141,3.412,s<0?Math.PI:0)
     windows(x,-3.216,11.39*s,4,1.141,2.57,s<0?Math.PI:0)
   }
   windows(x+Math.sign(x)*2.872,1.33,0,12,1.48,3.54,Math.sign(x)*Math.PI/2)
 }
 for(let j=-2;j<=2;j++){
   for(const x of [-5.14,8.24])post(x,-5.47,j*5.27,11.94,.48)
   box(1.48,6.411,j*5.21,14.94,.52,.483,slate)
 }
 roof(1.5,7.392,0,15.11,26.631,1.51,true)
 for(const x of [-3.616,7.264]){
   for(let j=-3;j<=3;j++){
     post(x,-5.529,j*3.271,5.544,.47)
     metal.tube([x,-2.641,j*3.271],[x+(x<0?.7:-.7),-.338,j*3.271+2.917],.204,.215,iron,7)
   }
   box(x,-.3,.07,3.135,.388,20.4,0x929184)
   rail(x+(x<0?1.453:-1.453),-9.59,x+(x<0?1.453:-1.453),9.61,-.17)
   metal.box(x,-.397,.071,3.143,.129,20.397,0xcca448)
   for(let i=0;i<5;i++){
     const z=(i-2)*4.5
     metal.tube([x,4.807,z],[x+(x<0?2:-2),6.382,z],.16,.16,slate,6)
     k.lamp.box(x,5.971,z,1.85,.118,.248,0xffe4ae)
   }
 }
 for(const end of [-1,1]){
   const z=end*11.394
   box(1.73,5.697,z,14.978,.317,.613,0x535957)
   for(const x of [-5.174,8.246])post(x,-5.452,z,11.338,.574)
   metal.box(1.3,-2.548,z,14.64,.738,.697,slate)
   metal.box(1.3,-2.13,z,14.72,.093,.725,0xaba878)
   for(const x of [-3.641,6.507])rail(x-1.328,z,x+1.328,z,-2.108)
 }
 for(const side of [-1,1]){
   metal.box(1.44,7.23,13.22*side,9.81,1.66,.316,iron)
   text('九天峰站',1.44,7.212,13.39*side,8,1.18,side>0?0:Math.PI,{gap:.12})
 }
 finish(m,mats,frame,'九天峰 · 线路转折')
 return frame
}
function roadside(k,stop){
 const {frame,m,stone,tiles,metal,wood,lamp,post,box,platform,windows,roof,rail,text}=k
 const gate=!stop.high
 const signName=stop.key.replace('上客处','大门').replace('车场','')
 const land=stop.center[1],r=rng(303+Math.floor(land)*7)
 const east=stop.id==='south-stop'
 const w=gate?32:21
 // The public highway continues into its berth. Boarding and alighting
 // are only available on this side, separated from the running lane.
 const dir=gate?1:-1
 platform(9.41,dir*2,11.82,w,-.165,18)
 platform(0,dir*w*.236,7.301,w*.498,-.151,14)
 stone.box(0,dir>0?-.068:-.073,dir*w*.249,7.34,.106,w*.5,0x837f75)
 for(const s of [-1,1]){
   stone.box(s*3.38,.001,dir*w*.25,.083,.014,w*.5,0xf9f6de)
   if(gate&&s===-1)rail(-3.704,.31,-3.71,w*.49,-.079)
 }
 const z=gate?6.26:-1.18
 if(gate||stop.id==='pine-stop'){
   tiles.box(10.38,gate?.02:-.061,z,12.81,.174,w-.23,sand,0,4.54)
   stone.box(4.071,.063,z,.31,.19,w,0xc5b8a7)
   for(const s of [-1,1])for(let j=1;j<7;j++){
      stone.box(4.248,.175,s*(1.3+j*.62),.137,.049,.575,j%2?0x4d4939:0xcba44f)
   }

 }
 if(gate){
   // Back the flagstones all the way to the rear entrance.
   tiles.box(10.375,-5.171,z,12.704,10.208,w-.3,0x978e83,0,3.31)
   const high=east?8.88:7.436
   tiles.box(15.877,1.91,5,10.021,high+6.182,31.792,ivory,0,4.6)
   windows(10.82,1.052,5,17,1.56,4.172,-Math.PI/2)
   for(let j=-2;j<=3;j++){
     const z=j*5.3+1.13
     post(8.33,.012,z,5.684,.42)
     metal.box(9.48,5.72,z,4.62,.247,.284,slate)
     lamp.box(9.076,5.296,z,.49,.926,.578,0xffbf50)
     wood.box(9.086,4.824,z,.655,.085,.651,0x67452e)
   }
   roof(15.541,high,.395,13.15,28.711,3.183)
   roof(8.92,5.839,3.97,5.63,30.63,1.11)
   for(const v of [-1,1]){
     const z=5+v*15.976
     metal.box(15.923,3.68,z,7.883,2.592,.217,iron)
     wood.box(15.93,5.114,z,8.911,.163,.743,copper)
     metal.box(15.93,5.242,z,9.025,.117,.952,slate)
     for(let k=-3;k<=3;k++){
       const x=15.923+k*1.12
       m.mat('glass').box(x,3.68,z+v*.126,1.062,2.461,.058,0x476668)
       metal.box(x,4.253,z+v*.164,1.14,.077,.081,copper)
     }
   }
   const gateName=east?'黄山南大门':'黄山北大门'
   // Timber screen below the eaves. The lettering sits on a bronze
   // inset rather than directly on the larger roof surface.
   const screen=-.146
   for(let j=-28;j<=28;j++){
     const z=screen+j*.241
     wood.box(6.312,5.072,z,.185,1.491,.166,shade(0x895538,r(.783,1.12)))
   }
   for(const y of [4.294,5.805])metal.box(6.249,y,screen,.376,.096,13.86,0x65462d)
   metal.box(6.145,5.033,screen,.221,1.565,7.816,0x192f30)
   for(const y of [4.314,5.747])metal.box(6.023,y,screen,.041,.038,7.693,0xbc9560)
   for(const z of [screen-3.803,screen+3.803])metal.box(6.023,5.029,z,.045,1.439,.047,0xbb955f)
   text(gateName,6.008,5.023,screen,7.42,1.322,-Math.PI/2,
     {fg:'#ffe7a8',font:'STXingkai',gap:.316,small:east?'SOUTH GATE    ·    TANGKOU':'NORTH GATE    ·    SONGGU'})
   for(const z of [-6.734,-2.068,2.62,7.286,11.966]){
     const t=m.mat('window')
     // Inset doors replace a matching panel and its masonry sill.
     // A turned reveal joins the frame to the curtain wall.
     metal.box(10.535,1.651,z,.154,2.966,2.202,0x213635)
     for(const side of [-1,1])wood.box(10.467,1.688,z+side*1.112,.435,2.967,.087,copper)
     metal.box(10.434,3.129,z,.436,.098,2.295,0x575749)
     for(const s of [-1,1]){
       const Z=z+s*.543
       t.box(10.326,1.583,Z,.065,2.798,1.061,0x44615e)
       metal.box(10.295,1.602,Z+s*.502,.072,2.93,.066,iron)
       metal.box(10.273,1.69,Z,.047,.067,1.044,0xc29c67)
       wood.box(10.296,.336,Z,.071,.297,1.014,0x694422)
       metal.tube([10.179,.969,z+s*.111],[10.179,1.499,z+s*.111],.023,.023,gold,7)
       for(const y of [.977,1.49])metal.box(10.238,y,z+s*.111,.152,.039,.046,gold)
     }
     metal.box(10.302,1.602,z,.069,2.967,.063,iron)
     metal.box(10.304,3.051,z,.22,.165,2.322,iron)
     metal.box(10.367,.164,z,.826,.122,2.339,rock)
   }
   // Directions at a waiting eye height, plus a shallow lit soffit.
   for(const z of [-3.121,4.22]){
     for(const s of [-1,1])metal.box(8.954,4.607,z+s*.812,.052,2.142,.061,iron)
     metal.box(8.957,3.185,z,.154,.712,2.472,0x2d413a)
     lamp.box(8.974,3.567,z,.257,.062,2.544,0xffcf82)
     text(z<0?'乘车区':'出站口',8.865,3.172,z,2.36,.61,-Math.PI/2,
       {fg:'#f9eac7',font:'Microsoft YaHei',small:z<0?'BOARDING':'EXIT'})
   }
   // Textured safety band, two runs of accessible paving and edge stones.
   for(let j=-9;j<=27;j++){
     const z=j*.508
     const ink=j%5?0xbaa572:0xb8a16b
     stone.box(4.792,.122,z,.414,.029,.489,ink)
     for(const dx of [-.127,0,.127])stone.box(4.792+dx,.144,z,.027,.015,.449,0xd7bf89)
   }
   for(const z of [-8.765,3.84,12.172]){
     planter(m,7.137,.113,z,1.423,1.743,5023+Math.round(z*70))
     tufts(m,7.11,.663,z,.984,511+Math.round(z),'garden')
   }
   planter(m,9.851,.111,18.294,10.733,2.797,east?7353:7376)
   tree(m,8.162,.686,18.32,east?10.36:8.27,east?74839:4812,east?'amber':'green')
   // Shaded edge to the drop-off, behind the known stop, not a new route.
   for(const s of [-1,1]){
     const x=s*1.853
     stone.box(x,.002,15.45,3.7,.172,.688,0xc7bb9d)
     metal.post(x,.032,15.45,.078,1.058,iron,.073,7)
     metal.box(x,.786,15.45,.16,.163,.145,0xf8ba5d)
   }
   metal.tube([-3.623,.739,15.45],[3.623,.739,15.45],.065,.067,0x594739,7)
   for(const x of [-3.573,-.07,3.573])metal.post(x,.029,15.45,.076,.977,iron,.067,7)
   for(let i=0;i<7;i++)stone.box(-2.883+i*.958,.003,8.78,.56,.036,2.99,0xe7e4ce)
   for(const z of [10.742,11.032])stone.box(0,.002,z,6.59,.032,.139,0xe5e0cc)
   for(const z of [-6.2,6.47,9.32])bench(m,6.98,.107,z,Math.PI/2)
   for(let j=-1;j<=1;j++){
     const z=j*9.435+5.21,x=-8.308
     platform(x,z,8.914,9.63,-.22,14.87)
     planter(m,x,-.184,z,6.973,8.368,7001+j)
     tree(m,x,.414,z,r(7.88,12.48),80117+j*(east?9:7),j===-1?'amber':'green')
     for(let i=0;i<6;i++)boulder(m,x+r(-2.57,2.63),.324,z+r(-3.14,3.114),r(.48,1.2),7134+j*i,1.138)
   }
   sign(m,frame,6.928,.094,-3.73,-Math.PI/2,east?'慈光阁  ·  云谷寺':'松谷景区','SHUTTLE BUS')
 }else{
   // Keep the existing unloading kerb at the same level as the
   // start of the connecting path. Close the old recessed strip.
   tiles.box(4.876,-.057,0,1.86,.328,3.849,sand,0,3.98)
   if(stop.id!=='pine-stop')stone.box(4.071,.063,0,.31,.19,3.886,0xc5b8a7)
   metal.box(3.788,-.091,0,.386,.167,3.886,0x525959)
   for(let k=-8;k<=8;k++)metal.box(3.757,-.014,k*.21,.338,.017,.032,0x383b39)
   box(12.16,.075,6.235,6.221,.316,4.96,0xb5ac98)
   for(const x of [9.64,14.76])for(const z of [4.568,8.413])post(x,0,z,4.084)
   roof(12.195,4.11,6.433,7.616,5.69,.766)
   metal.box(8.712,3.751,6.322,.187,1.188,5.586,0x194439)
   text(signName,8.609,3.732,6.322,5.001,.936,-Math.PI/2,{gap:.16})
   bench(m,14.273,.247,6.194,Math.PI/2)
 }
}
// Clip only the portion of the coarse elevation surface covered by the
// two platforms. A solid plinth is present behind the clipped fragments.
// No height data, measured road centreline or collision is modified.
function gateAprons(ground,stops){
 const entries=stops.filter(q=>!q.high&&q.edge.mode==='bus')
 const masks=entries.map(q=>{
   const [x,,z]=q.center,c=Math.cos(q.yaw),s=Math.sin(q.yaw)
   const n=x=>x.toFixed(8)
   return `{
     vec2 rel=p.xz-vec2(${n(x)},${n(z)});
     vec2 slip=mat2(${n(c)},${n(-s)},${n(s)},${n(c)})*rel;
     if(slip.x>4.008 && slip.x<16.743 && abs(slip.y-6.26)<15.834)discard;
   }`
 })
 const marker='vec3 n=normalize(N),v=p-cameraPosition;'
 if(!ground.fragmentShader.includes(marker))throw Error('Missing terrain entry')
 ground.fragmentShader=ground.fragmentShader.replace(marker,
   marker+'\n if(distance(cameraPosition,p)<730.){'+masks.join('\n')+'}\n')
 ground.needsUpdate=true
}

export function lodges(scene,mats,graph,land){
 gateAprons(land.ground.material,graph.docks)
 const root=new T.Group(),bays=[]
 scene.add(root)
 root.name='黄山 · 站房与月台'
 for(const stop of graph.docks){
   const k=assembly(root,stop)
   if(stop.edge.mode==='bus')roadside(k,stop)
   else{
     machinery(k,stop.high,stop.edge)
     if(stop.id==='east-board')baiting(k)
     else terraces(k,stop)
   }
   finish(k.m,mats,k.frame,stop.key+' · 站房')
   bays.push(k.frame)
 }
 const angle=angleStation(root,mats,graph.byId.get('east'),land.height)
 if(angle)bays.push(angle)
 return {root,bays,frame(camera){
   for(const q of bays)q.visible=q.position.distanceToSquared(camera.position)<2380**2
 }}
}
