import {T} from './craft.mjs'
import {airModel} from '../v15/site/sky-model.js'
import {ridgeAir} from '../v15/site/ridge-air.js'
import {vapourGL} from '../v15/site/vapour.js'

// Use the original crown normals and luminance, not the exfoliation
// swatch. The independent canyon contact layer occupies its spare alpha
// channel, keeping the fragment sampler count within WebGL 2's minimum.
function combinedAtlas(uniforms){
 const crown=uniforms.uCrowns.value,basin=uniforms.hsBasin.value
 const im=crown.image,w=im.width,h=im.height
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d')
 ctx.drawImage(im,0,0)
 const bytes=ctx.getImageData(0,0,w,h).data
 const {data,width,height}=basin.image
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=Math.floor(i*width/w),z=height-1-Math.floor(j*height/h)
   bytes[(i+j*w)*4+3]=data[z*width+x]
 }
 const map=new T.DataTexture(new Uint8Array(bytes.buffer),w,h)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.flipY=true
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter
 map.anisotropy=2;map.generateMipmaps=true;map.needsUpdate=true
 uniforms.uCrowns.value=map
 return map
}

// Obtain the sampler intervals from the loaded grid, including the outer
// coarser rings. Ellipsoids are rooted in the actual ground triangles.
function terrainSampling(mesh){
 const coords=mesh.geometry.attributes.position,size=Math.round(Math.sqrt(coords.count))
 const half=(size-1)/2,spans=[]
 if(coords.getX(half)!==0||!Number.isInteger(half))throw Error('Terrain axis changed')
 for(let i=half;i<size-1;i++){
   const a=coords.getX(i),b=coords.getX(i+1),d=b-a
   const last=spans.at(-1)
   if(last?.d===d)last.b=b
   else spans.push({a,b,d})
 }
 const num=x=>x.toFixed(5)
 const code=spans.map(({a,b,d})=>'clamp(abs(x)-'+num(a)+',.0,'+num(b-a)+')/'+num(d)).join('+')
 const step=spans.map(({b,d})=>'if(abs(x)<'+num(b)+')return '+num(d)+';').join('')
 return `
 uniform highp sampler2D uDensity;
 float gridCoord(float x){return ${half}.+sign(x)*(${code});}
 float stride(float x){${step} return 141.;}
 vec3 slopeHere(vec2 p){
   vec2 u=vec2(gridCoord(p.x),gridCoord(p.y));
   vec2 f=fract(u);
   ivec2 k=ivec2(floor(u));
   float a=texelFetch(uDensity,k,0).r;
   float b=texelFetch(uDensity,k+ivec2(1,0),0).r;
   float c=texelFetch(uDensity,k+ivec2(0,1),0).r;
   float d=texelFetch(uDensity,k+ivec2(1,1),0).r;
   vec2 q=vec2(stride(p.x),stride(p.y));
   if(f.x+f.y<=1.)return vec3(a+dot(f,vec2(b-a,c-a)),vec2(b-a,c-a)/q);
   return vec3(d+dot(1.-f,vec2(c-d,b-d)),vec2(d-c,d-b)/q);
 }`
}
const vert=`
 uniform float uPix;
 uniform vec3 zone;
 uniform sampler2D uHold,uAtlas;
 varying vec4 profile,sunlight,field;
 varying vec3 attenuate,air;
 uint spread(uint i){
    i=(i^(i>>16u))*0x7feb352du;
    i=(i^(i>>15u))*0x846ca68bu;
    return i^(i>>16u);
 }
 vec4 jitter(uint seed){
   return vec4(seed&255u,(seed>>8u)&255u,(seed>>16u)&255u,seed>>24u)/255.;
 }
 void main(){
   gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;
   int edge=int(zone.x);
   vec2 tile=floor(cameraPosition.xz/zone.y)+vec2(float(gl_VertexID%edge),float(gl_VertexID/edge))-zone.x*.5;
   uint seed=spread(uint(int(tile.x))*40013u+uint(int(tile.y))+3025u);
   vec4 r=jitter(seed),s=jitter(spread(seed+67841u)),t=jitter(spread(seed+7821u));
   vec2 xz=(tile+r.xy*1.38-.19)*zone.y;
   xz+=zone.y*.193*sin(xz*.034+xz.yx*.029);
   float radius=length(xz-cameraPosition.xz);
   if(radius>zone.z||max(abs(xz.x),abs(xz.y))>11480.)return;
   if(texture2D(uHold,xz/24576.+.5).r>.49)return;
   vec3 bed=slopeHere(xz);
   vec3 foot=vec3(xz.x,bed.x,xz.y);
   float d=distance(foot,cameraPosition);
   if(d<26.||d>=zone.z)return;
   vec4 cam=viewMatrix*vec4(foot,1.);
   if(cam.z>-.4)return;
   vec4 clip=projectionMatrix*cam;
   if(abs(clip.x)>clip.w*1.18||abs(clip.y)>clip.w*1.33)return;
   float pitch=length(bed.yz),alpine=smoothstep(940.,1680.,bed.x);
   vec3 layer=texture2D(uAtlas,.5+xz*vec2(1.,-1.)/23652.).rgb;
   float soil=texture2D(uRock,(xz+vec2(.117,.191)*bed.x)/173.).g;
   float valley=texture2D(uRock,xz/822.).r;
   float density=.926+.59*(soil-.43)+.33*(valley-.47)-.446*layer.b-.31*alpine;
   density-=.668*smoothstep(.41,1.12,pitch+.246*alpine);
   if(r.z>density||pitch>1.025+.22*s.y)return;
   float grow=smoothstep(38.,79.,d)*(1.-smoothstep(zone.z*.67,zone.z,d));
   float len=clamp((4.64+4.71*s.w+2.89*soil)*(1.-.152*alpine-.24*pitch),2.7,12.63);
   float size=grow*len*(.856+.375*t.z);
   float shade=smoothstep(-1.75,1.31,degrees(asin(uSun.y))+5.-79.*mix(layer.r,layer.g,uDawn));
   vec3 normal=normalize(vec3(-bed.y,1.,-bed.z));
   float light=max(0.,dot(normal,uSun))*.79+.21;
   float forestMix=smoothstep(.236,.74,.41*soil+.29*valley+.30*s.z);
   vec3 tree=foot+vec3(0.,len*(.56+.177*s.x)*grow,0.);
   vec3 dir=normalize(tree-cameraPosition);
   vec4 attenuation=hsAerial(tree,dir,d);
   air=attenuation.rgb*attenuation.a;
   attenuate=vec3(1.-attenuation.a);
   vec4 fog=hsBasinVeil(tree,dir,d);
   air=mix(air,fog.rgb,fog.a);attenuate*=1.-fog.a;
   if(uDawn>.01&&uHaze>.01){
      vec4 vapor=cloudPass(tree,uSun,uTime,.5);
      if(vapor.a>.977)return;
      air=mix(air,vapor.rgb,vapor.a);attenuate*=1.-vapor.a;
   }
   gl_Position=projectionMatrix*viewMatrix*vec4(tree,1.);
   gl_PointSize=clamp(uPix*projectionMatrix[1][1]*size/gl_Position.w,1.,122.);
   profile=vec4(s.xy,forestMix,alpine);
   field=vec4(t.xy,size,d);
   sunlight=vec4((viewMatrix*vec4(uSun,0.)).xyz,light*shade);
 }`
const frag=`
 uniform sampler2D uPines,treeDetail;
 uniform float uDawn;
 varying vec4 profile,sunlight,field;
 varying vec3 attenuate,air;
 uniform mat4 projectionMatrix;
 void main(){
   vec2 q=vec2(2.*gl_PointCoord.x-1.,1.-2.*gl_PointCoord.y);
   float angle=profile.y*6.283;
   mat2 spin=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
   vec2 local=spin*q;
   float end=length(q*vec2(1.+.185*(profile.x-.5),.887+.18*field.y));
   float slim=1.-smoothstep(362.,611.,field.w);
   vec2 uv=(vec2(.493,1.503)+.474*local)/vec2(3.,4.);
   vec4 leaf=texture2D(uPines,uv);
   vec3 bark=texture2D(treeDetail,field.xy+.024*local).rgb;
   vec3 crumbs=texture2D(treeDetail,field.yx+.145*local).rgb;
   float edge=.641+.153*leaf.a+.15*(bark.b-.36)+.056*sin(local.x*6.91+local.y*3.67);
   float pine=profile.w*smoothstep(.083,.49,profile.x);
   vec2 side=vec2(q.x*(.52+.27*profile.y),q.y*.494);
   side.x+=.017*sin(side.y*12.7);
   vec2 fir=(vec2(.5+floor(field.y*2.99),2.5)+side)/vec2(3.,4.);
   vec4 tip=texture2D(uPines,fir);
   if(pine>.365){
     if(abs(side.x)>.49||tip.a<.31)discard;
     leaf=tip;
   }else if(end>edge+.094*(crumbs.b-.54)||leaf.a<.21+.26*slim)discard;
   float form=sqrt(max(0.,1.-dot(q,q)));
   vec3 N=normalize(vec3(q+.286*(bark.rg-.5),form*.832));
   float light=smoothstep(-.263,.98,dot(N,sunlight.xyz));
   float glow=sunlight.w;
   float broad=clamp(.68*profile.z+.42*profile.x-.27*profile.w,0.,1.);
   vec3 base=mix(vec3(.086,.162,.124),vec3(.198,.273,.131),broad);
   vec3 hue=mix(base,base*vec3(.81,.899,1.061),profile.w*.69);
   float branches=dot(leaf.rgb,vec3(.17,.73,.1))/max(.213,leaf.a);
   float level=clamp(.831+.409*(bark.b-.43)+.249*(crumbs.b-.49)+.343*(form-.75)+.873*(branches-.23),.423,1.46);
   vec3 color=hue*level*(.757+glow*(.264+.368*light));
   color+=glow*light*vec3(.118,.112,.053)*(.51+.8*profile.x);
   color=mix(color,color*vec3(.616,.772,1.08)+glow*light*vec3(.097,.054,.019),uDawn);
   gl_FragColor=vec4(color*attenuate+air,1.);
   // Project the front of the crown. Clusters intersect one another in
   // depth; they do not sort as a flat stack of opaque square sprites.
   float d=1./gl_FragCoord.w-.416*form*field.z;
   gl_FragDepth=.5+.5*(-projectionMatrix[2].z+projectionMatrix[3].z/max(.12,d));
 }`
export function canopy(scene,land){
 const mat=land.ground.material,u=mat.uniforms
 const detail=combinedAtlas(u)
 const belt=scene.getObjectByName('远林｜林冠剪影·非实测')
 const old=belt.children[0]
 embroider(belt,mat)
 const source=old.material.uniforms
 const spacing=4.076,width=768
 const n=2*Math.ceil(width/spacing)+4
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.BufferAttribute(new Uint8Array(n*n*3),3))
 const uniforms={...source,treeDetail:{value:detail},zone:{value:new T.Vector3(n,spacing,width)}}
 const material=new T.ShaderMaterial({uniforms,vertexShader:airModel+ridgeAir+vapourGL+terrainSampling(land.ground)+vert,fragmentShader:frag,toneMapped:false})
 const crown=new T.Points(geometry,material)
 crown.name='林冠带 · 落叶与常绿阔叶混生层'
 crown.frustumCulled=false;crown.renderOrder=14
 crown.onBeforeRender=old.onBeforeRender
 belt.add(crown)
 return {crown,detail}
}

function embroider(belt,ground){
 for(const mesh of belt.children){
   const m=mesh.material
   if(!m?.isShaderMaterial||!m.uniforms?.band)continue
   m.vertexShader=m.vertexShader.replace('if(steep>.54+r.w*.57','if(steep>.612+r.w*.553')
    .replace('float wild=1.-smoothstep(.07,.99,atlas.b);','float wild=1.-smoothstep(.117,.997,atlas.b);')
    .replace('float clump=(field-.5)*.69;','float clump=(field-.5)*.52;')
    .replace('clamp(.136+.856*wild+.127*r.w-steep*.31+clump','clamp(.436+.8*wild+.147*r.w-steep*.319+clump')
    .replace('float height=scale*(3.1+6.45*r2.w+2.86*field+farBand*2.67)*clamp(1.05-.435*steep,.48,1.);',`
       float height=scale*(5.9+6.71*r2.w+3.71*field+farBand*3.52)*clamp(1.131-.312*steep,.61,1.);
       float lower=1.-smoothstep(958.,1760.,surf.x);`)
    .replace('mix(.87,1.32,r2.y)','mix(.74,1.16,r2.y)')
    .replace('float vertical=smoothstep(.426,.856,-glance.y);','float vertical=max(lower*.92,smoothstep(.279,.69,-glance.y));')
    .replace('(.32+.68*max(0.,dot(norm,uSun)))','(.21+.79*max(0.,dot(norm,uSun)))')
   m.fragmentShader=m.fragmentShader.replace('float seam=clamp(.112+.395*tiny+.176*softness+.172*(1.-web),.0,.716);',`
       float seam=clamp(.267+.443*tiny+.142*softness+.13*(1.-web),.0,.83);
       park=mix(park,vec3(.207,.291,.178)*(.68+.691*sprite.y)*clamp(length(tint)*.67,.533,1.17),.69);
       canopy*=vec3(.872,.92,.829);`)
   m.needsUpdate=true
 }
 const anchor='col=mix(col,observed,uLayer*smoothstep(95.,434.,r)*valid);'
 ground.fragmentShader=ground.fragmentShader.replace(anchor,`
   if(r>41. && uLayer<.03){
     float lower=1.-smoothstep(880.,1680.,p.y);
     float slope=1.-n.y;
     vec2 basin=mat2(.955,.297,-.297,.955)*xz+vec2(.097,-.071)*p.y;
     vec3 copse=texture2D(uCrowns,basin/421.).rgb;
     vec4 mixedHues=texture2D(uRock,basin/601.);
     vec3 sap=texture2D(uCrowns,(xz+vec2(-.051,.127)*p.y)/291.+.456).rgb;
     float clump=clamp(.58*copse.b+.42*sap.b,0.,1.);
     float vigor=.433*mixedHues.g+.3*outcrop.b+.267*nearR.r;
     float line=smoothstep(.154,.37,slope+.12*bare+.143*(vigor-.49)-lower*.044);
     vec3 needle=normalize(.41*n+vec3((copse.r-.5)*.913,.635,(copse.g-.5)*.971));
     float key=clamp(dot(needle,sun),0.,1.);
     float energy=.14+.86*illum;
     vec3 green=mix(vec3(.082,.149,.121),vec3(.164,.238,.123),lower);
     float variant=smoothstep(.149,.868,.55*vigor+.45*mixedHues.a);
     green*=mix(vec3(.83,.87,.923),vec3(1.19,1.14,1.036),variant);
     vec3 bed=green*(.623+.817*energy)*(.691+.621*clump);
     bed+=vec3(.057,.072,.022)*key*energy*clump;
     bed+=vec3(.021,.027,.054)*(1.-illum);
     bed*=.743+.321*smoothstep(.21,.79,rad.g)+.154*rad.b;
     float offset=smoothstep(53.,182.,r)*(1.-smoothstep(3320.,7300.,r));
     float coverage=offset*(1.-line)*(.54+.328*lower)*(1.-hsRime)*(1.-.82*uDawn);
     col=mix(col,bed,coverage);
     float face=dot(n,sun);
     float ledge=smoothstep(.024,.322,slope)*smoothstep(.45,.83,mixedHues.r+.27*bare);
     col*=1.+offset*(.115*(face-.49)+.236*(rad.g-.633)+.076*(clump-.5)-.057*ledge);
   }
   ${anchor}`)
}
