// A local, deterministic grain atlas for replaceable oil-waxed timber.
// Seven differently cut boards and one radial end-grain strip share a
// single RGBA8 sampler. No downloaded textures and no new renderer hooks.
import {ShaderMaterial,DataTexture,RGBAFormat,LinearFilter,LinearMipmapLinearFilter,ClampToEdgeWrapping} from 'three'
import {clamp,rng,cos,sin,TAU,hypot} from '../../src/math.js'

const W=512,H=48,N=8
function band(x,w){return Math.max(0,1-Math.abs(x)/w)}
export function cedar(seed=32481){
 const rand=rng(seed),data=new Uint8Array(W*H*N*4),height=new Float32Array(W*H)
 const byte=v=>Math.round(255*clamp(v))
 const seeds=[]
 for(let i=0;i<W;i++)seeds.push(rand(0,1))
 for(let strip=0;strip<N;strip++){
  const knots=[]
  for(let i=0;i<(strip%3===2?1:2);i++)
   knots.push([rand(.17,.8),rand(-.13,1.13),rand(.17,.37),rand(.019,.051)])
  const phase=rand(-4,4),count=rand(5.23,10.86),pitch=rand(.025,.12)
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const u=(i+.5)/W,v=(j+.5)/H
   const off=strip*W*H+i+j*W
   const noise=rand(-1,1)
   let flow=v+pitch*sin(phase+u*4.26)+.014*cos(v*7.29+u*8+phase)
   let inclusion=0
   if(strip<7)for(let [a,b,h,w] of knots){
    const x=(u-a)/w,y=(v-b)/h
    const d=hypot(x,y)
    flow+=.612*h*y/((.854+x*x+2*y*y)**1.41)
    if(d<1){
     inclusion+=.54*band(d,.255)+.194*band(d-.42,.18)+.048*band(d-.78,.114)
     inclusion+=.071*cos(d*29+phase)*(1.-d)
    }
   }
   if(strip===7)flow=hypot(u-.473,(v-.536)*.587)*1.92
   const t=(flow*count+.189*sin(phase+flow*9.43)+.075*cos(flow*18.72+u*6.912))*TAU
   const open=band(sin(t*.5),.356)
   const fine=.48*cos(t*2.01)+.201*sin(t*3.54)+.114*cos(t*9.)
   const pith=seeds[(Math.floor(flow*164.1+strip*19.5)+512)%512]-.5
   const lip=band(v,.094)+band(v-1,.094)
   const dent=band(u,.022)+band(u-1,.022)
   const pore=rand()<.027?rand(.054,.191):0
   let wash=.557+.106*sin(t)+.047*fine-.162*open+.134*pith+.039*noise-.86*inclusion-.035*lip-.105*dent-pore
   wash+=.026*sin(v*15+phase)+.019*cos(u*18.33+phase)+.031*sin(phase+flow*4.83)
   height[i+j*W]=wash+.021*noise+.022*pith
   data[off*4]=byte(wash)
   data[off*4+3]=byte(.316+.287*lip+.16*open+.144*inclusion+.063*noise-.11*fine+.131*dent)
  }
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){
   const offset=i+j*W,key=4*(offset+strip*W*H)
   const dx=height[offset+(i<W-1?1:0)]-height[offset-(i>0?1:0)]
   const dy=height[offset+(j<H-1?W:0)]-height[offset-(j>0?W:0)]
   data[key+1]=byte(.5+.72*dx)
   data[key+2]=byte(.5+.99*dy)
  }
 }
 return {width:W,height:H*N,data}
}
export function cedarUV(strip,u,v){
 const slot=((strip%N)+N)%N
 return [(.72+u*(W-1.44))/W,(slot*H+1.35+v*(H-2.7))/(N*H)]
}
const relief=`
 vec4 ceTex=texture2D(ceSwatch,vUv);
 float ceFace=1.-smoothstep(26.,92.,distanceToEye);
 vec2 ceU=dFdx(vUv),ceV=dFdy(vUv);
 vec3 ceS=dFdx(vWorld),ceT=dFdy(vWorld);
 vec3 ceLeft=ceS*ceV.y-ceT*ceU.y;
 vec3 ceUp=ceT*ceU.x-ceS*ceV.x;
 float ceK=sign(ceU.x*ceV.y-ceU.y*ceV.x);
 vec3 ceNormal=normalize(ceLeft+1e-12)*(ceTex.g-.5)+normalize(ceUp+1e-12)*(ceTex.b-.5);
 n=normalize(n-ceNormal*.306*ceFace*ceK);
 vec3 ceWash=mix(vec3(.683,.622,.546),vec3(1.336,1.312,1.211),ceTex.r);
 float ceSilver=.265*ceTex.a;
 albedo*=mix(vec3(.976),ceWash,.547+.453*ceFace);
 albedo=mix(albedo,vec3(dot(albedo,vec3(.24,.65,.11)))*vec3(.912,.926,.878),ceSilver);
`
const shine=`
 {
  float facing=clamp(dot(n,view),0.,1.);
  vec3 ceR=reflect(-view,n);
  float sheen=pow(clamp(dot(ceR,lightDir),.001,1.),mix(72.,21.,ceTex.a));
  float rime=pow(1.-facing,4.);
  float wax=(1.-.82*night)*ceFace*(1.-.613*ceTex.a);
  col+=wax*(haze*(.014+.06*rime)+.083*sunColor*sh*sheen);
 }
`
export function cypressMaterial(parent,options={}){
 const source=parent?.fragmentShader||''
 const tag='float diff=clamp(dot(n,lightDir),0.,1.);'
 if(!parent?.isShaderMaterial||options.plates===false||options.finish===false||
    !source.includes('varying vec2 vUv;')||source.split(tag).length!==2||
    !source.includes('float distanceToEye='))return {material:parent,dispose(){}}
 const {width,height,data}=cedar()
 const image=new DataTexture(data,width,height,RGBAFormat)
 image.name='湖上造物 / 木作蜡纹'
 image.magFilter=LinearFilter;image.minFilter=LinearMipmapLinearFilter
 image.generateMipmaps=true;image.anisotropy=4
 image.wrapS=image.wrapT=ClampToEdgeWrapping
 image.needsUpdate=true
 let fragmentShader=source.replace('varying vec2 vUv;','varying vec2 vUv;\nuniform sampler2D ceSwatch;').replace(tag,relief+tag)
 const at='col+=lampColor*emission;'
 if(options.lustre!==false&&source.split(at).length===2)fragmentShader=fragmentShader.replace(at,shine+at)
 const mat=new ShaderMaterial({vertexShader:parent.vertexShader,fragmentShader,
    defines:{...parent.defines},side:parent.side,uniforms:{...parent.uniforms,ceSwatch:{value:image}}})
 mat.name='湖上造物 / 上蜡木板'
 return {material:mat,dispose(){mat.dispose();image.dispose()}}
}
