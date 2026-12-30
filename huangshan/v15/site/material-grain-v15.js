// V15 author-made mineral print. The atlas is computed once, stays offline
// and is shared by all fine surface recipes. Not derived from aerial images,
// used as GIS or used to infer erosion/displacement/actual weather.
const cached=new WeakMap()
export function grainPrint(T){
 if(cached.has(T))return cached.get(T)
 const n=256,bytes=new Uint8Array(n*n*4),grain=new Float32Array(10*10*3),air=new Float32Array(16*16)
 let state=1475449
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)*2.3283064365386963e-10)
 for(let i=0;i<grain.length;i++)grain[i]=rand()
 for(let i=0;i<air.length;i++)air[i]=rand()
 const mod=(i,n)=>(i%n+n)%n
 const smooth=x=>x*x*(3-2*x)
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
 const fld=(x,y)=>{
   const i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j)
   const f=(h,k)=>air[mod(j+k,16)*16+mod(i+h,16)]
   return (f(0,0)*(1-a)+f(1,0)*a)*(1-b)+(f(0,1)*(1-a)+f(1,1)*a)*b
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const k=4*(y*n+x),u=x/n,v=y/n
   const q=fld(u*16,v*16),r=fld(u*16+3.71,v*16+6.91)
   const X=u*10+.53*(q-.5),Y=v*10+.39*(r-.5),i=Math.floor(X),j=Math.floor(Y)
   let low=320,med=320,g=.5
   for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
     const k=(mod(i+a,10)+mod(j+b,10)*10)*3,dx=X-i-a-.18-.66*grain[k],dz=Y-j-b-.18-.66*grain[k+1]
     const z=.82*dx*dx+1.27*dz*dz+.13*dx*dz
     if(z<low){med=low;low=z;g=grain[k+2]}else if(z<med)med=z
   }
   const split=1-smooth(clamp((Math.sqrt(med)-Math.sqrt(low))*12.8))
   const flaw=.34+.35*fld(u*16+2.2,v*16+6.4)+.20*q
   const dust=(rand()-.5)*.34
   bytes[k]=Math.round(255*clamp(.44+.36*(g-.5)+.22*(q-.5)+dust-.12*split))
   bytes[k+1]=Math.round(255*clamp(.55+.21*(g-.5)+.27*(r-.5)-split*.29+.19*dust))
   bytes[k+2]=Math.round(255*clamp(flaw+.11*(r-.5)+.19*dust))
   bytes[k+3]=Math.round(255*clamp(g*.73+rand()*.27-.25*split))
 }
 const tx=new T.DataTexture(bytes,n,n)
 tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.generateMipmaps=true
 tx.magFilter=T.LinearFilter;tx.minFilter=T.LinearMipmapLinearFilter;tx.anisotropy=3;tx.needsUpdate=true
 cached.set(T,tx);return tx
}
export const graniteV15=`
   // Two irregular scales instead of periodic brown bands. Features live in
   // the existing rock, visible at a measured distance and filtered by mip.
   if(lmRange<174.){
      vec2 stratum=a*vec2(.62,.98)+vec2(fold*.083,patina*.091);
      vec4 crystal=texture2D(lmPrint,stratum);
      vec4 chips15=texture2D(lmPrint,mat2(.799,.601,-.601,.799)*(a+.283*b)*2.78);
      float near15=1.-smoothstep(20.,116.,lmRange);
      float body15=1.-smoothstep(88.,171.,lmRange);
      float antialias15=1.-smoothstep(.006,.056,max(fwidth(a.x),fwidth(a.y)));
      float run15=smoothstep(.47,.72,crystal.b+.15*patina+.22*seep+.11*fold);
      float air15=smoothstep(.095,.645,lmOrient.y+.29*patina);
      float quartz15=smoothstep(.687,.842,crystal.a)*(.29+.71*air15);
      float mica15=smoothstep(.713,.936,chips15.a)*antialias15*near15;
      // Darker recesses, less chroma on the exposed feldspar grains, muted
      // ochre under a runoff streak. Neither wetness nor snow changes physics.
      vec3 wash15=mix(vec3(.83,.91,1.052),vec3(1.068,1.026,.917),.23+.64*air15);
      tone*=mix(vec3(1.),wash15*(.872+.37*crystal.r),body15*.7);
      tone=mix(tone,tone*vec3(.82,.79,.711),.42*run15*body15);
      tone+=vec3(.033,.031,.029)*quartz15*body15;
      tone+=vec3(.061,.060,.054)*mica15*(1.-.77*humid);
      lmHeight+=body15*.043*(crystal.g-.51)+near15*.008*(chips15.g-.52)*antialias15;
   }
`
export const buildingV15=`
 // Wear the authored surfaces, not the edges of unrelated faces. Kind IDs
 // deliberately exclude glazing, visual guides, NPC material and cabin art.
 float hsWearHeight=0.;
 if(kind==1||kind==2||kind==3||kind==5||kind==6||kind==9||kind==13){
   float wearDistance=length(vViewPosition);
   if(wearDistance<165.){
      vec2 world15=vec2(hsNative.x+.51*hsNative.z,hsNative.y+.31*hsNative.z);
      vec2 sm=kind==5?m*vec2(.72,.18):m*vec2(.62,.41);
      vec4 c15=texture2D(hsPrint,sm+world15*.013);
      vec4 fine15=texture2D(hsPrint,(m+vec2(.15,-.17)*q.r)*2.74);
      float wear15=1.-smoothstep(64.,165.,wearDistance);
      float micro15=(1.-smoothstep(11.,46.,wearDistance))*(1.-smoothstep(.006,.065,max(fwidth(m.x),fwidth(m.y))));
      float shell15=pow(clamp(c15.b+.35*age+.28*noise-.17,.0,1.),1.94);
      float drops15=smoothstep(.43,.82,c15.b+.82*age+.21*hsBand(m.x*1.37+age,.025));
      float restore15=smoothstep(.66,.89,c15.a+.08*noise);
      vec3 cold15=vec3(.894,.931,1.034), silver15=vec3(.047,.044,.039);
      if(kind==5){
        tone*=1.+(.15*(c15.r-.48)-.197*drops15+.093*restore15)*wear15;
        rough=mix(rough,.56+.26*drops15,.58*wear15);
        hsWearHeight=micro15*.016*(fine15.g-.53)+wear15*.037*(c15.g-.50);
      }else if(kind==1){
        tone*=mix(vec3(1.),cold15*(.95+.23*(c15.r-.49)),wear15*.68);
        tone+=silver15*.53*restore15*wear15;
        tone*=1.-.14*drops15*wear15;
        rough=mix(rough,.56+.33*shell15,.64*wear15);
        hsWearHeight=wear15*.033*(c15.g-.55)+micro15*.008*(fine15.g-.5);
      }else{
        tone*=mix(vec3(1.),cold15*(.91+.32*c15.r-.22*drops15),wear15*.75);
        tone+=silver15*restore15*wear15*(kind==3?.24:.82);
        tone+=silver15*.44*smoothstep(.69,.86,fine15.a)*micro15;
        rough=mix(rough,.77+.17*shell15,.74*wear15);
        hsWearHeight=wear15*.059*(c15.g-.55)+micro15*.009*(fine15.g-.50);
      }
   }
 }
`
export const buildingNormalV15=`
 if(abs(hsWearHeight)>0.00001){
   vec3 gx=dFdx(-vViewPosition),gy=dFdy(-vViewPosition);
   vec3 gu=cross(gy,normal),gv=cross(normal,gx);
   float gvDet=dot(gx,gu);
   vec3 dh=sign(gvDet)*(dFdx(hsWearHeight)*gu+dFdy(hsWearHeight)*gv);
   float N15=max(.00000001,abs(gvDet));
   normal=normalize(N15*normal-.55*dh*min(1.,.48*N15/max(.000001,length(dh))));
 }
`
export const treadV15=`
   if(trRange<56.){
     vec4 roll15=texture2D(hsPrint,twist*vec2(1.06,.76));
     vec4 dust15=texture2D(hsPrint,mat2(.687,.726,-.726,.687)*coord*3.2);
     float shade15=1.-smoothstep(26.,56.,trRange);
     float range15=tread?edge.y:edge.x;
     float shoulder15=(1.-smoothstep(.034,.175,range15+(roll15.g-.5)*.14));
     float pepper15=smoothstep(.48,.727,roll15.b+.42*slab);
     float torn15=smoothstep(.65,.87,roll15.a+fine*.123);
     if(!timber){
       float path15=(1.-smoothstep(.022,.26,abs(range15-.26)+.026*speck))*(.44+.56*roll15.a);
       vec3 subtle15=vec3(.862,.94,1.009);
       // Keep the step lip readable. Wear is defined by tread UV, not a second
       // navigation line. Sidewall variation stays below the body shadow.
       slabCol*=mix(vec3(1.),subtle15*(.94+.23*roll15.r-.24*shoulder15*pepper15),.66*shade15);
       if(tread&&!nose)slabCol+=vec3(.017,.017,.014)*path15*shade15*(1.-.64*drip);
       if(nose)slabCol*=1.-.092*torn15*shade15;
       slabCol+=vec3(.02,.021,.02)*fine*shade15*smoothstep(.65,.87,dust15.a);
     }else{
       float rubbed15=1.-smoothstep(.026,.125,range15+.057*roll15.r);
       slabCol*=mix(vec3(1.),vec3(.955,.944,.915)*(.94+.27*roll15.r+.16*rubbed15),shade15*.65);
     }
   }
`
