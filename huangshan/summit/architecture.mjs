import {T,Model,finish,caption,shade,rng} from './craft.mjs'
import {compound,outside} from './court-roofs.mjs'
import {pine} from './pines.mjs'
import {tree,boulder,tufts} from './botany.mjs'
import {ways} from './routes.mjs'
export function forecourt(scene,mats,graph,height){
 const root=new T.Group();scene.add(root);root.name='东门 · 游客中心前场'
 const m=new Model(),c=m.mat('stone'),slabs=m.mat('tile'),metal=m.mat('bronze'),timber=m.mat('timber')
 const glass=m.mat('glass'),r=rng(55651)
 const paper=0xf4ede1,granite=0xc0b8a9,slate=0x424f52,bronze=0x69462c,dark=0x243034
 function podium(x,z,size,depth,y){
   c.box(x,y-5.11,z,size,10,depth,0x726e66)
   slabs.box(x,y-.094,z,size+.23,.18,depth+.16,0xcdc3b1,0,5)
 }
 podium(8358,-611,49,201,302.912)
 podium(8380.856,-612,18.07,196,302.939)
 podium(8383.5,-548,21.8,113,302.926)
 podium(8362,-503,42,19,302.919)
 podium(8410,-620,28,68,300.368)
 podium(8392,-620,10,68,300.342)
 forecourtEdges(m,root,height)

 // Individually bedded stone with a narrow nosing and reset joints.
 for(let j=0;j<16;j++){
   const s=6/16,top=300.38+(j+.5)*2.57/16,x=8396-(j+.5)*s
   c.box(x,top-.182,-620,s+.023,.284,31.5,0x9f9686,0,1.4)
   const n=27
   for(let t=0;t<n;t++){
     const z=-620+31.5*((t+.5)/n-.5)
     c.box(x,top-.036,z,s+.013,.071,31.5/n-.008,shade(granite,.951+.103*r()),0,1.038)
     c.box(x+s*.5+.011,top-.044,z,.014,.033,31.5/n-.016,0xbeb29f)
   }
 }
 for(const side of [-1,1]){
   const z=-620+side*16.34
   for(let j=0;j<7;j++){
     const x=8390.22+j*.923,h=2.43-j*.376
     c.box(x,300.48+h/2,z,.941,h+.76,1.17,0xafa899)
     c.box(x,300.91+h,z,.973,.14,1.246,0xe0d4c1)
   }
 }
 // 【推断】Facade bays and folded roof rhythm. Only the centre outline is surveyed.
 const ring=ways[1265451250].xz
 c.polygon([ring.flat()],317.2,slate)
 for(let j=1;j<ring.length;j++){
   const [x,z]=ring[j-1],[X,Z]=ring[j]
   c.quad([x,283,z],[X,283,Z],[X,317.2,Z],[x,317.2,z],0xaaa59c,Math.hypot(x-X,z-Z)*.52,9)
 }
 for(let i=-11;i<=14;i++){
   const z=-620+i*7.5
   const main=Math.abs(i)<3
   const y=302.94
   metal.box(8372.5,y+6.06,z,1.45,12.14,7.51,dark)
   for(let j=-2;j<=2;j++){
     const zz=z+j*1.48
     glass.box(8373.33,y+6.24,zz,.15,11.51,1.41,shade(0x447078,r(.72,1.13)))
     metal.box(8373.52,y+6.18,zz-.71,.27,11.96,.092,0x393b36)
   }
   for(let j=0;j<6;j++)metal.box(8373.5,y+1.98*j+.06,z,.23,.075,7.47,0x394040)
   c.box(8373.63,y+6,z-3.75,.8,12.3,.68,paper)
   metal.box(8373.9,y+11.72,z,1.02,1.18,7.51,0xaa9474)
   if(!main){
     c.box(8373.94,y+6.9,z,.52,1.77,7.58,0xf0e8d7)
     timber.box(8374.22,y+5.69,z,.38,.49,7.5,bronze)
   }
 }
 compound(m)
 c.box(8373,316.4,-608.7,5.9,3.1,197,paper)
 metal.box(8374,318.1,-608.7,6.7,.38,197,slate)
 metal.box(8376,314.817,-608.7,1.018,.26,197,0x7e6350)
 for(let i=-42;i<=54;i++){
   const z=-620+2*i
   c.box(8375.964,316.393,z,.117,2.861,1.984,shade(0xf8f0e4,r(.975,1.018)),0,1.97)
   c.box(8376.04,316.03,z,.035,.018,1.99,0xd1c8ba)
 }
 for(let j=-8;j<=11;j++){
   const z=-620+j*9
   const main=Math.abs(j)<=1
   const x=main?8377.5:8375.7
   const h=main?7.28:5.17
   timber.box(x,302.95+h,z,(x-8371)*2,.72,9.01,0x965631)
   metal.box(x,303.42+h,z,(x-8371)*2+.52,.35,9.02,dark)
   for(const s of [-1,1]){
     c.box(x+2,302.98+h*.5,z+s*4.25,.58,h,.54,paper)
     c.box(x+2,303.44,z+s*4.25,.7,.99,.66,granite)
   }
 }
 metal.box(8384.25,310.89,-620,.71,2.25,27.33,0x343734)
 for(let i=-59;i<=59;i++)timber.box(8384.624,310.911,-620+i*.224,.033,1.936,.031,0x574337)
 timber.box(8384.498,309.506,-620,.49,.73,27.42,0x694529)
 metal.box(8384.78,309.71,-620,.127,.08,27.47,0xad8a54)
 metal.box(8384.67,311.98,-620,.25,.094,27.38,0xe4c395)
 metal.box(8384.64,309.87,-620,.175,.085,27.39,0x9b7348)
 caption(root,'黄山东大门',[8384.791,310.92,-620],21.88,2.24,Math.PI/2,{fg:'#fada92',font:'STXingkai',gap:.69,small:'H U A N G S H A N    ·    E A S T    G A T E'})
 for(let i=-4;i<=4;i++){
   const z=-620+i*3.03
   metal.box(8374.06,304.73,z,.79,3.75,3,0x202d2b)
   for(const off of [-.72,.72]){
     glass.box(8374.57,304.76,z+off,.32,3.41,1.32,0x34605f)
     timber.box(8374.8,304.69,z+off,.12,.21,1.34,0x8b532e)
     metal.post(8374.82,303.71,z+off*.36,.024,1.3,0xdfb96b,.024,7)
   }
   c.box(8374.39,306.7,z,.94,.25,3.04,0xd2c3a6)
 }
 for(let j=-8;j<=8;j++){
   const k=Math.abs(j)
   const z=-620+j*3.07
   const bottom=k<5?302.95:308.79
   const span=k<5?6.97:2.65
   if(k<5){
     timber.box(8384.1,bottom+span*.5,z,.56,span,.53,0x95593a)
     for(let i=1;i<5;i++)timber.box(8384.401,bottom+span*.5,z-.265+i*.105,.054,span,.035,0xc59461)
   }
   if(k<5){
      c.box(8384.1,303.55,z,.73,1.15,.74,0xc3b398)
      metal.box(8384.1,304.15,z,.63,.09,.61,0x504438)
      metal.box(8384.11,309.18,z,.8,.19,.79,0x6d4929)
   }
 }
 for(let j=0;j<79;j++){
   const zz=-633.12+j*.337
   timber.box(8379,309.756,zz,9.8,.19,.134,j%2?0xa76a38:0x9f6834)
 }
 for(const dx of [8376.65,8382])for(let i=-4;i<=4;i++)m.mat('light').post(dx,309.56,-620+i*2.33,.16,.15,0xffdb93)
 for(const side of [-1,1]){
   const z=-620+side*9.65
   planter(m,8404,300.37,z,13.4,4.3,side*13)
   tree(m,8399.7,300.88,z,8.2,435+side*744,side===1?'green':'amber')
   tree(m,8407.1,300.88,z,6.92,703+side*311,side===1?'amber':'green')
   for(let j=0;j<5;j++)boulder(m,8402+j,300.93,z+side*r(-.54,.84),r(.54,1.13),28013+j+side,1.85)
   for(const j of [-2,-1,0,1,2]){
     const x=8397.14+Math.abs(j)*.05,z0=-620+side*(6.1+j*.08)
     if(j===0)fence(m,x,300.38,z0,x-8,303.11,z0)
   }
   for(let j=-2;j<=2;j++){
     const x=8397.35+Math.abs(j)*.1,z0=-620+side*(12.16+j*.64)
     const c0=0xd2c7b5
     c.box(x+3.74,300.45,z0,8.3,.22,.628,c0)
   }
   for(let j=-7;j<=7;j++){
     const z0=-620+side*(20+j*1.82)
     const x=8413+r(-1.75,2)
     if(Math.abs(z0+620)>14&&j%3===0){
       planter(m,x,300.37,z0,4,5.22,320+j)
       tree(m,x,300.82,z0,r(6.2,11),1437+27*j+side,j%2?'green':'amber')
     }
   }
   for(let j=-2;j<=2;j++){
     const z0=-620+side*(27+j*3.76)
     if(side<0)tree(m,8387+r(-1,1),302.87,z0,r(5.94,8.25),8047+j*44+side,j===-1?'amber':'green')
   }
   for(let i=0;i<6;i++)for(let j=0;j<2;j++){
     const x=8397.6+i*4.02,z0=-620+side*(5.3+j*.49)
     metal.box(x,300.377,z0,3.92,.018,.042,0x7e7462)
   }
   for(let i=0;i<16;i++){
     const y=300.38+(i+.5)*2.57/16
     timber.box(8396-(i+.11)*.375,y-.005,-620+side*9.81,.047,.089,10.35,0xb2a084)
   }
   for(const j of [0,1]){
     const x=8400+j*4.86,z0=-620+side*7.117
     if(side===1&&j===0)continue
     bench(m,x,300.37,z0,0)
   }
 }
 for(let i=0;i<13;i++){
   const z=-651.2+i*10.8
   if(Math.abs(z+620)<19||z>-513)continue
   planter(m,8392.07,302.94,z,3.48,6.3,i*75+2)
   if(i%2===0&&z<-535)tree(m,8392.15,303.49,z,r(6.1,8),1978*i,i%4===0?'amber':'green')
   if(i>5&&i%3===1)bench(m,8391.2,302.94,z+3.71,0)
 }
 sign(m,root,8397.07,300.38,-614.83,Math.PI/2,'白亭站  ↖','BAITING    ·    ROPEWAY')
 sign(m,root,8385.03,302.95,-621.96,Math.PI/2,'←  东海索道','DONGHAI   CABLEWAY')
 for(let i=0;i<11;i++)signPost(m,8390.5,302.95,-519-i*8.3)
 for(const s of [-1,1]){
    for(let i=0;i<12;i++){
       const z=-525-i*6.25
       if(s===-1&&i===5)sign(m,root,8378.69,302.95,z,Math.PI*.94,'白亭站  ↑','ROPEWAY')
    }
 }
 for(let i=-2;i<=2;i++)caption(root,['问 询','出 口','进 口','进 口','购 票'][i+2],[8375.14,306.98,-620+(i+.5)*3.04],2.3,.62,Math.PI/2,{fg:'#fff3c6',bg:'#253e38',weight:500})
 for(const x of [8385.58,8389.47]){
   for(const t of [-1,1]){
     const s=x===8386.58?.092:.059
     for(let j=0;j<7;j++){
       const z=-620+t*(4.91+j*4)
       if(j===0&&t>0)continue
       metal.box(x,302.99,z,s,.105,4,0x5c5d52)
     }
   }
 }
 // The arcade does turn south: the outer corner has a return facade,
 // shade at the colonnade and an edge leading to the real next walkway.
 southernFront(m,root)
 outside(root,mats,height)
 return {root,building:finish(m,mats,root,'东门')}
}

function signPost(m,x,y,z){
 const iron=m.mat('bronze')
 iron.post(x,y,z,.082,3.43,0x43372f,.054,8)
 iron.post(x,y,z,.156,.38,0x2a3333,.145,8)
 iron.box(x,y+3.22,z,.46,.58,.42,0x392f26)
 m.mat('stone').box(x,y+3.19,z,.47,.39,.43,0xd2c19a)
 iron.box(x,y+3.54,z,.59,.083,.54,0x3b392d)
 for(const s of [-1,1])for(const v of [-1,1])iron.box(x+.22*s,y+3.17,z+.211*v,.048,.51,.052,0x383429)
}
export function bench(m,x,y,z,a){
 const b=m.mat('timber'),c=m.mat('stone')
 for(let i=-2;i<=2;i++)b.box(x-.105*i*Math.sin(a),y+.45,z+i*.105*Math.cos(a),2.6,.084,.098,0x9f6238,a)
 for(let s of [-1,1])c.box(x+.96*s*Math.cos(a),y+.2,z+.96*s*Math.sin(a),.215,.441,.565,0x706e66,a)
}
export function fence(m,x,y,z,X,Y,Z){
 const b=m.mat('bronze')
 for(let i=0;i<=4;i++)b.post(x+(X-x)*i/4,y+(Y-y)*i/4-.25,z+(Z-z)*i/4,.045,1.22,0x483e33)
 for(const step of [.46,.96])b.tube([x,y+step,z],[X,Y+step,Z],.054,.054,0x92633b,9,true)
}
export function sign(m,g,x,y,z,a,label,sub){
 const b=m.mat('bronze'),post=m.mat('timber')
 const w=2.03,s=Math.sin(a),c=Math.cos(a)
 for(const side of [-1,1]){
   post.box(x+side*c*.8,y+1.22,z-side*s*.8,.123,2.44,.126,0x744227,-a)
   b.box(x+side*c*.8,y+.223,z-side*s*.8,.2,.47,.2,0x48514a,-a)
 }
 b.box(x,y+1.85,z,w,.839,.145,0x182e2a,-a)
 b.box(x,y+2.305,z,w+.144,.08,.205,0xaa8546,-a)
 caption(g,label,[x+s*.083,y+1.86,z+c*.083],w*.97,.678,a,{font:'Microsoft YaHei',fg:'#f9f3dc',small:sub,weight:600})
}
export function planter(m,x,y,z,w,d,seed){
 const r=rng(66381+seed),b=m.mat('stone')
 b.box(x,y+.254,z,w,.52,d,0x948678)
 b.box(x,y+.101,z,w+.072,.163,d+.07,0x6a665b)
 b.box(x,y+.513,z,w+.11,.115,d+.11,0xcfc0a9)
 b.box(x,y+.581,z,w-.21,.029,d-.21,0x534131)
 for(let k=0;k<Math.min(w*d*1.9,67);k++)tufts(m,x+r(-w*.47,w*.47),y+.564,z+r(-d*.46,d*.46),r(.329,.896),~~r(1,821361),k%4===0?'rose':'garden')
}

function stoneRail(m,x,z,X,Z,y,interval=2.21){
 const stone=m.mat('stone'),metal=m.mat('bronze')
 const n=Math.ceil(Math.hypot(X-x,Z-z)/interval)
 for(let j=0;j<=n;j++){
   const a=x+(X-x)*j/n,b=z+(Z-z)*j/n
   stone.box(a,y+.432,b,.217,1.188,.217,0xb8ac98)
   stone.box(a,y+1.056,b,.277,.105,.277,0xd0c5b1)
   metal.box(a,y+.912,b,.236,.058,.236,0x705944)
   if(j===n)continue
   for(let l=1;l<=5;l++)metal.post(a+(X-x)/n*l/6,y+.205,b+(Z-z)/n*l/6,.027,.659,0x423f35,undefined,6)
 }
 for(const [h,r] of [[.21,.058],[.86,.057],[1,.047]])metal.tube([x,y+h,z],[X,y+h,Z],r,r,0x68513a,7,true)
}

function forecourtEdges(m,root,height){
 const tiles=m.mat('tile'),a=m.mat('stone'),bronze=m.mat('bronze')
 for(const side of [-1,1]){
   const wall=-620+side*24.91
   tiles.box(8395.937,301.477,wall,1.034,2.861,16.721,0xb8ad9c,0,2.096)
   a.box(8396.092,302.883,wall,1.35,.128,17.021,0xede1cd)
   stoneRail(m,8396.247,-620+side*16.42,8396.247,-620+side*33.77,302.923)
   a.box(8396.558,300.496,wall,.29,.243,16.721,0x7f7669)
   for(let j=-1;j<=1;j++){
     const x=8397.713,z=wall+j*5.097
     planter(m,x,300.336,z,1.94,4.933,j*173+side*2387)
     for(let k=0;k<6;k++)boulder(m,x,300.93,z-1.83+.65*k,.49,k*155+j+side,1.285)
   }
   // The reverse view from the steps also has a finished edge.
   for(let i=0;i<3;i++){
     const z=-620+side*(12.27+i*8.68)
     planter(m,8420.798,300.368,z,5.764,7.966,i*598+side)
     pine(m,8420.57,300.954,z,6.312+1.074*i,211+i*707+side*57,i*2.19)
   }
   const x=8423.78
   for(let i=0;i<4;i++)signPost(m,x-.611,300.369,-620+side*(5.7+i*8.55))
   stoneRail(m,x,-620+4.32*side,x,-620+side*33.61,300.365)
 }
 // 【推断】Inscribe the stone by the garden as a reference to the
 // visitor centre's landscape stone. It is not a navigation marker.
 const a0=8401.957,b0=-628.177
 boulder(m,a0,300.789,b0,1.387,67995,2.41)
 boulder(m,a0-1.457,300.83,b0+.326,.762,65138,1.127)
 bronze.box(a0+.78,301.135,b0+.783,.057,.669,1.034,0x544234,-.873)
}

function southernFront(m,root){
 const stone=m.mat('stone'),tiles=m.mat('tile'),metal=m.mat('bronze'),glass=m.mat('glass'),wood=m.mat('timber')
 const r=rng(80288)
 // Continue the room around the corner of the surveyed visitor centre.
 tiles.box(8352.9,308.32,-509.052,39.52,16.904,1.36,0xddcfba,0,3.67)
 for(let i=0;i<21;i++){
   const x=8334.06+i*1.9
   for(const c of [0,1]){
     const h=c?312.129:305.617
     glass.box(x,h,-508.292,1.79,4.413,.26,shade(0x416766,r(.875,1.098)))
     metal.box(x,h-.042,-508.11,1.87,.092,.167,0x383c39)
     wood.box(x-.942,h,-508.021,.125,4.667,.415,0x754f33)
   }
   stone.box(x,309.001,-508.059,1.923,2.133,.841,0xeee6d8)
   stone.box(x,303.15,-508.097,1.883,.578,.615,0xa39884)
 }
 wood.box(8352.84,307.72,-506.245,41.444,.517,5.82,0x895736)
 metal.box(8352.82,308.117,-506.266,41.893,.322,6.259,0x394340)
 metal.box(8352.819,316.73,-508.183,42.31,.786,3.96,0x4b5556)
 for(let i=0;i<9;i++){
   const x=8335.714+i*4.34
   wood.box(x,305.302,-504.45,.494,4.689,.484,0x84562e)
   stone.box(x,303.317,-504.45,.623,.756,.622,0xb0a799)
   metal.box(x,306.992,-504.45,.593,.302,.595,0x75543b)
   if(i%2)m.mat('light').box(x,307.176,-506.242,2.531,.094,.222,0xffdea5)
 }

 for(let j=0;j<5;j++){
   const z=-594.82+j*13.32
   planter(m,8381.19,302.937,z,2.22,7.01,j*1987)
   for(let t=0;t<5;t++)boulder(m,8381.04,303.447,z-2.77+t*1.36,.622,150+j*17+t,r(1.51,2.79))
 }
 for(const zone of [[8391.235,-502.31,4.01,9.85],[8381.271,-493.632,9.692,1.39],[8371.39,-494.101,8.4,1.481]]){
   const [x,z,w,d]=zone
   planter(m,x,302.913,z,w,d,x*27.12)
 }
 for(let i=0;i<3;i++){
   const x=8364.3+i*6.915
   planter(m,x,302.906,-502.13,5.92,2.051,109+i*178)
   if(i!==1)pine(m,x,303.467,-502.132,5.89+i*.162,10087+i,1.45)
 }
 stoneRail(m,8394.011,-586.03,8394.011,-512.82,302.934)
 stoneRail(m,8393.61,-497.63,8393.61,-512.241,302.922)
 stoneRail(m,8363.478,-493.781,8389.83,-493.781,302.921)
 for(let i=0;i<6;i++){
   const p=-515-i*13.35
   metal.box(8394.297,301.497,p,.311,3.12,1.722,0x525549)
 }
 sign(m,root,8383.61,302.92,-505.234,Math.PI,'过街连廊  →','TO  BAITING')
 sign(m,root,8366.03,302.925,-499.129,Math.PI/2,'白亭站  ↑','ROPEWAY')
}
