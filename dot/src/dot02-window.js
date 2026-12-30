// Dot03: the regular pass, light and lake always retain a whole roof.
// In the loupe, peel foreground geometry only. In a one-pass budget mode,
// keep a compact hard section under the athlete and a visible silhouette.
export const sightline=`
uniform vec4 xhCut;
void xhReveal(vec3 world){
 if(xhCut.w<.5||world.y<xhCut.y+.87)return;
 vec3 ray=mat3(viewMatrix)*(world-xhCut.xyz);
 if(ray.z<1.109)return;
 if(xhCut.w>1.5)discard;
 vec2 softened=ray.xy*vec2(1.,.81);
 if(dot(softened,softened)<1.69)discard;
}`

