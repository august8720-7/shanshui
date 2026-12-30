// Courtyard walls and the eastern city. All patterns are analytic in
// facade space and pre-filtered by the projected width of a window.
export const urbanWindows=`
 #ifdef HOUSE
 {
 float family=floor((uv.x+.0001)/128.)-1.;
 float seed=floor((uv.y+.0001)/64.);
 vec2 ab=uv-vec2((family+1.)*128.,seed*64.);
 vec2 cell=floor(ab),q=fract(ab);
 float nearScale=1.-smoothstep(72.,460.,distanceToEye);
 vec2 footprint=max(vec2(.0025),fwidth(uv));
 float aa=min(.29,max(.006,max(footprint.x,footprint.y)*.54));
 bool facade=family>=0.;
 bool street=cell.y<.5;
 vec2 key=vec2(seed*2.783,family*3.164)+floor(vColor.xy*9.);
 float variation=hash(key+floor(cell.x*.5)+cell.y*3.971);
 float co=hash(key+vec2(cell.x,0.));
 float r=hash(cell+key);
 float arch=0.;
 float gap=.0;
 float pane=.0;
 float mullion=.0;
 float sill=.0;
 float belt=.0;
 float warm=.0;
 vec3 wall=albedo;
 vec3 rv=reflect(-view,n);
 float u=.5-abs(q.x-.5);
 float bar=abs(q.x-.5);
 float height=q.y;
 float low=.213,high=.883,width=.109;
 if(facade){
  if(family<.5){
   // Limestone bays and a recessed twin casement.
   width=.154;high=.833;low=.251;
   warm=.45;
   if(mod(cell.x+seed,6.)<.5)width=.296;
   mullion=1.-smoothstep(.007,.015+aa,bar);
  }else if(family<1.5){
   // Horizontal tea-green ribbons, each with its own spandrel.
   width=.032;low=.235;high=.936;
   belt=1.-smoothstep(.02,.044+aa,abs(height-.121));
   mullion=1.-smoothstep(.005,.012+aa,abs(fract(q.x*3.)-.5));
  }else if(family<2.5){
   // Steel curtain wall and occasional full-height blank cores.
   width=.036;low=.071;high=.956;
   if(mod(cell.x+seed,11.)<1.)width=.39;
   wall=mix(wall,vec3(.23,.31,.35),.56);
   mullion=1.-smoothstep(.004,.016+aa,bar);
   belt=.7*(1.-smoothstep(.028,.044+aa,abs(height-.277)));
  }else if(family<3.5){
   // Arched opening with thin lintels and a pale sill.
   width=.161;low=.16;high=.915;
   arch=.191*(1.-sqrt(max(0.,1.-8.76*bar*bar)));
   warm=.76;
   mullion=max(1.-smoothstep(.006,.015+aa,bar),1.-smoothstep(.006,.016+aa,abs(height-.655)));
  }else if(family<4.5){
   // Verandahs. Swap solid and glass balustrades by bay.
   width=.093;low=.19;high=.824;
   belt=1.-smoothstep(.04,.083+aa,abs(height-.176));
   warm=.67;
   mullion=1.-smoothstep(.006,.016+aa,abs(q.x-(co>.61?.624:.382)));
  }else if(family>5.5){
   // Twelve-bay frontage: softly lit stone piers alternate with recessed
   // dark ribbons. Modulation is spatially coherent across several floors.
   float bay=mod(cell.x,12.);
   bool broad=bay>=5.&&bay<9.;
   if(bay<3.){width=.089;low=.185;high=.884;warm=.49;wall*=vec3(.81,.844,.839);}
   else if(bay<5.){width=.318;low=.337;high=.782;warm=.15;wall*=vec3(.976,.972,.935);}
   else if(broad){width=.034;low=.128;high=.946;warm=.12;wall*=vec3(.61,.69,.73);}
   else{width=.127;low=.228;high=.714;warm=.76;wall*=vec3(.982,.936,.879);}
   if(bay==11.)width=.439;
   mullion=1.-smoothstep(.007,.022+aa,bar);
   if(broad)belt=1.-smoothstep(.055,.099+aa,abs(height-.24));
  }else{
   // Setbacks and vertical service strips break the repetitive skyline.
   width=co>.8?.283:.104;low=.17;high=.859;
   if(mod(cell.y+seed,5.)<.5)low+=.114;
   mullion=1.-smoothstep(.003,.018+aa,bar);
   warm=.21;
  }
  if(street){width=.079;low=.067;high=.82;warm=.873;}
 }else{warm=.6;mullion=1.-smoothstep(.008,.021+aa,bar);}
 gap=min(u-width,min(height-low,high-height-arch));
 pane=smoothstep(-aa,aa,gap);
 sill=(1.-smoothstep(.009,.029+aa,abs(height-low+.024)))*smoothstep(width-.074,width-.036,u);
 float trim=(1.-smoothstep(.007,.027+aa,abs(gap+.018)))*nearScale;
 float fresnel=pow(1.-max(0.,dot(view,n)),2.2);
 float reflected=smoothstep(-.026,.43,rv.y+.049*co);
 vec3 skyGlass=mix(vec3(.145,.221,.224),vec3(.334,.456,.493),.25+.47*variation);
 skyGlass=mix(skyGlass,haze*vec3(.76,.885,.92),clamp(.2+.45*fresnel+.24*reflected,0.,.91)*(1.-.86*night));
 skyGlass+=vec3(.23,.189,.135)*smoothstep(.93,.9993,dot(rv,sun));
 float lower=1.-smoothstep(.2,.83,height);
 float reeding=max(0.,1.-smoothstep(.04,.16,footprint.x));
 float drape=1.-smoothstep(.237,.411,abs(q.x-.5));
 vec3 curtain=mix(vec3(.196,.244,.232),vec3(.527,.481,.386),warm)*(.58+.37*r);
 curtain*=1.+.072*cos(q.x*61.+r*9.)*reeding;
 vec3 glass=mix(skyGlass,curtain,.16+.34*lower+.17*drape);
 glass*=1.-min(1.,mullion)*.42*nearScale;
 glass*=.792+.208*smoothstep(.013,.117+aa,gap);
 if(family>3.5&&family<4.5&&height<.455)
  glass=mix(glass,wall*.82,.45+.39*co);
 wall*=.952+.026*variation+.035*hash(key+cell*.229);
 wall*=1.-.192*trim-.16*nearScale*(1.-smoothstep(.004,.051,height));
 wall+=vec3(.092,.084,.066)*sill*nearScale;
 vec3 body=mix(wall,glass,pane);
 body=mix(body,mix(wall*.78,glass*1.07,.45),.69*belt);
 // At grazing angles one pixel can cover several windows: converge to
 // the facade average rather than producing a black-and-white barcode.
 vec3 integrated=mix(wall,skyGlass,mix(.48,.645,step(1.,family)*step(family,2.)));
 float blend=max(smoothstep(.135,.53,max(footprint.x,footprint.y)),.52*smoothstep(91.,465.,distanceToEye));
 if(xhView05.w>.5&&facade){
  // Stone and glass differ by original building/specimen and by grouped
  // facade bands. Integrate the stripe contrast before distant silhouettes
  // fall below one pixel, instead of repeating a near-scale window mask.
  float spec05=hash(vec2(seed+.097,family-2.79));
  float panel05=hash(key+vec2(floor(cell.x*.25)+.79,floor(cell.y*.4)+.66));
  float away05=smoothstep(46.,269.,distanceToEye);
  float court05=smoothstep(.211,.803,.68*spec05+.32*panel05);
  vec3 lime05=mix(vec3(.66,.774,.803),vec3(.99,.944,.835),court05);
  integrated=mix(integrated,integrated*lime05,.42+.37*away05);
  integrated=mix(integrated,wall*lime05,.12+.13*court05);
  body=mix(body,body*mix(vec3(.855,.92,.886),vec3(1.003,.988,.955),panel05),away05*.56);
  blend=max(blend,.72*away05);
 }
 albedo=mix(body,integrated,blend);
 float occupied=step(street?.44:.695,r);
 float energy=occupied*(.42+.31*variation)*pane*(1.-.48*min(1.,mullion)*nearScale);
 emission=night*mix(energy,street?.251:.096,blend)*(.64+.36*nearScale);
 lampColor=mix(vec3(1.,.611,.316),vec3(.766,.8,.792),.26*step(.641,co)+.09*r);
 }
 #endif
`
export const courtyardWindows=`
 #ifdef LATTICE
 {
 vec2 q=fract(uv);
 vec2 dx=max(fwidth(uv),vec2(.001));
 vec2 cells=abs(fract(q*vec2(4.,6.))-.5);
 float border=min(.5-abs(q.x-.5),.5-abs(q.y-.5));
 float scatter=hash(floor(uv));
 float pane=smoothstep(.031,.061,border)*(1.-smoothstep(.427,.498,max(cells.x,cells.y)));
 if(uv.x>=127.96){
  float aa=clamp(.5*max(dx.x,dx.y),.004,.096);
  vec2 bars=abs(fract(q*vec2(3.,4.)+.5)-.5);
  float crosspiece=1.-smoothstep(.024,.061+aa,max(0.,min(bars.x,bars.y)));
  float side=abs(q.x-.5)*.79+abs(q.y-.48);
  float rim=1.-smoothstep(.007,.025+aa,abs(side-.321));
  float band=1.-smoothstep(.007,.019+aa,abs(border-.109));
  float frame=uv.x>=255.96?max(band,max(rim,crosspiece*.47)):max(crosspiece,band);
  pane=smoothstep(.041-aa,.064+aa,border)*(1.-.79*frame);
  pane=mix(pane,.437,smoothstep(.064,.172,max(dx.x,dx.y)));
 }
 vec3 glass=mix(vec3(.082,.13,.143),vec3(.238,.293,.303),.31+.46*scatter+.2*q.y);
 glass+=vec3(.091,.097,.084)*smoothstep(.20,.9,1.-max(0.,dot(view,n)));
 albedo=mix(albedo,glass,pane);
 emission=night*pane*(uv.x<127.5?.72:.37+.21*scatter);
 }
 #endif
`

