// 【推断】Metre-scale hand-shaped garden specimens. Individual stems bear
// a fan of bent pinnate leaves. No external photos or billboard trees.
import {T,rng,shade,tau,fabric} from './craft.mjs'
const colors=[0x5a751e,0x648234,0x9b9d3f,0x8d9433,0x405e39,0x849a3b,0x566d41]
const wild=[0x895128,0x8e9324,0xc28330,0xb29b45,0x766b29,0xb68132,0x746628,0x656e27]
const sign=i=>i%2?-1:1
export function leafSheet(){
 const r=rng(47291)
 const map=fabric(1024,1024,(g,W,H)=>{
   g.scale(2,2)
   function leaf(x,y,phi,w,l,col){
     g.save();g.translate(x,y);g.rotate(phi)
     g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-w,-l*.29,-w*.48,-l*.77,0,-l)
     g.bezierCurveTo(w*.79,-l*.65,w*.73,-l*.31,0,0)
     g.fillStyle='rgb('+col+','+col+','+col+')';g.fill()
     g.beginPath();g.moveTo(0,0);g.lineTo(r(-.7,.7),-.96*l)
     g.lineWidth=.58;g.strokeStyle='#ffffff88';g.stroke()
     g.restore()
   }
   function branch(x,y,heading,size,depth){
     const ux=Math.sin(heading),uy=-Math.cos(heading)
     g.beginPath();g.moveTo(x,y);g.lineTo(x+ux*size,y+uy*size)
     g.lineWidth=depth?1.96:.97;g.strokeStyle='#66523f';g.stroke()
     const n=depth?5:11
     for(let i=0;i<n;i++){
       const v=size*(i/n*.82+.18),X=x+ux*v,Y=y+uy*v
       const angle=heading+sign(i)*r(.45,1.3)
       const len=size*r(.31,.56)*(1.16-i/n*.56)
       if(depth)branch(X,Y,angle,len,depth-1)
       else leaf(X,Y,angle,r(9,16),r(16,34),Math.round(r(146,255)))
     }
     leaf(x+ux*size,y+uy*size,heading,14,31,230)
   }
   for(let j=0;j<7;j++)branch(251+r(-15,15),400+r(-23,30),r(-.86,.86),r(187,255),1)
 })
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping
 return map
}
export function foliage(mats,clock){
 const map=leafSheet()
 const material=mats.sprig=mats.leaf.clone()
 const decode=mats.plain.onBeforeCompile
 material.onBeforeCompile=s=>{
   decode(s)
   s.uniforms.breathWind=clock
   s.vertexShader='uniform float breathWind;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec4 base=vec4(position,1.);
      #ifdef USE_INSTANCING
        base=instanceMatrix*base;
      #endif
      vec3 a=vec3(modelMatrix*base);
      float phase=dot(a.xz,vec2(.19,.13))+breathWind*1.12;
      float h=sin(phase+1.6*sin(.74*phase))*sin(.43*breathWind+a.y*1.33);
      transformed.xz+=vec2(.038,.021)*h*uv.y;
    `)
   s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
     outgoingLight+=diffuseColor.rgb*(.11+.32*pow(max(dot(normal,vec3(.21,.46,.7)),0.),2.));
     #include <opaque_fragment>`)
 }
 material.map=map;material.alphaTest=.38
 material.alphaToCoverage=true;material.shadowSide=T.DoubleSide
 material.transparent=false;material.needsUpdate=true
}
export function leaflet(b,x,y,z,w,h,angle,lean,c){
 const dx=Math.cos(angle)*w/2,dz=Math.sin(angle)*w/2
 const ox=-Math.sin(angle)*h,oz=Math.cos(angle)*h
 const base=[x,y,z]
 const A=(s,t)=>[base[0]+s*dx+t*ox*lean,base[1]+(t-.11*s*s*t)*h*Math.sqrt(1-lean*lean),base[2]+s*dz+t*oz*lean]
 for(const s of [-1,0]){
   b.face(A(s,0),A(s+1,0),A(s+1,1),A(s,1),c,[(s+1)*.5,0,(s+2)*.5,0,(s+2)*.5,1,(s+1)*.5,1])
 }
}
// A layered crown around a fork, with fringes set at opposing angles.
function fan(l,r,x,y,z,size,tint,count=8){
 for(let j=0;j<count;j++){
   const a=j*2.39996+r(-.45,.38),d=size*r(.018,.43),u=j/count
   const c=shade(tint,r(.83,1.23)*(.73+u*.41))
   leaflet(l,x+Math.cos(a)*d,y+size*(u-.5)*.37,z+Math.sin(a)*d,r(.98,1.71)*size,r(.66,1.24)*size,a-Math.PI*.5,r(.26,.97),c)
 }
}
export function tree(m,x,y,z,height,seed,kind='green',age=1){
 const r=rng(seed),b=m.mat('timber'),t=m.mat('sprig')
 const scale=height/8,dense=age>1,rot=r(0,tau)
 const dyes=kind==='amber'?wild:colors,c0=dyes[~~r(0,dyes.length)]
 const tone=kind==='amber'?0x66503c:dense?0x584434:0x675444
 const forward=(p,a,d,h)=>[p[0]+scale*d*Math.sin(a),p[1]+scale*h,p[2]+scale*d*Math.cos(a)]
 const radius=r(.117,.174)*scale*(dense?1.78:1)
 const p=[x,y-.24,z],root=forward(p,rot,r(.02,.17),.68)
 b.tube(p,root,radius*1.75,radius*1.12,tone,9,true,false)
 for(let j=0;j<7;j++){
   const a=rot+j*.897+r(-.18,.18)
   b.tube(root,forward(p,a,r(.48,.99),.165),radius*.53,.017,shade(tone,r(.67,.96)),5)
 }
 let prev=root
 const high=kind==='tall'
 for(let i=0;i<4;i++){
   const a=rot+.91*i+r(-.21,.21)
   const next=forward(prev,a,r(.15,.43),i?1.1:1.59)
   b.tube(prev,next,radius*(1.12-.18*i),radius*(.97-.18*i),tone,8,true,false)
   const n=dense?4:3
   for(let j=0;j<n;j++){
     const az=rot+i*1.08+j*2.09+r(-.23,.23)
     const span=(high?.62:1)*(dense?1.24:1)*r(1.32,2.15)*(1-i*.112)
     const part=forward(next,az,.54*span,r(.58,1.28))
     const branch=forward(part,az+.4,span*.42,r(.18,.84))
     b.tube(next,part,radius*.58,radius*.364,shade(tone,.9),7)
     b.tube(part,branch,radius*.39,radius*.21,tone,6)
     for(let k=0;k<(dense?4:3);k++){
       const leaf=forward(k?branch:part,az+k*1.57+r(-.65,.65),r(.6,1.24),r(.3,1.15))
       b.tube(k?branch:part,leaf,radius*.21,.014,shade(tone,1.13),5)
       const hue=k||kind==='amber'?c0:dyes[~~r(0,dyes.length)]
       const tint=shade(hue,r(.84,1.14)*(.86+i*.102))
       const size=scale*r(1.18,1.82)*(high?.77:1)
       fan(t,r,...leaf,size,tint,dense?10:7)
     }
   }
   prev=next
 }
 fan(t,r,...prev,scale*2.14,shade(c0,1.35),13)
}
export function tufts(m,x,y,z,h,seed,kind='garden'){
 const r=rng(seed),t=m.mat('sprig')
 let c=kind==='reed'?0x959145:kind==='rose'?0x577236:colors[~~r(0,colors.length)]
 const n=kind==='reed'?7:9
 for(let j=0;j<n;j++){
   const a=j*2.398+r(-.44,.44),d=r(.02,.36)*h
   leaflet(t,x+d*Math.cos(a),y-h*.08,z+d*Math.sin(a),h*r(.73,1.48),h*r(.84,1.33),a-1.57,r(.14,.86),shade(c,r(.82,1.25)))
 }
 if(kind==='rose')for(let j=0;j<9;j++){
   const a=r(0,tau),d=r(.21,.6)*h
   const xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d
   const petals=m.mat('leaf'),dy=y+h*r(.55,.85)
   const red=j%3?0xb1563b:0xecc178
   for(let k=0;k<3;k++){
     const h=dy+r(-.016,.03),q=[xx+r(-.07,.07),h,zz+r(-.07,.07)]
     petals.orb(...q,.041,.026,.042,red,4,2)
   }
 }
}
export function boulder(m,x,y,z,size,seed,tall=1,dyed=false){
 const q=rng(seed),a=m.mat('stone'),steps=7
 const lean=q(-.37,.24),base=q(0,tau),stone=dyed?0x6d684f:0x80796a
 let last=[]
 for(let n=0;n<4;n++){
   const r=[1,.96,.71,.037][n]*size
   const row=[]
   for(let k=0;k<steps;k++){
     const az=base+k*tau/steps+n*.12
     row.push([x+Math.cos(az)*r*q(.74,1.08)+size*n*.31*lean,
       y+([-0.35,.19,.38,.49][n]+q(-.067,.074))*size*tall,z+Math.sin(az)*r*q(.69,.88)])
   }
   if(n)for(let k=0;k<steps;k++){
     const index=(k+1)%steps
     a.quad(last[k],row[k],row[index],last[index],shade(stone,[.62,.82,1.02,1.18][n]*q(.78,1.12)),size*.6,size*.71)
   }
   last=row
 }
}
