import {grainPrint,graniteV15} from './material-grain-v15.js'
// Huangshan | Breaks in the granite, high-grown pine and dwarf scrub.
// Purely a surface/asset layer. Does not alter the ground function, graph, or player.
// Uniform local units in metres; all profiles are art-directed, not survey data.
import {rng} from './models-kit.js'
const {sin,cos,PI,pow,max,min,abs,sign,floor,sqrt}=Math,τ=PI*2
const clamp=(x,a=0,b=1)=>max(a,min(b,x)),lerp=(a,b,t)=>a+(b-a)*t
const cache=new WeakMap()
function leafPlate(T){
 if(typeof document==='undefined')return null
 const r=rng(8405702),can=document.createElement('canvas'),K=384
 can.width=K*3;can.height=K*2
 const ctx=can.getContext('2d')
 const rgb=(a,b,c)=>'rgb('+[a,b,c].map(v=>Math.round(clamp(v,0,255))).join(',')+')'
 // Four forms of upland pine spray. Two cells of broadleaf undergrowth.
 // Broad asymmetric boughs split into decurrent branchlets, paired needles
 // emerge from individual fascicles; leave holes between groups for real sky.
 const segment=(x,y,u,v,w,p)=>{
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineWidth=w;ctx.strokeStyle=p;ctx.stroke()
 }
 function twig(x,y,u,v,w,m=0){
   let a=lerp(x,u,.55)+m,b=lerp(y,v,.49)+m*.36
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(a,b,u,v)
   ctx.lineWidth=w;ctx.strokeStyle='#473b32';ctx.stroke()
   if(w>=2.1)segment(x+.41,y-.65,a+.4,b-.8,w*.29,'#a18157')
 }
 for(let form=0;form<6;form++){
   ctx.save();ctx.translate(form%3*K,floor(form/3)*K)
   ctx.beginPath();ctx.rect(3,3,K-6,K-6);ctx.clip()
   ctx.lineJoin='round';ctx.lineCap='round'
   const pine=form<4,n=pine?[14,13,11,12][form]:11
   const shade=pine?[.0,-.037,.037,-.112][form]:form===4?.015:-.048
   const warm=pine?[-.09,.13,.07,-.21][form]:form===4?.31:-.25
   let bunches=[]
   for(let j=0;j<n;j++){
     const t=2*(j+.44+.28*r())/n-1,x=192+t*(139+15*r())
     let y=pine?66+abs(t)**1.68*[74,29,66,64][form]+r()*37:55+abs(t)*85+r()*46
     y+=form===1?20:form===2?37*t:form===3?51:0
     const midX=192+t*72+16*(r()-.5),midY=214+26*r()+16*abs(t)
     twig(192,302,midX,midY,4.9,9*t);twig(midX,midY,x,y,2.74,6*t)
     for(let k=0;k<5;k++){
       let a=k===4?1:k*.162+.17+(.1*r())
       let u=lerp(midX,x,a),v=lerp(midY,y,a)
       let dx=k===4?(r()-.5)*19:(k%2?1:-1)*(12+16*r())+t*8
       let ex=u+dx,ey=v-(k===4?6.1:12+20*r())
       twig(u,v,ex,ey,1.72,dx*.198)
       bunches.push({x:ex,y:ey,dir:Math.atan2(ey-v,dx),lum:clamp(.17+.72*a+shade+(r()-.42)*.24,.05,1.12),side:t})
     }
   }
   // Branches cast cool shadows below, with a restrained yellow-green upper rim.
   bunches.sort((a,b)=>b.y-a.y)
   for(let b of bunches){
     const {x,y,dir,lum,side}=b
     if(!pine){
       for(let j=0;j<10;j++){
         const a=dir+(r()-.5)*4.8,l=11.2+13*r(),d=3.83+3.21*r()
         const s=sin(a),c=cos(a),ex=x+l*c,ey=y+l*s,t=lum+(r()-.52)*.35
         ctx.beginPath();ctx.moveTo(x,y)
         ctx.quadraticCurveTo(x+c*l*.41-s*d,y+s*l*.41+c*d,ex,ey)
         ctx.quadraticCurveTo(x+c*l*.55+s*d*.95,y+s*l*.55-c*d*.95,x,y)
         ctx.fillStyle=rgb(37+103*t+34*warm,69+87*t+5*warm,45+39*t-47*warm);ctx.fill()
         segment(x,y,x+c*l*.88,y+s*l*.88,.78,rgb(54+93*t+28*warm,80+77*t,39+45*t))
       }
       continue
     }
     let g=clamp((.43+lum*.7)*(.74+r()*.33),.41,1.15),size=18+10*r()
     for(let i=0;i<4;i++){
       let q=dir+(.584*i-.754)+side*.24,m=8+r()*16
       let u=x+cos(q)*m,v=y+sin(q)*m*.68
       segment(x,y,u,v,1.43,'#5f4f39')
       for(let j=0;j<14;j++){
          let t=j/14,f=lerp(x,u,t),h=lerp(y,v,t)
          const a=q+((j%2===0?1:-1)*(.38+r()*1.27))+.124*r()
          const len=(.56+.61*r())*size*(.76+t*.314)
          const yy=.61+.26*r(),mood=g+(.06-.21*sin(a))+(r()-.54)*.37-.114
          const rim=(mood-.62)*max(0.,-sin(a))
          const c=rgb(21+102*mood+19*warm+64*rim,47+106*mood+8*warm+43*rim,37+46*mood-17*warm-7*rim)
          const u1=f+cos(a)*len,v1=h+sin(a)*len*yy
          segment(f,h,u1,v1,.91+r()*1.17,c)
          if(r()<.74){
             const a2=a+.123+.146*r()
             segment(f,h,f+cos(a2)*len*.94,h+sin(a2)*len*yy,1.23,c)
          }
       }
       if(i===2&&r()<.14)segment(u,v,u+cos(q)*4,v+sin(q)*6,1.7,'#b39154')
     }
   }
   ctx.restore()
 }
 const tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=4;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 return tex
}
// A toroidal, domain-warped plate field. Height, weathering and fissure
// channels share a Voronoi boundary but vary by cell and direction. One tiny
// mipmapped procedural texture across every branch; no new asset request.
function barkPlate(T,grain,n){
 const data=new Uint8Array(4*n*n),rng1=rng(224067),u=13,v=6
 const pts=Array.from({length:u*v},()=>[.091+.82*rng1(),.091+.82*rng1(),rng1(),rng1()])
 const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const h=i+n*j,a=4*h,b=grain[a]/255-.5,c=grain[a+1]/255-.5
    const k=4*((i*3+39)%n+n*((j*2+32)%n))
    const d=grain[k]/255-.5,e=grain[k+1]/255-.5
    const X=u*i/n+1.29*b+.43*d+.071*c
    const Y=v*j/n+.94*d-.32*b+.047*e
    const ix=floor(X),iy=floor(Y)
    let one=1e4,two=1e4,g=0,t=0
    for(let z=iy-1;z<=iy+1;z++)for(let x=ix-1;x<=ix+1;x++){
       const p=pts[(x+u)%u+u*((z+v)%v)],dx=X-x-p[0],dy=Y-z-p[1]
       const d2=dx*dx+dy*dy+.34*dx*dy
       if(d2<one){two=one;one=d2;g=p[2];t=p[3]}
       else if(d2<two)two=d2
    }
    const rim=sqrt(two)-sqrt(one),split=smooth(1-rim*9.7)
    let lip=smooth(1-abs(rim-.126)*8.63)
    const hgt=.48+.23*g-.41*split+.09*lip+.22*b+.12*c-.17*one
    data[a]=round255(hgt)
    data[a+1]=round255(.15+.73*g+t*.11+.11*c-.23*b)
    data[a+2]=round255(split*(.51+.49*t))
    data[a+3]=round255(smooth((.16-abs(rim-.21))*5)*(.53+.47*g))
 }
 const tex=new T.DataTexture(data,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=3;tex.needsUpdate=true
 return tex
 function round255(t){return clamp(t)*255+.001}
}
function finishes(T,scene){
 if(cache.has(scene))return cache.get(scene)
 let rock=null,grain=null
 scene.traverse(o=>{let u=o.material?.uniforms;if(!rock&&u?.uRock?.value){rock=u.uRock.value;grain=u.uFloor?.value}})
 // Small encoded 3-channel mineral/noise tile. No photographs, no fetches.
 const n=256,R=rng(72973),p=new Uint8Array(n*n*4)
 const fields=[4,8,16,32,64,128].map(k=>{
   const h=Float32Array.from({length:k*k},R)
   return (x,z)=>{
     let a=x*k/n,b=z*k/n,i=a|0,j=b|0,f=a-i,g=b-j;f=f*f*(3-2*f);g=g*g*(3-2*g)
     const at=(e,t)=>h[((i+e)%k)+((j+t)%k)*k]
     return lerp(lerp(at(0,0),at(1,0),f),lerp(at(0,1),at(1,1),f),g)
   }
 })
 for(let i=0;i<n*n;i++){
  let j=i*4,x=i%n,z=i/n|0,[a,b,c,d,e,f]=fields.map(k=>k(x,z))
  p[j]=255*(a*.35+b*.24+c*.18+d*.12+e*.07+f*.04)
  p[j+1]=255*(d*.19+e*.30+f*.21+R()*.3)
  p[j+2]=R()*255;p[j+3]=255*(.5+.5*sin(τ*(x*7/n+a*.69+b*.31+c*.16+d*.06)))
 }
 const barkTex=barkPlate(T,p,n)
 const tex=new T.DataTexture(p,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=2;tex.needsUpdate=true
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,metalness:0,side:T.DoubleSide})
 m.name='麻灰花岗岩 · 自然节理 / 松皮 · 木瘤'
 m.customProgramCacheKey=()=> 'hs-lm-rockpine-v15-grain2'
 m.onBeforeCompile=s=>{
   s.uniforms.lmPrint={value:grainPrint(T)};s.uniforms.lmBark={value:barkTex};s.uniforms.lmVein={value:tex};s.uniforms.lmFace={value:rock||tex};s.uniforms.lmGrain={value:grain||tex}
   s.vertexShader='attribute vec3 lmData; varying vec3 lmUv; varying vec3 lmP; varying vec3 lmN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlmP=position;lmN=normal;lmUv=lmData;')
   s.fragmentShader=`
varying vec3 lmP;
varying vec3 lmN;
varying vec3 lmUv;
uniform sampler2D lmPrint;
uniform sampler2D lmVein;
uniform sampler2D lmBark;
uniform sampler2D lmFace;
uniform sampler2D lmGrain;
float lmFissure(float phase,float width) {
 float g=max(.0003,fwidth(phase)),r=abs(fract(phase+.5)-.5);
 return (1.-smoothstep(width-g*.43,width+g*.53,r))*(1.-smoothstep(.14,.35,g));
}
`+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec3 p=lmP;vec3 lmOrient=normalize(lmN);
 float lmRange=length(vViewPosition);
 float lmHeight=0.;
 if(lmUv.z<.5){
  // Triplanar deposition. The open joints lean with the local strata and
  // switch off before sub-pixel sampling would produce striping.
  vec3 w=pow(abs(lmOrient),vec3(4.));w/=max(.001,w.x+w.y+w.z);
  vec3 f=p*.094;
  vec4 face=texture2D(lmFace,f.yz*vec2(.31,.93)).rgba*w.x+
        texture2D(lmFace,f.zx*.69).rgba*w.y+
        texture2D(lmFace,f.xy*vec2(.93,.31)).rgba*w.z;
  vec2 uv1=p.xz+vec2(.162,-.094)*p.y;
  vec2 a=vec2(p.x+p.z*.417+p.y*.067,p.y*.73+p.z*.17);
  vec2 b=vec2(p.z-p.x*.618-p.y*.067,p.y*.85+p.x*.11);
  vec4 detail=texture2D(lmVein,a*.146),side=texture2D(lmVein,b*.293);
  vec4 chip=texture2D(lmVein,uv1*.426);
  float fold=(face.r-.5)*1.16+(detail.r-.5)*.56+(side.r-.5)*.27;
  vec2 shelf=vec2(a.x*.158-a.y*.018,a.y*.053);
  vec2 rift=vec2((b.x+a.x*.54)*.166,b.y*.041);
  vec4 rust=texture2D(lmFace,shelf+vec2(.041*fold,.03*detail.r));
  vec4 flecks=texture2D(lmVein,a*1.23);
  float crown=texture2D(lmVein,rift+vec2(.052*fold,.014*detail.r)).r-.5;
  float curl=(texture2D(lmVein,shelf*.82-vec2(.036*detail.r,.024*side.g)).r-.5)*.66;
  float patina=(rust.r-.5)*1.41+(rust.b-.5)*.58+crown*.63+curl;
  float veins=max(0.,.14-sqrt(abs(curl*.28+crown*.235+.054*fold)))*4.;
  float broken=smoothstep(.06,.19,abs(patina)+.033*flecks.b);
  float feldspar=smoothstep(.58,.76,flecks.r*.72+flecks.g*.28+patina*.19);
  float quartz=smoothstep(.56,.78,side.g*.39+chip.r*.61+.17*patina);
  vec2 fleck=texture2D(lmGrain,(a+b*.33)*1.24).rb;
  float flake=(chip.g-.5)*.73+(fleck.r-.5)*.48+(detail.g-.5)*.28+(side.b-.5)*.22;
  float seep=texture2D(lmVein,(b*vec2(.628,.047)+vec2(.15*fold,.016*chip.r))).r-.5;
  float humid=smoothstep(.016,.23,fold*.41+(chip.r-.5)*.63+seep*.38+max(0.,lmOrient.y)*.054+curl);
  float ca=a.x*.371+b.x*.14+fold*.6+chip.r*.043;
  float cb=p.y*.31+p.x*.077+p.z*.028+detail.r*.115+fold*.15;
  float split=lmFissure(ca,.008)*smoothstep(.36,.57,side.r)+lmFissure(cb,.007)*smoothstep(.44,.65,detail.r);
  float rim=lmFissure(ca-.018,.006)*smoothstep(.39,.58,side.r)+lmFissure(cb-.011,.003)*smoothstep(.44,.62,detail.r);
  float rain=(texture2D(lmVein,vec2(a.x*1.35-fold*.38,b.y*.043)).a-.5)*.13;
  float lod=1.-smoothstep(75.,220.,lmRange);
  float flank=.54+.48*smoothstep(-.6,.48,dot(lmOrient,normalize(vec3(.54,.72,.43))));
  float notch=lmFissure(a.x*.181-b.y*.036+curl*.21+fold*.21,.014);
  float heave=lmFissure(a.x*.181-b.y*.036+curl*.21+fold*.21-.026,.008);
  float faults=(.26*heave-.56*notch)*smoothstep(-.14,.16,patina+fold*.63);
  // The lettered face is an optical style of hand-worn stone, not a new
  // square decal covering the geology. Nearby edges keep the full joints.
  float wornFace=clamp(lmUv.x,0.,1.)*(.46+.54*lod);
  float frc=(.95+fold*1.49+flake+seep*.83+rain+patina*.58+(.39*rim-.76*split+faults)*lod*(1.-wornFace*.58))*flank;
  vec3 tone=diffuseColor.rgb*max(.135,frc);
  tone=mix(tone,tone*vec3(1.119,1.082,1.022)+vec3(.013,.011,.008),wornFace*.78);
  tone*=mix(vec3(.49,.62,.79),vec3(1.067,1.025,1.),smoothstep(.0,1.12,frc));
  tone*=1.-veins*(.375+.223*broken)*(1.-wornFace*.53);
  tone*=1.+.32*quartz;
  tone=mix(tone,tone*vec3(.97,.83,.66),.24*broken);
  tone+=vec3(.18,.18,.16)*feldspar*lod;
  tone=mix(tone,tone*vec3(.53,.65,.44),humid*.91);
  tone+=vec3(.070,.065,.057)*smoothstep(.72,.86,chip.g)*lod;
  lmHeight=(fold*.127+seep*.018+flake*.026+rain*.014+patina*.049-.018*veins+(.14*rim-.22*split)*.12)*lod*(1.-wornFace*.43);
 `+graniteV15+`
  diffuseColor.rgb=tone;
 }else{
   vec2 t=lmUv.xy;
   vec4 q=texture2D(lmVein,t*vec2(.77,.21));
   vec4 s=texture2D(lmVein,t*vec2(2.94,1.63));
   float seam=smoothstep(.54,.76,lmUv.z);
   vec2 wm=vec2(p.x+p.z*.376,p.y+p.z*.572+p.x*.176);
   vec4 world=texture2D(lmVein,wm*vec2(.321,.249));
   vec4 worldPlate=texture2D(lmBark,wm*vec2(.847,.724));
   vec2 stepUv=t*vec2(.968,1.32)+vec2(q.r-.5,s.r-.5)*vec2(.097,.061);
   vec4 plates=mix(worldPlate,texture2D(lmBark,stepUv),seam);
   vec4 chips=mix(worldPlate,texture2D(lmBark,stepUv*vec2(2.49,1.78)+vec2(.219,.071)),seam);
   float micro=1.-smoothstep(8.,24.,lmRange);
   float aged=1.-smoothstep(18.,62.,lmRange);
   float scratch=lmFissure(t.x*18.+q.r*2.7+q.g*.54,.053);
   float split=plates.b+.63*chips.b*micro+.43*scratch*seam*micro;
   float fine=mix(world.g-.5,s.g-.5,seam);
   float edge=.086*plates.a+.108*chips.a*micro;
   float timber=.909+(plates.g-.5)*.71+(chips.g-.5)*.286+.42*(world.r-.5)+fine*.684;
   float lichen=smoothstep(.56,.72,world.r*.76+world.g*.28-.144*plates.b+.078*lmOrient.y);
   vec3 tint=mix(vec3(.619,.695,.746),vec3(1.048,.925,.768),smoothstep(.09,.98,plates.g));
   diffuseColor.rgb*=tint*max(.191,timber-.652*split*aged+edge*aged);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.134,.143,.079)*(.89+.39*world.g),lichen*.63);
   diffuseColor.rgb+=vec3(.031,.026,.019)*max(0.,plates.r-.5)*micro;
   lmHeight=((plates.r-.5)*.022+(chips.r-.5)*.012*micro+fine*.0035-.014*split)*aged;
 }
 `).replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 // Surface gradient in view-space. Deliberately weak on distant ridges.
 vec3 lmX=dFdx(-vViewPosition),lmY=dFdy(-vViewPosition);
 vec3 lmA=cross(lmY,normal),lmB=cross(normal,lmX);
 float lmDet=dot(lmX,lmA);
 vec3 lmGrad=sign(lmDet)*(dFdx(lmHeight)*lmA+dFdy(lmHeight)*lmB);
 if(lmUv.z<.5){vec3 edgeNormal=normalize(cross(lmX,lmY));normal=normalize(mix(normal,edgeNormal,.21));}
 // Clamp surface slopes at glancing angles. An aggressive derivative
 // here produces conspicuous two-pixel rows under a grazing sunrise.
 float lmGrazing=smoothstep(.18,.76,abs(dot(normal,normalize(vViewPosition))));
 float lmGain=(.067+.87*lmGrazing)*(1.-.49*pow(abs(lmOrient.y),3.));
 normal=normalize(max(1.e-7,abs(lmDet))*normal-lmGrad*lmGain*min(1.,.43*abs(lmDet)/max(1.e-8,length(lmGrad))));
 `)
 }
 const map=leafPlate(T)
 const leaves=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,alphaTest:.291,depthWrite:true})
 leaves.name='黄山松 · 针束与灌丛'
 leaves.customProgramCacheKey=()=> 'hs-lm-boughs-15'
 leaves.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   // View-dependent transmission, neutral shadow fill. The compact upper
   // surfaces transmit the direction of the active scene sun, not a fake rim.
   float tip=smoothstep(.28,.87,fract(vMapUv.y*2.));
   float needleBody=smoothstep(.33,.73,diffuseColor.a);
   float oblique=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
   // Thin needle tips on the same matte cards read against the far canopy.
   // No clip expansion or billboard geometry; preserve holes between boughs.
   outgoingLight*=mix(vec3(.758,.812,.897),vec3(1.083,1.054,.960),tip);
   outgoingLight+=diffuseColor.rgb*vec3(.098,.116,.152)*(.79+.28*needleBody);
   outgoingLight+=vec3(.034,.038,.029)*oblique*tip*(.18+.82*needleBody);
   #if NUM_DIR_LIGHTS > 0
     vec3 sunRay=directionalLights[0].direction;
     float sunBehind=pow(max(0.,-dot(normalize(vViewPosition),sunRay)),2.6);
     float diffuseTilt=abs(dot(sunRay,normal));
     outgoingLight+=diffuseColor.rgb*vec3(.59,.494,.179)*sunBehind*(.24+.93*tip)*(.42+diffuseTilt*.58);
   #endif
   #include <opaque_fragment>`)
 }
 let out={stone:m,leaves};cache.set(scene,out);return out
}
// Shared indexed batches keep complete outcrops and their snow-bent foils to
// at most two draws per site. Tiny foliage has a shorter visibility distance.
export function naturalKit({T,scene,height},parent,register) {
 const mat=finishes(T,scene)
 const batch=()=>({p:[],idx:[],c:[],uv:[]})
 let G=batch(),L=batch(),x0=0,y0=0,z0=0,C=1,S=0,random=rng(19040)
 const tint=new T.Color(),V=(x,y,z)=>new T.Vector3(x,y,z)
 function local(x,y,z,ang=0){x0=x;y0=y;z0=z;C=cos(ang);S=sin(ang)}
 function world(x,y,z){return [x0+x*C-z*S,y0+y,z0+x*S+z*C]}
 function seed(n){random=rng(n)}
 function vertex(p,u,v,k,tone,ao=1,leaf=false){
   let b=leaf?L:G,[x,y,z]=world(p.x,p.y,p.z),i=b.p.length/3
   b.p.push(x,y,z);b.uv.push(u,v);if(!leaf)b.uv.push(k)
   b.c.push(tone.r*ao,tone.g*ao,tone.b*ao);return i
 }

 // A local, software-built horizon field shades hollows between the actual
 // neighbouring outcrops. No baked directional light or texture download;
 // computed once per local batch, then released. Needles spend none of this.
 function rockCavities(g){
   const {position:P,color:C,lmData:U,normal:N}=g.attributes,idx=g.index.array
   let u=1e7,v=1e7,w=-1e7,d=-1e7,count=0
   for(let i=0;i<P.count;i++)if(U.getZ(i)<.5){
     const x=P.getX(i),z=P.getZ(i)
     u=min(u,x);v=min(v,z);w=max(w,x);d=max(d,z);count++
   }
   if(count<100)return
   const cell=clamp(max(w-u,d-v)/139,.086,1.56)
   const nx=5+Math.ceil((w-u)/cell),nz=5+Math.ceil((d-v)/cell),pile=new Float32Array(nx*nz)
   u-=2*cell;v-=2*cell;pile.fill(-1e5)
   let xr=new Float32Array(P.count),zr=new Float32Array(P.count)
   for(let i=0;i<P.count;i++)if(U.getZ(i)<.5){
     xr[i]=(P.getX(i)-u)/cell;zr[i]=(P.getZ(i)-v)/cell
     let k=Math.round(xr[i])+Math.round(zr[i])*nx;pile[k]=max(pile[k],P.getY(i))
   }
   for(let j=0;j<idx.length;j+=3){
     let a=idx[j],b=idx[j+1],c=idx[j+2];if(U.getZ(a)>.5)continue
     const X=xr[a],Z=zr[a],Y=P.getY(a)
     let dx=xr[b]-X,dz=zr[b]-Z,dy=P.getY(b)-Y,ex=xr[c]-X,ez=zr[c]-Z,ey=P.getY(c)-Y
     const det=dx*ez-dz*ex
     if(abs(det)<1e-4)continue
     const x0=Math.ceil(min(X,xr[b],xr[c])),x1=floor(max(X,xr[b],xr[c])),z0=Math.ceil(min(Z,zr[b],zr[c])),z1=floor(max(Z,zr[b],zr[c]))
     for(let z=z0;z<=z1;z++)for(let x=x0;x<=x1;x++){
       let p=((x-X)*ez-(z-Z)*ex)/det,q=((z-Z)*dx-(x-X)*dz)/det
       if(p<0||q<0||p+q>1)continue
       let k=x+z*nx;pile[k]=max(pile[k],Y+p*dy+q*ey)
     }
   }
   const dirs=Array.from({length:8},(_,i)=>[cos(i*PI/4),sin(i*PI/4)])
   for(let i=0;i<P.count;i++)if(U.getZ(i)<.5){
     const X=xr[i],Z=zr[i],Y=P.getY(i),ax=N.getX(i),az=N.getZ(i),ay=N.getY(i)
     let cover=0,weights=.00001
     for(let j=0;j<8;j++){
       const dx=dirs[j][0],dz=dirs[j][1],dot=dx*ax+dz*az
       let weight=max(0,dot+.14+ay*.66)
       if(weight<.02)continue
       let horizon=0
       for(let s=1.57;s<=20;s*=2.37){
         const x=Math.round(X+s*dx),z=Math.round(Z+s*dz)
         if(x<0||x>=nx||z<0||z>=nz)break
         const rise=pile[x+z*nx]-Y-cell*(.18+.12*s)
         if(rise>0)horizon=max(horizon,rise/(rise+cell*(s*1.12+.28)))
       }
       cover+=horizon*weight;weights+=weight
     }
     let ao=min(.76,1.13*cover/weights)
     C.setXYZ(i,C.getX(i)*(1-ao),C.getY(i)*(1-ao*.95),C.getZ(i)*(1-ao*.83))
   }
 }
 function send(name,limit,leaf=false){
   let b=leaf?L:G;if(!b.idx.length)return null
   const geom=new T.BufferGeometry()
   geom.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
   geom.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
   geom.setAttribute(leaf?'uv':'lmData',new T.Float32BufferAttribute(b.uv,leaf?2:3))
   geom.setIndex(b.idx);geom.computeVertexNormals();geom.computeBoundingSphere();if(!leaf)rockCavities(geom)
   const obj=new T.Mesh(geom,leaf?mat.leaves:mat.stone);obj.name=name+(leaf?' · 松针与林下':' · 山石与树干')
   obj.userData.landmark=name
   if(/^(鳌鱼洞|鳌鱼峰|一线天|百步云梯|步仙桥|西海大峡谷|石笋矼|始信峰)/.test(name))obj.userData.occluderId='landmark:'+name
   obj.castShadow=true;obj.receiveShadow=true
   parent.add(obj);register(obj,limit)
   if(leaf)L=batch();else G=batch()
   return obj
 }
 function flush(name,limit=1300,leafLimit=520){
   return [send(name,limit),send(name,leafLimit,true)]
 }
 // Profiles: [height, half-width, half-depth, x shift, z shift, tilt-x, tilt-z].
 // A restrained superellipse gives the massive granite blocks their broad,
 // rounded cleavage planes. Joints persist vertically, not a new silhouette per ring.

 // Project a freshly typeset inscription onto the outward triangles of this
 // exact rock. No rectangular postcard, original handwriting scan or billboard.
 function inscription(start,opt){
   if(!opt||typeof document==='undefined')return
   const {text,x,y,w,h,bend=.45,ink='#344538',rear=false,vertical=false}=opt
   let c=document.createElement('canvas')
   c.width=vertical?Math.round(1024*w/h):1024;c.height=vertical?1024:Math.round(1024*h/w)
   let ctx=c.getContext('2d'),W=c.width,H=c.height
   let lines=Array.from(text),n=lines.length,step=(vertical?H:W)/(n+.2)
   ctx.textAlign='center';ctx.textBaseline='middle'
   ctx.font='bold '+Math.floor(min(step*.92,(vertical?W:H)*.87))+'px STKaiti,KaiTi,"Noto Serif CJK SC",serif'
   for(let i=0;i<n;i++){
    let f=(i+.5)/n
    ctx.save();if(vertical)ctx.translate(W*(.5+(f-.5)*bend+.011*cos(i*2.3)),(.53+i)*step);else ctx.translate((.58+i)*step,H*(.52+(f-.5)*bend+.025*sin(i*2.21)))
    ctx.rotate(.05*sin(i*2.03));ctx.transform(1,-.055,-.07,1,0,0)
    const stamp=(sx,sy,colour)=>{ctx.fillStyle=colour;ctx.fillText(lines[i],sx,sy,step*.946)}
    // A shallow lip catches the light; pigment stays matte. A clean map
    // outside the glyph cannot leave a black fringe on a sloped triangle.
    stamp(.75,1.9,'#c8bc9c');stamp(-.55,-1.6,'#514b3f');stamp(0,.26,ink)
    ctx.restore()
   }
   const tex=new T.CanvasTexture(c)
   tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
   const pos=[],uv=[],col=[],a=G.p,I=G.idx
   // Coplanar decal fragments fought the parent rock at a glancing camera.
   // Shift the full sheet (both neighbouring triangles use the same vector)
   // along the chosen projection axis; never lift one face independently.
   // This is under 0.02 m and never changes the rock or the real surface.
   const lift=rear?-.014:.014, dx=-S*lift,dz=C*lift
   for(let i=start;i<I.length;i+=3){
    const row=[]
    for(let k=0;k<3;k++){
     let id=I[i+k]*3,X=a[id]-x0,Y=a[id+1]-y0,Z=a[id+2]-z0
     let u=.5+((X*C+Z*S)-x)/w,v=.5+(Y-y)/h
     row.push([u,v,id])
    }
    let [[x0f,y0f],[x1f,y1f],[x2f,y2f]]=row
    const det=(x1f-x0f)*(y2f-y0f)-(x2f-x0f)*(y1f-y0f)
    if((det<0)!==rear||max(x0f,x1f,x2f)<0||max(y0f,y1f,y2f)<0||min(x0f,x1f,x2f)>1||min(y0f,y1f,y2f)>1)continue
    for(let [x,y,id] of row){
      pos.push(a[id]+dx,a[id+1],a[id+2]+dz);uv.push(x,y)
      const k=.84+.15*(sin(a[id]*.998+a[id+1]*.761)*.5+.5);col.push(k,k,k)
    }
   }
   if(!pos.length){tex.dispose();return}
   const g=new T.BufferGeometry()
   for(let [key,arr,size] of [['position',pos,3],['uv',uv,2],['color',col,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,size))
   g.computeVertexNormals();g.computeBoundingSphere()
   const mat=new T.MeshStandardMaterial({vertexColors:true,map:tex,alphaTest:.17,transparent:true,depthWrite:false,side:T.FrontSide,polygonOffset:true,polygonOffsetFactor:-.64,polygonOffsetUnits:-1})
   const obj=new T.Mesh(g,mat);obj.name='摩崖字样 · '+text;obj.userData.cosmetic=true;obj.userData.landmark=opt.owner||text
   obj.renderOrder=2;parent.add(obj);register(obj,218)
 }
 function rock(x,y,z,profile,params={}){
   const trace=G.idx.length
   const {shade=0xa39d92,power=.79,rough=.075,ring=18,steps=2,turn=0,fracture=.17,amb=.67}=params
   const c=cos(turn),s=sin(turn),offset=random()*τ
   const joint=Array.from({length:4},(_,i)=>[i*π2()+random()*.81,random()*.30-.15,.004+random()*.03])
   function π2(){return PI*.5}
   let final=profile.length-1,span=profile[final][0]-profile[0][0],R=profile[1][1]
   let first=0,prev=0,center=V()
   const base=tint.set(shade)
   for(let i=0;i<=final*steps;i++){
    let a=min(final-1,floor(i/steps)),f=i/steps-a
    let [up,w,d,dx=0,dz=0,gx=0,gz=0]=Array.from({length:7},(_,j)=>lerp(profile[a][j]||0,profile[a+1][j]||0,f))
    const t=i/(final*steps)
    let row=G.p.length/3
    if(!i)first=row
    for(let j=0;j<ring;j++){
     let phi=τ*j/ring
     let axial=phi+offset+t*.21
     let axis=.54*sin(3*axial+t*.45)+.27*sin(7*axial-t*.49)+.22*cos(11*axial+t*.84)
     let wav=.43*cos(4*axial+12*t)+.52*sin(9*axial-11*t)+.17*(random()-.5)
     let dark=0
     for(const [q,lean,width] of joint){
       let wedge=1-cos(phi-q-t*lean-.021*sin(13*t+q))
       dark=max(dark,pow(max(0,1-wedge/width),3))
     }
     let a=cos(phi),b=sin(phi),r=1+(axis+.33*wav)*rough-dark*fracture
     r+=rough*(.15*sin(11*axial+5*t)+.102*cos(20*axial+10*t))+.07*rough*(random()-.5)
     let u=w*sign(a)*pow(abs(a),power)*r,v=d*sign(b)*pow(abs(b),power)*r
     let du=u*c-v*s,dv=v*c+u*s
     let h=y+up+gx*u+gz*v+min(w,d,span)*rough*(.24*axis+.22*wav)
     let X=x+dx+du,Z=z+dz+dv
     const heightAO=.89+.11*clamp((h-y-profile[0][0])/(span*.46))
     const ground=height(x0+X*C-Z*S,z0+X*S+Z*C)-y0
     if(i===0&&params.bury)h=min(h,ground-.59)
     const ao=(.45+.55*clamp((h-ground)/max(.19,min(1.7,R*.42))))*(1-dark*.63)
      *heightAO*(1+.095*axis+.058*wav)*(amb+(1-amb)*clamp(t*3.1))
     const etch=params.etch
     const face=etch&&(etch.rear?-1:1)*(Z-z-dz)>.03
     const r2=face?pow((X-etch.x)/(etch.w*.80),2)+pow((h-etch.y)/(etch.h*.76),2):2
     const mask=1-clamp((r2-.19)/1.05)
     // For rock only (lmUv.z=0), x records a subtle worn field around lettering.
     vertex(V(X,h,Z),mask*mask,0,0,base,ao)
    }
    if(i>0)for(let j=0;j<ring;j++){
     let k=(j+1)%ring
     G.idx.push(prev+j,row+j,prev+k,prev+k,row+j,row+k)
    }
    prev=row
   }
   for(let end of [0,1]){
    let [up,,,dx=0,dz=0]=profile[end?final:0],row=end?prev:first
    let id=vertex(V(x+dx,y+up,z+dz),0,0,0,base,end?1:.39)
    for(let j=0;j<ring;j++){
     let k=(j+1)%ring
     if(end)G.idx.push(id,row+k,row+j)
     else G.idx.push(id,row+j,row+k)
    }
   }
   if(params.etch)inscription(trace,params.etch)
 }

 // A *surface*, not an extra road. Each station cross section follows a
 // supplied track, or a tagged geological datum. Missing ends are capped.
 function gridRock(rows,col=0xa3988a,{caps=true,reverse=false,seal=true}={}){
   if(rows.length<2||rows[0].length<2)return
   const n=rows[0].length,ends=[],base=tint.set(col)
   const connect=(a,b,c)=>reverse?G.idx.push(a,c,b):G.idx.push(a,b,c)
   let prev
   for(let [i,row] of rows.entries()){
    let first=G.p.length/3
    for(let [x,h,z,k=1]of row)vertex(V(x,h,z),0,0,0,base,k)
    if(i>0)for(let j=0;j<(seal?n:n-1);j++){
     let next=(j+1)%n
     connect(prev+j,first+j,first+next);connect(prev+j,first+next,prev+next)
    }
    if((!i||i===rows.length-1)&&caps&&seal){
     let m=V()
     for(const [x,h,z] of row)m.add(V(x,h,z))
     m.multiplyScalar(1/n)
     let id=vertex(m,0,0,0,base,.74)
     for(let j=0;j<n;j++){
       let k=(j+1)%n
       if(i)connect(id,first+k,first+j)
       else connect(id,first+j,first+k)
     }
    }
    prev=first
   }
 }
 function lump(x,y,z,w,h,d,tint,turn=0,lean=0,quality=0,bury=false){
   let W=w*.5,D=d*.5
   rock(x,y,z,[[-h*.58,W*.85,D*.82],[h*.02,W,D,lean*.36,0,.05,-.04],[h*.34,W*.82,D*.79,lean*.73,0,.048,-.07],[h*.474,W*.57,D*.53,lean,0,.026,.072],[h*.50,W*.24,D*.19,lean,0,.04,.025]],{shade:tint,turn,ring:quality?16:10,steps:quality?2:1,fracture:.096,rough:.102,bury})
 }
 // Arc-length wood surface. Thickness and UV grain follow the bend, not world up.
 function limb(points,col=0x584237,n=6,steps=2){
   const backbone=points.map(([a,b,c])=>V(a,b,c)),curve=new T.CatmullRomCurve3(backbone,false,'centripetal')
   const count=steps*(points.length-1),rings=steps>1?curve.getPoints(count):backbone
   let side,vert,tangent,prev,dist=0
   let tone=tint.set(col)
   const phase=random()*τ
   for(let i=0;i<=count;i++){
    let a=rings[i],l=max(0,i-1),u=min(count,i+1)
    tangent=rings[u].clone().sub(rings[l]).normalize()
    if(!side)side=(abs(tangent.z)<.88?V(0,0,1):V(0,1,0)).cross(tangent).normalize()
    vert=tangent.clone().cross(side).normalize();side.crossVectors(vert,tangent).normalize()
    let p=min(points.length-2,i/steps|0),r=lerp(points[p][3],points[p+1][3],i/steps-p)
    if(i)dist+=a.distanceTo(rings[l])
    let base=G.p.length/3
    for(let j=0;j<=n;j++){
      let phi=j/n*τ+phase+.13*i,arc=cos(phi*4+.34*i),v=r*(1+.094*arc+.076*cos(5*phi-.15*i))
      let q=a.clone().addScaledVector(side,cos(phi)*v).addScaledVector(vert,sin(phi)*v)
      vertex(q,j/n*τ*r,dist,.54+.46*sin(j*PI/n),tone,.83+.14*arc+.16*i/count+.09*random())
      if(i&&j<n)G.idx.push(prev+j,prev+j+1,base+j,base+j,prev+j+1,base+j+1)
    }
    prev=base
   }
   return backbone.at(-1)
 }
 // Broad evergreen branchlets are three-dimensional fans assembled from
 // foliage clusters. Non-uniform angles preserve their horizontal growth habit.
 function fan(x,y,z,w,h,d,ang,k=0,ink=0xcdcfa3,mult=1){
  const cross=V(cos(ang)*w,0,sin(ang)*w),axis=V(-sin(ang)*d,h,cos(ang)*d),point=V(x,y,z),tone=tint.set(ink)
  function P(u,v,g,b){
   let a=point.clone().addScaledVector(cross,u-.5).addScaledVector(axis,v-.22)
   a.y+=g;a.z-=g*.51*cos(ang);a.x+=g*.51*sin(ang)
   return vertex(a,(k%3+.012+.976*u)/3,(1-floor(k/3)+.012+.976*v)/2,0,tone,b*mult,true)
  }
  const A=P(0,0,0,.44),B=P(1,0,0,.42),C=P(1,1,-.024*w,1.19),D=P(0,1,.033*w,1.14),E=P(.5,.60,.134*w,.87)
  L.idx.push(A,B,E,B,C,E,C,D,E,D,A,E)
 }
 function pad(x,y,z,r,ang=0,mult=1,n=5){
  let color=[0xb2c5ac,0xcac9af,0xbdc9be,0xc4ce9a]
  for(let i=0;i<n;i++){
    let a=ang+i*2.39996,b=(.09+.34*random())*r,off=.62+.52*random()
    let ink=color[(random()*4)|0]
    let w=(.73+.56*off)*r,v=r*(.27+.16*random())
    fan(x-sin(a)*b,y+(.32*random()-.09)*r,z+cos(a)*b,w,v,off*r*.80,a,random()*4|0,ink,mult*(.62+random()*.53))
    if(i%2===0)fan(x-sin(a)*b,y+.045*r,z+cos(a)*b,w*.88,r*.61,r*.23,a-.48,random()*4|0,ink,mult*.82)
  }
 }
 function brush(x,y,z,r,n=5,light=.95){
   for(let i=0;i<n;i++){
    let a=random()*τ,v=r*(.61+random()*.76),d=r*.26
    fan(x+cos(a)*d,y-.08*r,z+sin(a)*d,v*1.14,v*.88,v*.56,a,random()<.73?4:5,0xd3dda6,(.66+random()*.5)*light)
   }
 }
 function pine(x,y,z,H,angle=0,spread=1,float=0){
  const A=cos(angle),B=sin(angle),point=(u,t,v,r)=>[x+(A*u-B*v)*H,y+t*H,z+(B*u+A*v)*H,r*H]
  let trunk=[[0,-.15,0,.049],[.032,.077,0,.042],[.103,.283,.024,.036],[.085,.49,.062,.029],[.167,.69,.015,.024],[.198,.87,.04,.016],[.306,.95,.025,.009]].map(([u,t,v,r])=>point(u+t*float,t,v,r))
  limb(trunk,0x574437,7,1)
  let m=H<3?4:7
  for(let i=0;i<m;i++){
    let t=i/m,a=i*2.43+angle+.57*random(),q=.53-.27*t
    let [X,Y,Z]=trunk[2+floor(4*t)],r=q*H*spread*(.68+.35*random())
    let tx=X+r*cos(a),tz=Z+r*sin(a),ty=Y+H*(.044+.092*random())
    let mid=[lerp(X,tx,.63),Y+.033*H,lerp(Z,tz,.52),H*.012]
    limb([[X,Y,Z,H*.016],mid,[tx,ty,tz,.006*H]],0x664c3c,4,1)
    pad(tx,ty,tz,H*(.213+.097*random())*spread,a,.82+t*.36,H<3?3:4)
    if(i%2)pad(...mid.slice(0,3),H*.213*spread,a+.6,.88,3)
  }
  pad(...trunk.at(-1).slice(0,3),H*.392*spread,angle,1.28,5)
 }
 return {local,world,flush,seed,limb,pad,pine,fan,brush,rock,lump,gridRock}
}
