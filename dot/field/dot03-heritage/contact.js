import {ShaderMaterial, DoubleSide} from 'three'
// Small diffuse shadows under actual feet and sills. The shadow uses a smooth
// quartic profile and a slope-fitted quad; it is neither a substitute for the
// renderer's sun pass nor a sampled photograph.
export function contactMaterial(source){
 const mat=new ShaderMaterial({
  transparent:true,depthWrite:false,side:DoubleSide,forceSinglePass:true,
  polygonOffset:true,polygonOffsetFactor:-.82,polygonOffsetUnits:-2,
  uniforms:{night:source?.uniforms?.night??{value:0}},
  vertexShader:`
   attribute vec3 color;
   varying vec2 footprint;
   varying float level;
   void main(){
    footprint=uv*2.-1.; level=color.r;
    vec4 p=vec4(position,1.);
    #ifdef USE_INSTANCING
    p=instanceMatrix*p;
    #endif
    gl_Position=projectionMatrix*modelViewMatrix*p;
   }
  `,
  fragmentShader:`
   varying vec2 footprint;
   varying float level;
   uniform float night;
   void main(){
    float k=dot(footprint,footprint);
    if(k>1.)discard;
    float d=1.-k;
    gl_FragColor=vec4(.041,.036,.027,d*d*level*(1.-.22*night));
   }
  `
 })
 mat.name='湖上造物 / 构件投影'
 mat.userData.noShadow=true
 return mat
}
export function smudge(m,p,w,d,level=.44){
 const a=m.mat('heritageContact')
 const q=(u,v)=>p(w*.5*u,d*.5*v)
 a.quad(q(-1,-1),q(1,-1),q(1,1),q(-1,1),Math.round(255*level)<<16)
}
