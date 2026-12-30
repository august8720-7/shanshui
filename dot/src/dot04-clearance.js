// Dot04 — protect the moving reader from loose branches, not from walls.
// One pass on the original vegetation only. No duplicate avatar mesh, no
// lens pasted around the body, no screen-door stipple, no edits to trees.
export const botanicalClearance=String.raw`
float botanicalClearance(vec3 world){
 if(xhCut.w>-.5)return 0.;
 vec3 offset=world-xhCut.xyz;
 if(dot(offset.xz,offset.xz)>520.||abs(offset.y)>13.)return 0.;
 vec3 anchor=(viewMatrix*vec4(xhCut.xyz,1.)).xyz;
 vec3 p=(viewMatrix*vec4(world,1.)).xyz;
 if(p.z<=anchor.z+.31||p.z>anchor.z+19.||p.z>=-.12)return 0.;
 vec2 off=p.xy-anchor.xy;
 if(xhCut.w>-1.5)off=p.xy*(anchor.z/p.z)-anchor.xy;
 // A vertical slit as wide as moving arms, fading into existing foliage.
 // Between these edges only leaves with strong opacity remain.
 vec2 q=off*vec2(1.41,1.08);
 return .68*(1.-smoothstep(.219,1.48,dot(q,q)))*(1.-smoothstep(7.80,18.6,p.z-anchor.z));
}
`
