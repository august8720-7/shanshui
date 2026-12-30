// 【推断】Walk at constant speed along the same checked line as the landing.
// Coordinates are local metres. No new berths or access decisions here.
export function boardingLeg(d,start){
  const x=start.x,z=start.z
  const normal=(x-d.x)*d.nx+(z-d.z)*d.nz
  const side=(x-d.x)*d.nz-(z-d.z)*d.nx
  // Someone already on the timber ramp need not turn back to the bank.
  // Otherwise follow the segment accepted by clearSteps to the shore end.
  const join=normal<.51&&Math.abs(side)<=.455?-.72:.51
  const dx=d.x+join*d.nx-x,dz=d.z+join*d.nz-z
  const length=Math.hypot(dx,dz)
  return {
    from:join+length,join,yaw:Math.atan2(dx,-dz),
    project(left,point){
      if(left<=join||!length)return left
      const t=Math.max(0,1-(left-join)/length)
      point.x=x+t*dx
      point.z=z+t*dz
      return normal+t*(join-normal)
    }
  }
}
