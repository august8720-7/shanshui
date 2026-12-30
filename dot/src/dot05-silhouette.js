// Dot05: view-only foliage. Pad the exact stem anchor from Park01; phase,
// seed, old map positions, root heights and capsules stay constant. Both
// gapped branch silhouettes use the painted leaf atlas already on disk.
import {cos,sin,shade} from './math.js'

export function splitWillow05(curtain,batch,top,base,side,angle,color,bend=1,segments=3){
 const key=top[0]*17.3+top[1]*.941+top[2]*5.739
 const shake=sin(key),edge=shake<0?-1:1
 const drift=(p,x,n)=>[p[0]+side[0]*x,p[1]+n,p[2]+side[2]*x]
 const sideAt=(scale,theta)=>[
  (side[0]*cos(theta)-side[2]*sin(theta))*scale,0,
  (side[0]*sin(theta)+side[2]*cos(theta))*scale]
 const span=top[1]-base[1]
 const first=base[1]+span*(.027+.19*shake*shake)
 const tier=base[1]+span*(.17+.25*Math.abs(shake))
 // Share attachment but not the hem, width, normal or leaf shadow.
 curtain(batch,drift(top,.29*edge,0),drift([base[0],first,base[2]],(.46+.21*shake)*edge,0),
  sideAt(.364+.078*shake,.371*edge),angle+.436*edge,shade(color,.862),bend*.87,segments)
 curtain(batch,drift(top,-.17*edge,0),drift([base[0],tier,base[2]],-(.53+.18*shake)*edge,0),
  sideAt(.303+.046*shake,-.474*edge),angle-.548*edge,shade(color,1.032),bend*1.28,2)
}

// This function affects only procedural display instances; collision
// indices and original crown clearance continue to read the old points.
export function crownStretch05(tree){
 const s=sin(tree.key*91.173+tree.kind*2.716),c=cos(tree.key*7.617+tree.x*.136)
 const p=sin(tree.x*.037+tree.z*.044),q=cos(tree.x*.018-tree.z*.063)
 return [1.+.11*s+.062*p,1.+.088*c+.055*q,1.+.107*c+.066*p]
}

export const crownVertex05=`
 if(xhView05.z>.5){
  float curl05=climate.x;
  const vec2 windAxis05=vec2(.527,-.85);
  float group05=sin(position.x*.012+position.z*.016)*cos(position.z*.018-position.x*.008);
  float width05=.736+.317*curl05+.128*group05;
  float v05=max(0.,pow(j,.85)-j-.038);
  p.xz+=side*(u-.5)*h*normal.y*(width05-1.);
  p.xz+=h*j*(windAxis05*(curl05-.5)*.171 + side*(v05-.01)*.61);
  p.y+=h*max(0.,j-.051)*((curl05-.5)*.188+.077*group05);
  n=normalize(vec3(side.x*(u-.5)*1.42+windAxis05.x*.17*(curl05-.7),
    .342+.61*j,side.y*(u-.5)*1.42+windAxis05.y*.17*(curl05-.7)));
 }
`
