// West Lake · dressed stone fit, measured in PROJECT metres only.
// The original terrace and every triangle, UV, pivot and path remain untouched.
// Distances, tones and joinery below describe a new illustrative design.
const slabSpec=[
 // id, exact host name, centre, regular octagon, orientation, primary stone
 // length/width, secondary border width, sandstone warmth, layout variant
 ['fountain','湖滨 · 三公园观景坪',1376.9,-1264.5,11.35,Math.PI/8+1.021,.84,.43,.96,-.38,0],
 ['lei','夕照山 · 塔前平台',290.6,1232.2,43,Math.PI/8,1.54,.71,1.44,.46,1],
 ['bao','宝石山 · 塔基',132.32,-2033.27,11.74,Math.PI/8,.98,.42,.73,.24,2],
 ['bell','净慈寺 · 钟亭庭院',187.6,1504.2,17.7,Math.PI/8,1.08,.57,1.16,.44,1],
 ['peaks','洪春桥 · 双峰插云',-2308.37,-546.4,8.8,Math.PI/8,.72,.39,.86,-.24,0],
 ['yue','岳庙 · 门庭',-1168.24,-1032.08,17.63,.29+Math.PI/8,1.13,.49,1.23,.20,1],
 ['wushan','吴山 · 城隍阁前',1725.98,677.86,32.2,Math.PI/8+.404,1.42,.66,1.3,-.19,2],
 ['hu','湖心亭 · 石坪',-224.5,-397.2,13.25,.26,1.08,.53,1.02,-.36,2],
 ['stele','苏堤 · 碑亭坪',-845,-128,5.93,-.25+Math.PI/8,.81,.44,.69,-.22,0]
]
export const stoneSites=Object.freeze(slabSpec.map(Object.freeze))
export const stoneByName=new Map(stoneSites.map(spec=>[spec[1],spec]))
export const ashlarHead=`
uniform vec4 xh05StoneOrigin;
uniform vec4 xh05StoneFrame;
uniform vec4 xh05StoneStyle;
// signed projection to the nearest of the eight octagonal sides
float xh05Oct(vec2 p){return max(max(abs(p.x),abs(p.y)),dot(abs(p),vec2(.70710678118655)));}
float xh05Hash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
vec2 xh05Rotate(vec2 v,vec2 axis){return vec2(dot(v,axis),dot(v,vec2(-axis.y,axis.x)));}
float xh05Edge(float d,float lo,float hi,float pix){return 1.-smoothstep(lo-max(.0009,pix*.33),hi+pix*.53,d);}
vec3 xh05Dressed(vec3 pt,vec3 n,vec3 oldSurface,vec3 base,float dist,out float bump){
 float gainNear=1.-smoothstep(77.,246.,dist);
 vec2 p=xh05Rotate(pt.xz-xh05StoneOrigin.xy,xh05StoneFrame.xy);
 float rim=xh05Oct(p),maxR=xh05StoneOrigin.z;
 float pix=min(.32,max(length(dFdx(p)),length(dFdy(p))));
 float side=1.-smoothstep(.11,.54,abs(n.y));
 float face=1.-smoothstep(.012,.037,abs(rim-maxR));
 // The broad slab is an existing GEOMETRY only. The trim variant also
 // dresses its narrow marble rings and the original vertical fascia.
 #ifdef XH05_TRIM
  float onRim=face*side+(.78*side+.91*(1.-side))*
   max(xh05Edge(abs(rim-maxR+.177),.156,.187,pix*.24),xh05Edge(abs(rim-maxR*.82+.129),.113,.142,pix*.24));
  gainNear*=clamp(onRim,0.,1.);
 #elif defined(XH05_DRUM)
  gainNear*=.91;
 #endif
 if(gainNear<=.0001){bump=0.;return oldSurface;}
 float border=xh05StoneStyle.x;
 float warm=xh05StoneStyle.y;
 float mode=xh05StoneStyle.z;
 // Work at the stone cutter's scale rather than in the repeating host UV.
 vec2 wall=vec2(dot(pt.xz-xh05StoneOrigin.xy,normalize(vec2(-n.z,n.x)+.00003)),pt.y-xh05StoneOrigin.w);
 vec2 q=xh05Rotate(p,vec2(.923879533,.38268343)); // remain square to a pavilion axis
 vec2 scale=xh05StoneFrame.zw;
 // Axis stone surrounds define obvious erosion breaks, not raised obstacles.
 float axis=abs(q.x);
 float gate=smoothstep(border-.008,border+.013,axis);
 float walk=1.-gate;
 float centreDetail=xh05Edge(abs(axis-border-.048),.024,.032,pix);
 float outerDetail=xh05Edge(abs(rim-(maxR*.82-.044)),.022,.033,pix);
 vec2 noise=texture2D(grainTex,pt.xz*.044+pt.y*.016).rg;
 float mist=noise.r;
 float dust=texture2D(grainTex,pt.xz*.432+pt.y*.13).g;
 float salt=texture2D(grainTex,pt.xz*1.64+pt.y*.508).b;
 float pores=texture2D(grainTex,pt.xz*6.37+pt.y*.857).r;
 #ifdef XH05_TRIM
  q=p;scale*=vec2(.95,.71);
  walk=.5;centreDetail=0.;outerDetail=0.;
 #endif
 #ifdef XH05_DRUM
  walk=0.;centreDetail=0.;outerDetail=0.;
 #endif
 if(side>.499){
  q=wall;
  #ifdef XH05_DRUM
   scale*=vec2(.73,.31);
  #else
   scale*=vec2(.91,.346);
  #endif
  walk=0.;centreDetail=0.;outerDetail=0.;
 }
 float v=q.y/scale.y;
 float row=floor(v);
 float vf=fract(v);
 float shift=mod(row,2.)*.5;
 if(mode<.5)shift=mod(row,3.)*.3333333;
 float u=q.x/scale.x+shift;
 float col=floor(u);
 float uf=fract(u);
 float pieceSeed=xh05Hash(vec2(col,row)+xh05StoneStyle.ww);
 float quiet=xh05Hash(vec2(floor(col*.27),floor(row*.23))+xh05StoneStyle.ww*1.6);
 float minor=(dust-.48)*.008+(salt-.5)*.004;
 float edX=min(uf,1.-uf)*scale.x;
 float edY=min(vf,1.-vf)*scale.y;
 float edge=min(edX,edY)+minor*2.1;
 float clear=1.-smoothstep(.009,.102,pix);
 float joint=(xh05Edge(edX+minor,.0033,.0115,pix*.27)+xh05Edge(edY+minor,.0034,.0125,pix*.27));
 joint=min(joint,1.)*clear;
 float arris=xh05Edge(abs(edge-.024),.005,.014,pix*.25)*clear*(1.-joint);
 float weather=texture2D(grainTex,pt.xz*.086+vec2(.369,.231)).r;
 float oxides=smoothstep(.31,.7,mist*.58+weather*.42);
 float leak=smoothstep(.49,.77,dust*.61+mist*.39)*(.27+.73*(1.-smoothstep(.023,.151,edY)));
 float raked=(.5+.5*cos((q.x*18.8+q.y*2.1+pieceSeed*4.)*6.283185))*dust;
 float hair=1.-smoothstep(.005,.014+pix*.4,abs(vf*scale.y-(.53*uf+pieceSeed*.28*uf+.084)));
 hair*=smoothstep(.834,.996,pieceSeed)*(1.-smoothstep(.35,.972,uf))*clear;
 vec3 tint=mix(vec3(.534,.555,.538),vec3(.625,.60,.548),warm*.5+.5);
 // Understatement: broad surfaces vary by stone, with their silver-grey
 // palette retained. Only the narrow scored boundary is deliberately darker.
 float wear=.955+.064*pieceSeed+.088*(quiet-.49)+.139*(weather-.5)+.10*(dust-.48)+.082*(salt-.48)+.082*(pores-.48);
 vec3 stone=mix(tint*.68+base*.4,tint*.46+base*.64,.32+.24*walk);
 stone*=(wear+.017*arris-.072*oxides-.023*raked*clear-.061*hair)*vec3(.838,.826,.807);
 stone=mix(stone,stone*vec3(.71,.772,.821),.21*leak+.27*side*leak);
 stone=mix(stone,stone*vec3(.62,.664,.691),min(.75,joint*.73+centreDetail*.215+outerDetail*.23));
 stone*=1.-.041*side;
 bump=(.0018*salt+.00105*pores+.00065*raked*clear-.0048*joint+.0021*arris-.0035*centreDetail-.0008*hair)*gainNear;
 return mix(oldSurface,stone,gainNear*.96);
}
`;
export const ashlarMain=`
 float xh05Bump=0.;
 albedo=xh05Dressed(vWorld,n,albedo,vColor,distanceToEye,xh05Bump);
 n=xh05Relief(n,vWorld,xh05Bump,.136);
`;
export const reliefHead=`
vec3 xh05Relief(vec3 n,vec3 p,float h,float cap){
 vec3 a=dFdx(p),b=dFdy(p);
 vec3 dx=cross(b,n),dy=cross(n,a);
 float det=dot(a,dx);
 float handed=det<0.?-1.:1.;
 vec3 slope=(dFdx(h)*dx+dFdy(h)*dy)*(handed/max(1e-8,abs(det)));
 slope*=min(1.,cap/max(.001,length(slope)));
 return normalize(n-slope);
}
`;
export function stoneUniforms(w,s){
 const [_id,_name,x,z,r,angle,l,b,border,warm,mode]=s,rot=angle+Math.PI/8
 return {
  xh05StoneOrigin:{value:[x,z,r*Math.cos(Math.PI/8),w.ground(x,z)]},
  xh05StoneFrame:{value:[Math.cos(rot),Math.sin(rot),l,b]},
  xh05StoneStyle:{value:[border,warm,mode,11+Math.abs((x*71+z*9)%43)]}
 }
}

