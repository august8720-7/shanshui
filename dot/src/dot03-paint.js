// Native canvas paint is generated from points, never from image assets.
// Each tuft starts exactly at (0.5,0) in the final WebGL UV rectangle.
// The tip masks feather to transparent black before reaching a card edge.
import {rng,sin,cos,mix,shade,tint,PI} from './math.js'
const css=c=>'#'+(c>>>0).toString(16).padStart(6,'0').slice(-6)
function twig(g,x,y,u,v,width,c,bias){
 g.beginPath();g.moveTo(x,y)
 g.quadraticCurveTo((x+u)*.5+bias,(y+v)*.5+Math.abs(bias)*.25,u,v)
 g.strokeStyle=css(c);g.lineWidth=width;g.stroke()
}
function lance(g,x,y,a,r,w,c){
 const u=r*cos(a),v=r*sin(a)
 const A=x+u,B=y+v
 if(A<11||A>g.canvas.width-11||B<8||B>g.canvas.height-8)return
 const dx=-v*w,dy=u*w
 g.beginPath();g.moveTo(x,y)
 g.bezierCurveTo(x+u*.167+dx,y+v*.167+dy,x+u*.76+dx*.609,y+v*.76+dy*.609,A,B)
 g.quadraticCurveTo(x+u*.43-dx*.09,y+v*.43-dy*.09,x,y)
 g.fillStyle=css(c);g.fill()
 g.beginPath();g.moveTo(x,y)
 g.bezierCurveTo(x+u*.25-dx*.87,y+v*.25-dy*.87,x+u*.696-dx*.92,y+v*.696-dy*.92,A,B)
 g.quadraticCurveTo(x+u*.42+dx*.05,y+v*.42+dy*.05,x,y)
 g.fillStyle=css(shade(c,.831));g.fill()
 if(w>.21&&r>29)twig(g,x,y,A-u*.113,B-v*.113,.79,shade(c,1.246),.21*dx)
}
// A branch silhouette is legible before the tiny leaves become legible.
// Nine near-opaque fans compacted into a single light disc at mip L4.
// Here the apical and opposite-paired sprays diverge in broad channels.
export function camphor(surface){
 return surface(640,640,g=>{
  g.lineCap='round'
  const r=rng(918173)
  const forks=[[320,622,266,415,275,102,0],[320,622,381,441,497,133,1],
   [319,582,183,476,96,307,2],[301,524,238,324,118,197,3],
   [329,579,402,494,559,378,4],[319,537,344,399,383,236,5]]
  for(const [a,b,c,d,X,Y,k] of forks){
   twig(g,a,b,c,d,k<2?8:5.1,0x71613c,r(-22,17))
   const kink=r(-26,26),yaw=Math.atan2(Y-d,X-c)
   const wood=tint(0x4f6238,0x8e8f59,r(.22,.79))
   twig(g,c,d,X,Y,k<2?4.9:3.3,wood,kink)
   const position=t=>[mix(c,X,t)+2*kink*t*(1-t),mix(d,Y,t)+.5*Math.abs(kink)*t*(1-t)]
   for(let j=0;j<9;j++){
    const t=.07+j*.115
    const [x,y]=position(t)
    const turn=yaw+(j%2?1:-1)*r(.614,1.315)
    const length=r(63,109)*(1.21-.69*t)
    const u=x+cos(turn)*length,v=y+sin(turn)*length
    const edge=shade(tint(0x52733e,0xacc57e,r(.04,.98)),.834+t*.262)
    twig(g,x,y,u,v,r(1.9,3.2),wood,r(-6,6))
    for(let n=0;n<9;n++){
     const m=.034+.117*n
     const tip=turn+(n%2?1:-1)*r(.57,1.29)
     const A=tint(edge,0xb5c764,r(.02,.21))
     lance(g,mix(x,u,m),mix(y,v,m),tip,r(27,61)*(.81+.27*m),r(.222,.313),shade(A,r(.74,1.13)))
    }
    lance(g,u,v,turn,r(24,51),.276,shade(edge,1.15))
   }
  }
 })
}
export function broadBackup(surface){
 return surface(640,640,g=>{
  const r=rng(5967328)
  g.lineCap='round'
  for(let i=0;i<9;i++){
   const a=-PI*.5+(i-4)*.277+r(-.051,.051)
   const p=(i-4)*.25
   const x0=320+26*p,y0=617-r(0,32)
   const x1=327+228*p+r(-29,32),y1=105+221*p*p+r(-34,42)
   const kink=r(-38,38)
   twig(g,x0,y0,x1,y1,r(2.7,5),0x705b40,kink)
   for(let k=0;k<13;k++){
    const t=.171+k*.065
    const stemX=mix(x0,x1,t)+2*kink*t*(1.-t)
    const stemY=mix(y0,y1,t)+.5*Math.abs(kink)*t*(1.-t)
    const b=a+(k%2?1:-1)*r(.44,1.39)
    const d=r(41,112)*(1.29-.59*t)
    const x=stemX+cos(b)*d,y=stemY+sin(b)*d
    twig(g,stemX,stemY,x,y,r(.91,2.7),0x77703f,r(-8,8))
    const line=shade(tint(0x4e753f,0xb1cb81,r()),.76+t*.291)
    for(let j=0;j<12;j++){
     const u=r(.08,1.12)
     const dx=mix(stemX,x,u),dy=mix(stemY,y,u)
     const q=b+(j%2?1:-1)*r(.143,1.47)
     const C=shade(tint(line,0xc3d77c,r(.02,.28)),r(.756,1.23))
     lance(g,dx,dy,q,r(23,46),r(.194,.389),C)
    }
   }
  }
 })
}
// Broad clumps near the collar split into whips at uneven heights. Each
// stem departs from within 3% of the branch; no hanging rectangular hems.
export function willowLeaf(surface){
 return surface(512,1152,g=>{
  const r=rng(946014)
  g.lineCap='round'
  const W=g.canvas.width,H=g.canvas.height
  const make=(u,j,h0,phase)=>{
   const hue=tint(0x4d7339,0xabc467,r(.071,.88))
   const count=Math.round(h0*r(57,69))
   const bend=r(-1,1)*39
   const arc=r(-.4,.8),wave=r(7,22)
   let x=W*.5+r(-6,6),y=1
   for(let k=1;k<=count;k++){
    const t=k/count
    const Y=1+t*h0*(H-53)
    const drift=u*(.47+.57*Math.sin(t*2.11+.34))*Math.min(1,t*4.8)
    const X=W*.5+drift*175+Math.sin(Math.PI*t)*bend+Math.sin(t*5.1+phase)*wave*Math.min(t*11,1)
    const col=shade(hue,r(.78,1.27)*(.84+t*.231))
    const spring=1.-.61*t
    twig(g,x,y,X,Y,1.22+2.2*spring,shade(0x82763d,.81+.247*t),1.72*sin(phase+t*13.2))
    if(k>2){
     const side=k%2?1:-1
     const angle=PI*.5+side*(r(.19,.92)+arc*.23)+.12*sin(t*5+phase)
     lance(g,x,y,angle,r(44,76)*(1.14-.27*t),r(.075,.136),col)
     if(j%3===0&&t<.71&&k%4!==1)lance(g,X,Y,PI-angle-.16,r(26,53),r(.087,.158),shade(col,1.112))
    }
    x=X;y=Y
   }
  }
  for(let j=0;j<17;j++){
   const u=j/8-1
   const h=Math.max(.41,Math.min(.985,r(.62,1.06)-Math.abs(u)*.168))
   make(u+r(-.048,.043),j,h,j*2.3976)
  }
 })
}
export function cypress(surface){
 return surface(448,448,g=>{
  const r=rng(142718)
  g.lineCap='round'
  for(let k=0;k<9;k++){
   const X=223+(k-4)*39+r(-12,13),Y=55+11*(k-4)**2+r(-19,31)
   twig(g,223,433,X,Y,r(1.5,3.5),0x63613e,0)
   const head=Math.atan2(Y-433,X-223)
   for(let j=0;j<21;j++){
    const t=(j+3)/24,side=j%2?1:-1
    const x=mix(223,X,t),y=mix(433,Y,t)
    const a=head+side*r(.38,1.22)
    const d=r(43,74)*(.5+.72*(1.-t))
    const u=x+d*cos(a),v=y+d*sin(a)
    twig(g,x,y,u,v,1.83,0x778555,0)
    for(let q=0;q<14;q++){
     const b=a+(q%2?1:-1)*r(.3,1.32),l=r(13,28)
     const f=q/13,dx=mix(x,u,f),dy=mix(y,v,f)
     const tint0=tint(0x4a6850,0x9cb576,r(.06,.91))
     twig(g,dx,dy,dx+l*cos(b),dy+l*sin(b),r(1.45,3.05),shade(tint0,.83+.224*t),.9)
    }
   }
  }
 })
}

