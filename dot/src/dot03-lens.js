// Dot03 / a two-view loupe for the occupied room under the roof.
// Pass A retains the intact world. Pass B projects only the small area
// around the body and removes actual foreground fragments. It is not a
// character stamp or a miniature scene. Both projections share the same
// near/far planes, time, shadows and reflection. No screen-door pattern.
import * as T from 'three'
export const focusSampling=`
 uniform sampler2D room,roomZ;
 uniform vec4 magnifier;
 uniform float roomOn;
 vec2 localUV(vec2 at){return (at-magnifier.xy)*magnifier.zw;}
 float fadeRoom(vec2 q){return 1.-smoothstep(.337,1.,dot(q,q));}
 vec3 scenePixel(vec2 at){
  vec3 intact=texture2D(frame,at).rgb;
  if(roomOn<.5)return intact;
  vec2 q=localUV(at);
  if(dot(q,q)>=1.)return intact;
  return mix(intact,texture2D(room,.5+.5*q).rgb,fadeRoom(q));
 }
 float surfaceDepth(vec2 at){
  vec2 q=localUV(at);
  if(roomOn>.5&&dot(q,q)<.638)return texture2D(roomZ,.5+.5*q).r;
  return texture2D(zbuf,at).r;
 }
`

export const lightField=`
 uniform mat4 sunFromCamera;
 uniform sampler2D lightDepth;
 uniform vec3 sunVS,colourOfLight;
 uniform float falloff,anchorDepth;
 // Integrate only the local 82 m shadow map. A smaller camera distance
 // shortens the optical path. Do not brighten unshaded horizon pixels.
 vec3 scatteredAir(vec2 uv,vec3 eyePoint){
  if(above>.5||night>.5||detail<.5||falloff<.001)return vec3(0.);
  vec3 start=vec3(eyePoint.xy*ortho,0.);
  vec3 direction=normalize(eyePoint-start);
  float lengthToSurface=length(eyePoint-start);
  float lo=max(.45,anchorDepth-24.);
  float hi=min(lengthToSurface,anchorDepth+39.);
  if(hi<=lo)return vec3(0.);
  float costheta=max(.0,dot(direction,sunVS));
  float phase=.09+.24*pow(costheta,2.)+.56*pow(costheta,7.);
  float jitter=fract(52.982*fract(dot(floor(uv/stepUV),vec2(.06711056,.00583715))));
  vec3 pos=(sunFromCamera*vec4(start+direction*lo,1.)).xyz*.5+.5;
  vec3 walk=(sunFromCamera*vec4(direction,0.)).xyz*.5*(hi-lo)/11.;
  pos+=mix(.21,.79,jitter)*walk;
  float treeShade=0.,sunlit=0.;
  for(int k=0;k<11;k++){
   vec3 m=abs(pos-.5);
   float valid=1.-smoothstep(.385,.492,max(max(m.x,m.y),m.z));
   float open=smoothstep(-.0016,.0007,texture2D(lightDepth,pos.xy).r-pos.z+.00041);
   sunlit+=open*valid;
   treeShade+=(1.-open)*valid;
   pos+=walk;
  }
  float amount=min(.94,(hi-lo)*.024);
  float shaft=sunlit*.0909*amount*(.061+.27*gold)*phase;
  float veil=treeShade*.0909*amount*phase*.059;
  return (colourOfLight*shaft+vec3(.487,.639,.691)*veil)*falloff;
 }
`

const u=value=>({value})
export class DetailLens{
 constructor(R){
  const t=this.room=new T.WebGLRenderTarget(2,2,{depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter})
  t.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
  t.depthTexture.format=T.DepthFormat
  this.peel=new T.Matrix4()
  this.focus=new T.Vector3()
  this.screen=new T.Vector3()
  this.u={
   room:u(t.texture),roomZ:u(t.depthTexture),magnifier:u(new T.Vector4(0,0,1,1)),roomOn:u(0),
   sunFromCamera:u(new T.Matrix4()),lightDepth:R.uniforms.depthMap,
   sunVS:u(new T.Vector3()),colourOfLight:R.uniforms.sunColor,
   anchorDepth:u(0),falloff:u(1)
  }
 }
 render(R,camera,w,h){
  const a=this.u,U=R.uniforms,cut=U.xhCut.value
  a.roomOn.value=0
  a.sunFromCamera.value.multiplyMatrices(U.shadowMatrix.value,camera.matrixWorld)
  a.sunVS.value.copy(U.lightDir.value).transformDirection(camera.matrixWorldInverse)
  a.falloff.value=U.shadowStrength.value
  a.anchorDepth.value=camera.userData.followDistance||0
  if(cut.w<.5||!camera.userData.followAnchor||R.moving||R.quality==='eco')return
  const focus=this.focus.set(cut.x,cut.y,cut.z)
  const s=this.screen.copy(focus).project(camera)
  const depth=-focus.applyMatrix4(camera.matrixWorldInverse).z
  if(Math.abs(s.x)>1.062||Math.abs(s.y)>1.062||depth<=.1)return
  const proj=camera.projectionMatrix.elements
  const scale=camera.isOrthographicCamera?1:1/depth
  const radiusX=2.16*proj[0]*scale,radiusY=2.49*proj[5]*scale
  const clip=this.peel.set(
   1/radiusX,0,0,-s.x/radiusX,
   0,1/radiusY,0,-s.y/radiusY,
   0,0,1,0,
   0,0,0,1)
  // Quantised, independently capped allocation even on high-DPI monitors.
  const cap=R.low?320:704
  const bucket=n=>Math.min(cap,Math.max(96,Math.ceil(n/32)*32))
  const rw=bucket(radiusX*w),rh=bucket(radiusY*h)
  this.room.setSize(rw,rh)
  const name=camera.isOrthographicCamera?'ortho':'perspective'
  const peeled=this[name]||=camera.clone()
  // Do not serialize the camera's userData tree on each animation frame.
  peeled.position.copy(camera.position);peeled.quaternion.copy(camera.quaternion)
  peeled.near=camera.near;peeled.far=camera.far;peeled.layers.mask=camera.layers.mask
  peeled.updateMatrixWorld()
  peeled.projectionMatrix.multiplyMatrices(clip,camera.projectionMatrix)
  peeled.projectionMatrixInverse.copy(peeled.projectionMatrix).invert()
  a.magnifier.value.set(s.x*.5+.5,s.y*.5+.5,2/radiusX,2/radiusY)
  cut.w=2
  try{
   R.gl.setRenderTarget(this.room)
   R.gl.render(R.scene,peeled)
   a.roomOn.value=1
  }finally{cut.w=1}
 }
}

