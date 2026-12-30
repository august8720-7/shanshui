// Interpret sight lines only. No point, walk test or routing option changes.
// Transparent occluders are composited from two real views, sharing the
// exact camera origin and a narrow scissor around the actual hiker.
import * as T from 'three'
import {canopyCost,crownsAt} from '../src/dot04-canopy-frame.js'

export function clearance(game){
  const {w,ex,R}=game,at=new T.Vector3(),ray=new T.Vector3(),crowns=[]
  let priorX=Infinity,priorZ=Infinity,lastX=Infinity,lastZ=Infinity,opacity=0,last=0
  return ()=>{
    const c=ex.displayCamera
    if(!ex.inFollow||ex.mode!=='walk'||!c?.userData.character||R.moving||!R.lightFX||
      R.vista||R.quality==='eco'||R.classicFrame){
      last=0;R.walkOpacity=0;return false
    }
    at.copy(c.userData.character)
    const {x,y,z}=at
    ray.subVectors(c.position,at)
    ray.range=Math.min(ray.length(),22)
    if(c.isOrthographicCamera)c.getWorldDirection(ray).negate()
    else ray.normalize()
    // A single sight ray can pass between two posts several times during
    // a turn. A continuous roof overhead keeps the same composition active.
    let target=0
    if(w.passage?.near(x,z,9)){
      const overhead=w.passage.firstScreen(x,y,z,0,1,0,8)
      const hit=w.passage.firstScreen(x,y,z,ray.x,ray.y,ray.z,Math.min(13,ray.range))
      if(Number.isFinite(overhead)||hit>.28&&Number.isFinite(hit))target=1
    }
    if(Math.hypot(x-priorX,z-priorZ)>1.6){
      crownsAt(w,x,z,crowns)
      priorX=x;priorZ=z
    }
    const cost=canopyCost(crowns,x,y,z,ray)
    if(cost>(opacity>.05?.069:.125))target=1
    const now=performance.now()
    // A teleport starts a new view. Walking into or out of cover takes
    // several displayed frames, including during a rapid orbit.
    if(!last||(x-lastX)**2+(z-lastZ)**2>16)opacity=target
    else{
      const speed=Math.min(.19,(now-last)/(target?153:241))
      opacity+=Math.max(-speed,Math.min(speed,target-opacity))
    }
    lastX=x;lastZ=z;last=now
    R.walkOpacity=opacity*opacity*(3-2*opacity)
    return opacity>.001
  }
}

// Depth identifies pieces lying in front of the person. Feather the
// transition on the silhouette of those pieces and the nearby floor,
// preserving the eave, handrail and shadows as spatial cues.
export const screenSpace=`
  vec2 coord=.5+.5*q;
  float peeled=textureLod(roomZ,coord,0.).r;
  float seen=textureLod(zbuf,at,0.).r;
  if(peeled<=seen+.000002||peeled>.99999)return intact;
  vec3 underlying=textureLod(room,coord,0.).rgb;
  // q is measured in the rendered person's local footprint, not in
  // screen pixels. Keep aperture shoulders close to the jacket.
  vec2 metres=q*vec2(2.94,3.36);
  vec2 rim=vec2(metres.x,max(0.,abs(metres.y)-.57));
  float fade=1.-smoothstep(.235,1.09,length(rim));
  float cover=smoothstep(.000002,.00009,peeled-seen);
  return mix(intact,underlying,fade*cover*roomOn);`

