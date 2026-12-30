// Contrapposto for the trail camera. The feet have stable world targets.
// Hips move under the pack; the gait solver is untouched at full cadence.
// A three-axis solve at each ankle counter-rotates the lateral leg swing.
import * as T from 'three'
import {sin,cos,smooth} from './math.js'
const zero=new T.Quaternion(),tilt=new T.Quaternion(),foot=new T.Quaternion()
const t=new T.Euler()
export function restPose(time,strength){
 const idle=1-smooth(.002,.827,strength)
 const slow=sin(time*.337-.54),cycle=.5+.5*sin(time*.635-1.08)
 const look=smooth(.798,.998,cycle)
 const hand=smooth(.64,.998,.5+.5*cos(time*.258+1.79))
 return {
  idle,look,hand,
  hipX:idle*(.024+.009*slow+.003*sin(time*.813)),
  drop:idle*(.0149+.0016*slow+.0009*sin(time)),
  arm:idle*(.12+.045*cycle),
  neck:idle*(-.124+.298*look+.046*slow-.05*hand),
  lean:idle*(.033+.012*cos(time*.411))
 }
}
export function stance(place,side){
 return {
  across:side*(side>0?.021:.016)*place.idle,
  forward:(side>0?-.064:.103)*place.idle,
  shift:(side>0?-.0017:.0023)*place.idle,
  turn:-side*(side>0?.104:.137)*place.idle
 }
}
export function counterRoll(shoe,roll,turn,state){
 if(Math.abs(roll)+Math.abs(turn)<.000001){
  shoe.rotation.set(state.ankle,0,0)
  return
 }
 zero.setFromEuler(t.set(-state.thigh-state.knee,0,0))
 tilt.setFromEuler(t.set(0,0,-roll))
 foot.setFromEuler(t.set(state.thigh+state.knee+state.ankle,turn,0,'XYZ'))
 shoe.quaternion.copy(zero).multiply(tilt).multiply(foot)
}
