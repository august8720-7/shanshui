// Two-channel tiled optical medium. This is a visualisation switch, not weather data.
// Front-to-back transmittance along the actual camera-to-terrain vector. Only
// morning study views use the denser volume; marked paths are never fogged out.
export function volumeField(T,buffer){
 if(buffer.byteLength!==128*128*32*2)throw Error('云海数据不完整')
 const tex=new T.Data3DTexture(new Uint8Array(buffer),128,128,32)
 tex.format=T.RGFormat;tex.type=T.UnsignedByteType
 tex.magFilter=tex.minFilter=T.LinearFilter
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.wrapR=T.ClampToEdgeWrapping;tex.unpackAlignment=1;tex.needsUpdate=true
 return tex
}
export const vapourGL=String.raw`
 uniform highp sampler3D hsVapour;

 // A balanced permutation on each 2 x 2 screen cell. Every quadruple sums
 // to 2 and all its fractions are interior to [0, 1]. No clock, image or
 // sampler is needed. The old repeated diagonal pattern was conspicuous in
 // the low sun, especially on a narrow screen.
 float hsCloudPhase(vec2 pixel){
    uvec2 p0=uvec2(floor(pixel)),tile=p0>>1u;
    uint h=tile.x*1597334677u+tile.y*3812015801u+170111u;
    h^=h>>16u;
    h*=2146121005u;
    h^=h>>15u;
    h*=2221713035u;
    h^=h>>16u;
    uvec2 v=((h&1u)==1u)?p0:p0.yx;
    uint i=(v.x^(h>>1u))&1u,j=(v.y^(h>>2u))&1u;
    float d=float((h>>6u)&1023u)*.0009765625;
    float power=(j==0u)?1.+d:1.-d;
    return .5+(((i^j)==1u)?-.25:.25)*power;
 }
 vec4 cloudPass(vec3 target,vec3 light,float clock,float jitter){
    vec3 to=target-cameraPosition;
    float r=length(to);
    if(to.y>=-.1 || r<154. || target.y>1690. || cameraPosition.y<=1310.)return vec4(0.);
    vec3 ray=to/r;
    float down=-ray.y;
    float a=max(134.,(cameraPosition.y-1690.)/down);
    float b=min(r,min(9300.,(cameraPosition.y-1235.)/down));
    b=min(a+3270.,b);
    if(b<=a)return vec4(0.);
    float facing=pow(max(0.,dot(normalize(ray.xz),normalize(light.xz))),3.);
    float warm=smoothstep(-.068,.104,light.y);
    float noon=smoothstep(-.109,.202,light.y);
    float veil=smoothstep(156.,560.,r)*(1.-smoothstep(5030.,8300.,a));
    // Fade any short ray that only grazes a bound of the layer. Those cases
    // previously drew a straight seam across the canopy at eye level.
    veil*=smoothstep(.017,.119,down)*(1.-smoothstep(1625.,1690.,target.y));
    if(veil<.003)return vec4(0.);
    // Snap samples to concentric shells. A ray-dependent entry/exit point used
    // to slide by many metres between adjacent pixels and streak over the sky.
    #ifdef HS_ECONOMY
       const int samples=28;
       float stepL=119.;
    #else
       const int samples=54;
       float stepL=62.;
    #endif
    float trans=1.,power=0.;
    // Independent repeatable two-axis drifts. A periodic volume does not
    // need a clock reset; old reset jumped the density after a long preview.
    vec2 wind=fract(vec2(.000691406,-.000250000)*clock);
    vec2 shearWind=fract(vec2(.001580252,.000624316)*clock);
    // Give entry and exit fragments their actual optical path. A partly
    // covered shell must never add the opacity of a whole marching step.
    float shell=floor(a/stepL)*stepL;
    float phase=.5+(jitter-.5)*.205;
    for(int i=0;i<samples;i++){
      if(shell>=b)break;
      float first=max(a,shell);
      float span=min(b,shell+stepL)-first;
      float t=first+phase*span;
      vec3 q=cameraPosition+ray*t;
      vec2 worldUV=q.xz*.000390625+vec2(.472,.365);
      float altitude=(q.y-1210.)/480.;
      vec2 drift=vec2(.031,-.041)*smoothstep(.204,.843,altitude);
      vec3 uv=vec3(worldUV+wind+drift,altitude);
      vec2 cell=textureLod(hsVapour,uv,0.).rg;
      #ifndef HS_ECONOMY
        vec3 billow=vec3(mat2(.728,.685,-.685,.728)*(worldUV-drift*.729)*2.42+shearWind+vec2(.283,.725),altitude*.881+.044);
        vec2 grain=textureLod(hsVapour,billow,0.).rg;
        float mist=clamp(.49+.91*(grain.r-.41),.081,.96);
        cell.g=clamp(cell.g+(grain.g-.517)*(.183+.241*altitude),0.,1.);
        cell.r*=.725+.546*mist;
      #endif
      float alpha=1.-exp(-(.01117*span)*cell.r);
      // G is cached directional self-shadow. Add the weak sky lobe with the
      // same samples rather than faking a second bright outline in screen space.
      float skylight=.057*clamp((altitude-.09)*1.12,0.,.90);
      float multiple=cell.g*(.728+.221*cell.g)+skylight;
      power+=trans*alpha*multiple;
      trans*=1.-alpha;
      if(trans<.014)break;
      shell+=stepL;
    }
    float cover=1.-trans;
    float glow=clamp(power/max(.031,cover),0.,1.);
    vec3 cool=mix(vec3(.341,.42,.571),vec3(.551,.65,.787),noon);
    vec3 diffuse=mix(vec3(.527,.584,.677),vec3(.986,.971,.947),noon);
    vec3 peach=mix(vec3(.755,.578,.503),vec3(1.073,.872,.687),warm);
    vec3 lit=mix(diffuse,peach,facing*(.794-.118*warm));
    vec3 col=mix(cool,lit,smoothstep(.086,.988,clamp(glow*1.271+.111,0.,1.)));
    col+=vec3(.155,.084,.034)*facing*glow*glow+.022*facing;
    vec3 transmitted=mix(cool,lit,.548+.112*facing);
    col=mix(col,transmitted,.295*smoothstep(2300.,7600.,a));
    // Keep the broad bank soft but a thin silver lip around its optical
    // edge. Not a screen-space bloom or a larger sun disc.
    float edge=smoothstep(.37,.803,glow)*(1.-smoothstep(.733,.968,cover));
    col+=vec3(.093,.059,.033)*edge*facing*warm;
    return vec4(col,cover*veil);
 }
`
