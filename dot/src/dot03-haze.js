import {upperAir05} from './dot05-atmosphere.js'
// Lake air, haze layers and high cirrus. The source panorama remains the
// original Park01 horizon; a second much thinner layer follows the wind.
// Every value in these functions uses the source renderer's display-space
// convention. No LUT, stock HDR image or post-render compositing is used.
export const domeColour=`
const float PI=3.14159265359;
uniform vec3 sun,haze,zenith,sunColor;
uniform float night,gold,exposure,clockTime,skyAlt,heading,season;
uniform sampler2D clouds,grainTex;
vec3 heavens(vec3 d){
 float a=atan(d.x+1.e-8,-d.z);
 float h=asin(clamp(d.y,0.,1.));
 float ay=mix(0.,skyAlt,smoothstep(0.,.094,h));
 vec2 uv=vec2(fract(.6+(a-heading)/6.2831853+.000027*clockTime),max(.003,(h-ay)/1.570796));
 vec3 base=textureLod(clouds,uv,0.).rgb;
 float ds=clamp(dot(sun,d),0.,1.);
 float sunward=pow(ds,4.2);
 float altitude=clamp(d.y,0.,1.);
 float high=clamp(pow(altitude,.485)*1.2,0.,1.);
 float l=dot(base,vec3(.26,.6,.14));
 vec3 day=mix(haze,zenith,high);
 vec3 sky=mix(day,base,.592);
 vec2 pu=d.xz/(.098+altitude)*vec2(.068,.116);
 pu.x+=pu.y*.167+clockTime*.00048;
 vec3 cirrus=texture2D(grainTex,pu).rgb;
 vec3 veil=texture2D(grainTex,pu*2.93+vec2(.1,.017)*cirrus.bg).rgb;
 float ice=smoothstep(.409,.803,.6*cirrus.r+.21*cirrus.g+.19*veil.b);
 float field=smoothstep(.481,.819,.45*cirrus.r+.41*veil.b+.14*veil.g);
 float cl=smoothstep(.62,.934,l)*(.87+.13*field);
 vec3 cloudTone=mix(vec3(.59,.67,.716),vec3(1.,.959,.882),smoothstep(.251,.807,veil.r*.49+cirrus.g*.51));
 cloudTone=mix(cloudTone,cloudTone*vec3(1.04,.793,.568),gold*(.19+.81*sunward));
 sky=mix(sky,cloudTone,cl*.24+ice*.41+field*.166);
 sky=mix(sky,mix(haze,vec3(1.064,.725,.382),.91),gold*exp(-h*3.16)*(.12+.54*sunward));
 float air=exp(-altitude*5.6);
 sky+=vec3(.013,.02,.031)*air;
 float scatter=.088*pow(ds,9.5)+.11*pow(ds,102.)+.22*pow(ds,2060.);
 sky+=mix(sunColor,vec3(1.,.892,.655),.25)*scatter;
 // Soft horizon, blue hour gradients and a restrained, distinct lunar disc.
 vec3 nocturne=mix(vec3(.058,.102,.17),vec3(.231,.305,.382),pow(1.-altitude,2.39));
 nocturne+=vec3(.57,.66,.829)*(smoothstep(.42,.963,l)*.419+.139*pow(ds,42.)+.166*pow(ds,513.));
 nocturne+=vec3(.017,.023,.034)*(ice+field*.56);
 sky=mix(sky,nocturne,night);
 float disc=smoothstep(.999928,.999965,ds);
 vec3 source=mix(vec3(1.23,1.134,.936),vec3(.946,.976,1.008),night);
 sky=mix(sky,source,disc);
 float glint=max(gold,night)*max(.43,pow(ds,8.));
 float rim=mix(smoothstep(-.033,.115,d.y),smoothstep(-.095,.021,d.y),glint);
 sky=mix(haze,sky,rim);
 ${upperAir05}
 if(season>2.5)sky=mix(sky,haze*(.91+.079*l+.06*ice),.39*(1.-gold*.53));
 return sky;
}
`

export const valleyAir=`
 // Near structures keep contrast. At the horizon several green-grey layers
 // separate the real terrain ridges. Low mist thickens gently near water.
 float high=exp(-max(0.,lodEye.y-35.)*.00085);
 float skyHeight=max(0.,vWorld.y);
 float facing=pow(max(0.,dot(sun,-view)),4.);
 float trough=exp(-skyHeight*.024);
 vec2 qHaze=vWorld.xz*.00067;
 float ribbons=texture2D(grainTex,qHaze).r;
 float d=distanceToEye*hazeDensity*high;
 float mist=1.-exp(-max(.0,d-.004)*(.862+.30*trough+.19*ribbons));
 float nearVeil=(1.-exp(-max(.0,d-.008)*4.85))*exp(-d*.43)*.114*trough;
 mist+=nearVeil*(1.-night*.8);
 vec3 air=mix(haze,vec3(.519,.667,.742),(.30+.12*gold)*(1.-night));
 air+=mix(vec3(.047,.048,.043),vec3(.104,.061,.024),gold)*facing*(1.-night);
 vec3 distant=mix(vec3(.172,.281,.264),vec3(.19,.283,.32),smoothstep(13.,122.,skyHeight));
 float wooded=smoothstep(372.,2357.,distanceToEye)*smoothstep(7.,94.,skyHeight)*(1.-night);
 col=mix(col,distant,wooded*.376);
 col=mix(col,air,clamp(mist,0.,.992));
 if(gold>.01)col+=vec3(.048,.026,.008)*facing*gold*(1.-mist);
 float fade=smoothstep(3900.,7440.,length(vWorld.xz));
 col=mix(col,haze,fade);
`
