// 【推断】阮公墩环岛灌丛、篱边竹影和柳浪闻莺的草地明暗。
// Use existing trunks, measured banks, and H09W's open bamboo fence.
// No new walls, paths, boats, walkable surfaces or collision volumes.
import {InstancedMesh,Object3D} from 'three'
import {bindBotany} from '../src/dot03-canopy.js'
import {Model,lerpPt} from '../src/mesh.js'
import {byId} from '../src/places.js'
import {rng,sin,cos,shade,tint} from '../src/math.js'
import {isPaved} from '../src/dot03-soil.js'
import {oval,gardenSprigs,archedSpray} from '../src/dot03-botany.js'

function add(p,a,d,h){return [p[0]+cos(a)*d,p[1]+h,p[2]+sin(a)*d]}

function boughs(m,root,h,spread,green,r){
  const foliage=m.mat('foliage'),tips=m.mat('leaves'),stem=m.mat('bark')
  const v=add(root,r(-3,3),spread*.14,h*.22)
  stem.tube(root,v,h*.038,h*.017,0x695236,5)
  for(let n=0;n<9;n++){
    const a=n*2.39996+r(-.25,.25)
    const side=n/9,reach=spread*r(.28,.71)*(1.-side*.61)
    const b=add(v,a,reach,r(.068,.29)*h+side*.49*h)
    const elbow=add(lerpPt(v,b,.56),a+.73,.091,-.073*h)
    stem.tube(v,elbow,.021*h,.013*h,0x765b39,4)
    stem.tube(elbow,b,.013*h,.004*h,0x736142,4)
    const fill=tint(green,0xd6e5b3,.5)
    archedSpray(foliage,elbow,spread*r(.56,1.34),h*r(.42,.78),a-1.57,r(.27,1.12),shade(fill,.72+r()*.38))
    archedSpray(foliage,b,spread*r(.57,1.31),h*r(.29,.61),a+r(-2.65,-.45),r(.13,1.48),fill)
    for(let j=0;j<5;j++){
      const p=lerpPt(elbow,b,.5+.12*j)
      oval(tips,p,a+(j%2?1:-1)*r(.31,1.18),r(.093,.185),r(.044,.126),r(.025,.048),shade(green,r(.84,1.22)))
    }
  }
}

function cane(m,x,y,z,h,a,r){
  const stem=m.mat('plain'),leaf=m.mat('leaves')
  const dir=r(.032,.224),tone=shade(0x788047,r(.74,1.29))
  const pt=k=>add([x,y,z],a,(.4*k+.60*k*k)*h*dir,h*k-.054*k*k*h)
  for(let i=0;i<9;i++){
    const p=pt(i/9),q=pt((i+1)/9),d=.026-i*.00221
    stem.tube(p,q,d,d-.002,tone,7)
    stem.tube(p,lerpPt(p,q,.064),d*1.12,d*.98,shade(tone,1.23),7)
    if(i<3)continue
    const bearing=a+(i%2?1:-1)*r(.88,1.82)
    const knee=add(q,bearing,r(.27,.34),r(.169,.264))
    const end=add(knee,bearing+r(-.25,.25),r(.248,.524),r(-.141,.08))
    stem.tube(q,knee,.009,.006,tone,4);stem.tube(knee,end,.006,.003,tone,4)
    for(let j=0;j<14;j++){
      const start=j<6?lerpPt(q,knee,j/6):lerpPt(knee,end,(j-6)/8)
      const v=bearing+r(.41,1.24)*(j%2?-1:1)
      const col=tint(0x4d753f,0xa1ad56,r())
      const length=r(.154,.34)
      oval(leaf,start,v,length,r(-.204,.052),r(.018,.034),col)
      if(j%3!==0)continue
      const twine=add(start,v,length*.94,.033)
      stem.tube(start,twine,.004,.002,tone,3)
      for(let k=-1;k<=1;k++)oval(leaf,twine,v+.63*k,r(.16,.29),r(-.22,-.034),r(.019,.037),shade(col,1.13))
    }
  }
}

export function coverts(R,w){
  const m=new Model(),r=rng(227141),site=byId.ruan
  const roots=[],stands=Array.from({length:7},()=>[])
  const pose=new Object3D()
  // A handful of shared shrubs at the scales of the individual roots.
  // The island retains the same finite set on each return.
  function hedge(root,h,radius){
    const choice=rng(Math.round(root[0]*93017+root[2]*591229))
    const k=Math.floor(choice(0,stands.length))
    pose.position.set(...root);pose.rotation.y=choice(-Math.PI,Math.PI)
    pose.scale.set(radius,h,radius*choice(.775,1.187))
    pose.updateMatrix()
    stands[k].push(pose.matrix.clone())
  }
  const dry=(x,z)=>!w.lake(x,z)&&!w.building(x,z)&&!w.hardscape(x,z)&&
    !w.path(x,z,false,-.48)&&!isPaved(w,x,z)&&w.ground(x,z)>.33
  for(const t of w.trees){
    const x=t.x,z=t.z
    if(t.hidden||(x-site.x)**2+(z-site.z)**2>54**2||!dry(x,z))continue
    const radius=1.9+t.h*.159
    const fall=r(.49,2.24)
    // The outer boughs grow from woody splits on a tree that already
    // owns a footprint. The gaps between trunks remain walkable.
    const shore=w.bankDist(x,z)<10
    if(shore||t.key%3){
      hedge([x,w.ground(x,z)-.123,z],Math.min(t.h*.66,r(3.57,5.3)),radius*.99)
    }
    for(let i=0;i<(shore?7:4);i++){
      const a=fall+i*2.4,d=r(1.06,1.46)*radius
      const X=x+cos(a)*d,Z=z+sin(a)*d
      if(!dry(X,Z)||Math.hypot(X-site.x,Z-site.z)<4.8)continue
      const y=w.ground(X,Z),size=r(.61,1.71)
      hedge([X,y-.041,Z],size,size*r(.61,1.12))
      if(i%2===0)gardenSprigs(m,X,y,Z,size,size*.69,0)
      roots.push([X,Z,size])
    }
  }
  // Small outlying thickets are denser near the water. Ground and shore
  // probes use the same metres as the player's feet. Leave the middle
  // of the little clearing open, with breaks between plant groups.
  for(let k=0;k<124;k++){
    const angle=k*2.39996,q=8.1+Math.sqrt(r())*36
    const x=site.x+cos(angle)*q,z=site.z+sin(angle)*q
    if(!dry(x,z)||w.bankDist(x,z)<.9)continue
    const height=r(.86,1.69)
    for(let j=0;j<3;j++){
      const a=angle+2.4*j,reach=j?r(.71,1.41):0
      const X=x+cos(a)*reach,Z=z+sin(a)*reach
      if(!dry(X,Z))continue
      const size=j?r(.44,.91)*height:height
      hedge([X,w.ground(X,Z)-.07,Z],size,size*r(.92,1.26))
      roots.push([X,Z,size])
    }
  }
  // Reuse the original field placement. A breathing space is kept
  // at the gap in the fence, with all rigid canes inside existing fence contacts.
  for(const [a,b] of [[[-495.66,-427.65],[-494.48,-424.35]],[[-493.92,-421.14],[-491.58,-417.43]]]){
    for(let i=0;i<9;i++){
      const u=(i+r(.16,.84))/9,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u
      if(!dry(x,z)||w.walkable(x,z,.07))continue
      for(let j=0;j<3;j++){
        const X=x+r(-.067,.067),Z=z+r(-.094,.094)
        if(!w.walkable(X,Z,.07))cane(m,X,w.ground(X,Z)-.035,Z,r(1.7,4.54),r(-3,3),r)
      }
      for(let k=0;k<2;k++){
        const X=x+.73-.23*k
        if(!dry(X,z))continue
        const s=r(.31,.57)
        hedge([X,w.ground(X,z)-.033,z],s,s*.94)
        roots.push([X,z,s])
      }
    }
  }
  const group=m.build(R.mats,'阮墩 · 环碧林缘（示意）')
  for(const [i,rows] of stands.entries()){
    if(!rows.length)continue
    const sample=new Model(),pivot=[0,0,0]
    const ink=tint(0x527a45,0xb1b359,i/(stands.length-1))
    boughs(sample,pivot,1,1,ink,rng(8217051+i*127))
    for(const [mat,b] of Object.entries(sample.sheets)){
      const geo=b.geometry()
      bindBotany(geo,0)
      const bush=new InstancedMesh(geo,R.mats[mat],rows.length)
      bush.name='林下 · 萌枝 '+i+' / '+mat
      for(let j=0;j<rows.length;j++)bush.setMatrixAt(j,rows[j])
      bush.layers.enable(1)
      bush.computeBoundingSphere()
      group.add(bush)
    }
  }
  R.scene.add(group)
  return {group,roots}
}
