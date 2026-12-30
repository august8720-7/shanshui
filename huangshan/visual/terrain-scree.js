
import {finishMaps} from "./alpine-finish.js"
// Local visual scree. Uses only the existing measured height() and fixed world
// seeds. These rocks are art, not new survey data, collision surfaces, or tracks.
// Each asymmetrical piece has a buried skirt. Cleared blocks include *all*
// original trail/POI/model clearances; cliff-side shelves never overhang them.
const tau=2*Math.PI
const pitch=9.35
const mix=(a,b,t)=>a+(b-a)*t
const clamp=(a,L=0,H=1)=>Math.max(L,Math.min(H,a))
function gen(a,b,s=99){
 let h=(Math.imul(a,3432918353)^Math.imul(b,2246822519)^Math.imul(s,1327217885))>>>0
 return ()=>{h=(Math.imul(h,1664525)+1013904223)>>>0;return h/4294967296}
}
export function screeCell(i,j,height,lite,guard,wood,push){
 const rng=gen(i,j)
 const x=(i+.12+.76*rng())*pitch,z=(j+.12+.76*rng())*pitch
 const dx=(height(x+2.1,z)-height(x-2.1,z))/4.2,dz=(height(x,z+2.1)-height(x,z-2.1))/4.2
 const rise=Math.hypot(dx,dz),y=height(x,z)
 if(rise<.123||rise>2.85||y<540)return
 // Broken patches run across a slope; lower saddles alternate heath and rock.
 // Cross elevation and local convexity independently of the random lattice.
 const dip=height(x+dx*6,z+dz*6)+height(x-dx*6,z-dz*6)-2*y
 const nugget=.47+.284*Math.sin(.072*x+.041*z+1.57*Math.sin(.093*z))+.214*Math.cos(.126*x-.083*z)
 const open=clamp(.12+.54*rise+.886*nugget-.207*clamp(dip,-2.1,2.1))
 if(rng()>open)return
 const ux=dz/rise,uz=-dx/rise,wx=-dx/rise,wz=-dz/rise
 const large=clamp((rise-.10)*1.47,.0,1.),kind=rng(),along=mix(1.21,3.31,large)*(.592+.88*rng()),across=mix(.64,1.81,large)*(.57+.76*rng())
 const count=1+(kind>.269?1:0)+(kind>.50&&!lite?1:0)+(kind>.79&&!lite?1:0)
 const moss=clamp(.45+.27*nugget-.165*rise+.33*(rng()-.5))
 for(let k=0;k<count;k++){
   const theta=rng()*tau,dist=k===0?0:1.17+2.31*rng(),size=k===0?1:(.24+.41*rng())
   const cx=x+Math.cos(theta)*dist,cz=z+Math.sin(theta)*dist
   const width=along*size,length=across*size,envelope=1.15*Math.hypot(width,length)
   const heave=(.28+.85*large)*(k===0?.56+.52*rng():size*(.63+.55*rng()))
   const chip=rng(),warm=.39+.48*rng(),drift=(rng()-.5)*.53
   if(!guard(cx,cz,envelope)||wood(cx,cz,envelope))continue
   const c=Math.cos(drift),s=Math.sin(drift)
   push({cx,cz,ux:ux*c+wx*s,uz:uz*c+wz*s,wx:wx*c-ux*s,wz:wz*c-uz*s,
      width,length,envelope,heave,chip,warm,moss,seed:((i*899981+j*32783+k*47)^17397)|0})
 }
}
export function terrainScree({T,forest,height,lite,guard,wood,layer,shadows}){
 const root=new T.Group();root.name='近场风化岩脚｜模型示意';forest.add(root)
 const cap=lite?88:206,maxVertices=cap*120
 const P=new Float32Array(maxVertices*3),C=new Float32Array(P.length),Nrm=new Float32Array(P.length),presence=new Float32Array(maxVertices*4)
 const geometry=new T.BufferGeometry()
 const attr=(a,n)=>new T.BufferAttribute(a,n).setUsage(T.DynamicDrawUsage)
 const position=attr(P,3),color=attr(C,3),normal=attr(Nrm,3),rocks=attr(presence,4)
 geometry.setAttribute('position',position);geometry.setAttribute('color',color);geometry.setAttribute('normal',normal);geometry.setAttribute('hsScreeFoot',rocks)
 geometry.setDrawRange(0,0)
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.931,metalness:0,side:T.FrontSide})
 mat.name='岩脚｜花岗岩片理（程序材质）'
 mat.customProgramCacheKey=()=>lite?'hs-scree-strata-light':'hs-scree-strata'
 mat.onBeforeCompile=shader=>{
   shader.uniforms.hsScreeQuartz=finishMaps(T).hsQuartz
   shader.vertexShader='attribute vec4 hsScreeFoot; varying vec3 hsStoneP; varying float hsRockBase;\n'+shader.vertexShader.replace('#include <begin_vertex>',[
    '#include <begin_vertex>',
    'float hsR=distance(cameraPosition,hsScreeFoot.xyz);',
    'float hsW=1.-smoothstep('+ (lite?'48.,62.':'70.,87.')+',hsR);',
    'transformed.y-= (1.-hsW)*(hsScreeFoot.w+.91);',
    'hsStoneP=position;hsRockBase=hsW;'
   ].join('\n'))
   shader.fragmentShader='uniform sampler2D hsScreeQuartz; varying vec3 hsStoneP; varying float hsRockBase;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',[
    '#include <normal_fragment_maps>',
    'if(hsRockBase<.004)discard;',
    'vec3 q=hsStoneP;',
    'float leaf=sin(dot(q,vec3(.97,1.82,1.17))+.63*sin(dot(q,vec3(1.77,-.12,.274))));',
    'float beds=sin(11.7*q.y-1.24*q.z+2.27*q.x+1.13*leaf);',
    'float phase=1.-smoothstep(.22,1.36,length(fwidth(q))*4.8);',
    'float vein=smoothstep(.882,1.,beds)*phase;',
    'float spall=(cos(dot(q,vec3(14.83,21.9,15.77)))-.24)*phase;',
    'float iron=smoothstep(.26,.81,sin(dot(q,vec3(-2.27,3.47,1.503))+.74*leaf));',
    'diffuseColor.rgb*=vec3(.89,.91,.925)+.092*leaf+.053*iron+.049*spall;',
    'vec3 W=inverseTransformDirection(normal,viewMatrix);',
    'vec2 uv=abs(W.x)>abs(W.z)?q.zy:q.xy;',
    'if(abs(W.y)>max(abs(W.x),abs(W.z)))uv=q.xz;',
    'float flakes=texture2D(hsScreeQuartz,uv*.423+vec2(.17,-.084)*q.y).r;',
    'float feldspar=texture2D(hsScreeQuartz,mat2(.78,.626,-.626,.78)*uv*1.35).r;',
    'float sheet=sin(8.116*q.y-3.117*q.z+2.786*q.x+2.31*leaf+3.09*flakes);',
    'float slots=smoothstep(.894,1.,sheet)*phase;',
    'float stain=smoothstep(.421,.667,flakes+.24*leaf)*(.361+.639*max(.0,W.y));',
    'diffuseColor.rgb=mix(diffuseColor.rgb*.971,diffuseColor.rgb*vec3(.649,.833,.501),stain*.623);',
    'diffuseColor.rgb*=clamp(.968+1.138*(flakes-.521)+.71*(feldspar-.513)-.42*slots,.49,1.57);',
    'diffuseColor.rgb+=vec3(.044,.039,.032)*vein*(.389+.61*flakes);'
   ].join('\n'))
 }
 const mesh=new T.Mesh(geometry,mat);mesh.frustumCulled=false
 mesh.receiveShadow=true;mesh.castShadow=!!shadows
 // The shader reduces the visual size near its window. Manual containment:
 // exclude distant casters in depth as well, and retain the exact same fade.
 if(mesh.castShadow){
   const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
   depth.name='岩脚｜局部遮光'
   depth.customProgramCacheKey=()=>lite?'hs-scree-depth-economy':'hs-scree-depth'
   depth.onBeforeCompile=shader=>{
     shader.uniforms.hsRef=ref
     shader.vertexShader='attribute vec4 hsScreeFoot; uniform vec3 hsRef;\n'+shader.vertexShader.replace('#include <begin_vertex>',
       '#include <begin_vertex>\nfloat d=distance(hsRef,hsScreeFoot.xyz);transformed.y-=smoothstep('+
       (lite?'48.,62.':'70.,87.')+',d)*(hsScreeFoot.w+.91);')
   }
   mesh.customDepthMaterial=depth
 }
 root.add(mesh)
 const ref={value:new T.Vector3()},temp=new T.Color(),granite=new T.Color(),moss=new T.Color()
 const warm=new T.Color(0xa2937f),cool=new T.Color(0x8d9992),growth=new T.Color(0x6e7752)
 let stamp='',n=0
 function vertex(p,rock,shade){
    const i=n*3,j=n*4
    P[i]=p.x;P[i+1]=p.y;P[i+2]=p.z
    temp.copy(granite).lerp(moss,(.19+.67*rock.moss)*p.weather).multiplyScalar(shade)
    C[i]=temp.r;C[i+1]=temp.g;C[i+2]=temp.b
    presence[j]=rock.cx;presence[j+1]=rock.y;presence[j+2]=rock.cz;presence[j+3]=rock.heave
    n++
 }
 function face(a,b,c,o,shade){
    const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-a.x,vy=c.y-a.y,vz=c.z-a.z
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx
    const m=Math.hypot(x,y,z)||1
    for(let i=0;i<3;i++){const j=(n+i)*3;Nrm[j]=x/m;Nrm[j+1]=y/m;Nrm[j+2]=z/m}
    vertex(a,o,shade*a.damp);vertex(b,o,shade*b.damp);vertex(c,o,shade*c.damp)
 }
 function renderRock(o){
   const rng=gen(o.seed,513),N=8
   o.y=height(o.cx,o.cz)
   granite.copy(cool).lerp(warm,o.warm)
   moss.copy(growth).lerp(cool,.16+.27*o.moss)
   const skew=(rng()-.5)*.67,zsk=(rng()-.5)*.43
   const make=(x,z,h,weather,damp)=>{
      const wx=o.cx+o.ux*x*o.width+o.wx*z*o.length,wz=o.cz+o.uz*x*o.width+o.wz*z*o.length
      return {x:wx,y:height(wx,wz)+h,z:wz,weather,damp}
   }
   const A=[],B=[],C=[]
   for(let i=0;i<N;i++){
      const t=(i+.11+.51*rng())*tau/N,cs=Math.cos(t),sn=Math.sin(t)
      const u=(.51+.48*rng())*cs,v=(.577+.418*rng())*sn
      A.push(make(u,v,-.18-.14*rng(),.77+.23*rng(),.42+.17*rng()))
      B.push(make(u*.836+skew*.166,v*.887+zsk*.112,o.heave*(.138+.52*rng()),.221+.564*rng(),.66+.24*rng()))
      C.push(make(u*.541+skew*.42,v*.627+zsk*.52,o.heave*(.573+.39*rng()),.16+.53*rng(),.888+.205*rng()))
   }
   const I=make(skew*.636,zsk*.593,o.heave*(.754+.353*rng()),.12+.52*rng(),1.01)
   for(let j=0;j<N;j++){
     const k=(j+1)%N
     // Clockwise from above, single thin shell. All edges end below grade.
     face(A[j],A[k],B[j],o,.84+.166*rng());face(A[k],B[k],B[j],o,.83+.176*rng())
     face(B[j],B[k],C[j],o,.87+.161*rng());face(B[k],C[k],C[j],o,.895+.151*rng())
     face(C[j],C[k],I,o,.927+.142*rng())
   }
 }
 function update(camera,alt){
   ref.value.copy(camera.position)
   root.visible=alt<(lite?62:91)&&(layer?.value??0)<.5&&(layer?.powder??0)<.1
   if(!root.visible){stamp='';return}
   const ax=Math.round(camera.position.x/10),az=Math.round(camera.position.z/10),key=ax+','+az
   if(key===stamp)return
   stamp=key;n=0
   const radius=lite?68:94,reach=Math.ceil(radius/pitch)+1,A=Math.floor(ax*10/pitch),B=Math.floor(az*10/pitch)
   const candidates=[]
   const push=o=>{
      // Test only the horizontal window, so a slow climb cannot reshuffle a
      // budget near the exact same XZ. The vertex fade depends on slant range.
      const d2=(o.cx-ax*10)**2+(o.cz-az*10)**2
      if(d2<radius*radius)candidates.push({...o,d2})
   }
   for(let i=A-reach;i<=A+reach;i++)for(let j=B-reach;j<=B+reach;j++)screeCell(i,j,height,lite,guard,wood,push)
   // The fixed-size buffer only draws the closest complete shapes. Under the
   // usual density all are included. Outer cells shrink into their own base.
   const nearest=candidates.sort((a,b)=>a.d2-b.d2).slice(0,cap)
   for(const o of nearest)renderRock(o)
   geometry.setDrawRange(0,n)
   for(const a of [position,color,normal,rocks]){a.clearUpdateRanges();if(n)a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true}
   root.userData.draw={rockCount:nearest.length,vertices:n,registered:candidates.length}
 }
 return {update,reset(){stamp=''},root}
}

