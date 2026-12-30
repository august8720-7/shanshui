// 【推断】橹纹用真实船位的短历史生成，水流与扩散只作光景模拟。
// At most 32 circular wavelets are active. The field follows a snapped
// world origin rather than the vessel's heading. Old ripples never turn.
import * as T from 'three'

export function wakeField(R) {
  const shader=R.water.material, u=shader.uniforms
  const size=288, step=.098, width=size*step
  const surface=new Uint8Array(size*size*4)
  const tex=new T.DataTexture(surface,size,size)
  tex.minFilter=tex.magFilter=T.LinearFilter
  const box=new T.Vector4(0,0,1/width,0)
  u.xhWakeField={value:tex}
  u.xhWakeWindow={value:box}
  const oars=Array.from({length:4},()=>new T.Vector4())
  const a=new T.Vector3(),b=new T.Vector3()
  const lastOar=new WeakMap()
  u.xhOars={value:oars}
  // Use the blade's intersection with y=0 after the exact hull and
  // oarlock transformations. A dry or stationary blade adds no eddy.
  R.placeOar=(i,paddle,time)=>{
    const marker=oars[i],axis=paddle?.userData.axis
    marker.set(0,0,0,0)
    if(!axis)return
    paddle.updateWorldMatrix(true,false)
    a.fromArray(axis[0]).applyMatrix4(paddle.matrixWorld)
    b.fromArray(axis[1]).applyMatrix4(paddle.matrixWorld)
    if(a.y<=0||b.y>=0)return
    a.lerp(b,a.y/(a.y-b.y))
    const prev=lastOar.get(paddle)
    const dt=prev?time-prev.t:0
    let power=0
    if(prev&&dt>=0&&dt<.22){
      const speed=Math.hypot(a.x-prev.x,a.z-prev.z)/Math.max(.002,dt)
      power=prev.power+(1-Math.exp(-dt*7.6))*(Math.min(1,speed*.76)-prev.power)
    }
    marker.set(a.x,a.z,power,time)
    const sample=prev||{}
    sample.x=a.x;sample.z=a.z;sample.t=time;sample.power=power
    if(!prev)lastOar.set(paddle,sample)
  }
  const source='if(dist<162.)slopes+=hydroWake(p,t,foam);'
  const pattern='float arch=sin(10.*bank-2.66*t+data.z)*exp(-1.48*abs(bank));'
  if(!shader.fragmentShader.includes(source)||!shader.fragmentShader.includes(pattern))
    throw Error('当前船只尾浪材质版本不匹配')
  shader.fragmentShader='uniform sampler2D xhWakeField;uniform vec4 xhWakeWindow,xhOars[4];\n'+shader.fragmentShader
    .replace('float paddle=length(vec2(d-5.-.47*data.w,s-1.54-.61*data.w));',`
      vec4 blade=xhOars[i];
      float paddle=length(p-blade.xy);`)
    .replace('float eddy=sin(19.*paddle-6.*t)*exp(-1.84*paddle)*step(data.x,1.12);',
      'float eddy=sin(22.*paddle-6.*t)*exp(-2.32*paddle)*blade.z;')
    .replace(pattern,`
      float trailPhase=sin(dot(p,vec2(1.19,1.63))+.92*t+data.z);
      float broken=sin(3.2*s+.77*t+1.33*trailPhase);
      bank+=.13*trailPhase+.11*broken;
      float arch=sin(8.4*bank-2.47*t+data.z+.96*trailPhase)*exp(-1.86*abs(bank));
      arch*=.43+.22*broken;
      if(i==0&&abs(xhWakeWindow.w)>1.5)arch=0.;`)
    .replace('max(0.,wake)*.23','max(0.,wake)*.15')
    .replace(source,source+`
      vec2 wakeUV=(p-xhWakeWindow.xy)*xhWakeWindow.z+.5;
      if(xhWakeWindow.w>.5&&max(abs(wakeUV.x-.5),abs(wakeUV.y-.5))<.494){
        vec3 surge=texture2D(xhWakeField,wakeUV).rgb;
        float edge=1.-smoothstep(.37,.49,max(abs(wakeUV.x-.5),abs(wakeUV.y-.5)));
        slopes+=(surge.xy-.50196)*.19*edge;
        foam+=surge.z*.27*edge;
      }`)
  const points=[],MAX_AGE=4.25
  let lastTime=-Infinity,last=null,flow=0
  function paint(t){
    surface.fill(128)
    for(let i=2;i<surface.length;i+=4)surface[i]=0
    for(const p of points){
      const age=t-p.t
      const radius=.28+Math.sqrt(1+1.8*age)*(.58+.18*p.power)-.52+age*(.48+.18*p.power)
      const extent=radius+.56
      const x0=(p.x-box.x)/step+size/2-.5,z0=(p.z-box.y)/step+size/2-.5
      const limit=Math.ceil(extent/step)
      const strength=p.power*Math.pow(1-age/MAX_AGE,1.5)*Math.min(1,age*9)
      const fromX=Math.max(0,Math.floor(x0-limit)),toX=Math.min(size,Math.ceil(x0+limit))
      for(let z=Math.max(0,Math.floor(z0-limit));z<Math.min(size,z0+limit);z++){
        const dz=(z-z0)*step
        for(let x=fromX;x<toX;x++){
          const dx=(x-x0)*step,d2=dx*dx+dz*dz
          if(d2>extent*extent||d2<Math.max(0,radius-.62)**2)continue
          const d=Math.sqrt(d2)+.0001
          const side=(dx*p.nx+dz*p.nz)/d
          if(side<.02)continue
          const arc=(d-radius)+.075*Math.sin((dx-dz)*4+p.seed)+.085*Math.sin(dx*1.47+dz*2.4+p.seed*1.7)
          const a=arc*6
          const crest=Math.cos(arc*14)*strength*side*side*(.67+.31*Math.sin(p.seed+dx*3.4+dz*3.09))/(1+a*a)
          const j=(z*size+x)*4
          surface[j]=Math.max(0,Math.min(255,surface[j]+crest*dx/d*69))
          surface[j+1]=Math.max(0,Math.min(255,surface[j+1]+crest*dz/d*69))
          surface[j+2]=Math.min(255,surface[j+2]+Math.max(0,crest-.046)*171)
        }
      }
    }
    tex.needsUpdate=true
  }
  return function update({ex,fleet,time,night}){
    const sailing=ex.mode==='boat'&&!ex.route
    if(fleet.wake)fleet.wake.visible=false
    while(points.length&&time-points[0].t>=MAX_AGE)points.shift()
    const vessel=sailing||night?.shore?.isStepping()
    if(!vessel&&!points.length){last=null;flow=0;box.w=0;return}
    if(sailing){
      const {x,z}=ex.p
      if(last){
        const dx=x-last.x,dz=z-last.z,d=Math.hypot(dx,dz),dt=time-last.t
        if(d>5||dt>1.5){last=null;flow=0}
        else if(d>.27&&dt>.061){
          const u=dx/d,v=dz/d
          const speed=Math.min(1,d/dt/2.4)
          flow=flow*.53+speed*.47
          for(const sign of [-1,1]){
            const nx=-v*sign,nz=u*sign
            points.push({x:x-u*1.63+nx*.72,z:z-v*1.63+nz*.72,nx,nz,
              power:.18+.66*flow,seed:time*2.2+sign,t:time})
          }
          last=null
        }
      }
      if(!last)last={x,z,t:time}
    }else last=null
    if(!points.length){box.w=sailing?-2:0;return}
    if(points.length>32)points.splice(0,points.length-32)
    box.w=sailing?2:1
    if(time-lastTime<1/38)return
    lastTime=time
    const anchor=points[points.length-1]
    box.x=Math.round(anchor.x/step)*step;box.y=Math.round(anchor.z/step)*step
    paint(time)
  }
}
