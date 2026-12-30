// Dot03 · 微澜. This uses the original signed coast approximation, not
// measured water depths. A slower high-level wind is projected into the
// current frame's normal, then into a diffuse, submerged pattern. Existing
// reflection, hull wakes, koi pulses and local shadow are not new decals.
export const waterSetting='uniform float xhTide;'

// Keep the old lit-shore prefix intact and retain the previous treatment
// as a selectable branch. If an author replaces that chunk, yield to them.
export function rippledShallows(previous){
 const marker=' float patchTone='
 if(!previous.includes(marker)||!previous.includes('float waterGlow=')||
    !previous.includes('float current=')||!previous.includes('float shade='))return previous
 const cut=previous.indexOf(marker)
 return previous.slice(0,cut)+'if(xhTide<.5){'+previous.slice(cut)+'}else{'+tide+'}'
}

const tide=`
 // Fade the optical layer before the overview. Work in local transmitter
 // space so the sky and a mirrored roof don't inherit a repeated marble.
 float transmit=(1.-fres)*(1.-aerial);
 float backlit=(1.-night*.84);
 float clearBank=1.-smoothstep(.017,.4,bank);
 vec2 bw=mat2(.873,.487,-.487,.873)*vWorld.xz;
 vec2 crosswind=texture2D(grainTex,bw*vec2(.00263,.00636)+vec2(.00066,-.00019)*clockTime).gb-.49;
 float bend=texture2D(grainTex,bw*vec2(.0062,.0364)+crosswind*.19+vec2(.00055,.0036)*clockTime).g-.48;
 float vein=(waterGlow-.48)*.044+(current-.49)*.025;
 float flood=.052*crosswind.x+.071*crosswind.y+.053*bend+vein;
 vec3 bleach=vec3(.62,.87,.92)*flood;
 vec3 hill=vec3(.003,.001,-.017)*clearBank+vec3(.015,.004,-.01)*crosswind.y;
 result+=(bleach+hill)*(1.-night)*transmit;
 result*=mix(vec3(1.),vec3(.715,.807,.846),transmit*(1.-shade)*backlit);
 // The glint is averaged away for a footprint wider than a ripple;
 // favour the long upwind slope in high, oblique views.
 float pen=length(fwidth(bw));
 float ruffling=(1.-smoothstep(.031,.59,pen))*(1.-aerial);
 float weave=n.x*.79+n.z*.61;
 float soft=smoothstep(.011,.086,abs(weave)+.029*(current-.54));
 float ray=smoothstep(.48,.94,current)*smoothstep(.28,.67,waterGlow);
 float white=(.016+.029*soft)*ray+.043*soft*(.25+.75*max(0.,f));
 result+=vec3(.82,.963,.994)*white*ruffling*shade*(1.-night);
 if(rippleDetail>.5&&nearby<67.&&clearBank>.012){
  // Refract through a shallow optical layer. This is a parallax cue,
  // not a claim about the unseen bed of the lake. View-dependent shift
  // uses a water IOR of 1.333. Do not pan the substrate with the waves.
  vec3 beam=refract(-v,n,.75019);
  float gap=.22+.75*smoothstep(.013,.26,bank);
  vec2 bed=vWorld.xz+gap*beam.xz/max(.32,-beam.y);
  vec2 trace=mat2(.775,.632,-.632,.775)*bed;
  vec2 silk=texture2D(grainTex,trace*vec2(.47,.79)).gb;
  float marl=smoothstep(.215,.76,silk.x*.68+silk.y*.32+.19*bend);
  float limpid=clearBank*(1.-smoothstep(8.,64.,nearby))*transmit*
               smoothstep(.25,.96,f)*(1.-night)*shade*ruffling;
  float silt=(marl-.54)*.066;
  result+=vec3(1.,.86,.47)*silt*limpid;
  float folds=dot(silk-.43,vec2(1.68,-2.21))+.16*clockTime;
  float braid=abs(sin(5.2*trace.y+folds+weave*4.4)+
             .7*cos(8.7*trace.x-.27*clockTime+2.13*bend+3.5*n.x));
  float lit=(1.-smoothstep(.016,.31,braid))*(current*.8+.2);
  result+=vec3(.63,.794,.6)*max(.0,lit-.088)*.073*limpid;
 }
`
