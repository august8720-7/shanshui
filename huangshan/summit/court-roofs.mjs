import {Model,finish,shade,rng} from './craft.mjs'
import {ways,mix,toGeo} from './routes.mjs'
import {tree,tufts} from './botany.mjs'
import {fragment} from './geology.mjs'

// 【推断】Gables, ridged roofing and lightwells derived from the aerial
// photographs. The recorded footprint remains the base below these roofs.
export function compound(m){
 const plinth=m.mat('stone'),roof=m.mat('bronze'),glass=m.mat('glass'),wood=m.mat('timber')
 const dark=0x373e41,paper=0xece8de,stone=0xada494
 function wing(x,X,z,Z,h,ridge,rise,style=0){
   const point=(t,y,k)=>[mix(x,X,t),y,k]
   for(const [eave,sign] of [[z,-1],[Z,1]]){
     const deck=(dx,u,l=0)=>point(dx,h+u*rise+l,mix(eave,ridge,u))
     const tint=style===1?0x545956:0x4e5558
     roof.quad(deck(1,0),deck(0,0),deck(0,1),deck(1,1),shade(tint,sign===1?1:.893),(X-x)/7,Math.abs(ridge-eave)/4)
     const n=Math.round((X-x)/.744)
     for(let i=0;i<=n;i++){
       const w=i/n
       roof.tube(deck(w,0,.029),deck(w,1,.029),.047,.045,i%3?0x59605d:0x626767,5)
       if(i%5===0)wood.tube(deck(w,.01,-.189),deck(w,.23,-.229),.113,.099,0x83513b,5)
     }
     const mid=(x+X)/2
     plinth.box(mid,(h+317.05)*.5-.1,eave,X-x,h-316.93,.32,paper)
     roof.box(mid,h-.082,eave,X-x+.86,.23,.564,dark)
     wood.box(mid,h-.329,eave,X-x+.521,.237,.399,0x805839)
     for(const [end,side] of [[0,-1],[1,1]]){
       plinth.tri(deck(end,0),deck(end,1),deck(end,0).map((a,i)=>i===2?ridge:a),paper)
       plinth.box(mix(x,X,end),(h+317)*.5,(ridge+eave)*.5,.272,h-316.93,Math.abs(eave-ridge),paper)
       roof.tube(deck(end,0,.061),deck(end,1,.061),.249,.227,dark,6,true,false)
       if(style===2&&side===1){
         const count=Math.max(1,Math.round(Math.abs(eave-ridge)/1.12))
         for(let j=1;j<count;j++){
           const t=(j+.07)/count,cZ=mix(eave,ridge,t),d=rise*t-1.167
           if(d<=.7)continue
           const w=Math.abs(ridge-eave)/count-.063
           glass.box(X+.164,h+.19+d*.5,cZ,.168,d,w,0x617872)
           roof.box(X+.27,h+.192+d*.5,cZ-w/2,.068,d+.01,.065,0x333c3b)
         }
       }
     }
     if(style===1||style===2&&sign>0){
       const frames=Math.floor((X-x)/12.2)
       for(let i=0;i<frames;i++){
         const begin=(i+.183)/frames,end=(i+.812)/frames
         roof.quad(deck(begin,.42,.091),deck(end,.42,.091),deck(end,.81,.091),deck(begin,.81,.091),dark)
         for(let j=0;j<5;j++){
           const a=mix(begin,end,(j+.083)/5),b=mix(begin,end,(j+.93)/5)
           glass.quad(deck(a,.446,.127),deck(b,.446,.127),deck(b,.784,.127),deck(a,.784,.127),0x526b6a)
         }
       }
     }
   }
   roof.box((x+X)/2,h+rise+.08,ridge,X-x+.936,.322,.344,0x394043)
 }
 // A broad, asymmetrical centre hall, stepped side wings and transverse
 // light wells replace the repetitive run of small triangular pediments.
 wing(8318.8,8377.27,-643.43,-596.5,318.126,-616.6,6.44,2)
 wing(8315.84,8375.39,-676.5,-643.27,317.581,-665.18,5.71)
 wing(8316.17,8375.39,-705.38,-676.48,317.873,-689.13,4.26)
 wing(8318.85,8376.1,-596.69,-563.4,317.942,-582.58,4.83)
 wing(8319.4,8374.58,-563.57,-536.68,317.859,-551.92,4.723,1)
 wing(8328.4,8373.1,-536.78,-508.42,317.71,-522.87,4.358)
 wing(8200.4,8244.33,-728.21,-702.19,317.77,-716.52,3.86)
 wing(8200.3,8241.74,-702.231,-675.86,317.809,-690.473,4.143)
 wing(8240.9,8330.21,-708.16,-675.77,317.914,-695.9,5.68,1)
 wing(8270.09,8305.1,-719.08,-706.37,317.67,-712.66,2.17)
 wing(8223.66,8251.69,-676.3,-591.62,317.731,-654.78,3.563,1)
 wing(8251.17,8319.37,-675.96,-656.75,317.811,-664.49,3.5)
 wing(8251.13,8319.65,-656.78,-642.52,317.717,-648.62,2.43)
 wing(8251.37,8319.3,-642.53,-600.41,317.99,-621.56,5.422,1)
 wing(8251.06,8319.1,-600.83,-567.82,317.933,-582.916,3.15,1)
 wing(8203.721,8251.393,-586.4,-559.41,317.676,-573.404,4.828)
 wing(8202.47,8275.611,-559.684,-521.449,317.942,-542.293,4.462,1)
 wing(8250.19,8319.26,-567.93,-536.96,317.628,-553.193,4.862)
 for(const [x,z,w,d] of [[8254,-633,22,11],[8292,-663,11,14],[8294,-591,8,16]]){
   plinth.box(x,323.183,z,w,1.762,d,stone)
   roof.box(x,324.086,z,w+.813,.315,d+.77,0x4b514e)
   for(let k=0;k<Math.floor(w/1.58);k++)roof.box(x-w*.48+k*1.58,324.326,z,.849,.247,d-.69,0x777b71)
 }
}

export const roadMargin={points:ways[1454160705].xz.map(([x,z])=>toGeo(x,z))}
export function outside(root,mats,height){
 const m=new Model(),r=rng(53544),t=m.mat('tile'),stone=m.mat('stone')
 const road=ways[1454160705].xz
 for(let j=1;j<road.length;j++){
   const [x,z]=road[j-1],[X,Z]=road[j]
   const d=Math.hypot(X-x,Z-z),nx=(Z-z)/d,nz=(x-X)/d
   const n=Math.ceil(d/3.81)
   const pt=(i,w,h=0)=>{
     const a=mix(x,X,i/n)+nx*w,b=mix(z,Z,i/n)+nz*w
     return [a,height(a,b)+h+.286,b]
   }
   for(let i=0;i<n;i++){
     stone.quad(pt(i,-3.51),pt(i+1,-3.51),pt(i+1,3.51),pt(i,3.51),0x616460,1.28,2.47)
     if(i%2)stone.quad(pt(i,.058,.069),pt(i+1,.058,.069),pt(i+1,-.058,.069),pt(i,-.058,.069),0xe1be63)
     for(const s of [-1,1]){
       stone.quad(pt(i,s*3.04,.084),pt(i,s*3.16,.084),pt(i+1,s*3.16,.084),pt(i+1,s*3.04,.084),0xe2ddcc)
       stone.quad(pt(i,s*3.51),pt(i,s*3.62,-.626),pt(i+1,s*3.62,-.626),pt(i+1,s*3.51),0x716b5a)
     }
   }
 }
 // Retaining terraces and mixed woodland at the east edge of the court.
 for(let i=0;i<22;i++){
   const z=-581.8+i*3.29,x=8398.74
   const y=height(x,z)
   t.box(x,y+1.035,z,7.01,3.13,3.35,0x877f69,0,3.43)
   stone.box(x,y+2.559,z,7.3,.294,3.336,0xa99f83)
   for(let j=0;j<6;j++)tufts(m,x+r(-3.327,3.338),y+2.61,z+r(-1.54,1.614),r(.743,2.16),~~r(0,768977))
   if(i%4===1)tree(m,x+r(-.752,.891),y+2.612,z,r(6.48,9.3),i*1764+13,i===9?'amber':'green')
   if(i%3===1)fragment(m.mat('granite'),x+.76,y+2.983,z,r(.997,1.708),i*6215,1.534)
 }
 for(const side of [-1,1])for(let i=0;i<26;i++){
   const x=8427.114+r(.2,4.3),z=-620+side*(8.34+i*1.137)
   if(i%2===0)fragment(m.mat('granite'),x,height(x,z)+.43,z,r(1.097,2.706),i+side*756,1.681)
   tufts(m,x,height(x,z)-.129,z,r(.615,1.989),i*411+78)
 }
 finish(m,mats,root,'前庭与过街连廊 · 场外示意')
}
