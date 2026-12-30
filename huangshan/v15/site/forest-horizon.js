import {canopyWindow} from './canopy-window.js'
import {vapourGL} from './vapour.js'
import {airModel} from './sky-model.js'
import {ridgeAir} from './ridge-air.js'
// Outer forest. The coarse cards are physical canopy clusters, not surveyed trees.
// Each stem is anchored in world coordinates on the SAME GLO-30 triangle as height().
// The two sliding kernels have a bound independent of the extent of the map.
export function forestHorizon({T,scene,n,g,h,trees,pines,lite,uniforms}){
 const field=new T.DataTexture(h,n,n,T.RedFormat,T.FloatType)
 field.magFilter=field.minFilter=T.NearestFilter
 field.generateMipmaps=false;field.needsUpdate=true
 const group=new T.Group(),pixel=new T.Vector2(),uPix={value:512}
 group.name='远林｜林冠剪影·非实测';scene.add(group)
 // The coordinate lookup is generated from the grid file, not a fitted curve.
 const center=(n-1)/2,intervals=[]
 for(let i=center;i<n-1;i++){
   let d=g[i+1]-g[i],prev=intervals[intervals.length-1]
   if(prev&&prev.d===d)prev.b=g[i+1]
   else intervals.push({a:g[i],b:g[i+1],d})
 }
 if(g[center]!==0||g.some((x,i)=>Math.abs(x+g[n-1-i])>1e-4))throw Error('地形网格不对称')
 const code=intervals.map(({a,b,d})=>'clamp(w-'+Number(a).toFixed(5)+',0.,'+(b-a).toFixed(5)+')/'+Number(d).toFixed(5)).join('+')
 const slopeCode=intervals.map(({a,b,d})=>'if(w<'+Number(b).toFixed(5)+')return '+Number(d).toFixed(5)+';').join('')
 const common={uRock:uniforms.uRock,hsVapour:uniforms.hsVapour,uTime:uniforms.uTime,uDensity:{value:field},uPines:{value:pines},uHold:{value:trees.coarse},
  uAtlas:uniforms.uAtlas,uSun:uniforms.uSun,uDawn:uniforms.uDawn,uHaze:uniforms.uHaze,
  uAlt:uniforms.uAlt,uSat:uniforms.uLayer,uPix}
 const vertexShader=airModel+ridgeAir+vapourGL+String.raw`
  uniform highp sampler2D uDensity,uHold,uAtlas;
  uniform float uPix,uSat;
  uniform vec4 band;
  uniform int cells;
  varying vec3 tint,veil;
  varying vec3 sprite;
  varying vec4 twist;
  varying vec2 hsCrownLens;
  uint bits(uint x){
    x=(x^(x>>16u))*0x7feb352du;
    x=(x^(x>>15u))*0x846ca68bu;
    return x^(x>>16u);
  }
  float fi(float v){float w=abs(v);return ${center}.+sign(v)*(${code});}
  float stepGrid(float w){ ${slopeCode} return 140.;}
  vec3 surface(vec2 xz){
    vec2 a=vec2(fi(xz.x),fi(xz.y));
    ivec2 b=ivec2(floor(a));
    vec2 uv=fract(a);
    float s=texelFetch(uDensity,b,0).r;
    float e=texelFetch(uDensity,b+ivec2(1,0),0).r;
    float t=texelFetch(uDensity,b+ivec2(0,1),0).r;
    float f=texelFetch(uDensity,b+ivec2(1,1),0).r;
    bool first=uv.x+uv.y<=1.;
    float y=first?s+(e-s)*uv.x+(t-s)*uv.y:f+(t-f)*(1.-uv.x)+(e-f)*(1.-uv.y);
    vec2 delta=first?vec2(e-s,t-s):vec2(f-t,f-e);
    return vec3(y,delta/vec2(stepGrid(abs(xz.x)),stepGrid(abs(xz.y))));
  }
  void main(){
    gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.;
    vec2 index=floor(cameraPosition.xz/band.x)+vec2(float(gl_VertexID%cells),float(gl_VertexID/cells))-float(cells)/2.;
    uint seed=bits(uint(int(index.x))*40009u+uint(int(index.y))+777u);
    vec4 r=vec4(seed&255u,(seed>>8u)&255u,(seed>>16u)&255u,seed>>24u)/255.;
    uint bseed=bits(seed+9872543u);
    vec4 r2=vec4(bseed&255u,(bseed>>8u)&255u,(bseed>>16u)&255u,bseed>>24u)/255.;
    uint cseed=bits(bseed+118387u);
    vec4 r3=vec4(cseed&255u,(cseed>>8u)&255u,(cseed>>16u)&255u,cseed>>24u)/255.;
    vec2 xz=(index+r.xy*1.84-.42)*band.x;
    xz+=band.x*.346*sin(index.xy*.48+index.yx*.194);
    float run=length(xz-cameraPosition.xz);
    if(run>=band.z||max(abs(xz.x),abs(xz.y))>11500.)return;
    vec3 surf=surface(xz);
    float d=length(vec2(cameraPosition.y-surf.x,run));
    if(d<band.y||d>band.z||uSat>.5)return;
    vec4 base=viewMatrix*vec4(xz.x,surf.x,xz.y,1.);
    if(base.z>-.6)return;
    vec4 clip=projectionMatrix*base;
    if(abs(clip.x)>clip.w*1.071||abs(clip.y)>clip.w*1.14)return;
    float steep=length(surf.yz);
    if(steep>.54+r.w*.57||texture2D(uHold,xz/24576.+.5).r>.5)return;
    vec3 atlas=texture2D(uAtlas,.5+xz*vec2(1.,-1.)/23652.).rgb;
    float wild=1.-smoothstep(.07,.99,atlas.b);
    float field=.5+.211*sin(.039*xz.x+.017*xz.y+2.56*sin(.068*xz.y))+
                       .211*sin(.047*xz.y-.016*xz.x+.82*cos(.077*xz.x))+
                       .16*sin(.135*xz.y+.081*xz.x);
    float clump=(field-.5)*.69;
    float hold=clamp(.136+.856*wild+.127*r.w-steep*.31+clump,0.,1.);
    if(r.z>hold)return;
    float farBand=smoothstep(9.,19.,band.x);
    float halo=1.-smoothstep(1450.,2990.,uAlt);
    float scale=halo*smoothstep(band.y,band.y+band.w,d)*(1.-smoothstep(.74*band.z,band.z,d));
    float height=scale*(3.1+6.45*r2.w+2.86*field+farBand*2.67)*clamp(1.05-.435*steep,.48,1.);
    float rot=(r2.z-.5)*.622;
    twist=vec4(cos(rot),sin(rot),mix(.87,1.32,r2.y)*(r3.w>.54?1.:-1.),.0);
    float size=uPix*projectionMatrix[1][1]*height/(-base.z);
    if(size<.83)return;
    vec3 norm=normalize(vec3(-surf.y,1.,-surf.z));
    float cutoff=mix(atlas.r,atlas.g,uDawn)*79.-5.;
    float hit=smoothstep(-1.8,1.68,degrees(asin(uSun.y))-cutoff);
    float lit=hit*(.32+.68*max(0.,dot(norm,uSun)));
    float ambient=clamp( .775+.223*r3.x+.098*r3.y+.261*field,.71,1.23);
    ambient*=.92+.08*lit;
    twist.w=clamp(log2(433./max(size,1.))-.143,1.94,5.16);
    vec3 glance=normalize(vec3(xz.x,surf.x,xz.y)-cameraPosition);
    vec3 top=vec3(xz.x,surf.x+.52*height,xz.y);
    vec4 clear=hsAerial(top,glance,d);
    vec3 foliage=mix(vec3(.877,.947,.985),vec3(1.136,1.123,.962),lit);
    foliage=mix(foliage,mix(vec3(.538,.644,.781),vec3(1.182,.833,.571),lit),uDawn);
    float localGreen=.831+.315*r3.x+.093*(field-.5);
    foliage*=mix(vec3(1.026,.911,1.036),vec3(.969,1.104,.947),localGreen);
    vec3 indirect=mix(vec3(.026,.037,.032),vec3(.021,.029,.039),uDawn);
    tint=ambient*foliage*(1.-clear.a);
    veil=clear.rgb*clear.a+indirect*(1.-.83*lit);
    vec4 fog=hsBasinVeil(top,glance,d);
    veil=mix(veil,fog.rgb,fog.a);
    tint*=1.-fog.a;
    if(uDawn>.01&&uHaze>.01){
      vec4 cloud=cloudPass(vec3(xz.x,surf.x+.55*height,xz.y),uSun,uTime,.5);
      if(cloud.a>.963)return;
      veil=mix(veil,cloud.rgb,cloud.a);tint*=1.-cloud.a;
    }
    sprite=vec3(min(2.,floor(r2.x*3.)),lit,.153+.216*smoothstep(3.6,11.4,size)+.043*r3.z);
    float vertical=smoothstep(.426,.856,-glance.y);
    float tiny=1.-smoothstep(2.4,8.9,size);
    hsCrownLens=vec2(vertical,tiny);
    gl_Position=projectionMatrix*(base+viewMatrix*vec4(0.,height*.337,0.,0.));
    gl_PointSize=min(69.,size);
  }`
 const fragmentShader=String.raw`
   uniform sampler2D uPines;
   uniform float uDawn;
   varying vec3 tint,veil,sprite;
   varying vec4 twist;
  varying vec2 hsCrownLens;
   void main(){
     vec2 q=vec2(gl_PointCoord.x,1.-gl_PointCoord.y);
     q=mat2(twist.x,twist.y,-twist.y,twist.x)*(q-.5);
     q.x*=twist.z;
     q.x*=.936+.146*smoothstep(-.34,.365,q.y);
     if(any(greaterThan(abs(q),vec2(.499))))discard;
     q+=.5;
     q=clamp(q,.005,.995);
     vec2 uv=(vec2(sprite.x,2.)+.021+.958*q)/vec2(3.,4.);
     vec4 leaf=textureLod(uPines,uv,twist.w);
     // Reuse the top-painted tile of the current atlas when looking down.
     // Side and overhead coverage blend in the same constant-cost draw.
     // Economy stays on one lookup; there is no added texture or geometry.
     float topWeight=hsCrownLens.x*(.941-.416*hsCrownLens.y);
     #ifndef HS_ECONOMY
      if(topWeight>.014){
        vec2 topUV=(vec2(.021,1.021)+.958*clamp(vec2(q.x,.943*(q.y-.5)+.5),.012,.988))/vec2(3.,4.);
        vec4 overhead=textureLod(uPines,topUV,min(5.16,twist.w+.243));
        leaf=mix(leaf,overhead,topWeight);
      }
     #endif
     float tiny=hsCrownLens.y;
     float softness=hsCrownLens.x;
     if(leaf.a<sprite.z*(1.-.188*softness))discard;
     vec3 canopy=leaf.rgb*tint/max(leaf.a,.285);
     float crown=smoothstep(.24,.965,q.y);
     float top=smoothstep(.47,.994,q.y);
     float web=smoothstep(sprite.z,min(.95,sprite.z+.467),leaf.a);
     float needles=dot(leaf.rgb,vec3(.267,.67,.063))/max(.286,leaf.a);
     float small=smoothstep(.112,.467,needles);
     float counter=smoothstep(.17,.78,crown+.183*(q.x-.49));
     canopy*=.63+.292*crown+.113*web+.08*small;
     canopy*=mix(vec3(.897,.966,1.011),vec3(1.05,1.04,.917),sprite.y*counter);
     float glow=top*sprite.y*small*(.595+.405*web);
     canopy+=vec3(.07,.058,.034)*glow*clamp(length(tint)*.62,0.,1.03)*(1.+1.15*uDawn);
     float sideShade=clamp(.203+.69*sprite.y+.342*small,.0,1.);
     vec3 shade=mix(vec3(.074,.119,.123),vec3(.139,.204,.139),sideShade);
     vec3 park=shade*clamp(length(tint)*.588,.473,1.12);
     // At the subpixel end the optical mean returns to a darker planted
     // band, not a black freckle. Roots blend into the registered green.
     float seam=clamp(.112+.395*tiny+.176*softness+.172*(1.-web),.0,.716);
     canopy=mix(canopy,park,seam);
     if(uDawn>.021){
       // A sun-facing needle lobe shifts the tips, not the whole canopy.
       // Low silhouette trees recede into the airborne light, not charcoal.
       float filament=smoothstep(.672,.998,crown)*smoothstep(.137,.395,needles);
       float edge=filament*pow(sprite.y,.68)*(1.-.48*tiny)*uDawn;
       canopy+=vec3(.104,.059,.022)*edge;
       canopy+=vec3(.019,.029,.043)*uDawn*(1.-sideShade)*softness*web;
     }
     gl_FragColor=vec4(canopy+veil,1.);
   }`
 const clips=[]
 for(let band of lite?[[9.17,207,1180,105],[19.8,929,2280,223]]:[[7.16,327,1510,140],[17.87,1140,3190,326]]){
   const cells=2*Math.ceil(band[2]/band[0])+2
   const geom=new T.BufferGeometry()
   geom.setAttribute('position',new T.BufferAttribute(new Uint8Array(3*cells*cells),3))
   const mat=new T.ShaderMaterial({defines:lite?{HS_ECONOMY:1}:{},uniforms:{...common,band:{value:new T.Vector4(...band)},cells:{value:cells}},vertexShader,fragmentShader,toneMapped:false})
   const obj=new T.Points(geom,mat)
   clips.push(canopyWindow(T,{g,h,geom,band,cells}))
   obj.name='林冠带｜'+band[1]+'–'+band[2]+' m';obj.frustumCulled=false;obj.renderOrder=16
   obj.onBeforeRender=renderer=>{uPix.value=renderer.getDrawingBufferSize(pixel).y*.5}
   group.add(obj)
 }
 return (alt,camera)=>{
   group.visible=alt<(lite?2060:2940)&&uniforms.uLayer.value===0
   if(group.visible&&camera)for(let clip of clips)clip(camera)
 }
}

