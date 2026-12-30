import {ShaderMaterial,DoubleSide} from 'three'
import {sin,cos,clamp} from '../../src/math.js'

// Tiny projected contact patches; screen resolution independent and batched by
// zone. Normalized R is opacity. G switches daylight occlusion to lamplight.
// Blue chooses ripple/soil breakup, not physically measured lighting.
export function touchMaterial(standard){
 const u=standard?.uniforms||{}
 const material=new ShaderMaterial({
  uniforms:{night:u.night??{value:0},season:u.season??{value:0}},
  transparent:true,depthWrite:false,side:DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-.65,polygonOffsetUnits:-2,
  vertexShader:`
  attribute vec3 color;
  varying vec2 local,world;
  varying vec3 tint;
  void main(){
    local=uv*2.-1.; tint=color;
    vec4 p=modelMatrix*vec4(position,1.);
    world=p.xz;
    gl_Position=projectionMatrix*viewMatrix*p;
  }`,
  fragmentShader:`
  uniform float night,season;
  varying vec2 local,world;
  varying vec3 tint;
  void main(){
   if(cameraPosition.y<0.)discard;
   float d=dot(local,local);
   if(d>1.)discard;
   float m=1.-smoothstep(.012,1.,d);
   float intensity=tint.r*m*m;
   vec3 c=vec3(.039,.052,.042);
   if(tint.g>.5){
    intensity*=night;
    c=vec3(1.,.58,.22);
   }else if(tint.b>.5){
    vec2 q=world*2.64;
    float soil=.5+.5*sin(q.x+.46*cos(q.y*2.))*sin(q.y+sin(q.x*3.9));
    c=mix(vec3(.103,.092,.052),vec3(.211,.166,.123),soil);
    intensity*=(.8+.2*soil)*(1.-.56*step(2.5,season))*(1.-.34*night);
   }
   gl_FragColor=vec4(c,intensity);
  }`
 })
 material.name='Dot02 · 接触与灯晕'
 material.userData.noShadow=true
 return material
}

export function touch(m,[x,y,z],rx,rz,opacity,a=0,mode='shadow'){
 const value=(Math.round(255*clamp(opacity))<<16)|(mode==='light'?0xff00:mode==='soil'?0xff:0)
 const ca=cos(a),sa=sin(a)
 const p=(u,v)=>[x+rx*ca*u-rz*sa*v,y,z+rx*sa*u+rz*ca*v]
 m.mat('dot02Contact').quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),value,1,1,[0,1,0])
}

