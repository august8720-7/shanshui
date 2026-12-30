import {greatEgret,phaseStore,flockPhase} from './dot03-heron.js'
import {brocadeCarp} from './dot03-koi.js'
import * as T from 'three'
import {Model} from './mesh.js'
import {TAU,PI,bearing,rng,shade,cos,sin,mix,clamp,hypot} from './math.js'

// Body sections run from snout (-Z) to tail (+Z). Caudal oscillation is applied in the vertex shader.
export function carp(mats,pattern){
 const m=new Model(),b=m.mat('koi'),r=rng(713+pattern)
 const orange=pattern%2===1?0xf34615:0xf8832e
 const pearl=0xfff2d9,base=pattern===0?0xe93210:pattern===1?0xf6a52c:pearl
 const rings=[[-.338,.021,.02,-.01],[-.31,.046,.041,0],[-.26,.063,.058,.007],[-.192,.081,.079,.006],[-.122,.083,.095,.008],[-.025,.074,.094,.01],[.058,.06,.072,.008],[.135,.045,.056,0],[.197,.025,.031,0],[.251,.021,.026,0]]
 const N=12
 for(let j=0;j<rings.length;j++){
  const [z,x,y,lift]=rings[j]
  for(let i=0;i<=N;i++){
   const t=i*TAU/N,u=cos(t),v=sin(t)
   let col=base
   if(pattern>1){
    const red=(j<3&&u>.18)||(j>=3&&j<=5&&v>-.38)||(j>6&&j<9&&u>-.21)
    const black=pattern===3&&((j===4&&v<.51&&u>.41)||(j===6&&v>.36))
    col=black?0x3c3835:red?orange:pearl
   }else if(j===1||j>6)col=orange
   const k=b.vertex([x*v,y*u+lift,z],[v,u,j===0?-1:j>7?.48:0],shade(col,r(.96,1.06)*(.91+.14*u)),i/N,j/9)
   if(j&&i)b.ind.push(k-N-2,k-1,k,k-N-2,k,k-N-1)
  }
 }
 const fin=pattern>=2?0xfce4c8:shade(base,1.17)
 for(const a of [-1,1]){
  b.tri([0,0,.244],[0,a*.116,.393],[0,0,.349],fin)
  b.tri([0,0,.25],[0,a*.115,.393],[0,a*.028,.247],fin)
  b.quad([a*.048,-.025,-.177],[a*.16,-.052,-.122],[a*.165,-.057,-.024],[a*.041,-.028,-.084],fin)
  b.tri([a*.044,-.042,.02],[a*.093,-.069,.126],[a*.033,-.032,.091],fin)
  b.orb(a*.048,.036,-.264,.011,.011,.014,0x2c271d,6,4)
  b.orb(a*.053,.042,-.271,.004,.004,.004,pearl,4,3)
 }
 b.tri([0,.083,-.118],[0,.14,-.042],[0,.057,.136],fin)
 return m.build(mats,'红鱼池 · 锦鲤').children[0]
}
const schools=[
 [-608.88,1298.15,3.7,3.18,21],[-611,1291.1,4.25,2.99,14],
 [-591.21,1289.71,4.18,3.18,16],[-592.3,1296.31,3.34,2.84,12],
 [-601.33,1288,1.54,2.96,4]
]
class Pond{
 constructor(w,R){
  this.root=new T.Group();this.root.name='花港观鱼 · 红鱼池'
  this.w=w
  const rand=rng(796)
  this.pools=Array.from({length:4},(_,i)=>{
   const simple=carp(R.mats,i),source=brocadeCarp(R.mats,i)
   const motion=new T.InstancedBufferAttribute(new Float32Array(44*2),2)
   motion.setUsage(T.DynamicDrawUsage)
   simple.geometry.setAttribute('xhSchool',motion)
   source.geometry.setAttribute('xhSchool',motion)
   const a=new T.InstancedMesh(source.geometry,source.material,44)
   a.xhForms={simple:simple.geometry,full:source.geometry,motion}
   a.name='锦鲤 '+(i+1);a.userData.key='koi';a.count=0;a.frustumCulled=false
   this.root.add(a);return a
  })
  this.mx=new T.Object3D()
  this.fish=[]
  for(const [x,z,dx,dz,n] of schools)for(let i=0;i<n;i++){
   const m=rand(.18,.86),rx=m*dx,rz=m*dz,s=(rand()<.6?-1:1)*rand(.24,.58)/Math.max(.82,rx)
   const a=rand(0,TAU),phase=i*TAU/n+rand(-.22,.22)
   this.fish.push({x:x+rand(-.96,.96),z:z+rand(-.86,.86),rx,rz,s,a,phase,scale:rand(.53,1.08),idx:Math.floor(rand(0,4)),depth:rand(.14,.36)})
  }
 }
 update(camera,t,force=false){
  this.root.visible=force||hypot(camera.x+602,camera.z-1295,camera.y)<76
  if(!this.root.visible)return
  const close=force||hypot(camera.x+602,camera.z-1295,camera.y)<31
  for(const a of this.pools){
   a.count=0
   a.geometry=close?a.xhForms.full:a.xhForms.simple
  }
  const mx=this.mx
  for(const f of this.fish){
   const {rx,rz,z,x,a,s,phase,depth}=f
   const theta=t*s+phase+.12*sin(.46*t+a)
   const X=x+rx*cos(theta)+.44*sin(.31*t+a),Z=z+rz*sin(theta)+.21*cos(.35*t+phase)
   if(!this.w.lake(X,Z)||this.w.path(X,Z,true,-.27))continue
   const speed=s+.0552*cos(.46*t+a)
   const dx=-rx*speed*sin(theta)+.1364*cos(.31*t+a),dz=rz*speed*cos(theta)-.0735*sin(.35*t+phase)
   mx.position.set(X,Math.min(-depth+.041*cos(.81*t+a),-.154*f.scale-.027),Z)
   mx.rotation.set(.08*sin(.29*t+a),-Math.atan2(dx,-dz),.089*cos(.72*t+a),'YXZ')
   mx.scale.setScalar(f.scale);mx.updateMatrix()
   const mesh=this.pools[f.idx]
   mesh.xhForms.motion.setXY(mesh.count,a+phase,clamp(hypot(dx,dz),.04,1.53))
   mesh.setMatrixAt(mesh.count++,mx.matrix)
  }
  for(const a of this.pools){a.instanceMatrix.needsUpdate=true;a.xhForms.motion.needsUpdate=true}
 }
}

export function egret(mats){
 const m=new Model(),s=m.mat('plume'),white=0xf4eee1,black=0x393830
 s.orb(0,0,.06,.099,.108,.247,white,9,6)
 s.orb(0,.04,-.16,.06,.085,.051,white,6,4)
 s.tube([0,-.011,-.203],[0,.087,-.243],.054,.046,white,7)
 s.tube([0,.078,-.246],[0,.1,-.346],.043,.032,white,7)
 s.orb(0,.104,-.349,.045,.045,.074,white,8,5)
 s.tube([0,.103,-.404],[0,.087,-.53],.019,.004,0xf0b941,6)
 for(let a of [-1,1]){
  s.orb(a*.041,.116,-.367,.008,.008,.008,black,5,3)
  s.tube([a*.051,-.042,.18],[a*.049,-.064,.636],.015,.007,black,5)
  s.tri([0,.026,.166],[a*.09,0,.42],[0,-.022,.32],0xe1e0d2)
  const section=(x,y,z0,z1)=>[[x*a,y,z0],[x*a,y-.036,z1]]
  const pieces=[section(.044,.01,-.14,.178),section(.245,.097,-.144,.189),section(.48,.114,-.19,.132),section(.686,.041,-.12,.066),section(.808,-.013,-.052,.028)]
  for(let j=1;j<pieces.length;j++){
   const [p,q]=pieces[j-1],[b,c]=pieces[j]
   s.quad(p,q,c,b,shade(white,1-.036*j))
   for(let k=0;k<4;k++){
    const v=(t,d,z)=>[a*(mix(Math.abs(q[0]),Math.abs(c[0]),t)+d),mix(q[1],c[1],t),mix(q[2],c[2],t)+z]
    s.quad(v(k/4,0,-.016),v(k/4,.043,.066),v((k+1)/4,.06,.076),v((k+1)/4,0,-.012),0xe8e5d7)
   }
  }
 }
 return m.build(mats,'白鹭').children[0]
}
export class Wildlife{
 constructor(w,R,options={}){
  this.root=new T.Group();this.root.name='飞鸟与游鱼'
  this.pond=new Pond(w,R)
  const model=(options.birds===false?egret:(options.egret||greatEgret))(R.mats)
  const birds=this.birds=new T.InstancedMesh(model.geometry,model.material,61)
  this.flight=options.birds===false?null:phaseStore(birds)
  birds.count=0;birds.name='湖上白鹭';birds.frustumCulled=false;birds.userData.key='plume'
  this.root.add(this.pond.root,birds)
  this.mx=new T.Object3D()
  // Each flock glides on a shallow ellipse, occasionally banking towards the shore.
  this.flocks=[
   [739,1067,26.7,5,37,29,1.85,.089],
   [-1019,1805,6.45,3,32,18,1.3,.114],
   [-765,-180,13,5,43,56,.7,.079],
   [389,-1628,12,5,122,56,.24,.046],
   [-147,617,13,3,60,62,2.85,.069],
   [701,325,9,4,24,69,2.65,.089],
   [-94,-912,9,4,61,32,2.76,.082],
   [-1431,-696,8,5,58,30,3.12,.077],
   [-593,147,18,7,115,39,1.1,.045],
   [1391,-861,13,3,38,95,.7,.068],
   [-859,386,9,6,75,99,.16,.059],
   [-637,951,14,5,74,59,2.3,.077]
  ]
 }
 update(camera,t,force=false){
  this.pond.update(camera,t,force)
  const b=this.birds,m=this.mx
  b.count=0
  let group=-1
  for(let [cx,cz,h,n,rx,rz,q,s] of this.flocks){
   group++
   if(!force&&hypot(camera.x-cx,camera.z-cz,camera.y-h)>389)continue
   for(let i=0;i<n;i++){
    const a=q+(t-13.5)*s-i*.114+sin(t*.22+3.1*i)*.04
    const x=cx+(rx+cos(i*2.54)*3.1)*cos(a),z=cz+(rz+sin(i*1.98)*3.11)*sin(a)
    const y=h+1.87*sin(a*3.1+i*2.39)+cos(t*.83+i*.43)*.52
    m.position.set(x,y,z)
    m.rotation.set(-.053*cos(t*.71+i*3),-Math.atan2(-sin(a)*rx,-cos(a)*rz),.11*sin(a*3.8),'YXZ')
    m.scale.setScalar(.93+.17*cos(i*2.3))
    if(this.flight)this.flight.setXY(b.count,...flockPhase(group,i))
    m.updateMatrix();b.setMatrixAt(b.count++,m.matrix)
   }
  }
  if(this.flight)this.flight.needsUpdate=true
  b.instanceMatrix.needsUpdate=true;b.visible=!!b.count
 }
}
