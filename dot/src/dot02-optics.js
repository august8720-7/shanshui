import {silk} from './dot03-resolve.js'
import {DetailLens,focusSampling,lightField} from './dot03-lens.js'
// Dot02: depth-derived contact shading, optical highlights and final response.
// The scene's hand-authored shaders already emit display swatches; do not apply
// Three's sRGB transfer twice. Preserve the existing reflector and light depth.
import * as T from 'three'

const vertexShader=`
 varying vec2 sampleUV;
 void main(){sampleUV=uv;gl_Position=vec4(position.xy,0.,1.);}`
const brightShader=`
 uniform sampler2D frame;
 uniform vec2 stepUV;
 uniform float night;
 varying vec2 sampleUV;
 vec3 soft(vec2 q){
  vec3 c=texture2D(frame,q).rgb;
  float l=dot(c,vec3(.255,.64,.105));
  return c*smoothstep(.63-night*.25,1.-night*.19,l);
 }
 void main(){
  vec2 a=vec2(stepUV.x,stepUV.y)*1.38,b=a*vec2(-1.,1.);
  vec3 sum=soft(sampleUV)*.24;
  sum+=(soft(sampleUV+a)+soft(sampleUV-a)+soft(sampleUV+b)+soft(sampleUV-b))*.19;
  gl_FragColor=vec4(sum,1.);
 }`
const blurShader=`
 uniform sampler2D bright;
 uniform vec2 stepUV;
 varying vec2 sampleUV;
 void main(){
  vec3 glow=texture2D(bright,sampleUV).rgb*.174;
  for(int i=0;i<10;i++){
   float n=float(i),a=n*2.39996;
   vec2 q=vec2(cos(a),sin(a))*stepUV*(3.6+n*2.35);
   glow+=(texture2D(bright,sampleUV+q).rgb+texture2D(bright,sampleUV-q).rgb)*(.0665-.0056*n);
  }
  gl_FragColor=vec4(glow,1.);
 }`
const gradeShader=`
 uniform sampler2D frame,zbuf,glow;
 uniform vec2 stepUV,invLens,planes;
 uniform float ortho,night,gold,detail,above,resolveStrength;
 varying vec2 sampleUV;
 ${focusSampling}
 ${lightField}
 vec3 pointVS(vec2 uv){
  float s=surfaceDepth(uv);
  float d=mix(planes.x*planes.y/(planes.y*(1.-s)+planes.x*s),mix(planes.x,planes.y,s),ortho);
  return vec3((2.*uv-1.)*invLens*mix(d,1.,ortho),-d);
 }
 // Horizon integration in camera space. Reject geometry behind the centre
 // surface or outside the metre-scale search radius (no shadow halos on sky).
 float obscurance(vec2 uv){
  vec3 p=pointVS(uv);
  vec3 u=dFdx(p),v=dFdy(p);
  vec3 n=normalize(cross(u,v)+vec3(0.,0.,1e-12));
  if(-p.z>315.||above>.5)return 0.;
  float pixelSize=2.*stepUV.y*invLens.y*mix(-p.z,1.,ortho);
  float reach=clamp(pixelSize*27.,.39,2.7);
  float width=clamp(reach/pixelSize,2.,31.);
  float occl=0.;
  vec2 dir=vec2(.7065,.7077);
  const mat2 rot=mat2(-.73737,.67549,-.67549,-.73737);
  float count=detail>.5?12.:7.;
  for(int j=0;j<12;++j){
   if(float(j)>=count)break;
   float r=(float(j)+.66)/count;
   vec2 sampleAt=uv+dir*stepUV*(1.25+r*r*width);
   vec3 delta=pointVS(sampleAt)-p;
   float l2=dot(delta,delta);
   float response=clamp(dot(n,delta)*inversesqrt(max(1e-8,l2))-.12,0.,1.);
   occl+=response/(1.+l2*2.2/(reach*reach));
   dir=rot*dir;
  }
  // AO derivatives on a silhouette are between *different* surfaces.
  // Don't etch a dotted line at the skyline or on fine roofs.
  float jump=max(abs(u.z),abs(v.z))/max(1e-6,pixelSize);
  float accept=1.-smoothstep(2.3,8.2,jump)*resolveStrength;
  return clamp(occl*3.38/count,0.,.41)*accept;
 }
 float lum(vec3 c){return dot(c,vec3(.245,.65,.105));}
 ${silk}
 void main(){
  vec2 u=sampleUV;
  vec3 c=scenePixel(u);
  vec2 x=vec2(stepUV.x,0.),y=vec2(0.,stepUV.y);
  if(resolveStrength>.5)c=resolveSilk(u,c,x,y);
  else{
  vec3 a=scenePixel(u+x),b=scenePixel(u-x);
  vec3 d=scenePixel(u+y),e=scenePixel(u-y);
  vec3 smoothX=(a+b)*.5,smoothY=(d+e)*.5;
  vec2 grad=vec2(abs(lum(a-b)),abs(lum(d-e)));
  float edge=max(grad.x,grad.y);
  vec3 aa=mix(smoothX,smoothY,smoothstep(-.12,.12,grad.x-grad.y));
  float fogEdge=smoothstep(.106,.391,edge);
  vec3 e1=mix(.5*(scenePixel(u+.55*x+.55*y)+scenePixel(u-.55*x-.55*y)),
              .5*(scenePixel(u+.55*x-.55*y)+scenePixel(u-.55*x+.55*y)),
              smoothstep(-.16,.16,lum(a-b)*lum(d-e)));
  c=mix(c,mix(aa,e1,.53),fogEdge*.57);
  if(detail>.5){
   // Thin stems can fall between two equal dark neighbours. A pure
   // gradient responds only to the adjacent pixels, causing white needles.
   float bright=lum(c);
   float valley=max(.0,bright-max(max(lum(a),lum(b)),max(lum(d),lum(e))));
   float ridge=max(.0,min(min(lum(a),lum(b)),min(lum(d),lum(e)))-bright);
   float needle=smoothstep(.067,.41,max(valley,ridge));
   c=mix(c,(smoothX+smoothY)*.5,needle*.38);
  }
  vec3 sharp=clamp(c-(smoothX+smoothY)*.5,-.068,.068);
  c+=sharp*(.136-.098*night)*(1.-smoothstep(.24,.50,edge));
  }
  vec3 glowRGB=texture2D(glow,u).rgb;
  float nearAO=obscurance(u);
  c*=1.-nearAO*vec3(.78,.75,.674)*(1.-.35*night);
  c+=scatteredAir(u,pointVS(u));
  float g=lum(c);
  // A shallow toe preserves separation between cool dark stone and woodwork.
  vec3 toe=vec3(.012,.023,.033)*(1.-night*.55);
  c=mix(vec3(g),c,.924+.037*night);
  c+=toe*(1.-smoothstep(.05,.46,g));
  c*=1.+.071*(1.-night);
  c+=vec3(.041,.026,.012)*smoothstep(.32,.86,g)*(.23+.77*gold);
  c=mix(c,c*c*(3.-2.*c),.228-.15*night);
  c+=glowRGB*(.074+.038*gold+.33*night)*(1.-clamp(c,0.,1.)*.68);
  c=mix(c,vec3(.917)+.084*(1.-exp(-max(c-.917,vec3(0.))*11.9)),step(vec3(.917),c));
  vec2 v=(u-.5)*vec2(1.13,1.);
  c*=1.-smoothstep(.083,.69,dot(v,v))*(.115-.055*above);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  c+=grain*.005;
  gl_FragColor=vec4(max(c,0.),1.);
 }`

export class LakeOptics{
 constructor(R){
  const target=this.target=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true})
  target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
  target.depthTexture.format=T.DepthFormat
  target.depthTexture.magFilter=T.NearestFilter
  target.depthTexture.minFilter=T.NearestFilter
  // Software renderers and phones keep the single-sample path. Desktop GPUs
  // resolve colour and depth together. Screens over 4 MP use the lighter path.
  this.msaa=!R.soft&&!R.mobile&&R.gl.capabilities.maxSamples>=4
  const small=()=>new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  this.small=small();this.blur=small()
  this.camera=new T.OrthographicCamera(-1,1,1,-1,0,2)
  const tri=new T.BufferGeometry()
  tri.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
  tri.setAttribute('uv',new T.Float32BufferAttribute([0,0,2,0,0,2],2))
  this.quad=new T.Mesh(tri);this.quad.frustumCulled=false
  this.scene=new T.Scene();this.scene.add(this.quad)
  const u=value=>({value})
  this.lens=new DetailLens(R)
  this.u={
   ...this.lens.u,
   resolveStrength:u(typeof location!=='undefined'&&new URLSearchParams(location.search).get('resolve')==='old'?0:1),
   frame:u(target.texture),bright:u(this.small.texture),glow:u(this.blur.texture),
   zbuf:u(target.depthTexture),stepUV:u(new T.Vector2()),invLens:u(new T.Vector2()),planes:u(new T.Vector2()),
   night:R.uniforms.night,gold:R.uniforms.gold,above:R.uniforms.overhead,ortho:u(0),detail:u(1)
  }
  const pass=fragmentShader=>new T.ShaderMaterial({uniforms:this.u,vertexShader,fragmentShader,depthTest:false,depthWrite:false})
  this.prefilter=pass(brightShader);this.diffuse=pass(blurShader);this.grade=pass(gradeShader)
 }
 render(R,camera){
  const {gl}=R,{target,small,blur,u}=this
  const w=gl.domElement.width,h=gl.domElement.height
  target.samples=this.msaa&&w*h<4400000?4:0
  target.setSize(w,h)
  const W=Math.max(1,Math.round(w*.25)),H=Math.max(1,Math.round(h*.25))
  small.setSize(W,H);blur.setSize(W,H)
  u.stepUV.value.set(1/w,1/h)
  u.invLens.value.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5])
  u.planes.value.set(camera.near,camera.far)
  u.ortho.value=camera.isOrthographicCamera?1:0
  u.detail.value=R.quality==='high'||!R.low?1:0
  const cut=R.uniforms.xhCut.value,old=cut.w
  if(old>0)cut.w=0
  R.uniforms.xhCoverage.value=target.samples>=4?1:0
  try{gl.setRenderTarget(target);gl.render(R.scene,camera)}
  finally{cut.w=old;R.uniforms.xhCoverage.value=0}
  this.lens.render(R,camera,w,h)
  const draw=(shader,rt)=>{
   this.quad.material=shader
   gl.setRenderTarget(rt);gl.render(this.scene,this.camera)
  }
  draw(this.prefilter,small)
  draw(this.diffuse,blur)
  draw(this.grade,null)
 }
}

