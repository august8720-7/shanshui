// 【推断】按本地水面已有的风场和反射调整长焦下的倒影、微波与光泽。
// Only change the rendered surface. Moorings, waterline and wake emitters stay intact.
export function waterFinish(R) {
  const material=R.water.material
  const replace=(anchor,code)=>{
    if(material.fragmentShader.split(anchor).length!==2)throw Error('当前西湖水面版本不匹配')
    material.fragmentShader=material.fragmentShader.replace(anchor,()=>code)
  }
  // Group the short gravity waves into streaks along the prevailing breeze.
  // Slope, reflection and reflected light share the same phase in metres.
  // Integrate each frequency over its projected footprint before it aliases.
  replace('vec3 ref=reflect(-v,n);',`
    vec2 patchD=vec2(length(dFdx(vWorld.xz)),length(dFdy(vWorld.xz)));
    float hsFine=1.-smoothstep(.072,.39,max(patchD.x,patchD.y));
    vec2 shoreWind=mat2(.935,.354,-.354,.935)*vWorld.xz;
    vec2 phaseWarp=texture2D(waveMap,shoreWind*vec2(.027,.038)+clockTime*vec2(-.003,.002)).rg-.5;
    vec2 shimmer=texture2D(waveMap,shoreWind*vec2(.187,.264)+
      .19*phaseWarp+clockTime*vec2(.009,-.032)).rg-.5;
    vec2 refracted=shoreWind+.461*phaseWarp+.121*shimmer;
    vec4 crossK=vec4(-1.38,2.71,-4.13,6.24),alongK=vec4(5.17,9.51,15.47,26.91);
    vec4 trains=crossK*refracted.x+alongK*refracted.y-clockTime*vec4(5.34,7.29,9.28,12.2);
    trains+=vec4(1.3,1.62,1.9,2.41)*sin(shoreWind.y*vec4(.61,1.43,.47,2.33)
      +shoreWind.x*vec4(.98,-1.51,2.52,.87)-clockTime*vec4(.96,1.34,1.63,2.17));
    vec4 waves=cos(trains)*(1.-smoothstep(vec4(.63),vec4(3.3),fwidth(trains)));
    float energy=(.79+.21*smoothstep(.05,.68,fetch05))*(.73+.27*smoothstep(.024,.68,bank));
    float reachWind=energy*(.79+.29*sin(shoreWind.y*.46+3.29*phaseWarp.y-clockTime*.43))*xhView05.x;
    vec4 slopes=waves*vec4(.014,.018,.011,.008);
    vec2 arc=vec2(dot(slopes,crossK/alongK),dot(slopes,vec4(1.)));
    n.xz+=mat2(.935,-.354,.354,.935)*arc*reachWind*(1.-aerial);
    n=normalize(n);
    vec3 ref=reflect(-v,n);`)
  replace('uv+=delta;',`
    vec2 waveUV=shoreWind*vec2(.083,.395)+vec2(.012,-.048)*clockTime+.11*phaseWarp;
    vec2 cap=texture2D(waveMap,waveUV).rg-.5;
    vec2 crossCap=texture2D(waveMap,vec2(shoreWind.x+.41*shoreWind.y,shoreWind.y)*vec2(.145,.61)+vec2(.019,.085)*clockTime).gb-.5;
    vec2 crease=vec2(shoreWind.y*14.6-clockTime*2.67,shoreWind.y*25.1+shoreWind.x*4.8-clockTime*4.32);
    crease+=vec2(9.1*phaseWarp.x+2.7*cap.x,7.7*phaseWarp.y+1.96*crossCap.y);
    crease+=vec2(1.43,1.82)*sin(shoreWind.xy*vec2(1.8,2.7)+shoreWind.yx*.71+clockTime*vec2(.62,.38));
    float gust=smoothstep(-.18,.31,phaseWarp.y+.5*cap.y+.19*sin(shoreWind.y*.83+shoreWind.x*.46-clockTime*.48));
    vec2 bands=cos(crease)*(1.-smoothstep(vec2(.42),vec2(2.4),fwidth(crease)));
    float windFilm=(cap.x*.73+crossCap.y*.43+phaseWarp.y*.19)+dot(bands,vec2(.085,.049))*(.35+.65*gust);
    float ripplePower=hsFine*(.56+.44*smoothstep(.02,.64,bank))*xhView05.x;
    delta+=ripplePower*(vec2(.031,.125)*flow+vec2(.0024*cap.y,.014*windFilm));
    uv+=delta;`)
  replace('float schlick05=.037+.941*pow(down05,4.64);',`
    float schlick05=.037+.941*pow(down05,4.64);
    schlick05+=ripplePower*(1.-schlick05)*(.099+.075*windFilm); `.trimEnd())
  replace('float hazeAmount=',`
    // Warm broken flecks on sun-facing wavelets, cool troughs and soft
    // column reflections. Fade before a wavelet falls below a screen pixel.
    float capShade=clamp(dot(n.xz,vec2(.46,.89))*7.+windFilm*1.44,-.7,.7);
    float silver=smoothstep(.22,.69,capShade)*(.31+.69*smoothstep(.28,.8,veil));
    float daylight=1.-.84*night;
    float strength=ripplePower*daylight*(.66+.34*fetch05);
    float glimmer=smoothstep(.096,.245,dot(bands,vec2(.15,.095))+.12*cap.y);
    float facingWave=dot(vec2(.935,-.354)*arc.x+vec2(.354,.935)*arc.y,v.xz);
    vec3 skyRim=mix(vec3(.127,.168,.193),vec3(.216,.184,.104),gold);
    float flashes=smoothstep(.007,.034,-facingWave+.003*bands.x+.005*shimmer.x);
    flashes*=.57+.43*smoothstep(-.21,.26,cap.x+shimmer.y);
    result+=reachWind*daylight*(skyRim*flashes-vec3(.092,.115,.139)*smoothstep(.008,.033,facingWave));
    result+=strength*(vec3(.054,.072,.087)*capShade+vec3(.092,.118,.122)*silver+
      glimmer*gust*vec3(.089,.103,.125)*(.26+.74*smoothstep(.28,.85,swell)));
    float hazeAmount=`)
}

// A temporary first-person locator shared with the mountain's "你" mark.
// It follows the avatar in 3D, including during a camera drag. No save data.
export function showWalker({ex,R,ui,night,w}) {
  if(ex.mode!=='walk'||ex.route)return
  document.getElementById('lake-person')?.remove()
  const mark=document.createElement('span')
  mark.id='lake-person';mark.textContent='你';mark.setAttribute('aria-hidden','true')
  document.querySelector('#hud').append(mark)
  const start={...ex.p},until=performance.now()+8500
  const v=R.camera.position.clone()
  function update(now) {
    if(!mark.isConnected)return
    const c=ex.displayCamera,p=c?.userData.character
    if(!p||now>until||ui.modal||ui.hide||ui.taking||ex.mode!=='walk'||night?.air?.active||
      Math.hypot(ex.p.x-start.x,ex.p.z-start.z)>1.8){
      mark.remove();return
    }
    const roof=w.passage?.firstScreen(p.x,p.y+.6,p.z,0,1,0,7)
    const text=Number.isFinite(roof)?'你在廊下':'你'
    if(mark.textContent!==text)mark.textContent=text
    v.copy(p);v.y+=1;v.project(c)
    mark.style.left=(1+v.x)*50+'%'
    mark.style.top=(1-v.y)*50+'%'
    requestAnimationFrame(update)
  }
  requestAnimationFrame(update)
}
