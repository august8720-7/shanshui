// Procedural frequency decorrelation at walking distance. Use only the
// author's existing noise; do not blur the path surface or shift geometry.
// A low mip keeps the warp smooth. Distant ground keeps the original phase.
export function heath(source){
 const old='vec3 seeds=texture2D(grainTex,vWorld.xz*.165).rgb;'
 const next='float stripe=texture2D(grainTex,vec2(vWorld.x-vWorld.z*.47,vWorld.z)*vec2(.044,.086)).g;'
 if(!source.includes(old)||!source.includes(next))return source
 return source.replace(old,`
 float shroud=xhGrain*(1.-smoothstep(69.,204.,distanceToEye));
 vec2 spin=mat2(.86453,-.50257,.50257,.86453)*vWorld.xz;
 vec3 brush=textureLod(grainTex,spin*.0193+grain.gb*.12,2.5).rgb;
 vec2 warp=(brush.rg-.5)*.782*shroud;
 vec2 tufts=vWorld.xz*.165+warp;
 vec3 seeds=texture2D(grainTex,tufts).rgb;
 vec3 thread=texture2D(grainTex,vec2(spin.x*.0781,spin.y*.2227)-warp*.331).rgb;
 seeds=mix(seeds,thread.gbr,.281*shroud);
 `).replace(next,`
 vec2 scarp=vec2(vWorld.x-vWorld.z*.47,vWorld.z)*vec2(.044,.086);
 float stripe=texture2D(grainTex,scarp+.311*warp).g;
 stripe=mix(stripe,clamp(.48*thread.r+.31*brush.b+.21*detail,0.,1.),shroud*.41);
 `)
}

