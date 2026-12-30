// Dot03 · composition at a place chosen on the in-game map. Align to the
// authored sightline, never to the position of the last unrelated camera.
// Values: high span (m), pitch down, horizontal difference from Park01 yaw,
// look-ahead (m), one-press view. The matching eye shot is always the
// original author's camera, from the very same safe point. No player warp.
import {rad,hypot} from './math.js'
export const portraits={
 // Map arrival only: offset from the willow crown on the foot-to-eye ray.
 wuzhuang:[25.9,43.2,-30,7.22,'看门楼'], 'field-gate':[13,49,-13,2.74,'看站台'],
 yuhu:[136,43,-31,39.6,'望霁虹桥'], court:[24,45,17,6.3,'看花窗'],
 lang:[25.5,46,-24,7.2,'看长廊'], baybridge:[24.3,42,37,6.85,'看折桥'],
 su:[42,43,-22,11.75,'望压堤桥'], stele:[26.8,43,18,7.65,'看题字'],
 renfeng:[32,44,28,8.24,'看湖亭'], 'field-map':[13.2,62,-36,2.56,'看导览图'],
 lotus:[31.5,43,-11.9,7.9,'看荷塘'], west:[26.8,41,-28,6.48,'望西里湖'],
 fish:[14,61,9,3.09,'看锦鲤'], duan:[69,40,33,19.4,'望断桥'],
 bai:[47,40,-24,13.0,'望白堤'], ping:[31,43,46,4.8,'望外湖'],
 bao:[114.4,38.4,22.8,34.04,'看保俶塔'], yue:[35.6,41,14,10.23,'看山门'],
 xiling:[34,39,-24,9.32,'看西泠桥'], moon:[0,0,0,0,'望三潭'],
 hu:[48.5,48,23,13.51,'看湖心亭'], island:[34.9,45,-21,8.64,'看九曲桥'],
 // The central island clearing needs the shore in the 2.5D frame.
 ruan:[54,39,16,17.28,'看湖心'],
 chang:[28,42,17,6.43,'望雷峰塔'], lei:[166.9,38.1,-30.8,49.71,'看雷峰塔'],
 bell:[33.8,43,18,9.31,'听钟处'], peaks:[28,43,18,7.7,'望双峰'],
 willow:[45,44,-19,12.31,'看岸柳'], ji:[35.4,36.4,-16,9.83,'看集贤亭'],
 wushan:[141.7,47.6,-66.8,10.23,'看城隍阁'], fountain:[110,44,25,31.6,'看喷泉']
}

// On the three hillside portraits, give more weight to the vertical
// silhouette on tall screens. Keep the subject intact when rotating a
// phone; retain a manual orbit or zoom if the visitor has taken over.
const tall={bao:.722,wushan:1.092,lei:.872}
export function fitSilhouette(f,aspect){
 const v=f.visit,goal=v?.profile
 if(!goal||v.closing||f.userOrbit||goal.aspect===aspect)return
 const [span,,offset,lead]=portraits[v.id]
 const k=Math.max(0,Math.min(1,(1.066-aspect)/.604))
 const narrow=k*k*(3-2*k)
 const scale=1+(tall[v.id]-1)*narrow
 const ratio=f.span/v.span
 v.span=span*scale;v.lead=lead*scale
 f.span=Math.max(5.7,Math.min(v.span,v.span*ratio))
 // The temple sits very near an intact city footprint. The negative
 // angle keeps its silhouette free of that roof. On phones we move
 // the framing along the film plane rather than orbiting into it.
 const frieze=v.id==='wushan'
 v.cross=frieze?32.93+8.69*narrow:0
 f.orbitGoal=v.yaw+offset*(frieze?1:1-.48*narrow)*rad
 goal.aspect=aspect
}
export function frameArrival(ex){
 if(!ex.inFollow||!ex.focus?.id||ex.deckView||ex.route)return false
 const p=ex.focus,profile=portraits[p.id]
 if(!profile||!profile[0]||hypot(ex.p.x-p.x,ex.p.z-p.z)>2.15)return false
 const [span,tilt,offset,lead,label]=profile
 const yaw=(p.id==='chang'&&ex.R.camera.aspect<.95?-116.6:p.yaw)*rad
 const f=ex.follow
 f.releaseEntry()
 f.visit={span,wide:span>37,closing:false,id:p.id,x:ex.p.x,z:ex.p.z,yaw,pitch:p.pitch*rad,fov:p.fov||51,lead,label}
 f.userOrbit=false
 const scale=span>60?Math.min(1,.57+ex.R.camera.aspect*.325):1
 f.orbitGoal=yaw+offset*scale*rad;f.pitchGoal=-tilt*rad
 f.span=span;f.lead=lead
 if(tall[p.id])f.visit.profile={}
 ex.updateCamera(0);ex.R.invalidate=true
 return true
}
export function sightline(ex){
 const v=ex.follow.visit
 return ex.inFollow&&v&&!ex.follow.userOrbit&&!ex.route&&hypot(ex.p.x-v.x,ex.p.z-v.z)<1.37?v:null
}
export function lookAtSite(ex){
 const v=sightline(ex)
 if(!v)return false
 ex.yaw=v.yaw;ex.pitch=v.pitch;ex.fov=v.fov
 ex.third=false;ex.setFollow(false)
 return true
}

