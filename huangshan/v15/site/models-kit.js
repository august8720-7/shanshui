import {grainPrint,buildingV15,buildingNormalV15} from './material-grain-v15.js'
import {carInteriorVertex,carInteriorGL} from './car-interior.js'
import {carField,carVertex} from './car-skyline.js'
import {glassTexture,glassGL,paneCode} from './glass.js'
// Huangshan V13 | Offline architectural kit. All measures are metres. No image dependencies.
// Built-in micro-surface IDs are local to this kit, not terrain or route material IDs.
export const finish = {plain:0, slate:1, ashlar:2, plaster:3, window:4, timber:5, granite:6, iron:7, leaf:8, paving:9, felt:10, room:11, lobby:12, wildStone:13, foliage:14, lamp:15}
const {plain,slate,ashlar,plaster,window:glass,timber,granite,iron,leaf,paving}=finish
const TAU=Math.PI*2
const shared=new WeakMap()
export const lerp=(a,b,f)=>a+(b-a)*f
export const rng=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)
function fields(T){
 const N=256,bytes=new Uint8Array(N*N*4),rand=rng(1131970)
 const layers=[4,8,16,32,64,128].map(n=>{
  const data=Float32Array.from({length:n*n},rand)
  return (x,y)=>{
   const X=x*n/N,Y=y*n/N,i=X|0,j=Y|0
   const f=X-i,g=Y-j,u=f*f*(3-2*f),v=g*g*(3-2*g)
   const d=(a,b)=>data[((j+b)&(n-1))*n+((i+a)&(n-1))]
   return lerp(lerp(d(0,0),d(1,0),u),lerp(d(0,1),d(1,1),u),v)
  }
 })
 for(let i=0;i<N*N;i++){
  const x=i%N,y=i>>8,k=i*4,a=layers[0](x,y),b=layers[1](x,y),c=layers[2](x,y),d=layers[3](x,y),e=layers[4](x,y),f=layers[5](x,y)
  bytes[k]=255*(a*.4+b*.26+c*.16+d*.11+e*.07)
  bytes[k+1]=255*(d*.25+e*.26+f*.24+rand()*.25)
  bytes[k+2]=255*rand();bytes[k+3]=255*(.5+.5*Math.sin(TAU*(x*22/N+.52*a+.32*b+.16*c+.12*d)))
 }
 const tex=new T.DataTexture(bytes,N,N);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.anisotropy=4;tex.needsUpdate=true
 return tex
}
export function surfaces(T){
 if(shared.has(T))return shared.get(T)
 const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide})
 const detail=fields(T),ridge=glassTexture(T),car=carField(T);m.name='石材 · 木作 · 玻璃与瓦面 | 近景'
 m.customProgramCacheKey=()=> 'huangshan-kit-v16.1-grain'
 m.onBeforeCompile=s=>{
  s.uniforms.hsPrint={value:grainPrint(T)};s.uniforms.hsDetail={value:detail};s.uniforms.hsGlass={value:ridge};s.uniforms.hsCar={value:car}
  s.vertexShader=carVertex+'attribute vec4 hsFinish; varying vec4 hsUV; varying vec3 hsNative,hsWindow;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhsUV=hsFinish;hsNative=position;hsWindow=vec3(0.);\n#ifdef USE_INSTANCING\n hsNative+=instanceMatrix[3].xyz*.0063;\n' +carInteriorVertex+'\n#endif\n')
  s.fragmentShader=`
uniform sampler2D hsDetail,hsGlass,hsCar,hsPrint;
varying vec4 hsUV;
varying vec3 hsNative,hsWindow;
float hsBand(float x,float w) {
 float dx=max(.00025,fwidth(x));float r=abs(fract(x+.5)-.5);
 return (1.-smoothstep(w-dx*.6,w+dx*.65,r))*(1.-smoothstep(.28,.80,dx));
}
float hsHash(vec2 uv){vec3 p=fract(vec3(uv.xyx)*vec3(.1031,.103,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
`+s.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 vec2 m=hsUV.xy;
 int kind=int(hsUV.z+.5);
 float fine=1.-smoothstep(70.,330.,length(vViewPosition));
 float rough=.85, metallic=.01;
 vec4 q=texture2D(hsDetail,m*.25);
 float grit=texture2D(hsDetail,m*.84).b-.5;
 float age=q.r-.5, noise=q.g-.5;
 vec3 tone=diffuseColor.rgb;
 vec3 refl=vec3(0.);
 vec2 relief=vec2(0.);
 if(kind==1){
   // Fired tile channels, rounded caps, staggered horizontal overlaps and ridge deposits.
   vec2 p=m*vec2(4.25,3.95);
   float rib=cos(6.2831853*p.x);
   float clear=1.-smoothstep(.23,.95,fwidth(p.x));
   float slot=hsBand(p.x+.39,.047);
   float course=hsBand(p.y+.10*sin(p.x*6.283)*clear,.037);
   float side=sin(6.2831853*p.x);
   float a=(.76+.28*max(0.,rib)*clear+.17*side*clear-.25*slot-.26*course);
   a+=.14*hsBand(p.y-.085,.026)+.09*(hsHash(floor(p))-.5)*clear;
   a+=age*.39+noise*.25+grit*.08;
   float batten=hsBand(m.x*.897,.042);
   a+=.13*batten-.081*hsBand(m.x*.897+.076,.037);
   a+=.28*(texture2D(hsDetail,m*vec2(.34,.024)).r-.5);
   rough=.68; tone*=max(.25,a*1.22);relief=vec2(side*.23*clear,course*.10);
 }else if(kind==2||kind==9){
   vec2 row=m*(kind==2?vec2(1.08,2.64):vec2(1.15,1.76));
   float off=hsHash(vec2(floor(row.y),74.3));
   row.x+=off;
   float seam=max(hsBand(row.x,.012),hsBand(row.y,.026));
   float hi=hsBand(row.y-.045,.017);
   float cell=hsHash(floor(row))-.5;
   float fade=1.-smoothstep(.3,.86,fwidth(row.y));
   tone*=max(.38,1.+age*.5+noise*.44+grit*.29-seam*.42+hi*.16+cell*.28*fade);
   tone=mix(tone,tone*vec3(.78,.9,.65),smoothstep(.12,.32,age));
   relief=vec2(noise*.08,(hi-seam)*.18);rough=.91;
 }else if(kind==3){
   vec2 row=m*vec2(1.8,3.6);
   row.x+=.5*mod(floor(row.y),2.);
   float joint=max(hsBand(row.x,.008),hsBand(row.y,.015));
   tone*=1.+age*.18+noise*.17+grit*.15-.20*joint;
   rough=.93;
 }else if(kind==4||kind==11||kind==12){
   `+glassGL+`
 }else if(kind==5){
   float fibre=texture2D(hsDetail,m*vec2(.77,.13)).a;
   tone*=.93+.25*fibre+age*.32+noise*.17+grit*.09;rough=.69;
 }else if(kind==6){
   vec4 rock=texture2D(hsDetail,m*vec2(.062,.022));
   float flow=texture2D(hsDetail,m*vec2(.22,.045)+rock.rg*.057).a;
   float quartz=.5-abs(.5-flow);
   float lichen=smoothstep(.06,.25,age+noise*.28);
   tone*=max(.24,1.+age*.77+noise*.56+grit*.31+(flow-.5)*.21+(rock.r-.5)*.81);
   tone*=mix(vec3(1.),vec3(.74,.795,.59),lichen);
   tone+=vec3(.038,.033,.028)*smoothstep(.38,.46,quartz);
   relief=vec2(noise*.17+(flow-.5)*.12,grit*.13);rough=.96;
 }else if(kind==7){
   tone*=1.+noise*.11+grit*.07;rough=.47;metallic=.28;
 }else if(kind==8){
   tone*=1.+.72*age+.72*noise+.24*grit;rough=.87;
 }else if(kind==13){
   // Cross-scale silver mica, feldspar, two discontinuous joint planes and
   // sheltered patches of olive lichen. hsNative is local, not a DEM change.
   vec3 p=hsNative;
   vec2 f=vec2(p.x+.493*p.z,p.y-.215*p.x+.72*p.z);
   vec2 h=vec2(p.z-.29*p.y,p.y+.235*p.x-.39*p.z);
   vec4 A=texture2D(hsDetail,f*.348);
   vec4 B=texture2D(hsDetail,h*.492+A.rg*.026);
   vec4 C=texture2D(hsDetail,f*1.33+B.rg*.019);
   float deep=A.r-.51+(.69*B.r+.31*C.r-.5)*.694;
   float mineral=dot(vec3(B.g,A.g,C.g)-.5,vec3(.61,.42,.23));
   float vein=hsBand((h.x+.365*f.y)*2.4+deep*.19+mineral*.052,.039);
   float crack=hsBand((f.x-.365*h.x)*1.94+deep*.36+mineral*.062,.014);
   float warm=hsBand((h.y+.172*h.x)*1.181+.22*deep+mineral*.029,.019);
   float moss=smoothstep(.024,.249,deep+(B.g-.5)*.36+(C.g-.5)*.181-.079);
   vec3 base=tone*max(.31,1.+.851*deep+1.194*mineral+grit*.37);
   base=mix(base,base*vec3(.78,.901,.59),moss*.76);
   base+=vec3(.043,.037,.028)*vein*smoothstep(-.16,.09,B.r-.5);
   base+=vec3(.023,.018,.015)*warm;
   base*=1.-.39*crack*smoothstep(.31,.59,A.r);
   tone=base;
   relief=vec2((B.g-.5)*.162+(A.g-.5)*.072,.113*grit+.081*deep-.1*crack);
   rough=.901+mineral*.17;
 }else if(kind==14){
   float centre=abs(m.y-.5),edge=smoothstep(.15,.53,centre);
   float line=hsBand(centre,.026);
   float lateral=hsBand(m.x*6.3-centre*2.4,.036);
   tone*=vec3(1.016,1.035,.942)*(.94+.22*noise+.14*line+.061*lateral-.19*edge);
   tone*=mix(vec3(.77,.86,.753),vec3(1.08,1.05,.986),m.x);
   refl=tone*(.088+.114*edge+.035*line);
   relief=vec2((m.y-.5)*.34,(m.x-.5)*.18);rough=.682;
 }else if(kind==16){
   // The displayed cabin's location selects a moving GLO-30 terrain
   // horizon. Near and midground layers write the valley over the sky.
   // Curvature, silhouettes and coating are illustrative, not a video.
   vec3 e=normalize(vViewPosition);
   vec3 n=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
   float nd=abs(dot(e,n));
   float fade=pow(clamp(1.-nd,.0,1.),3.);
   vec3 r=inverseTransformDirection(reflect(-e,n),viewMatrix);
   float across=atan(r.x,-r.z)*.159154943;
   float slope=asin(clamp(r.y,-1.,1.))+.216*(m.y-.5);
   // hsUV.z's fractional part is a normalized, row-centred sample.
   vec4 horizonTex=texture2D(hsCar,vec2(across,fract(hsUV.z)*2.5));
   vec3 ridge=(horizonTex.rba-.5)*2.827433388;
   float depth=horizonTex.g;
   vec4 shade=texture2D(hsDetail,vec2(across*7.07+.103,r.y*.766+.202));
   float ripples=(shade.r-.49)*.052+(shade.g-.49)*.016;
   float aa=.008+min(.035,.44*fwidth(slope));
   vec3 layer=1.-smoothstep(vec3(-aa),vec3(aa),vec3(slope-ripples)-ridge);
   vec3 sky=mix(vec3(.633,.712,.734),vec3(.198,.37,.521),smoothstep(.007,.65,slope));
   float dim=.846+.281*shade.r+.1*shade.b;
   vec3 valley=mix(vec3(.109,.210,.196),vec3(.206,.313,.346),depth)*dim;
   sky=mix(sky,valley,layer.r);
   sky=mix(sky,vec3(.063,.133,.112)*dim,layer.g*.95);
   sky=mix(sky,vec3(.041,.095,.072)*dim,layer.b*.87);
   float sunLine=smoothstep(.79,.857,m.y)*(.61+.26*shade.r);
   float gleam=.184*pow(max(0.,dot(r,normalize(vec3(-.25,.52,.34)))),9.);
   float dark=.69+.31*smoothstep(.006,.06,min(m.y,1.-m.y));
   // Faint double pane, waist rail, a seating band behind tinted glass.
   float rail=1.-smoothstep(.003,.009,abs((m.y-.154)-.056*e.x));
   float pane=.83+.17*smoothstep(.004,.089,m.x);
   float seam=.7+.3*hsBand(m.y*7.34+.092,.035);
   float jacket=1.-smoothstep(.113,.189,m.y*.91+.081*e.x+.021*sin(6.28*m.x));
`+carInteriorGL+`
 }else if(kind==15){
   refl=vec3(.57,.313,.104);
   rough=.64;tone*=.86;
 }else if(kind==10){
   tone*=1.+.15*age+.16*noise+.20*grit;rough=.92;
 }
 `+buildingV15+`
 diffuseColor.rgb=tone*hsUV.w;
 totalEmissiveRadiance+=refl*hsUV.w;
 `).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=rough;')
 .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=metallic;')
 .replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 normal=normalize(normal+vec3(relief*fine,0.));
 `+buildingNormalV15+`
 `)
 }
 shared.set(T,m);return m
}
// Mesh builder. Internally indexed, each disconnected facet owns a normal and metre UVs.
export function kit(T){
 const V=(...a)=>new T.Vector3(...a),c=new T.Color(),o=V()
 let C=1,S=0,P=[],rgb=[],uv=[],idx=[],smoothed=[]
 function local(x=0,y=0,z=0,angle=0){o.set(x,y,z);C=Math.cos(angle);S=Math.sin(angle)}
 function transform(x,y,z){return V(o.x+x*C-z*S,y+o.y,o.z+z*C+x*S)}
 const world=p=>transform(p.x,p.y,p.z)
 function add(p,u,v,f,ao){
   P.push(o.x+p.x*C-p.z*S,p.y+o.y,o.z+p.z*C+p.x*S)
   rgb.push(c.r,c.g,c.b);uv.push(u,v,f,ao)
 }
 function quad(a,b,d,e,col,k=plain,coords=null,ao=1){
  c.set(col);let i=P.length/3
  const p=[a,b,d,e],sh=typeof ao==='number'?null:ao
  for(let j=0;j<4;j++){
   let v=p[j];add(v,coords?coords[j*2]:v.x+v.z*.48,coords?coords[j*2+1]:v.y+v.z*.27,k,sh?sh[j]:ao)
  }
  idx.push(i,i+1,i+2,i,i+2,i+3)
 }
 function tri(a,b,d,col,k=plain,ao=1){
  c.set(col);const i=P.length/3
  for(let p of [a,b,d])add(p,p.x+p.z*.48,p.y+p.z*.27,k,ao)
  idx.push(i,i+1,i+2)
 }
 function panel(x,y,z,w,h,col,k=plain,ao=1){
  quad(V(x-w/2,y-h/2,z),V(x+w/2,y-h/2,z),V(x+w/2,y+h/2,z),V(x-w/2,y+h/2,z),col,paneCode(k,transform(x,y,z)),
  k===glass||k===11||k===12?[0,0,1,0,1,1,0,1]:[x-w/2,y-h/2,x+w/2,y-h/2,x+w/2,y+h/2,x-w/2,y+h/2],ao)
 }
 function box(x,y,z,w,h,d,col,k=plain,ao=1){
  if(w<.0001||h<.0001||d<.0001)return
  const X=x-w/2,Y=y-h/2,Z=z-d/2,U=X+w,H=Y+h,D=Z+d
  const v=[V(X,Y,Z),V(U,Y,Z),V(U,H,Z),V(X,H,Z),V(X,Y,D),V(U,Y,D),V(U,H,D),V(X,H,D)]
  const front=[X,Y,U,Y,U,H,X,H],side=[Z,Y,D,Y,D,H,Z,H],top=[X,Z,U,Z,U,D,X,D],glassUV=[0,0,1,0,1,1,0,1]
  const Q=(a,b,c,d,uv,m)=>quad(v[a],v[b],v[c],v[d],col,k,k===glass?glassUV:uv,m*ao)
  Q(4,5,6,7,front,1);Q(1,0,3,2,front,1);Q(0,4,7,3,side,.95);Q(5,1,2,6,side,.95)
  Q(3,7,6,2,top,1);Q(0,1,5,4,top,.61)
 }
 function beam(a,b,r,t,col,k=plain,n=6,closed=false,ao=1){
  const dir=b.clone().sub(a).normalize(),u=V(0,1,0)
  if(Math.abs(dir.y)>.96)u.set(1,0,0)
  u.cross(dir).normalize()
  const v=dir.clone().cross(u)
  let A,B
  for(let j=0;j<=n;j++){
   const rad=(j+.5)*TAU/n,w=u.clone().multiplyScalar(Math.cos(rad)).addScaledVector(v,Math.sin(rad))
   const x=a.clone().addScaledVector(w,r),y=b.clone().addScaledVector(w,t)
   if(j){
    quad(A,x,y,B,col,k,null,ao)
    if(closed){tri(a,x,A,col,k,ao);tri(b,B,y,col,k,ao)}
   }
   A=x;B=y
  }
 }
 const post=(x,y,z,r,h,col,k=timber,n=8)=>beam(V(x,y-h/2,z),V(x,y+h/2,z),r,r,col,k,n,true)
 // Utility lathe for tailored clothes, vessels, ornaments, etc.; each profile = [y,rX,rZ,zOffset,xOffset].
 function lathe(x,y,z,steps,col,k=plain,n=10,shade=.91){
  let prev, start=P.length/3
  for(let i=0;i<steps.length;i++){
   const [h,w,d=w,off=0,u=0]=steps[i]
   const ring=Array.from({length:n},(_,j)=>V(x+u+w*Math.cos(j*TAU/n),y+h,z+off+d*Math.sin(j*TAU/n)))
   if(prev)for(let j=0;j<n;j++){
    const a=(j+1)%n
    quad(prev[j],ring[j],ring[a],prev[a],Array.isArray(col)?col[i-1]:col,k,null,[shade,1,1,shade])
   }
   prev=ring
  }
  smoothed.push({start,n,rows:steps.length-1})
 }
 function oval(x,y,z,w,h,d,col,k=plain,n=9,rows=5){
  const levels=Array.from({length:rows+1},(_,j)=>{const a=TAU*(j/rows-.5)/2;return [h*Math.sin(a),w*Math.cos(a),d*Math.cos(a)]})
  lathe(x,y,z,levels,col,k,n)
 }
 function geometry(){
  if(!P.length)return null
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('hsFinish',new T.Float32BufferAttribute(uv,4))
  g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere()
  const ns=g.attributes.normal
  for(const {start,n,rows} of smoothed){
   const N=Array.from({length:(rows+1)*n},()=>V())
   function each(fn){for(let i=0;i<rows;i++)for(let j=0;j<n;j++){
    const base=start+(i*n+j)*4,a=i*n+j,b=i*n+(j+1)%n
    fn(base,a);fn(base+1,a+n);fn(base+2,b+n);fn(base+3,b)
   }}
   each((p,a)=>N[a].add(V().fromBufferAttribute(ns,p)))
   for(const normal of N)normal.normalize()
   each((p,a)=>{let u=N[a].clone().multiplyScalar(.89).addScaledVector(V().fromBufferAttribute(ns,p),.11).normalize();ns.setXYZ(p,u.x,u.y,u.z)})
  }
  P=[];rgb=[];uv=[];idx=[];smoothed=[]
  return g
 }
 function flush(parent,name,id,mat=surfaces(T)){
  const g=geometry();if(!g)return
  const m=new T.Mesh(g,mat);m.name=name;m.castShadow=m.receiveShadow=true
  if(id!=null)m.userData.occluderId=id
  parent.add(m);return m
 }
 return {local,V,world,transform,quad,tri,box,panel,beam,post,lathe,oval,geometry,flush}
}
// Hip roof with four closed rake faces, bell-cast eaves and a suspended under-eave fascia.
export function roof(K,x,y,z,w,d,h,tile=0x4a565b,curve=.44,ornate=false){
 const {V,box:B,beam,quad}=K,border=0x333d3e,w2=w/2,d2=d/2,L=Math.max(.25*w,w-d*.69),R=L/2
 const A=(i,j,s)=>V(x+i*lerp(R,w2,j),y+h*Math.pow(1-j,1.55)+curve*Math.pow(Math.abs(i),5)*Math.pow(j,1.6),z+s*d2*j)
 const W=ornate?22:14,J=ornate?7:5
 for(const s of [-1,1]){
  for(let row=0;row<J;row++){
   const j=row/J,t=(row+1)/J
   for(let k=0;k<W;k++){
    const i=k/W*2-1,u=(k+1)/W*2-1,a=A(i,j,s),b=A(u,j,s),c=A(u,t,s),e=A(i,t,s)
    const l=h*(1-j)+d2*j,m=h*(1-t)+d2*t
    quad(a,b,c,e,tile,slate,[a.x,j*d2,b.x,j*d2,c.x,t*d2,e.x,t*d2],[.86+.11*j,.86+.11*j,.86+.11*t,.86+.11*t])
    if(row===J-1){
     let under=e.clone(),bottom=c.clone();under.y-=.26;bottom.y-=.26
     quad(e,c,bottom,under,border,iron)
     const inner=V(x+(under.x-x)*.86,Math.min(under.y,y-.29),z+(under.z-z)*.83)
     const inner2=V(x+(bottom.x-x)*.86,Math.min(bottom.y,y-.29),z+(bottom.z-z)*.83)
     quad(under,bottom,inner2,inner,0x513c2d,timber,null,.58)
     beam(e,c,.073,.073,0x768182,iron,5)
     if(ornate){
      const q=V(e.x,under.y-.044,e.z-.18*s)
      beam(q,V(q.x,y-.38,q.z-1.55*s),.072,.12,0x71513c,timber,5,true)
     }
    }
   }
   const a=A(s,j,-1),b=A(s,j,1),c=A(s,t,1),e=A(s,t,-1)
   quad(a,b,c,e,tile,slate,[a.z,(R-w2)*j,b.z,(R-w2)*j,c.z,(R-w2)*t,e.z,(R-w2)*t],.89)
   for(const [u,v] of [[a,e],[b,c]])beam(u,v,.115,.115,0x697374,iron,6)
   if(row===J-1){
    let U=e.clone(),D=c.clone();U.y-=.26;D.y-=.26
    quad(e,c,D,U,border,iron)
    quad(U,D,V(U.x-s*.86,y-.27,D.z),V(U.x-s*.86,y-.27,U.z),0x513c2d,timber,null,.53)
    beam(e,c,.074,.074,0x768182,iron,6)
   }
  }
 }
 B(x,y-.28,z,w-1.15,.31,d-1.15,border,iron)
 B(x,y-.47,z,w-1.8,.14,d-1.8,0x776558,timber,.73)
 B(x,y+h+.043,z,L+.42,.24,.31,border,iron)
 beam(V(x-R-.19,y+h+.155,z),V(x+R+.19,y+h+.155,z),.138,.138,0x747c78,iron,7,true)
 for(let s of [-1,1])B(x+s*(R+.17),y+h+.18,z,.26,.43,.35,0x646b68,iron)
}
// Flat name plate, never used to add an unverified branch or station exit.
export function plaque(T,parent,location,rot,name,w,h,owner,id,vertical=false){
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas'),ratio=w/h
 canvas.width=vertical?128:768;canvas.height=vertical?768:Math.round(canvas.width/ratio)
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height
 const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#161e1d');g.addColorStop(.33,'#36332a');g.addColorStop(1,'#292925')
 c.fillStyle=g;c.fillRect(0,0,W,H)
 c.strokeStyle='#ad9464';c.lineWidth=3;c.strokeRect(6,6,W-12,H-12)
 c.strokeStyle='#6c6044';c.lineWidth=1;c.strokeRect(12,12,W-24,H-24)
 c.fillStyle='#f4dea6';c.textBaseline='middle';c.textAlign='center';c.shadowColor='#000';c.shadowOffsetY=4;c.shadowBlur=4
 c.font='bold '+Math.floor(vertical?W*.68:H*.61)+'px "Noto Serif CJK SC","Songti SC",serif'
 if(vertical)Array.from(name).forEach((s,i)=>c.fillText(s,W/2,(i+1)*H/(name.length+1)))
 else c.fillText(name,W/2,H*.54,W*.87)
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
 m.position.copy(location);m.rotation.y=-rot;m.name=owner
 if(id!=null)m.userData.occluderId=id
 m.userData.cosmetic=true;parent.add(m);return m
}
// DEM-draped contact field. These patches never participate in movement, picking, or occlusion.
export function contact(T,parent,height,points,h,name,id,strength=.68){
 if(typeof document==='undefined'||points.length<3)return
 const N=160,xs=points.map(a=>a[0]),zs=points.map(a=>a[1])
 const pad=2+h*.18,cast=Math.min(h*.84,14),x0=Math.min(...xs)-pad-cast,z0=Math.min(...zs)-pad-cast*.52
 const w=Math.max(...xs)-x0+pad,d=Math.max(...zs)-z0+pad
 const can=document.createElement('canvas');can.width=N;can.height=N
 const c=can.getContext('2d')
 function draw(x,z,a,blur){
  c.fillStyle='rgba(24,29,27,'+a+')'
  c.filter='blur('+blur+'px)';c.beginPath()
  points.forEach(([u,v],i)=>c[i?'lineTo':'moveTo']((u-x0+x)*N/w,(v-z0+z)*N/d))
  c.closePath();c.fill()
 }
 for(let i=4;i>=1;i--)draw(-cast*i/4,-cast*.51*i/4,.195,1.7+i*1.1)
 draw(0,0,.81,4.6);draw(0,0,.61,1.8)
 const tx=new T.CanvasTexture(can);tx.colorSpace=T.SRGBColorSpace;tx.flipY=false
 const M=new T.MeshBasicMaterial({map:tx,transparent:true,opacity:strength,side:T.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const nx=Math.ceil(w/1.65),nz=Math.ceil(d/1.65),pts=[],uv=[],idx=[]
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   let a=i/nx,b=j/nz,x=x0+a*w,z=z0+b*d;pts.push(x,height(x,z)+.055,z);uv.push(a,b)
   if(i&&j){let k=j*(nx+1)+i;idx.push(k-nx-2,k-nx-1,k,k,k-1,k-nx-2)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeBoundingSphere()
 const m=new T.Mesh(g,M);m.name=name;m.raycast=()=>{};m.userData.cosmetic=true
 if(id!=null)m.userData.occluderId=id
 parent.add(m);return m
}
