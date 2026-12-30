// Gait changes from distance, not elapsed wall time. The support foot
// moves back by the distance already travelled while the other clears
// the next tread. The lake rig resolves shoe pitch and the second IK pass.
import {plantFoot} from '../../dot/src/dot03-person.js'
import {clamp,mix,smooth} from './routes.mjs'
const tau=2*Math.PI
export function cadence(speed,slope=0,boarding=false){
 const run=boarding?0:smooth((speed-1.67)/2.78)
 const climb=clamp(Math.abs(slope)/.74)
 const stride=mix(1.38,2.21,run)*(1-.264*climb)*(boarding?.819:1)
 return {stride,run}
}
export function motionFor(length){
 return function move(phase,strength,run,side,slope){
   const f=phase/tau+(side<0?.5:0),u=f-Math.floor(f)
   const contact=.539-.143*run,swing=clamp((u-contact)/(1-contact))
   const amplitude=Math.sin(swing*Math.PI)
   const distance=length()
   const front=distance*(u<contact?.5*contact-u:contact*(smooth(swing)-.5)+.029*Math.sin(swing*tau))*strength
   const rise=smooth((u/contact-.62)/.367)*(1-smooth(swing/.54))
   const ankle=strength*(.1*(1-smooth(u/.095)+smooth((u-.91)/.09))-.213*rise-.103*run*amplitude)
   const toes=Math.max(0,-Math.sin(ankle))*.171+Math.max(0,Math.sin(ankle))*.071
   const elevation=.091+.075*run+.105*clamp(Math.abs(slope)*1.41)
   const sole=.061+strength*(elevation*amplitude**1.74+slope*front)+toes
   const step=phase/tau-Math.floor(2*phase/tau)*.5
   const lift=Math.min(.858,.847-.021*Math.cos(2*phase)+.007*run)
   const support=distance*Math.min(contact*.5,Math.abs(step-contact*.5))
   const max=.061+Math.sqrt(Math.max(.1,.83*.83-support*support))-Math.abs(slope*support)
   const hip=mix(.895,Math.min(lift,max),strength)
   return {hip,...plantFoot({f:front,rest:sole,pitch:ankle+Math.atan(slope)},hip)}
 }
}
