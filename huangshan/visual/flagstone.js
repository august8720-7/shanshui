import {grainPrint,treadV15} from './material-grain-v15.js'
import {finishMaps,reliefGL} from './alpine-finish.js'
import {weatherMask} from './step-patina.js'
// Shader applied to the same surveyed edge samples. No terrain, route,
// path width, timing or opening decision is inferred from this surface.
export function flagstone(T,paving){
 const patina={value:weatherMask(T)}
 const walker={value:new T.Vector4()},footL={value:new T.Vector4()},footR={value:new T.Vector4()},heading={value:new T.Vector2()}
 paving.userData.setWalker=(hero,cut)=>{
    walker.value.set(hero.position.x,hero.position.y,hero.position.z,hero.visible?(cut?2:1):0)
    const a=hero.rotation.y
    heading.value.set(Math.sin(a),Math.cos(a))
    for(const leg of (hero.userData.feet||[])){
       const entry=leg.s===1?footR:footL
       entry.value.set(.093*leg.s,leg.z+.028,leg.contact,1-.796*leg.fold)
    }
 }
 paving.customProgramCacheKey=()=> 'huangshan-trail-surface-16-shelf-grain'
 paving.onBeforeCompile=s=>{
  Object.assign(s.uniforms,finishMaps(T),{hsPrint:{value:grainPrint(T)},hsPavingMask:patina,hsWalker:walker,hsFootL:footL,hsFootR:footR,hsHeading:heading})
  s.vertexShader='attribute vec3 hsTrail; varying vec3 hsTile; varying vec3 hsTrailPos; varying float hsRailCut;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n hsTile=vec3(hsTrail.xy,mod(hsTrail.z,10.));hsRailCut=step(9.5,hsTrail.z);hsTrailPos=position;')
  s.fragmentShader=reliefGL+'uniform sampler2D hsPlate; uniform sampler2D hsPavingMask,hsPrint; uniform vec4 hsWalker,hsFootL,hsFootR; uniform vec2 hsHeading;\nvarying vec3 hsTile; varying vec3 hsTrailPos; varying float hsRailCut;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   vec3 hsRel=hsTrailPos-hsWalker.xyz;
   // +10 selects a registered railing primitive. UVs, colour, deck, risers,
   // shoulders and the structural foundation never participate in this cut.
   if(hsRailCut>.5&&hsWalker.w>1.5&&hsRel.y>.17){
     // Only section a railing if it lies between the eye and the upper-body
     // silhouette. A world-space radius growing toward the lens deleted the
     // handrail at the screen edge, well away from the character. Project a
     // 0.84 m wide capsule toward the eye instead. The 0.047 m guard covers
     // a rail seen almost end-on without taking out adjacent posts.
     vec3 stalk=vec3(0.,1.086,0.);
     vec3 along=cameraPosition-hsWalker.xyz-stalk;
     float inv=1./max(.008,dot(along,along));
     float t=dot(hsRel-stalk,along)*inv;
     if(t>.064&&t<.999){
       vec3 radial=hsRel-stalk-along*t;
       vec3 up=vec3(0.,1.,0.)-along*(along.y*inv);
       float pivot=dot(radial,up)/max(.012,dot(up,up));
       vec3 outside=radial-up*clamp(pivot,-.606*(1.-t),.393*(1.-t));
       float radius=.42*(1.-t)+.047;
       if(dot(outside,outside)<radius*radius)discard;
     }
   }
   float trRange=length(cameraPosition-hsTrailPos);
   bool nose=hsTile.z<.1&&vColor.g>.552&&vColor.r>.61;
   if((hsTile.z>.1||nose) && trRange<105.){
     // Metre coordinates on the dominant face. In particular, do not project
     // vertical risers from above: that creates long, diagonal streaks.
     bool tread=hsTile.z<1.5||nose;
     bool timber=hsTile.z>4.5||(hsTile.z>1.5&&hsTile.z<2.5);
     bool side=hsTile.z>2.5&&hsTile.z<3.5;
     bool vertical=hsTile.z>2.5&&hsTile.z<4.5;
     vec2 edge=min(hsTile.xy,1.-hsTile.xy);
     vec3 N=inverseTransformDirection(normal,viewMatrix);
     vec3 axisU=vertical&&abs(N.x)>abs(N.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);
     vec3 axisV=vertical?vec3(0.,1.,0.):vec3(0.,0.,1.);
     vec2 pos=vec2(dot(axisU,hsTrailPos),dot(axisV,hsTrailPos));
     vec2 coord=pos+hsTrailPos.y*vec2(.174,.129);
     vec2 twist=mat2(.812,.584,-.584,.812)*coord;
     float fade=1.-smoothstep(45.,100.,trRange);
     float close=1.-smoothstep(6.,32.,trRange);
     vec3 stone=hsRelief(texture2D(hsQuartz,coord*.624).rgb);
     vec3 chert=hsRelief(texture2D(hsLichen,twist*1.364).rgb);
     vec4 mark=texture2D(hsPavingMask,coord*.482);
     vec4 fleck=texture2D(hsPavingMask,twist*1.43);
     float slab=stone.x-.527;
     float stria=chert.x-.508;
     float speck=texture2D(map,coord*2.238).r-.845;
     // The broad mica bands stay fixed at a turn; fine tools and flecks fade
     // with the footprint of a screen pixel, rather than flickering at range.
     vec2 pixel=fwidth(coord);
     float fine=close*(1.-smoothstep(.003,.028,max(pixel.x,pixel.y)));
     float wear=.993+1.127*slab+.952*stria+.56*speck+.52*(fleck.r-.486)+.41*(mark.g-.501);
     float scrape=(1.-smoothstep(.024,.168,tread?edge.x:edge.y))*.58;
     float fissure=mark.a*(.642+.358*smoothstep(-.14,.11,slab));
     float across=tread?edge.y:edge.x;
     float mossEdge=1.-smoothstep(.009,.146,across+slab*.09+stria*.109+.074*(mark.g-.458));
     float drip=mossEdge*smoothstep(-.134,.208,slab+.48*stria+.589*(mark.g-.477));
     vec3 slabCol=diffuseColor.rgb;
     // Both halves of a step share their dressing. Picking the row by height
     // avoids a repeating stripe at a switchback or a change in path bearing.
     vec3 bed=texture2D(hsLichen,vec2(hsTrailPos.y*.483+.317,hsTrailPos.y*.172)).rgb;
     float row=clamp((dot(bed,vec3(.299,.587,.114))-.501)*2.094,-.45,.45);
     float glaze=clamp(1.-.462*mossEdge-.18*scrape,.0,1.);
     if(timber){
        float rim=smoothstep(.019,.366,edge.y);
        vec3 wood=texture2D(hsPlate,vec2(hsTile.y*.325+pos.x*.25,hsTrailPos.y*.196+pos.y*.42)).rgb;
        float timberGrain=sin(54.4*hsTile.y+17.16*stria+3.67*slab+3.98*speck);
        slabCol*=vec3(.971,.937,.894)*(.689+.317*rim)*clamp(.961+.984*(wood.r-.323)+slab*.514+.071*fine*timberGrain,.54,1.35);
        slabCol+=vec3(.028,.018,.014)*smoothstep(.31,.485,edge.y);
     }else{
        if(nose){
           // Existing safety strip: keep the brighter ridge, break up the
           // perfectly uniform pale bar and round off the downhill face.
           float ridge=smoothstep(.0,.26,hsTile.x)*(1.-smoothstep(.46,1.,hsTile.x));
           slabCol*=vec3(.757,.824,.925)*(.79+.21*ridge);
           slabCol+=vec3(.052,.051,.05)*ridge;
           float edgeChip=smoothstep(.471,.748,fleck.r+.617*stria);
           slabCol*=.947-.137*edgeChip+.123*row;
        }else if(tread){
           float under=1.-smoothstep(.0,.089,edge.x+.057*stria);
           float grainLine=sin(205.*coord.y+37.*coord.x+12.44*stria+4.27*speck);
           // Read the lapped stone lips even at 2.5D range; not a new deck.
           slabCol*=vec3(.909,.960,1.003)*(1.-.261*under-.106*scrape+.051*fine*grainLine);
           float traffic=1.-smoothstep(.081,.284,abs(edge.y-.341)+stria*.114+slab*.066);
           float wetStone=clamp(.35+stria+.94*slab+.316*row,.0,.78);
           slabCol=mix(slabCol,slabCol*vec3(.801,.879,.973),wetStone);
           float lip=smoothstep(.019,.058,edge.x)*(1.-smoothstep(.066,.133,edge.x));
           slabCol+=(.009+.020*traffic+.044*lip)*vec3(1.,.964,.865)*glaze;
           float flash=smoothstep(.635,.871,fleck.g+.47*stria);
           slabCol+=vec3(.053,.051,.046)*flash*fine;
        }else if(side){
           // Stagger the retaining courses; chipped light rims right under
           // the upper lip keep the foundation from reading as a solid cube.
           vec2 brick=pos*vec2(1.66,4.826);
           brick.y+=.086*slab;
           brick.x+=.513*mod(floor(brick.y),2.)+.122*stria;
           vec2 uv=abs(fract(brick+.5)-.5);
           float seam=min(uv.x,uv.y*.351);
           float joint=1.-smoothstep(.004,.034,seam);
           float bevel=smoothstep(.016,.034,seam)*(1.-smoothstep(.035,.061,seam));
           float block=fract(34.86*fract(dot(floor(brick),vec2(.0947,.15))));
           float cap=1.-smoothstep(.025,.274,hsTile.y);
           float bed=smoothstep(.408,.968,hsTile.y);
           slabCol*=vec3(.885,.961,1.016)*(.958+.229*(block-.51)-.522*joint+.134*bevel+.147*cap-.442*bed);
           slabCol=mix(slabCol,slabCol*vec3(.801,1.011,.752),bed*.331);
           mossEdge=clamp(.091+.469*joint+.48*mossEdge,.0,1.);drip*=.56;
        }else{
           float under=1.-smoothstep(.012,.209,hsTile.y+.043*stria);
           float base=smoothstep(.676,.998,hsTile.y+.058*slab);
           float polish=smoothstep(.114,.334,hsTile.y)*(1.-smoothstep(.291,.548,hsTile.y));
           vec3 run=texture2D(hsLichen,vec2(coord.x*1.952+hsTrailPos.y*.061,hsTrailPos.y*.333)).rgb;
           float streak=smoothstep(.08,.78,run.r+.45*run.g-.135);
           slabCol*=.847+.226*streak-.152*under*(1.-streak);
           slabCol*=vec3(.849,.941,1.066)*(1.116-.393*under-.211*base+.078*polish);
        }
        slabCol*=clamp(wear-.617*fissure,.256,1.558);
        if(!side){
           vec3 mineralTint=mix(vec3(.799,.896,1.024),vec3(1.156,1.08,.955),.464+.965*row);
           slabCol*=mineralTint;
        }
        float wet=clamp(.391*mossEdge+.552*drip,.0,.915);
        slabCol*=mix(vec3(1.),vec3(.528,.643,.457),wet);
        vec3 moss=vec3(.126,.166,.072)*(.701+1.36*mark.g);
        slabCol=mix(slabCol,moss,drip*.496);
        float pine=smoothstep(.221,.847,fleck.b)*close*mossEdge;
        slabCol=mix(slabCol,vec3(.239,.129,.045)*(1.+.419*speck),pine*.905);
        // Optical micro-bevel. No displacement, no narrowing of usable tread.
        vec2 tilt=stone.yz*.275+mat2(.812,-.584,.584,.812)*chert.yz*.36;
        vec3 slope=axisU*tilt.x+axisV*tilt.y;
        normal=normalize(normal+mat3(viewMatrix)*(slope-N*dot(slope,N))*fade);
     }

     `+treadV15+`
     if(hsWalker.w>.5&&dot(hsRel,hsRel)<2.){
       vec2 axis=vec2(hsHeading.y,-hsHeading.x);
       vec2 q=vec2(dot(hsRel.xz,axis),dot(hsRel.xz,hsHeading));
       vec2 l=(q-hsFootL.xy)/vec2(.134,.214);
       vec2 m=(q-hsFootR.xy)/vec2(.134,.214);
       float a=exp(-dot(l,l))*hsFootL.w*(1.-smoothstep(.074,.296,abs(hsRel.y-hsFootL.z)));
       float b=exp(-dot(m,m))*hsFootR.w*(1.-smoothstep(.074,.296,abs(hsRel.y-hsFootR.z)));
       float baseOccl=exp(-dot(q,q)*4.93)*(1.-smoothstep(.062,.383,abs(hsRel.y)));
       vec3 toSky=vec3(.221,.591,.779);
       vec2 trailShade=hsRel.xz+toSky.xz*(.358-hsRel.y)/toSky.y;
       float softFoot=exp(-dot(trailShade,trailShade)*4.166)*(1.-smoothstep(.049,.674,abs(hsRel.y)));
       slabCol*=max(.118,1.-.67*(a+b)-.37*baseOccl-.177*softFoot);
     }
     diffuseColor.rgb=mix(diffuseColor.rgb,slabCol,fade);
   }
  `)
 }
}
