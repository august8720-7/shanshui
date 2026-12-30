import * as T from 'three'
import {rng,TAU,cos,sin,clamp} from './math.js'
import {Wardrobe} from './visitors.js'
import {surface} from './textures.js'

export const seasons={
 spring:{title:'春桃',short:'春',icon:'flower',key:1,notice:'春桃 · 苏堤与白堤的桃花开了'},
 summer:{title:'夏荷',short:'夏',icon:'leaf',key:0,notice:'夏荷 · 曲院风荷，临水赏花'},
 autumn:{title:'秋色',short:'秋',icon:'maple',key:2,notice:'秋色 · 孤山与湖畔层林尽染'},
 winter:{title:'冬雪',short:'冬',icon:'snow',key:3,notice:'冬雪 · 断桥残雪，山色清浅'}
}

// Each card is an irregular spray of small five-petalled blossoms. At close
// range it sits on the actual 3D branches of ornamental trees, in place of leaves.
export function peachBlossoms(){
 return surface(512,512,(g)=>{
  const rand=rng(68412)
  function flower(x,z,r){
   const a=rand(0,TAU)
   g.fillStyle=['#ffdee1','#f4b4c6','#ffece8','#f59bb7','#f8bfca'][Math.floor(rand(0,5))]
   g.beginPath()
   for(let j=0;j<5;j++){
    const b=a+TAU*j/5,t=r*rand(.37,.62)
    const u=x+cos(b)*r*.52,v=z+sin(b)*r*.52
    g.moveTo(u+t,v);g.arc(u,v,t,0,TAU)
   }
   g.fill()
   g.fillStyle='#be5161';g.beginPath();g.arc(x,z,r*.29,0,TAU);g.fill()
   g.fillStyle='#ffde95'
   for(let k=0;k<5;k++){
    const b=a+k*TAU/5
    g.beginPath();g.arc(x+cos(b)*r*.22,z+sin(b)*r*.22,r*.089,0,TAU);g.fill()
   }
  }
  function branch(x,z,a,L,i){
   const X=x+L*cos(a),Z=z+L*sin(a)
   g.lineCap='round';g.lineWidth=.8+1.1*i;g.strokeStyle=i===0?'#6b4b2d':'#654134'
   g.beginPath();g.moveTo(x,z);g.lineTo(X,Z);g.stroke()
   if(i>0){
    for(let j=-1;j<=1;j++)branch(X,Z,clamp(a+.62*j+rand(-.28,.28),-3.4,.34),L*rand(.62,.78),i-1)
   }
   if(i<2)for(let j=0;j<rand(5,10);j++){
    const f=rand(.03,1.25),u=x+cos(a)*f*L+rand(-12,12),v=z+sin(a)*f*L+rand(-11,11)
    if(rand()<.11){
     g.fillStyle='#909c43';g.beginPath();g.ellipse(u,v,rand(9,15),3.8,a+rand(-.63,.63),0,TAU);g.fill()
    }else flower(u,v,rand(4.5,12.8))
   }
  }
  for(let j=-1;j<=1;j++)branch(258+rand(-14,14),494,-Math.PI/2+j*.59,rand(115,155),3)
 })
}

const driftVS=`
attribute vec4 drift;
uniform float clockTime,particlePixels,season;
uniform vec3 lodEye;
varying float aFade,turn;
varying vec3 tint;
void main(){
 vec3 p=position;
 float snow=step(2.5,season);
 float phase=drift.x+clockTime*drift.y;
 float t=fract(phase);
 float gust=sin(clockTime*.74+p.x*.16)*cos(clockTime*.42+p.z*.2);
 p.y-=t*drift.z;
 p.x+=sin(phase*6.283)*.28+gust*1.43+t*1.14;
 p.z+=sin(phase*7.84)*.41+gust*.43+t*.39;
 vec4 eye=modelViewMatrix*vec4(p,1.);
 float d=length(p-lodEye);
 turn=phase*16.+drift.w*10.;
 tint=mix(vec3(1.,.74,.815),mix(vec3(1.,.76,.18),vec3(.94,.375,.079),drift.w),step(1.5,season));
 tint=mix(tint,vec3(.97,.99,1.),snow);
 aFade=.94*smoothstep(0.,.09,t)*(1.-smoothstep(.92,1.,t))*smoothstep(.21,.94,d)*(1.-smoothstep(13.,21.,d))*smoothstep(.06,.31,p.y);
 float size=mix(.061,.098,step(1.5,season))*(.65+.76*drift.w);
 size=mix(size,.013+.019*drift.w,snow);
 gl_PointSize=clamp(particlePixels*size/mix(max(1.,-eye.z),1.,projectionMatrix[3][3]),1.,13.);
 gl_Position=projectionMatrix*eye;
}`
const driftFS=`
uniform float season,night;
varying float aFade,turn;
varying vec3 tint;
void main(){
 vec2 uv=2.*gl_PointCoord-1.;
 vec2 p=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*uv;
 if(season<2.5)p.x*=1.+abs(sin(turn*1.34))*2.92;
 float a=(1.-smoothstep(.37,1.,length(p)))*aFade;
 gl_FragColor=vec4(tint*(1.-.57*night),a);
}`
export class Seasons{
 constructor(w,R,groves,garden){
  this.w=w;this.R=R;this.groves=groves
  this.lotus=garden.getObjectByName('荷塘')
  this.peaches=groves.root.children.filter(m=>m.userData.species===3&&m.userData.key==='foliage')
  const geo=new T.BufferGeometry()
  const mat=new T.ShaderMaterial({uniforms:{...R.uniforms,particlePixels:{value:750}},
   vertexShader:driftVS,fragmentShader:driftFS,depthWrite:false,transparent:true})
  const petals=this.petals=new T.Points(geo,mat)
  petals.frustumCulled=false;petals.name='湖畔 · 飞花落雪'
  petals.renderOrder=15;petals.visible=false
  petals.onBeforeRender=(gl,scene,cam)=>{
   const h=gl.getRenderTarget()?.height||gl.domElement.height
   mat.uniforms.particlePixels.value=h*.5*cam.projectionMatrix.elements[5]
  }
  R.scene.add(petals)
 }
 set(id){
  if(!Object.prototype.hasOwnProperty.call(seasons,id))return
  const {R}=this
  R.setSeason(id)
  if(id!=='summer'&&!this.clothes)this.clothes=new Wardrobe(R.scene)
  this.clothes?.wear(id)
  this.lotus.visible=id==='summer'
  this.location=''
  if(id==='spring'&&!this.bloom){
   const source=R.mats.foliage
   // Do not clone render-target uniforms (shadow, reflection, local loupe).
   const m=this.bloom=new T.ShaderMaterial({side:source.side,vertexShader:source.vertexShader,fragmentShader:source.fragmentShader})
   m.uniforms={...R.mats.foliage.uniforms,tex:{value:peachBlossoms()},gain:{value:1.04}}
   m.defines={...source.defines,BLOSSOM:1}
   m.name='春桃'
  }
  for(const t of this.peaches)t.material=id==='spring'?this.bloom:R.mats.foliage
 }
 update(cam){
  const {R,w,petals}=this,id=R.season,{x,y,z}=cam
  petals.visible=id!=='summer'&&y-w.ground(x,z)<22
  if(!petals.visible)return
  const X=Math.floor(x/15),Z=Math.floor(z/15)
  const key=id+X+','+Z
  if(key===this.location)return
  this.location=key
  const pts=[],motion=[]
  // Reuse the same scatter for adjacent cells to keep particle trajectories continuous on the move.
  if(id==='winter'){
   for(let i=X-2;i<=X+2;i++)for(let j=Z-2;j<=Z+2;j++){
    const r=rng(45717+i*1487+j*25971)
    for(let k=0;k<388;k++){
     const a=(i+r())*15,b=(j+r())*15,h=w.lake(a,b)?0:w.ground(a,b)
     const pier=w.path(a,b,true,-1.42)
     if(pier?.p===w.ji&&pier.e!==w.ji.segments[4])continue
     pts.push(a,h+16.,b)
     motion.push(r(),r(.046,.089),16.,r())
    }
   }
  }else{
   w.treeIndex.nearby(X*15+7.5,Z*15+7.5,35,t=>{
    if(t.hidden||id==='spring'&&t.kind!==3||t.kind===2)return
    const r=rng(35488+t.key*1531)
    const n=id==='spring'?27:11
    for(let j=0;j<n;j++){
     const h=t.h*r(.42,.85),a=r(0,TAU),d=t.h*r(.11,.43)
     pts.push(t.x+cos(a)*d,t.y+h,t.z+sin(a)*d)
     motion.push(r(),r(.46,.96)/h,h+.23,r())
    }
   })
  }
  // Keep GPU allocations bounded even during the full circuit.
  const geo=petals.geometry,n=pts.length/3
  if(!geo.attributes.position||geo.attributes.position.count<n){
   geo.dispose()
   const size=Math.max(9800,n)
   geo.setAttribute('position',new T.BufferAttribute(new Float32Array(size*3),3).setUsage(T.DynamicDrawUsage))
   geo.setAttribute('drift',new T.BufferAttribute(new Float32Array(size*4),4).setUsage(T.DynamicDrawUsage))
  }
  geo.attributes.position.array.set(pts);geo.attributes.position.needsUpdate=true
  geo.attributes.drift.array.set(motion);geo.attributes.drift.needsUpdate=true
  geo.setDrawRange(0,n)
 }
}
