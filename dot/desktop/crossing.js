// 【推断】仅在原踏步和可操控的船上调整姿势。船、踏步、驻足点的
// 碰撞和米制坐标仍由原有靠岸控制器给出。
import * as T from 'three'
import {traceWalker} from '../../shared/trace.mjs'
import {clearance} from './clearance.js'
import {clamp} from '../src/math.js'
const blend=(a,b,r)=>a+(b-a)*r

export function crossing(game,vista){
  const {ex,night,fleet,R}=game
  const marker=night.shore
  const show=traceWalker(T,ex.pilot.root,R.uniforms.mirrorPass)
  const shouldReveal=clearance(game)
  function seat(pilot,amount,dir,x,z,y,t){
    if(amount<=0)return
    const {legs,arms,root,torso}=pilot
    const factor=amount*amount*(3-2*amount)
    // Lower hips while supporting the forearms and bending both knees.
    torso.position.y=blend(torso.position.y,.87,factor)
    torso.rotation.x=blend(torso.rotation.x,-.19+.015*Math.sin(t*1.61),factor)
    for(const {leg,shin,shoe} of legs){
      leg.rotation.x=blend(leg.rotation.x,1.34,factor)
      shin.rotation.x=blend(shin.rotation.x,-1.37,factor)
      shoe.rotation.x=blend(shoe.rotation.x,.042,factor)
    }
    for(const {upper,forearm} of arms){
      upper.rotation.x=blend(upper.rotation.x,.45,factor)
      forearm.rotation.x=blend(forearm.rotation.x,.88,factor)
    }
    const yaw=-dir+Math.PI-.45
    const toX=x+1.22*Math.sin(dir)+.09*Math.cos(dir),toZ=z-1.22*Math.cos(dir)+.09*Math.sin(dir)
    root.position.set(blend(root.position.x,toX,factor),blend(root.position.y,y+.173,factor),blend(root.position.z,toZ,factor))
    root.rotation.y+=Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y))*factor
    root.visible=true
  }
  return function update(){
    R.revealWalk=!vista.active&&shouldReveal()
    show(!R.revealWalk&&!vista.active&&ex.mode==='walk'&&ex.inFollow)
    if(vista.active)return
    const phase=marker.transfer
    if(phase){
      const amount=phase.goingAboard?phase.fraction:1-phase.fraction
      seat(ex.pilot,clamp((amount-.79)/.21),phase.d.angle,phase.d.float.x,phase.d.float.z,.015,game.time)
    }else if(ex.mode==='boat'&&!ex.route){
      const ship=fleet.user.root
      ex.pilot.pose(0,0)
      seat(ex.pilot,1,ex.boatDir,ex.p.x,ex.p.z,ship.position.y,game.time)
    }
  }
}
