// The player owns their stance. Preserve a stopped hiker's last actual
// shoulder, including a round trip through the atlas. Only an intentional
// change of trail distance may begin another lateral move.
export function stableShoulder(){
  let road,d=0,x=0,z=0
  return (at,pose,seek,dt)=>{
    const same=road===at.r&&Math.abs(d-at.d)<.00002
    if(!same){
      const gain=seek||road!==at.r?1:1-Math.exp(-Math.min(.12,dt)*6.5)
      x+=(pose.x-x)*gain;z+=(pose.z-z)*gain
      road=at.r;d=at.d
    }
    pose.x=x;pose.z=z
    return pose
  }
}

// On a narrow trail, approaching visitors wait with both feet on their
// own segment when the player has stopped in front of them. A departing
// visitor can walk away. The reference road and route policy are untouched.
export function approachRate(sample,position,speed,rate){
  const distance=(position-sample.d)*sample.sign
  if(speed>.024||distance<=0||distance>=2.95)return rate
  const t=Math.max(0,(distance-1.31)/1.64)
  return Math.min(rate,t*t*(3-2*t))
}

// Route ink is a planning aid on the normal map, not a line in the air.
// Only the two routed map ribbons have side/viewport/highlight together.
export function surveyInk(network,scenic){
  network.group.traverse(o=>{
    const u=o.material?.uniforms
    if(u?.highlight&&u.viewport&&u.weight&&o.geometry?.attributes.side){
      if(scenic){
        if(o.userData.trailLayer===undefined)o.userData.trailLayer=o.layers.mask
        o.layers.mask=0
      }else if(o.userData.trailLayer!==undefined){
        o.layers.mask=o.userData.trailLayer
        delete o.userData.trailLayer
      }
    }
  })
}
