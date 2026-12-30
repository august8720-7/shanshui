// Retain the hand-authored needles, roots and rock faces as visual assets.
// Their only contact with the travel network is to keep plants off paths.
import {T,tau} from './craft.mjs'
import {locations} from './routes.mjs'
import {grove,boughs} from '../source/h-grove.mjs'
import {granite} from '../source/h-granite.mjs'
import {exposedRoots,pineDetail} from '../source/h-roots.mjs'
import {daylight} from '../source/h-weather.mjs'
import {shelter} from '../source/h-shelter.mjs'

function rng(s){return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296)}
function maker(T){
  const xyz=[],rgb=[],v=(x,y,z)=>new T.Vector3(x,y,z)
  function tri(a,b,c,col,f=.72){
    xyz.push(...a.toArray(),...b.toArray(),...c.toArray())
    for(const k of [f,1,.89])rgb.push(col.r*k,col.g*k,col.b*k)
  }
  function limb(a,b,r,s,col,k=7){
    const d=b.clone().sub(a).normalize(),u=d.clone().cross(Math.abs(d.y)<.9?v(0,1,0):v(1,0,0)).normalize(),w=d.clone().cross(u)
    const ray=i=>u.clone().multiplyScalar(Math.cos(i*tau/k)).addScaledVector(w,Math.sin(i*tau/k))
    for(let i=0;i<k;i++){
      const x=ray(i),z=ray(i+1),p=a.clone().addScaledVector(x,r),q=a.clone().addScaledVector(z,r),t=b.clone().addScaledVector(x,s)
      const color=col.clone().multiplyScalar(i%2?.74:1)
      tri(p,q,t,color);tri(q,b.clone().addScaledVector(z,s),t,color)
    }
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    g.computeVertexNormals();return g
  }
  return {tri,limb,finish,v}
}

// 【推断】Granite follows the local slope. Take the two vertical projections
// in metres and blend them through the prow of the rock. Thin rain streaks
// collect under its brow. Keep the observed winter and satellite blends.
function surface(land){
 const mat=land.ground.material
 mat.uniforms.hsBasin={value:null}
 mat.uniforms.hsBasinAt={value:new T.Vector2()}
 const pass='col=mix(col,observed,uLayer*smoothstep(95.,434.,r)*valid);'
 if(!mat.fragmentShader.includes(pass))throw Error('Missing terrain material')
 mat.fragmentShader='uniform vec2 hsBasinAt;\n'+mat.fragmentShader.replace(pass,`
   vec2 hollow=(p.xz-hsBasinAt)/320.+.5;
   if(max(abs(hollow.x-.5),abs(hollow.y-.5))<.495){
     col*=1.-texture2D(uCrowns,hollow).a*vec3(.61,.54,.46)*(1.-uLayer);
   }
   if(r<3270. && uLayer<.1){
      vec3 weights=pow(abs(n),vec3(3.1));
      weights/=dot(weights,vec3(1.));
      vec2 turns=vec2(nearR.r-.5,outcrop.r-.5);
      vec2 axisX=vec2(p.z-.16*p.y,p.y+.16*p.z);
      vec2 axisZ=vec2(p.x+.09*p.y,p.y-.09*p.x);
      vec4 cliffs=(weights.x*texture2D(uRock,axisX*vec2(.044,.011)+.051*turns)
                 +weights.z*texture2D(uRock,axisZ*vec2(.037,.013)+.037*turns)
                 +weights.y*texture2D(uRock,xz/33.));
      float vein=cliffs.r*.58+cliffs.b*.42;
      float crack=1.-smoothstep(.012,.055,abs(vein-.46));
      float damp=smoothstep(.37,.63,.48*cliffs.g+.38*nearR.g+.14*cliffs.a);
      float high=smoothstep(975.,1450.,p.y);
      float cleft=smoothstep(.13,.49,slope+.094*high+.11*(region.g-.5));
      float mixIn=cleft*(1.-smoothstep(1600.,3270.,r))*(1.-.88*hsRime);
      vec3 stoneShade=(1.038+.68*(cliffs.r-.495)-.128*crack-.123*damp)*vec3(1.06,1.027,.991);
      col*=mix(vec3(1.),stoneShade,mixIn);
      vec3 granite=mix(vec3(.262,.273,.26),vec3(.605,.573,.512),.52*cliffs.r+.48*nearR.g);
      granite*=max(.53,1.17-.18*damp-.21*crack+.211*(cliffs.a-.47));
      granite*=vec3(.464,.621,.78)*shade+vec3(.795,.675,.44)*illum;
      col=mix(col,granite,mixIn*(1.-uDawn)*(.25+.39*high)*(1.-smoothstep(560.,1350.,r)));
      if(r<188.){
        vec4 ground=texture2D(uRock,(p.xz+vec2(.027,.341)*p.y)/12.7);
        float litter=smoothstep(.3,.72,.33*cliffs.b+.31*nearR.r+.36*ground.g);
        vec3 mottle=mix(vec3(.86,.72,.57),vec3(.74,.946,.824),litter);
        mottle*=.89+.19*ground.a+.37*(ground.r-.47);
        col*=mix(vec3(1.),mottle,(1.-smoothstep(108.,188.,r))*(1.-cleft)*(1.-hsRime));
      }
   }
   ${pass}`)
 mat.needsUpdate=true
}

export function mountains({land,scene,sites,graph,wind}){
 const kit={T,land,scene,sites,graph,height:land.height}
 grove(kit,wind)
 boughs(kit,wind)
 daylight(scene,{value:new T.Vector4(-1,0,.00225,.53)})
 surface(land)
 const rock=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91})
 const leaf=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 const shoulder=granite(kit,maker,rng,rock,leaf)
 const roots=exposedRoots(kit)
 pineDetail(kit,maker,rng,leaf)
 shelter(kit)
 const [x,z]=locations.get('西海大峡谷').xz
 return {shoulder,frame(camera,target,mode){
   roots?.(camera)
   shoulder.visible=mode!=='over'&&Math.hypot(x-target.x,z-target.z)<540
 }}
}
