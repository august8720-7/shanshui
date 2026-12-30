// One-pass direction-aware resolve. Use all nine samples instead of
// smearing every pixel across the axis perpendicular to a luminance jump.
// There are no motion vectors, temporal history or one-frame ghosts.
export const silk=`
 vec3 resolveSilk(vec2 at,vec3 c,vec2 x,vec2 y){
  vec3 e=scenePixel(at+x),w=scenePixel(at-x);
  vec3 n=scenePixel(at+y),s=scenePixel(at-y);
  float l=lum(c),E=lum(e),W=lum(w),N=lum(n),S=lum(s);
  float lo=min(l,min(min(E,W),min(N,S)));
  float hi=max(l,max(max(E,W),max(N,S)));
  float range=hi-lo;
  vec3 crossMean=.25*(e+w+n+s);
  if(range<max(.024,hi*.073)){
   return c+clamp(c-crossMean,-.039,.039)*(.114-.048*night);
  }
  vec3 ne=scenePixel(at+x+y),nw=scenePixel(at-x+y);
  vec3 se=scenePixel(at+x-y),sw=scenePixel(at-x-y);
  float NE=lum(ne),NW=lum(nw),SE=lum(se),SW=lum(sw);
  vec3 corners=.25*(ne+nw+se+sw);
  // A horizontal contour has a high vertical derivative. Estimate both
  // direction and the importance of this edge from a symmetric 3x3 cell.
  vec2 g=vec2(2.*(E-W)+NE-NW+SE-SW,2.*(N-S)+NE-SE+NW-SW);
  float glen=length(g);
  vec2 t=vec2(-g.y,g.x)/max(.0001,glen);
  float diag=min(abs(t.x),abs(t.y))*1.41421;
  float diagonal=smoothstep(.03,.962,diag);
  vec3 axis=mix((n+s)*.5,(e+w)*.5,t.x*t.x);
  vec3 diagonalMean=t.x*t.y>.0?(ne+sw)*.5:(nw+se)*.5;
  vec3 line=mix(axis,diagonalMean,diagonal*.712);
  vec3 box=mix(crossMean,corners,.319);
  float highfreq=clamp(abs(l-lum(box))/max(.0001,range),0.,1.);
  float edge=smoothstep(.024,.164,range);
  float coherence=smoothstep(.47,2.48,glen/max(.001,range));
  // A straight, subpixel line has two neighbours with nearly the same
  // value along its own axis. Let it survive, but temper isolated needles.
  float ridge=min(abs(l-E)+abs(l-W),abs(l-N)+abs(l-S));
  float island=smoothstep(.31,1.53,ridge/max(.001,range));
  float bend=abs(NE+SW-NW-SE)/max(.001,range);
  float corner=smoothstep(.38,1.23,bend);
  float body=mix(.021,.146,smoothstep(.142,.475,highfreq));
  float blend=(.14+.246*diagonal+.117*corner)*coherence;
  vec3 along=mix(c,line,blend*edge);
  float drop=edge*max(body*.85,island*(1.-coherence)*.42);
  return mix(along,box,drop);
 }
`
