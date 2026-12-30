// Hubin, centred on OSM node 1256828035. A virtual evening performance.
import * as T from 'three'
import {TAU,rng,sin,cos,hypot,clamp} from './math.js'
export const fountainSite={x:1322.06,z:-1228.88,angle:1.021}
const vert=`
uniform float time,pixels;
attribute vec4 jet;
attribute vec4 droplet;
varying vec3 tint;
varying float alpha,halo;
const float G=9.81;
const float strength=1.0;
void main(){
 float u=position.x/49.;
 #ifdef STREAM
 float age=droplet.x;
 #else
 float age=mod(time+droplet.x,5.7);
 #endif
 // The pressure and angle at the instant of emission stay fixed for each droplet.
 float then=time-age;
 float pulse=then*1.25*1.570796;
 float dance=then*1.25*.392699;
 float plume=step(1.5,jet.w);
 float arch=step(.5,jet.w)-plume;
 float s=sin(pulse-u*6.24+jet.z);
 float swell=.5+.5*cos(dance-abs(u)*3.14);
 float level=mix(.52+.35*swell+.125*s,.48+.5*swell,plume);
 float H=max(.1,jet.x*level);
 float speed=sqrt(2.*G*H)*(1.+droplet.y*.037);
 float flight=2.*speed/G;
 float t=age/flight;
 float tilt=(.5+.46*sin(then*.39+jet.z))*arch;
 float h=age*(speed-.5*G*age);
 vec3 P=position;
 P.x+=age*(jet.y+cos(then*.84+u*3.3)*.58+arch*jet.y*.33*tilt);
 P.z+=age*(sin(then*.59+u*3.5)*.594+arch*2.41)+.216*age*age;
 float spray=pow(clamp(t,0.,1.),1.5);
 P.xz+=droplet.zw*(.055+spray*(.48+jet.x*.047));
 P.y=h+.12;
 vec4 eye=modelViewMatrix*vec4(P,1.);
 gl_Position=projectionMatrix*eye;
 float diameter=(.163+jet.x*.003+spray*.241)*mix(.91,1.5,plume);
 halo=step(.84,abs(droplet.y));
 diameter*=mix(1.,5.9,halo);
 gl_PointSize=clamp(diameter*pixels/max(1.,-eye.z),1.,48.);
 #ifndef STREAM
 if(t>1.||t<0.){gl_Position=vec4(0.,0.,-4.,1.);gl_PointSize=1.;}
 #endif
 float wave=.5+.5*sin(u*5.6+time*.61+.76*jet.z);
 vec3 mist=mix(vec3(.038,.67,.94),vec3(.74,.26,.98),wave);
 vec3 glow=mix(vec3(1.,.081,.241),vec3(1.,.63,.132),wave);
 tint=mix(mist,glow,smoothstep(-.58,.67,cos(time*.49+abs(u)*5.01+jet.z*.471)));
 tint=mix(tint,vec3(.85,.96,1.),.027+.38*smoothstep(.37,1.,h/H));
 alpha=(.69-.36*t)*mix(1.,.104,halo)*smoothstep(0.,.04,1.-t);
}`
const frag=`
varying vec3 tint;
varying float alpha,halo;
void main(){
 vec2 d=2.*gl_PointCoord-1.;
 float q=dot(d,d);
 if(q>1.)discard;
 float glow=exp(-q*mix(3.,5.9,halo))*(1.-q);
 gl_FragColor=vec4(tint,glow*alpha);
}`
export function fountainNozzles(){
  const nozzles=[]
  const add=(...args)=>nozzles.push(args)
  for(let k=-28;k<=28;k++){
   const u=k/28
   add(u*46,2.7*Math.cos(u*2.2),7.6+2.46*Math.cos(u*5.6),.32*u,.26,0,256)
   if(k%2===0)for(let side of [-1,1])add(u*46,-3.2,4.24,3.04*side,.36*k,1,164)
  }
  for(let k=-2;k<=2;k++){
   const H=[27.5,17,11.32][Math.abs(k)]
   add(k*16.5,5.24,H,.06,.52*k,2,502)
   for(let j=0;j<6;j++){
    const a=j*TAU/6
    add(k*16.5+.84*sin(a),5.24+.89*cos(a),H*.762,.83*sin(a),a*.132,2,313)
   }
  }
  return nozzles
}
export class Fountain{
 constructor(){
  const rand=rng(93077),pos=[],param=[],attr=[],base=[],stream=[],ages=[]
  function add(x,z,h,slope,phase,kind,n){
   for(let j=0;j<105;j++)for(const m of [0,1]){
    base.push(x,.07,z);stream.push(h,slope,phase,kind);ages.push((j+m)*.05,0,0,0)
   }
   for(let j=0;j<n;j++){
    pos.push(x,.07,z);param.push(h,slope,phase,kind)
    attr.push((j+rand())/n*5.7,rand(-1,1),rand(-1,1)+rand(-.21,.21),rand(-1,1)+rand(-.21,.21))
   }
  }
  for(const jet of fountainNozzles())add(...jet)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('jet',new T.Float32BufferAttribute(param,4))
  geo.setAttribute('droplet',new T.Float32BufferAttribute(attr,4))
  this.uniforms={time:{value:0},pixels:{value:900}}
  const mat=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:this.uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const root=this.root=new T.Points(geo,mat),p=fountainSite
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,10,0),69)
  const jets=new T.BufferGeometry()
  jets.setAttribute('position',new T.Float32BufferAttribute(base,3))
  jets.setAttribute('jet',new T.Float32BufferAttribute(stream,4))
  jets.setAttribute('droplet',new T.Float32BufferAttribute(ages,4))
  jets.boundingSphere=geo.boundingSphere
  const line=new T.ShaderMaterial({defines:{STREAM:1},uniforms:this.uniforms,vertexShader:vert,fragmentShader:`
  varying vec3 tint;
  varying float alpha;
  void main(){
   gl_FragColor=vec4(tint,alpha*.84);
  }`,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const streams=new T.LineSegments(jets,line)
  streams.name='水束';streams.renderOrder=13;root.add(streams)
  root.name='湖滨 · 音乐喷泉';root.position.set(p.x,0,p.z);root.rotation.y=-p.angle
  root.visible=false;root.renderOrder=14
  root.onBeforeRender=(renderer,scene,camera)=>{
   const target=renderer.getRenderTarget()
   const h=target?target.height:renderer.domElement.height
   this.uniforms.pixels.value=h*.5*camera.projectionMatrix.elements[5]
  }
  this.on=true
 }
 update(position,t,sky){
  const {x,z}=fountainSite
  this.root.visible=this.on&&sky==='night'&&hypot(position.x-x,position.z-z,position.y)<1540
  this.uniforms.time.value=t
 }
}
export function playFountain(sound,ex,show,time){
 if(!show||!sound.enabled||sound.quiet||ex.mode==='air'||ex.deckView)return
 const distance=hypot(fountainSite.x-ex.p.x,fountainSite.z-ex.p.z)
 const level=clamp(1-distance/276)
 if(!level)return
 const beat=Math.floor(time*2.5)
 if(sound.lastBeat===beat)return
 sound.lastBeat=beat
 const tune=[0,4,7,9,7,4,2,4,7,9,12,14,12,9,7,4,2,4,9,7,4,2,0,-3,0,4,7,9,12,7,4,2]
 const root=293.665,pitch=root*2**(tune[beat%32]/12),now=sound.ctx.currentTime
 const tone=(frequency,amplitude,hold)=>sound.tone(frequency*1.006,frequency,hold,amplitude*level,now,'sine',sin(beat*.61)*.38)
 tone(pitch,.034,1.5);tone(pitch*2,.009,.59);tone(pitch*3,.004,.35)
 if(beat%4===0){
  const bass=root*2**([0,-3,-5,-8,0,-3,-10,-5][Math.floor(beat/4)%8]/12-1)
  tone(bass,.057,2.45);tone(bass*1.502,.019,1.85)
  sound.noise(1460,.062*level,1.62)
 }
}
