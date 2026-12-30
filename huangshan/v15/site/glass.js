// Reflections reference the enclosing DEM skyline. Curtains and lobby glow are
// an architectural interpretation, not surveyed interiors or availability.
import {hotels,width,bands} from './window-field.js'
export function glassTexture(T){
 const bytes=Uint8Array.from(atob(bands),s=>s.charCodeAt(0))
 const t=new T.DataTexture(bytes,width,hotels.length,T.RGFormat)
 t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping
 t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
export function paneCode(k,w){
 if(k!==11&&k!==12)return k
 let row=0,dist=1e9
 for(let i=0;i<hotels.length;i++){
    const a=hotels[i],d=(w.x-a[0])**2+(w.z-a[1])**2
    if(d<dist){dist=d;row=i}
 }
 const variation=Math.sin(w.x*17.92+w.y*31.337+w.z*76.15)*1153.243
 return k+(row+.05+.9*(variation-Math.floor(variation)))/32
}
export const glassGL=String.raw`
   // Normalised per-pane UVs. The view-dependent silhouette uses the
   // reflected world direction, not a single gradient repeated on every pane.
   vec3 en=normalize(vViewPosition);
   vec3 N=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
   float fres=pow(clamp(1.-abs(dot(N,en)),.0,1.),4.);
   vec3 rr=inverseTransformDirection(reflect(-en,N),viewMatrix);
   float az=atan(rr.x,-rr.z)*.159154943;
   float alt=asin(clamp(rr.y,-1.,1.));
   float code=fract(hsUV.z)*32.;
   float random=fract(code);
   float row=(floor(code)+.5)/12.;
   vec2 profile=texture2D(hsGlass,vec2(az,row)).rg;
   float hill=kind==4?.06:(profile.r*81.-18.)*.0174532925;
   vec4 treetop=texture2D(hsDetail,vec2(az*2.43,hsNative.y*.012));
   hill+=(treetop.g-.5)*.074+.008*grit+.012*(random-.5);
   float ridge=smoothstep(-.012,.013,alt-hill);
   float valley=smoothstep(-.47,.19,alt);
   float edge=smoothstep(.0,.082,min(min(m.x,1.-m.x),min(m.y,1.-m.y)));
   vec3 grove=mix(vec3(.018,.043,.039),vec3(.113,.142,.156),.57*valley+.26*profile.g);
   grove*=.74+.44*treetop.g+.21*treetop.r;
   vec3 earlySky=mix(vec3(.619,.651,.589),vec3(.23,.42,.553),smoothstep(-.021,.42,alt));
   earlySky*=.86+.052*treetop.r+fres*.39;
   vec3 outside=mix(grove,earlySky,ridge);
   float ambient=.65+.41*random;
   float glint=.043*pow(max(0.,dot(rr,normalize(vec3(.29,.44,.81)))),7.);
   float paneRim=.36+.64*edge;
   vec2 p=m+vec2(en.x*.142,en.y*.091)*mix(.9,.22,fres);
   if(kind==11){
     float open=.11+.32*random;
     float drape=1.-smoothstep(open-.017,open+.017,min(p.x,1.-p.x)+.021*cos(p.y*5.+random));
     float seam=hsBand(p.x*(21.+4.*random)+.7*p.y,.19);
     float linen=.65+.132*sin(84.*p.x+2.*p.y)+.09*seam;
     vec3 cloth=mix(vec3(.372,.321,.238),vec3(.455,.516,.482),random)*linen;
     float valance=1.-smoothstep(.891,.932,m.y);
     vec3 interior=mix(tone*vec3(.407,.581,.534),cloth,drape*.82)*(.6+.4*valance)*(.60+.60*random);
     tone=interior;
     refl=outside*(.34+.73*fres)+vec3(glint)+cloth*drape*(.049+.108*random);
     float bay=smoothstep(.72,.757,random)*(1.-smoothstep(.813,.873,random));
     refl+=vec3(.165,.096,.05)*bay*drape;
   }else if(kind==12){
     vec2 v=(p-.5)*vec2(1.,.71);
     float channel=1.-smoothstep(.14,.25,abs(v.x));
     float lintel=smoothstep(.205,.289,v.y);
     float band=hsBand(p.x*9.5,.092);
     vec3 wood=mix(vec3(.067,.037,.022),vec3(.175,.089,.043),band)*ambient;
     vec3 interior=mix(wood,vec3(.053,.048,.04),.78*channel);
     vec3 lights=vec3(.254,.127,.04)*exp(-59.*abs(v.y-.174))*mix(.56,1.,band);
     lights+=vec3(.171,.106,.043)*exp(-length(v-vec2(.17,.09))*17.);
     tone=mix(interior,wood*.68,lintel)*.65;
     refl=outside*(.237+.84*fres)+lights+.018*vec3(.83,.53,.33);
     refl+=vec3(.019,.018,.015)*smoothstep(.002,.03,p.y)*smoothstep(-.002,.023,.15-p.y);
   }else{
     tone*=mix(vec3(.47,.68,.71),vec3(.76,.91,.958),valley);
     refl=outside*(.29+.65*fres);
   }
   tone*=paneRim;refl*=paneRim;
   rough=.24+.087*random;metallic=.21;
`
