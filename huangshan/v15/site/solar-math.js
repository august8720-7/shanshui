// NOAA GML Solar Calculator / Jean Meeus, simplified for one local date in Huangshan.
// No weather, haze or polar edge case. Coordinates as in data.js; angles in degrees.
const {sin,cos,tan,asin,acos,atan,atan2,PI}=Math
const d=PI/180,rev=1/d,clamp=x=>Math.max(-1,Math.min(1,x))
export const eventDay={year:2026,month:12,day:20,utcOffset:8}
export function solarAt(minute,lat=30.1440836,lon=118.1573259){
  const utc=Date.UTC(2026,11,20)+(minute-480)*60000
  const T=(utc/86400000+2440587.5-2451545)/36525
  const mean=((280.46646+T*(36000.76983+T*.0003032))%360)*d
  const M=(357.52911+T*(35999.05029-.0001537*T))*d
  const e=.016708634-T*(.000042037+.0000001267*T)
  const eq=(1.914602-T*(.004817+.000014*T))*sin(M)+(.019993-.000101*T)*sin(2*M)+.000289*sin(3*M)
  const omega=(125.04-1934.136*T)*d
  const lambda=mean+d*(eq-.00569-.00478*sin(omega))
  const ob=(23+(26+(21.448-T*(46.815+T*(.00059-T*.001813)))/60)/60+.00256*cos(omega))*d
  const decl=asin(sin(ob)*sin(lambda)),y=tan(ob*.5)**2
  const eqt=4*rev*(y*sin(2*mean)-2*e*sin(M)+4*e*y*sin(M)*cos(2*mean)-.5*y*y*sin(4*mean)-1.25*e*e*sin(2*M))
  const H=((minute+eqt+4*lon-480)/4-180)*d,p=lat*d
  const geometric=asin(clamp(sin(p)*sin(decl)+cos(p)*cos(decl)*cos(H)))*rev
  const azimuth=(180+rev*atan2(sin(H),cos(H)*sin(p)-tan(decl)*cos(p)))%360
  let h=geometric,u=tan(d*h)
  const bend=(h>85?0:h>5?58.1/u-.07/u**3+.000086/u**5:h>-.575?
   1735+h*(-518.2+h*(103.4+h*(-12.79+h*.711))):-20.772/u)/3600
  return {geometric,elevation:geometric+bend,azimuth,refraction:bend,minute}
}
export function referenceDawn(lat,lon){
  let a=360,b=510
  for(let i=0;i<28;i++){
    let t=(a+b)*.5
    if(solarAt(t,lat,lon).geometric<-.833)a=t
    else b=t
  }
  return solarAt((a+b)*.5,lat,lon)
}
// Local terrain masking, not a physical line-of-sight guarantee.
// Height samples are interpolated from the same unchanged GLO-30 triangles as the mesh.
export function skyline(height,x,z,azimuth,eye=1.62){
  const ref=height(x,z)+eye,dx=sin(d*azimuth),dz=-cos(d*azimuth)
  let high=-99,range=0,y=0
  for(let s=3;s<11600;s+=Math.min(29,2.55+s*.004)){
     let X=x+s*dx,Z=z+s*dz
     if(Math.max(Math.abs(X),Math.abs(Z))>11826)break
     let m=height(X,Z),a=rev*atan2(m-ref,s)
     if(a>high){high=a;range=s;y=m}
  }
  return {horizon:high,range,y}
}
export function localTime(m){
  let n=Math.round(m)
  return [Math.floor(n/60),n%60].map(q=>('0'+q).slice(-2)).join(':')
}

