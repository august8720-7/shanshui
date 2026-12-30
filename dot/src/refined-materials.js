import {personShade} from './dot03-contact.js'
import {sightline} from './dot02-window.js'
// Generated primitives recover the exact same season, lighting, shader and texture
// library as the base. New Principled materials keep their native glTF PBR.
import * as T from 'three'
export function restoreShader(geometry){
 const a=geometry.getAttribute('color'),uv=geometry.getAttribute('uv')
 const n=geometry.getAttribute('position').count
 const rgb=new Float32Array(n*3)
 const v=new T.Color()
 for(let i=0;i<n;i++){
  if(a)v.setRGB(a.getX(i),a.getY(i),a.getZ(i)).convertLinearToSRGB()
  v.toArray(rgb,3*i)
 }
 geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
 if(uv){
  const xy=new Float32Array(n*2)
  for(let i=0;i<n;i++){xy[i*2]=uv.getX(i);xy[i*2+1]=1-uv.getY(i)}
  geometry.setAttribute('uv',new T.BufferAttribute(xy,2))
 }
 if(!geometry.getAttribute('normal'))geometry.computeVertexNormals()
}
export class AssetLighting{
 constructor(R){
  this.R=R
  const hemi=this.hemi=new T.HemisphereLight(0xffffff,0x96a38e,1.8)
  const sun=this.sun=new T.DirectionalLight(0xffefd4,2.12)
  hemi.name='精修模型 · 天光';sun.name='精修模型 · 日光'
  R.scene.add(hemi,sun)
  R.scene.fog=new T.FogExp2()
  this.update()
 }
 update(){
  const {R,hemi,sun}=this
  const tag=R.time+'/'+R.season
  if(this.tag===tag)return
  this.tag=tag
  const u=R.uniforms,night=u.night.value
  sun.position.copy(u.lightDir.value).multiplyScalar(200)
  sun.color.setRGB(...u.sunColor.value,T.SRGBColorSpace)
  sun.intensity=night?.79:2.28
  hemi.color.setRGB(...u.ambient.value).multiplyScalar(1.24)
  hemi.groundColor.setRGB(.31,.335,.265)
  hemi.intensity=night?.34:2.21
  R.scene.fog.color.setRGB(...u.haze.value,T.SRGBColorSpace)
  R.scene.fog.density=u.hazeDensity.value*1.25
 }
 adapt(material){
  if(!material.isMeshStandardMaterial)return
  const u=this.R.uniforms
  // Use the same depth image as the WebGL landscape. No second shadow pass.
  material.customProgramCacheKey=()=>'xh-local-shadow-1'
  material.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{xhTraveller:u.xhTraveller,xhStepAxis:u.xhStepAxis,xhSoleLeft:u.xhSoleLeft,xhSoleRight:u.xhSoleRight,xhNight:u.night,xhCut:u.xhCut,xhDisplay:u.displayTarget,xhMirror:u.mirrorPass,xhDepth:u.depthMap,xhProjection:u.shadowMatrix,xhStrength:u.shadowStrength,xhPass:u.shadowPass,xhStep:u.shadowStep})
   s.vertexShader='varying vec3 xhPosition;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    xhPosition=(modelMatrix*vec4(transformed,1.)).xyz;`)
   s.fragmentShader=sightline+personShade+`varying vec3 xhPosition;
   uniform float xhNight;
   uniform sampler2D xhDepth;
   uniform mat4 xhProjection;
   uniform float xhStrength,xhPass,xhStep,xhDisplay,xhMirror;
   float xhTap(vec2 p,float z){return smoothstep(-.00023,.00008,texture2D(xhDepth,p).x-z);}
   `+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(xhMirror>.5&&xhPosition.y<.012)discard;
    xhReveal(xhPosition);
    if(xhPass<.5 && xhStrength>.0){
     vec3 p=(xhProjection*vec4(xhPosition,1.)).xyz*.5+.5;
     float edge=max(abs(p.x-.5),abs(p.y-.5));
     if(edge<.5 && p.z>.0 && p.z<1.){
      vec2 o=vec2(.86,.38)*xhStep;vec2 q=vec2(-o.y,o.x);
      float z=p.z-.00045;
      float lit=.25*(xhTap(p.xy-o,z)+xhTap(p.xy+o,z)+xhTap(p.xy-q,z)+xhTap(p.xy+q,z));
      outgoingLight=mix(outgoingLight,totalEmissiveRadiance,.46*(1.-smoothstep(.39,.5,edge))*(1.-lit)*xhStrength);
     }
    }
    if(xhPass<.5)outgoingLight*=xhTravellerShade(xhPosition,.64,xhNight);
    #include <opaque_fragment>
    if(xhDisplay>.5)gl_FragColor=sRGBTransferOETF(gl_FragColor);
    `)
  }
 }
}
