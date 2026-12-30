// Read-only frame-pacer observer. R.frame is incremented once at the
// entrance to the renderer, not for intermediate Three.js passes.
// This measures CPU *issue cadence*, not GPU duration or displayed FPS.
const ms=v=>Math.round(v*100)/100
function percentile(sorted,p){
  return sorted.length?ms(sorted[Math.max(0,Math.ceil(sorted.length*p)-1)]):null
}
export function summary(p){
  if(p.length<2)return null
  const intervals=[]
  let missing=0,moving=0,throttle=0,actions=0,triangles=0,calls=0
  const buffers=new Map(),lenses=new Set(),qualities=new Set(),modes=new Set()
  for(let i=0;i<p.length;i++){
    const x=p[i]
    if(i>0){
      const y=p[i-1]
      if(x.frame<=y.frame||x.t<=y.t)throw Error('窗口或图形上下文已变化，请重测')
      const gap=x.frame-y.frame
      if(gap===1)intervals.push(x.t-y.t)
      else missing+=gap-1
    }
    const size=x.width+'×'+x.height
    buffers.set(size,(buffers.get(size)||0)+1)
    lenses.add(x.lens);qualities.add(x.quality);modes.add(x.mode)
    if(x.limited)moving++
    if(x.throttle)throttle++
    if(x.active)actions++
    triangles+=x.triangles;calls+=x.calls
  }
  intervals.sort((a,b)=>a-b)
  const elapsed=p.at(-1).t-p[0].t,issued=p.at(-1).frame-p[0].frame
  const enough=intervals.length>=20
  return {
    elapsedMs:ms(elapsed),observations:p.length,issuedIntervals:issued,unobserved:missing,
    validIntervals:intervals.length,drawsPerSecond:ms(1000*issued/elapsed),
    medianMs:percentile(intervals,.5),p95Ms:enough?percentile(intervals,.95):null,
    over50:intervals.filter(x=>x>50).length,
    limitedSamples:moving,adaptiveThrottleSamples:throttle,motionSamples:actions,
    qualities:[...qualities],views:[...lenses],modes:[...modes],
    renderSizes:Object.fromEntries(buffers),meanCalls:ms(calls/p.length),
    meanTriangles:Math.round(triangles/p.length)
  }
}
export function sample(dev){
  const {R,framePacer:c,ex}=dev
  if(!Number.isFinite(c?.last)||!R?.frame)return null
  const r=R.gl.info.render
  return {
    frame:R.frame,t:c.last,width:R.canvas.width,height:R.canvas.height,
    lens:R.canvas.dataset.lens||'other',mode:ex.mode,quality:R.quality,
    active:!!c.active,limited:!!R.moving,throttle:!!R.throttle,
    calls:r.calls,triangles:r.triangles
  }
}
