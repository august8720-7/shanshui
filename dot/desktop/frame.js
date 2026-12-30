import {Matrix4} from 'three'
const identity=new Matrix4()

export function readout(el,value){
  if(el.textContent===value)return
  const node=el.firstChild
  if(node?.nodeType===3&&!node.nextSibling)node.data=value
  else el.textContent=value
}

// Three normally recomputes every world transform before every pass. These
// passes share one simulation timestamp. Skip invisible branches completely,
// and recompute them on the first frame they become visible again.
function pose(object,world){
  if(!object.visible)return
  // Most pieces already have metre coordinates in their vertex buffer.
  // Check the authored transform on every visit: a reused or reparented
  // object can leave this fast path on the very next frame.
  const p=object.position,s=object.scale,q=object.quaternion
  const fixed=object.matrixAutoUpdate&&p.x===0&&p.y===0&&p.z===0&&
    s.x===1&&s.y===1&&s.z===1&&q.x===0&&q.y===0&&q.z===0&&q.w===1
  if(fixed)object.matrix.identity()
  else if(object.matrixAutoUpdate)object.updateMatrix()
  if(object.matrixWorldAutoUpdate){
    if(world)object.matrixWorld.copy(object.matrix)
    else if(fixed)object.matrixWorld.copy(object.parent.matrixWorld)
    else object.matrixWorld.multiplyMatrices(object.parent.matrixWorld,object.matrix)
    object.matrixWorldNeedsUpdate=false
  }
  const children=object.children
  const grounded=world&&fixed&&object.matrixWorldAutoUpdate
  for(let j=0;j<children.length;j++)pose(children[j],grounded)
}
export function sharedFrame(R) {
  const s=R.scene
  s.matrixWorldAutoUpdate=false
  // The survey layers are built in world metres. Their visibility, vertex
  // buffers and LOD may change, but their transforms are constant. Leave
  // every movable, replaceable or unregistered layer on the dynamic path.
  const fixed=R.surveyRoots=new Set()
  R.registerSurvey=(...roots)=>{
    for(const group of roots){
      if(!group||group.parent!==s||fixed.has(group))continue
      group.updateWorldMatrix(true,true)
      fixed.add(group)
      const attach=({child})=>child.updateWorldMatrix(true,true)
      group.addEventListener('childadded',attach)
      group.xhStreets?.group.addEventListener('childadded',attach)
      group.addEventListener('removed',()=>fixed.delete(group))
    }
  }
  R.preparePasses=()=>{
    // The root has no parent. Camera matrices remain Three's responsibility.
    if(s.matrixAutoUpdate)s.updateMatrix()
    s.matrixWorld.copy(s.matrix)
    const world=s.matrixWorld.equals(identity)
    for(const child of s.children)if(!fixed.has(child))pose(child,world)
  }
}
