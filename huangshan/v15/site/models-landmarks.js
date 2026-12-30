// 黄山 | 可替换地标。请一并保留 landmark-footprints.js 及 OSM 署名。
// No route vertices or elevations are mutated here. Foreground features decorate
// the viewpoint or its observed object; neither is automatically walkable.
import {naturalKit} from './landmark-nature.js'
import {footprints as f} from './landmark-footprints.js'
import {kit,finish,plaque,roof,contact,rng,lerp} from './models-kit.js'
const {PI,sin,cos,atan2,hypot,min,max,abs}=Math,tau=2*PI
const {slate,ashlar,plaster,window:glass,timber,granite,iron,leaf,paving}=finish
const wood=0x714a31,ink=0x374247,rock=0x999384,base=0x797267,quartz=0xb4aea1,bark=0x534335,marble=0xc0baae
const shade=[0xb4a896,0x918e83,0x99978e,0xaea390,0x868278,0x938978]
export function landmarkLayer(opts,sights,register){
 const {T,scene,geo,places,height,edges}=opts
 const N=naturalKit(opts,sights,register),K=kit(T),V=K.V
 const {lump,rock:slab,limb,pad,pine,brush}=N,{box:B,beam:rod,post,lathe,quad,tri,panel}=K
 const at=Object.fromEntries(places.map(p=>{let {x,z}=geo(p.lon,p.lat);return [p.name,[x,z]]}))
 let name='',cx=0,cy=0,cz=0,rot=0,R=rng(1842)
 function setup(x,y,z,a=0){cx=x;cy=y;cz=z;rot=a;N.local(x,y,z,a);K.local(x,y,z,a)}
 function mount(x,z,ang=0,off=0){setup(x,height(x,z)+off,z,ang)}
 function begin(key,s,ang=0){
   name=key;R=rng(s);N.seed(s+901)
   const [x,z]=at[name];mount(x,z,ang)
 }
 function finishSite(bodyLimit=1600,leafLimit=620,archLimit=1400){
   N.flush(name,bodyLimit,leafLimit)
   let obj=K.flush(sights,name)
   if(obj){obj.userData.landmark=name;register(obj,archLimit)}
 }
 function detail(title=' · 近景',range=230){
   let obj=K.flush(sights,name+title)
   if(obj){obj.userData.landmark=name;register(obj,range)}
 }
 function localHeight(x,z){
   const [a,,b]=N.world(x,0,z);return height(a,b)-cy
 }
 function patch(x,z,r=2,k=8,h=.62){
  for(let i=0;i<k;i++){
   let t=i*2.4,u=x+cos(t)*r*(.4+.6*R()),v=z+sin(t)*r*(.34+.66*R())
   brush(u,localHeight(u,v),v,(.58+.8*R())*h,5,.8+.44*R())
  }
 }
 function rail(points,H=.98,spacing=1.58,tone=0x8b8375,material=granite){
  let last=null
  for(let j=1;j<points.length;j++){
    let a=points[j-1],b=points[j],n=Math.ceil(hypot(b[2]-a[2],b[0]-a[0])/spacing)
    for(let i=j===1?0:1;i<=n;i++){
     let [x,y,z]=a.map((v,q)=>lerp(v,b[q],i/n))
     let ground=localHeight(x,z)
     if(ground<y-.16){
       let lo=max(ground-.128,y-1.68)
       B(x,(y+lo)*.5,z,.18,y-lo+.05,.18,tone,material)
       B(x,lo+.18,z,.31,.376,.31,base,granite)
     }
     let d=material===iron?.058:.132
     B(x,y+.455*H,z,d,H*1.09,d,tone,material)
     B(x,y+H+.018,z,d+.024,.072,d+.024,tone,material)
     if(last)for(let w of [.48,.935])rod(V(last[0],last[1]+w*H,last[2]),V(x,y+w*H,z),d*.31,d*.31,tone,material,7)
     last=[x,y,z]
    }
  }
 }
 // Build an *open* stone rim outside a real viewpoint, not a new route.
 function rim(x,z,a,r,m,amount=4){
   const pts=[]
   for(let i=0;i<=amount;i++){let u=a-m/2+m*i/amount,X=x+r*cos(u),Z=z+r*sin(u);pts.push([X,localHeight(X,Z)+.09,Z])}
   rail(pts,.96,1.72,0x998e7b)
 }
 function woodBranch(pts,diam=.13,colour=bark){
   limb(pts,colour,diam>.128?9:6,diam>.095?3:2)
 }
 function tufted(points,beginFrom,radius,angle=0,quality=4){
   woodBranch(points,points[0][3],0x5b4231)
   for(let k=beginFrom;k<points.length;k++){
     const [x,y,z]=points[k],n=k===points.length-1?4:3
     for(let i=0;i<n;i++){
       const a=angle+i*2.25+k*1.36,l=(.46+R()*.63)*radius,bx=x+cos(a)*l,bz=z+sin(a)*l
       const by=y+(.41+R()*.36)*radius*(i===1?1.21:1),t=R()-.5
       limb([[x,y,z,radius*.032],[x+(bx-x)*.65,y+.20*radius,z+(bz-z)*.47,radius*.024],[bx,by,bz,radius*.01]],0x5c4936,4,1)
       pad(bx,by,bz,radius*(.76+.43*R()),a+.36*t,.72+R()*.51,quality)
     }
   }
 }
 function roots(rad,spread=1,n=9){
   for(let i=0;i<n;i++){
    let a=i*tau/n,u=cos(a),v=sin(a),s=spread*(.78+.23*R())
    limb([[u*rad*.39,.88*rad,v*rad*.39,.42*rad],[u*rad*1.2,.2*rad,v*rad*1.2,.38*rad],[u*s*.77,localHeight(u*s*.77,v*s*.77)+.17*rad,v*s*.77,.21*rad],[u*s,localHeight(u*s,v*s)-.07,v*s,.11*rad]],0x61503c,6,2)
   }
 }
 // Welcoming pine. Two separate outstretched axes, an arched lower arm, a
 // level lee-side crown, visible trunk and broken-back silhouette against sky.
 // See source notes for the 10.02 / 2.24 / 9.42 m published proportions.
 begin('迎客松',511,2.006)
 {
   const [X,Z]=at[name]
   slab(-4.88,-.45,-.1,[
     [-4,3.18,3.23],[1.14,3,3.24,.25,-.14],[1.49,2.76,2.99,.48,-.16],[1.66,2.85,3.14,.48,-.17],
     [5.25,2.67,2.89,.24,-.22,.11,.023],[8.16,2.18,2.19,-.37,-.2,.08,.11],[9.02,1.36,1.75,-.3,-.39,-.08,.10],[9.43,.65,1.22,-.83,-.17]
   ],{shade:0xa49884,power:.44,ring:25,steps:3,rough:.046,fracture:.056,etch:{owner:name,text:'风景如画',x:-4.93,y:5.54,w:4.25,h:3.97,bend:.51,ink:'#b79c7d'}})
   lump(-3.31,1.26,1.5,4.44,2.14,4.7,0x968a73,.12,-.36,1)
   slab(8.04,-.81,-4.19,[[-5.52,2.99,3.16],[-.88,2.85,2.6],[1.32,1.77,2.19,.92,-.52,.08,-.14],[2.46,1.37,1.58,1.69,-.45,-.27],[2.97,.55,.83,1.84,-.39]],{shade:0x8a816f,ring:19,rough:.082,steps:3,power:.63,bury:true})
   lump(-.29,.2,.16,3.1,1.66,3.28,0x968c7f,.42,.07,1)
   for(let i=0;i<13;i++){
    let x=-6+R()*12,z=2.18+R()*3.45,y=localHeight(x,z)
    lump(x,y-.12,z,.73+.94*R(),.49+.79*R(),.68+.84*R(),shade[i%6],2*R())
    brush(x,y+.22,z,.89+R()*.48,8)
   }
   patch(-.25,1,2.62,24,.79);patch(-5.4,3.55,1.55,12,1.12)
   patch(5.14,1.24,1.7,12,.78)
   patch(-4.36,4.29,1.61,7,.92)
   patch(3.42,4.22,1.57,7,.84)
   for(let j=0;j<16;j++){
    let x=-7.92+j*1.074,z=6.22+R()*3.56,y=localHeight(x,z)
    lump(x,y-.06,z,.76+R(),.45+R()*.31,.69+.49*R(),shade[j%6],j*.88)
    brush(x,y+.06,z,.53+R()*.75,5,1.07)
   }
   limb([[-.19,-.41,.08,.61],[-.052,.52,-.02,.48],[.045,1.03,.016,.393],[.23,2.71,.02,.351],[.31,4.21,-.02,.308],[.36,5.58,-.125,.278],[.33,6.96,-.22,.224],[.65,8.02,-.22,.187],[.56,8.88,-.17,.119],[.67,9.7,-.1,.057]],0x624c39,15,4)
   roots(.47,1.45,13)
   // Major arm and its low companion. A set of counter-swept hanging branchlets
   // leaves the generous negative space visible in the provincial reference.
   const arm=[[.19,2.84,.03,.23],[.92,3.12,.04,.196],[1.97,3.72,.16,.155],[2.87,4.045,.23,.139],[3.69,4.04,.22,.127],[4.65,3.79,.31,.112],[5.64,3.49,.45,.093],[6.6,3.22,.47,.076],[7.43,2.91,.45,.056],[8.07,2.55,.4,.039],[8.65,2.27,.48,.022],[9.26,2.12,.53,.011]]
   woodBranch(arm,.25)
   tufted([[.28,2.81,.071,.158],[1.05,2.99,.28,.142],[2.11,2.9,.88,.116],[3.04,2.58,1.13,.083],[3.72,2.55,1.33,.067],[4.17,2.08,1.62,.049],[4.88,1.65,1.99,.029],[5.45,1.51,2.1,.014]],5,.73,1.02,7)
   tufted([[1.11,3.14,.08,.127],[2.12,3.56,-.65,.082],[3.31,3.44,-1.18,.056],[4.24,3.32,-1.12,.032],[5.48,2.72,-1.75,.021]],2,.85,.1,7)
   tufted([[3.48,4.02,.19,.094],[4.39,4.11,.64,.069],[5.26,3.86,.96,.052],[6.02,3.58,1.21,.031],[7.25,3.11,1.26,.022]],2,.76,.03,6)
   tufted([[6.52,3.21,.47,.086],[7.04,3.07,.37,.048],[8.27,2.65,.47,.03],[9.12,2.34,.62,.012]],1,.68,.81,6)
   woodBranch([[.29,4.86,.02,.108],[-.51,4.53,.13,.082],[-.68,4.88,.27,.047],[-.95,4.77,.39,.017]])
   woodBranch([[.34,6.38,-.19,.133],[1.43,6.47,.14,.092],[2.71,6.22,.29,.069],[3.38,5.78,.34,.052],[4.26,5.54,.57,.033],[4.72,5.02,.6,.016]],.16)
   tufted([[.33,7.11,-.2,.208],[1.59,7.5,.1,.176],[2.83,7.54,.48,.149],[3.95,7.26,.56,.112],[4.97,6.96,.53,.086],[6.13,6.63,.62,.051],[7.14,6.21,.71,.046],[7.84,5.99,.79,.023]],2,.79,.9,6)
   tufted([[.36,6.57,-.13,.134],[1.44,6.88,-.73,.093],[3.01,6.92,-1.47,.059],[4.66,6.43,-1.84,.043],[5.89,5.93,-2.13,.033],[6.57,5.64,-2.33,.018]],2,.74,.45,6)
   tufted([[.45,7.65,-.09,.123],[1.46,7.61,.3,.119],[2.49,7.06,1.09,.065],[3.59,6.97,1.67,.034],[4.68,6.87,2.25,.017]],2,.78,.45,5)
   for(let i=0;i<11;i++){
    let a=i*2.46,level=i/11,dist=2.92-level*1.11,side=cos(a),d=sin(a),y=7.08+level*2
    if(i===0){side=-.91;d=-.42;y=6.65}
    tufted([[.41,y,-.13,.13],[.45+dist*.42*side,y+.29,dist*.50*d,.088],[.43+dist*.84*side,y+.51,dist*d,.05],[.41+dist*side,y+.44-.30*(1-level),dist*1.25*d,.028]],2,.84+.21*(1-level),a,6)
   }
   for(let i=0;i<5;i++)pad(.61+cos(i*1.26)*.82,9.44,.68*sin(i*1.26),.92,1.8*i,1.31,6)
   const upperStubs=[[2.83,7.54,.48],[3.95,7.26,.56],[4.97,6.96,.53],[6.13,6.63,.62],[4.66,6.43,-1.84],[3.59,6.97,1.67],[4.26,5.54,.57]]
   for(let i=0;i<14;i++){
     // Attach each weathered twig to the actual parent limb rather than the
     // general crown envelope. Preserve the scatter stream below this tree.
     let p=i%2===0?arm[3+((i*3)%7)]:(R(),R(),upperStubs[(i-1)>>1])
     let [x,y,z]=p
     woodBranch([[x,y,z,.032],[x+.31,y-.11,z+.19,.027],[x+.66,y-.57,z+.15,.018],[x+.74,y-.41-R()*.62,z+.19,.011]],.03)
   }
   for(const [x,y,z] of [[4.65,3.79,.31],[6.6,3.22,.47],[3.72,2.55,1.33]]){
    const base=localHeight(x,z)-.15
    // Three stainless branch props, shown qualitatively. Their force,
    // attachment design and precise placement cannot be inferred here.
    rod(V(x,base,z),V(x,y-.114,z),.046,.032,0x999a91,iron,8)
    const h=(base+y)*.52
    post(x,h,z,.056,.217,0xb7bab1,iron,8)
    post(x,base+.365,z,.069,.396,0x79796d,iron,8)
    B(x,y-.149,z,.37,.067,.214,0x4d4f42,iron)
    B(x,y-.112,z,.292,.042,.236,0x665442,timber)
   }
   for(let i=-2;i<=2;i++){let x=.2+i*1.3,z=-2.7-.87*R();lump(x,localHeight(x,z),z,1.4+1.2*R(),1.82+1.2*R(),1.91,shade[(i+2)%6],.9,.15,1)}
   rail([[-4.2,localHeight(-4.2,5.3),5.3],[-1.5,localHeight(-1.5,5.32),5.32],[1.35,localHeight(1.35,5.4),5.4],[3.92,localHeight(3.92,5.7),5.7]],.84,1.53,0x817565)
   rootShade(2.31)
   acornBed(-.98,2.76,2.36,26)
 }
 finishSite(920,740)
 // Flying-over Rock. Seven-and-a-half metre long blade, narrow contact foot,
 // forked crown and back buttress above the rubble-free rock table.
 begin('飞来石',3027,.76)
 {
   slab(-.23,.08,.08,[[-6,6.8,4.86],[-2.84,6.71,4.11,-.17,-.1],[.08,6.38,4.29,-.11,-.17,.075,.05],[1.89,6.1,3.72,-.29,-.26,.07,.01],[2.14,5.83,3.52,-.28,-.14,.025,-.023],[2.19,5.4,3.2,-.24,-.15]],{power:.66,rough:.055,ring:32,steps:4,fracture:.107,shade:0xa99e8d})
   slab(.25,2.07,-.36,[[-.22,1.88,.64],[.24,2.21,.88,.28,.01],[1.2,2.33,.98,.09,.025,.026,-.12],[3.4,2.96,1.16,-.29,.044,.08,.22],[6.23,3.25,1.24,-.96,.14,.17,.09],[8.25,3.31,1.21,-1.48,.11,-.11,.053],[9.44,2.89,1.11,-1.89,.09,-.12,.19],[10.49,1.98,1.03,-2.41,.17,-.35,-.17],[11.46,1.22,.73,-3.19,.12,-.1,-.12],[12,.54,.39,-3.28,.035,-.22,-.24]],{power:.71,rough:.077,ring:36,steps:5,fracture:.16,shade:0xae9f8b})
   slab(.06,2.12,.76,[[-.31,1.49,.36],[1.45,1.21,.46,-.03,-.03],[4.44,1.21,.54,-.58,-.075],[6.91,1.18,.37,-1.24,.036,-.41],[8.42,.62,.29,-1.72,-.02,-.67],[8.71,.13,.21,-2.24,-.26]],{power:.65,ring:17,steps:3,fracture:.17,shade:0x988774})
   let segments=[]
   for(let j=0;j<=16;j++){
    let a=(j*.112+.14)*PI
    segments.push([5.47*cos(a)-.42,2.19,3.08*sin(a)-.13])
    if(j===7||j===16){rail(segments,.97,1.67,0x80684f,timber);segments=[]}
   }
   for(let i=0;i<10;i++){
    let a=1.72+.205*i,x=5.69*cos(a)-.52,z=4.12*sin(a),y=localHeight(x,z)
    lump(x,y-.16,z,1.4+R(),1.5+R()*2.45,2+R(),shade[i%6],a,.22,1)
    brush(x,y+.42,z,1,7)
   }
   pine(-6.87,localHeight(-6.87,-1.4),-1.4,5.54,-.7,.93,-.14)
   patch(-4,-3,1.43,9,.75)
 }
 finishSite(1920)
 // Two distinct OSM objects were present: the overlook (kept on the original
 // path) and the stone beyond the gully. Never move the monkey onto the path.
 begin('猴子观海',793)
 {
   rim(0,0,-.98,2.87,1.33,4)
   const [x,z]=f['观海石'].xy
   mount(x,z,.546)
   const top=31.25
   slab(0,0,0,[[-24,15.5,12.3],[5,13,11,.6,.89,-.115,-.21],[16,11.27,8.41,.26,-.08,.095,-.068],[23,10.2,7.1,-.52,-.56,.04,-.23],[27.9,9.27,6.7,-.6,-.63],[30.73,8.84,6.3,-.72,-.36,.082,.021],[top,7.41,5.22,-.33,-.19,-.03,.011]],{ring:28,steps:4,rough:.107,power:.71,fracture:.17,shade:0xa29b92})
   for(const [u,v,h,w,d] of [[-12,0,30.2,9,9],[-9,5,25,7,6],[-3,6,27.7,8,6],[4.7,5,23.45,7,7],[9,-.6,28.4,7,8],[10,-7,27.1,6,9]]){
    slab(u,0,v,[[-22,w*.68,d*.67],[h*.32,w*.54,d*.56],[h*.79,w*.52,d*.5,.21,.12],[h-.9,w*.43,d*.47,-.47,-.11],[h,w*.33,d*.27,-.24,.12,.06,.12]],{ring:15,steps:3,fracture:.14,rough:.12,power:.62,shade:shade[Math.round(h)%6]})
   }
   // A rock in profile rather than a literal animal. Folded haunch and slanted face.
   slab(.36,top-.12,-.03,[[-.33,1.46,1.08],[.68,1.32,1.19,-.06,.13],[1.2,1.36,1.25,-.37,.13,-.11],[2.14,1.46,1.11,-.43,.05,.17],[2.97,1.17,.98,-.03,.1,.11],[3.6,1.19,.87,.58,.17,.08],[4.03,1.12,.8,.79,.21,-.085],[4.58,.77,.61,.86,.16,-.12],[4.78,.49,.51,.73,.1,-.16]],{shade:0x9a8877,power:.73,rough:.12,ring:24,steps:3,fracture:.11})
   lump(1.86,34.58,.43,1.16,.84,1.45,0x988775,.12,.19,1)
   lump(.04,32.47,1.11,1.73,1.75,.84,0x837464,.06,.19,1)
   lump(1.27,31.59,.78,1.36,.91,1.47,0x867461,-.23,-.073,1)
   lump(1.71,32.53,.52,.95,1.41,1.09,0x9a8b79,.2,.06,1)
   for(let i=0;i<5;i++)lump(-6.7-i*1.44,30.58-.16*i,-.44,2.43,1.79,4.24,shade[i%6],.3)
   pine(-9.16,29.9,-1.35,3.54,.05,1.3,-.33);pine(-9.46,24.5,5.3,3.73,.77,.97,.25)
   for(let j=0;j<14;j++)brush(-11.51+j*.42,30.7,-1.34+R()*1.73,1.13,5)
 }
 finishSite(2050,900)
 // Brush Peak: the mapped POI is the lookout itself. The pen is an artistic
 // placement just across the drop, not a destination accessible from the path.
 begin('梦笔生花',4268)
 {
   rim(0,0,-.45,3.14,1.92)
   mount(673.2,-468.46,1.164)
   slab(0,0,0,[[-8,5.77,4.63],[.15,4.87,4.28,-.11,.1],[8.72,4.25,3.71,.09,.22,.10,.42],[13.44,3.61,3.25,.4,.16,.01,-.05],[13.73,3.42,3.13,.31,.18,.03,-.02],[15.4,3.71,2.86,.42,.081,-.16,-.04],[18.58,3.03,2.52,.48,-.09,.08,-.07],[21.92,1.51,1.44,.8,-.19,.07,-.23],[23.29,.52,.87,1.2,-.13,-.14,-.1]],{shade:0x8e8375,rough:.088,power:.75,fracture:.146,ring:23,steps:4})
   slab(-2.2,-1,1.8,[[-4,3.13,2.93],[2.2,2.17,1.78],[8.7,1.35,1.41,.43,.32],[13.91,1.08,.79,.4,-.19,.21],[14.3,.73,.44,.31,-.22,.24]],{shade:0x837869,ring:16,steps:3})
   pine(1.2,23.13,-.13,3.51,1.91,1.21,-.12);pine(-2.16,12.64,1.73,4.06,.3,1.44,-.41)
   for(let i=0;i<12;i++)brush(-.68-i*.17,13.38,-.31+i*.081,.9)
 }
 finishSite(1840,780)
 // Black Tiger Pine has a single stout shaft and broad, low, dark umbrella.
 begin('黑虎松',799,1.13)
 {
  lump(0,-.12,0,1.74,.88,1.49,0x878471,0,.03,1)
  roots(.38,.77)
  // Roots turn into the sheltered side, away from the existing tread and
  // railing. Low lengths follow the same unmodified soil height.
  for(let i=0;i<4;i++){
    const a=-1.57+(i-1.5)*.32,u=cos(a),v=sin(a),r=1.02+.18*R()
    const xx=u*r,zz=v*r,y=localHeight(xx,zz)
    limb([[u*.28,.22,v*.25,.12],[u*.64,.087,v*.64,.077],
      [u*.79,localHeight(u*.79,v*.78)+.044,v*.78,.046],[xx,y-.032,zz,.023]],
      i%2?0x574b3f:0x5d5040,7,2)
  }
  limb([[.02,-.38,0,.49],[-.13,1.21,.03,.345],[.02,2.29,.16,.312],[-.09,4.22,.13,.27],[.01,5.35,-.07,.231],[.41,6.19,-.19,.131],[.35,7.36,-.24,.083]],0x443833,14,4)
  for(let i=0;i<16;i++){
   let a=i*2.388,f=i/16,X=cos(a),Z=sin(a),r=5.74-1.76*f,y=4.59+2.27*f
   let k=X<0?1.28:1
   const rr=k*(.77+.39*R())
   tufted([[0,y,0,.14],[X*r*.28,y+.68,Z*r*.31,.114],[X*r*.57,y+.82,Z*r*.57,.074],[X*r*.81,y+.51,Z*r*.84,.043],[X*r,y-.36*rr,Z*r,.018]],2,1.15*(.9+.19*R()),a,5)
  }
  pad(.4,7.93,.13,2.44,.1,.89,12);pad(-1.64,8.05,.19,2.36,.32,.91,9)
  rootShade(1.48)
  acornBed(.07,-.11,.95,16)
 }
 finishSite(840,760)
 // United pine: six stems spring from the same clasped rootstock.
 begin('团结松',361,.32)
 {
  lump(0,.09,0,3,1.08,3.36,0x989381,.6,.05,1);patch(.3,0,1.77,13,.65)
  roots(.61,1.95,13)
  for(let k=0;k<6;k++){
   let a=k*tau/6+R()*.16,X=cos(a),Z=sin(a),H=[10.18,11.57,10.94,9.87,11.58,10.39][k]
   limb([[.27*X,-.33,.3*Z,.35],[.43*X,.95,.46*Z,.272],[.67*X,2.3,.76*Z,.251],[1.19*X,4.91,1.11*Z,.237],[1.57*X,7.08,1.39*Z,.169],[1.87*X,H-1,1.76*Z,.126],[2.1*X,H,1.95*Z,.071]],0x604f3d,10,3)
   for(let j=0;j<4;j++){
    let ang=a+(R()-.5)*1.43,r=3.91+R(),y=H-4.16+j*1.05
    let u=cos(ang),v=sin(ang)
    const t=max(0,min(1,(y-7.08)/(H-8.08))),rise=min(0,(y-7.08)/2.17)
    tufted([[(1.57+.3*t+.38*rise)*X,y,(1.39+.37*t+.28*rise)*Z,.113],[2.64*u,y+.42,2.64*v,.084],[r*.82*u,y+.75,r*.82*v,.057],[r*u,y+.77,r*v,.021]],2,.96,ang,4)
   }
   pad(2*X,H,1.94*Z,1.67,a,1.14,8)
  }
  for(let i=0;i<13;i++){
    const a=i*2.403,L=1.34+.77*R(),u=cos(a),v=sin(a)
    const X=u*L,Z=v*L,d=localHeight(X,Z)
    limb([[.21*u,.88,.19*v,.281],[.51*u,.51,.52*v,.176],[.87*u,.23,.91*v,.113],[X,d-.027,Z,.076]],0x62523e,6,2)
  }
  acornBed(.16,.24,2.45,23)
  patch(-1.88,-.77,1.26,7,.72);patch(2.18,-2.26,1.63,8,1.18)
  cove(2.46,1.64,2.73,.76,12);cove(-2.77,.21,1.91,.76,7)
  rootShade(2.32)
 }
 finishSite(900,730)

 // Architectural parts use the same surface protocol as the mountain hotels.
 // A surveyed XY and an illustrative massing are kept separate intentionally.
 function anchor(key,rotation,dy=0){
   const {xy}=f[key]
   const u=xy.map(([x,z])=>x*cos(rotation)+z*sin(rotation)),v=xy.map(([x,z])=>-x*sin(rotation)+z*cos(rotation))
   const a=(max(...u)+min(...u))/2,b=(max(...v)+min(...v))/2,x=a*cos(rotation)-b*sin(rotation),z=b*cos(rotation)+a*sin(rotation)
   const heights=xy.map(([x,z])=>height(x,z))
   mount(x,z,rotation,dy)
   return {width:max(...u)-min(...u),depth:max(...v)-min(...v),low:min(...heights)-cy,high:max(...heights)-cy}
 }
 function rect(x,y0,z,w,y1,d,c,m=ashlar,ao=1){
   B(x,(y0+y1)*.5,z,w,y1-y0,d,c,m,ao)
 }
 function badge(title,x,y,z,w,h,style='plaque',type=0x514b45,range=149){
   if(typeof document==='undefined')return
   const where=K.transform(x,y,z)
   let g
   if(style==='plaque')g=plaque(T,sights,where,rot,title,w,h,name+' · 题名')
   else{
    let c=document.createElement('canvas'),r=w/h
    c.width=r>=1?640:120;c.height=Math.round(c.width/r)
    const ctx=c.getContext('2d'),W=c.width,H=c.height
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowOffsetY=2;ctx.shadowColor='#dfd0b37e';ctx.shadowBlur=1.65
    ctx.fillStyle='#f5f3e7'
    ctx.font='bold '+Math.floor(r<1?W*.83:H*.84)+'px STKaiti,KaiTi,STSong,"Noto Serif CJK SC",serif'
    const spaced=Array.from(title)
    for(let i=0;i<spaced.length;i++){
     const k=(i+.5)/spaced.length
     ctx.fillText(spaced[i],W*(r<1?.5:k),H*(r<1?k:.52),r<1?W*.94:W/spaced.length*.94)
    }
    let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    g=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,color:type,roughness:.9,alphaTest:.3,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
    g.position.copy(where);g.rotation.y=-rot
    g.name=name+' · 题刻';g.userData.cosmetic=true;sights.add(g)
   }
   if(g){g.userData.landmark=name;register(g,range)}
 }
 function urn(x,y,z,h,fac=0x6f675b){
   lathe(x,y,z,[[0,.21*h],[h*.14,.21*h],[h*.19,.128*h],[h*.22,.179*h],[h*.39,.157*h],[h*.43,.117*h],[h*.50,.149*h],[h*.58,.13*h],[h*.67,.066*h],[h*.74,.095*h],[h*.81,.055*h],[h,.006*h]],fac,iron,10)
 }
 // Roof of a square open pavilion. Edge heights rise towards the corners;
 // the exposed, tiled underside and upturned end-ribs are separate geometry.
 function summitRoof(y,w,h,tip,finishColour=0x747574,stone=false,louver=0){
   const n=16,r=w*.5,a=stone?0x8d8376:0x544238,b=stone?0x746b5f:0x46443d,k=stone?granite:timber
   const P=(i,t,s)=>V((i*cos(s)-sin(s))*(r*t+louver),(1-t)**1.8*h+y+tip*t*t*abs(i)**4.6,(i*sin(s)+cos(s))*(r*t+louver))
   const edge=stone?0x958877:0x4a5153
   for(let side=0;side<4;side++){
    let s=side*PI/2
    for(let j=1;j<=6;j++){
     let e=(j-1)/6,t=j/6
     for(let k=0;k<n;k++){
      let i=k*2/n-1,f=i+2/n,p=P(i,e,s),q=P(f,e,s),A=P(i,t,s),C=P(f,t,s)
      if(j===1&&louver===0)tri(p,C,A,finishColour,slate)
      else quad(p,q,C,A,finishColour,stone?granite:slate,[i*r*e,r*e,f*r*e,r*e,f*r*t,r*t,i*r*t,r*t])
      if(j===6){
       let u=A.clone(),v=C.clone();u.y-=.113;v.y-=.113
       quad(A,C,v,u,edge,stone?granite:iron)
       let bc=P(f,.62,s),ba=P(i,.62,s);ba.y=bc.y=y-.34
       quad(u,v,bc,ba,a,stone?granite:timber,null,.75)
       if(k%2===0)rod(ba,u,.056,.039,a,stone?granite:timber,5,true)
      }
     }
     let A=P(1,e,s),C=P(1,t,s);A.y+=.053;C.y+=.053
     rod(A,C,.081,.085,b,k,7,true)
     if(j===6){
      let U=C.clone();U.y+=.373;let W=C.clone().multiplyScalar(.985);W.y=C.y+.082
      rod(W,U,.102,.024,b,k,7,true)
     }
    }
   }
   B(0,y-.32,0,r*1.39,.224,r*1.39,b,k)
   B(0,y-.45,0,r*1.28,.108,r*1.28,a,k,.76)
 }
 function brace(x,y,z,dx,dz,r,mat=granite,tone=base){
   for(let k=0;k<2;k++){
    let a=.23+k*.18,u=dx*a,v=dz*a
    B(x+u*r*.35,y+r*(k*.148-.128),z+v*r*.37,(abs(dx)*a+.23)*r,r*.15,(abs(dz)*a+.23)*r,tone,mat,.83+.15*k)
   }
   rod(V(x,y-r*.34,z),V(x+dx*.36*r,y+r*.141,z+dz*.36*r),r*.058,r*.082,tone,mat,5)
 }
 function stonePier(x,z,y0,y1,w=.34,light=0xb4a99a){
   B(x,y0+.075,z,w*1.63,.15,w*1.63,base,granite)
   B(x,y0+.213,z,w*1.27,.201,w*1.27,0x8d8475,granite)
   B(x,y0+.349,z,w*1.42,.076,w*1.42,rock,granite)
   rect(x,y0+.386,z,w,y1-.13,w,light,granite)
   B(x,y1-.1,z,w*1.22,.23,w*1.22,0x928872,granite)
   B(x,y1+.045,z,w*1.39,.073,w*1.39,0xaea594,granite)
 }
 function ribbons(x,z,y,w,d,c,k=timber){
   for(const s of [-1,1]){
    B(x+s*w*.5,y,z,.228,.238,d+.49,c,k)
    B(x,y,z+s*d*.5,w+.49,.238,.228,c,k)
   }
 }
 function seat(x,y,z,w,style=granite){
   for(let k of [-1,1])B(x+k*w*.33,y+.209,z,.19,.42,.33,base,granite)
   B(x,y+.461,z,w,.112,.514,style===timber?wood:rock,style)
   B(x,y+.395,z,w-.15,.064,.467,0x554f47,style)
 }
 function shadowProof(x,z,w,d,y0,Y){
   rect(x,y0,z,w,Y,d,0x7a7369,ashlar,.84)
   B(x,Y+.025,z,w+.133,.18,d+.133,quartz,paving)
   B(x,Y-.16,z,w+.06,.14,d+.06,0x726959,granite)
   return Y+.114
 }
 // 排云亭: low, three-bay granite shelter. Not a two-storey Chinese pagoda.
 begin('排云亭',1704)
 {
   const a=atan2(2.784,11.777),{width,depth,low}=anchor('排云亭',a)
   const h=shadowProof(0,0,width-.68,depth-.3,low-.54,.042)
   B(0,h+1.89,-1.33,7.13,3.81,.423,0x948879,ashlar,.87)
   for(let j=0;j<7;j++)B((j-3)*.971,h+3.83,-1.33,.958,.36,.553,shade[(j+2)%6],granite)
   for(const s of [-1,1]){
     B(3.365*s,h+1.8,-.99,.36,3.59,1.16,0x857968,ashlar)
     B(3.365*s,h+3.58,.104,.38,.35,3.53,rock,granite)
     seat(s*1.56,h,-.59,3.098)
     rail([[s*(width*.5-.5),h,-2.15],[s*(width*.5-.5),h,1.74],[s*4.5,h,2.41]],.87,1.52)
     for(let i=0;i<6;i++){
       let x=s*(5.07+R()*1.3),z=-1.74+R()*1.2,y=localHeight(x,z)
       lump(x,y-.41,z,1+R()*1.65,1.5+R()*1.68,1.87,shade[i%6],i*.21)
       brush(x,y+.23,z,1.2,6)
     }
   }
   for(let j=0;j<4;j++){
    let x=(j-1.5)*2.22
    stonePier(x,1.33,h,h+2.87,.338,0xbeb4a5)
    B(x,h+3.44,1.29,.342,.73,.55,0xa19380,granite)
    B(x,h+3.675,1.37,.403,.272,.93,0x807662,granite)
    B(x,h+3.9,1.37,.512,.17,1.18,0x917f68,granite)
    B(x,h+4.064,.13,.45,.2,3.77,0x968a7b,granite)
    if(j!==3)B(x+1.11,h+3.035,1.335,2.214,.44,.358,0xa79e8b,granite)
   }
   B(0,h+3.145,1.542,1.879,.614,.119,0xc6bcaa,granite)
   badge('排云亭',0,h+3.145,1.609,1.53,.536,'stone',0x444434)
   B(0,h+3.944,.079,8.044,.24,3.77,0x867766,ashlar)
   B(0,h+4.13,.079,8.213,.196,3.98,0xb3a792,granite)
   // Slender return at the weathered parapet corners.
   for(let i=0;i<17;i++){
    let x=(i-8)*.491,t=abs(i-8)/8
    B(x,h+4.274+.155*t**5,.079,.487,.145+.09*t**5,4.04,shade[i%6],granite,.91)
   }
   for(let q of [-1,1])for(let r of [-1,1]){
    rod(V(3.68*q,h+4.27,.079+r*1.79),V(4.1*q,h+4.54,.079+r*2.07),.143,.13,base,granite,6,true)
    B(q*4.17,h+4.51,.079+r*2.09,.198,.43,.214,rock,granite)
   }
   pine(-6.26,localHeight(-6.26,-2.71),-2.71,6.88,.7,1.13,-.39)
   pine(4.92,localHeight(4.92,-3.19),-3.19,5.6,-.88,.93,.1)
   patch(-5.97,1.61,1.13,9,.84);patch(5.69,.88,1.28,8,1.17)
   for(let j=-4;j<=4;j++){
    let x=j*1.37,z=3.05+R()*.59,y=localHeight(x,z)
    lump(x,y+.37,z,2.04+R()*.53,2.31+R()*.78,1.76,shade[(j+4)%6],.1*R(),-.11,1)
    brush(x,y+1,z,1.41,7)
    brush(x-.71,y+.15,z+.5,1.23,5)
   }
   for(let t of [-1,1])pine(t*6.73,localHeight(t*6.73,1.69),1.69,4.3+R()*.71,.7*t,1.09,.48)
 }
 finishSite(1320,690)
 // 海心亭: a double-tiered, square pavilion with an open lantern storey and
 // a carved balcony. The flared curves are deliberately unlike 排云亭.
 begin('海心亭',7959,.48)
 {
   const h=shadowProof(0,0,5.83,5.83,-1.11,.204)
   for(const x of [-1.91,1.91])for(const z of [-1.91,1.91]){
    stonePier(x,z,h,h+3.22,.321,0x937a60)
    for(let s of [-1,1]){brace(x,h+3.05,z,s,0,1.05);brace(x,h+3.05,z,0,s,1.05)}
   }
   ribbons(0,0,h+3.243,4.03,4.03,base,granite)
   for(const s of [-1,1])seat(0,h,s*1.91,3.28)
   summitRoof(h+3.762,6.76,1.49,.886,0x6b655a,false,.04)
   B(0,h+4.563,0,3.65,.336,3.65,0x93856f,granite)
   B(0,h+4.844,0,3.87,.254,3.87,0xb49d82,granite)
   for(let i=0;i<4;i++){
    const a=i*PI*.5
    K.local(cx,cy,cz,rot+a)
    B(0,h+5.352,1.824,3.562,.712,.153,0xae9e84,granite)
    B(0,h+5.753,1.824,3.798,.173,.198,0xb9aa8f,granite)
    for(let j=-2;j<=2;j++){
      let x=j*.65
      if(abs(j)===2)B(x,h+6.077,1.32,.186,2.34,.186,0x665642,timber)
      for(let s of [-1,1])rod(V(x-.238*s,h+5.316,1.916),V(x,h+5.316+.205,1.916),.032,.032,0x766753,granite,6)
      B(x,h+5.266,1.908,.161,.147,.049,0x867562,granite)
      for(let s of [-1,1])rod(V(x-.238*s,h+5.316,1.916),V(x,h+5.316-.205,1.916),.032,.032,0x766753,granite,6)
    }
   }
   K.local(cx,cy,cz,rot)
   ribbons(0,0,h+7.104,2.79,2.79,wood)
   summitRoof(h+7.516,4.86,1.5,.946,0x495055)
   urn(0,h+8.984,0,.711,0x73694f)
   badge('海心亭',0,h+3.124,2.183,1.47,.441)
   for(let i=0;i<26;i++){let x=(i%2?1:-1)*(2.66+R()*1.66),z=-3.15+R()*2.78;brush(x,localHeight(x,z),z,1.19+1.49*R(),7,.89)}
   for(let i=0;i<8;i++){let x=2.88+R()*1.49,z=1.7+R()*1.82;brush(x,localHeight(x,z),z,1.4,7)}
   pine(4.53,localHeight(4.53,-2.49),-2.49,6.07,.3,1.11,.32)
   pine(-2.55,localHeight(-2.55,-4.53),-4.53,5.84,-.56,1.08,.16)
 }
 finishSite(1310,580)
 // 曙光亭: mapped path terminates under a canopy. Leave the deck and its
 // centre clear. Stem bases conform to the existing sloping ground.
 begin('曙光亭',1007,2.035)
 {
   let h=5.18
   for(let a of [-1.67,1.67])for(let b of [-1.67,1.67]){
    let lo=localHeight(a,b)-.49
    stonePier(a,b,lo,h-.42,.274,0xa88f75)
    for(let i of [-1,1]){
     brace(a,h-.5,b,i,0,1.2,granite,0x86735d)
     brace(a,h-.5,b,0,i,1.2,granite,0x86735d)
    }
   }
   ribbons(0,0,h-.44,3.44,3.44,0x857359,granite)
   summitRoof(h,5.32,1.45,1.18,0xada38f,true)
   urn(0,h+1.42,0,.77,0xb69157)
   badge(name,0,h-.462,1.855,1.293,.36,'stone',0x544539)
   for(let k of [-1,1]){
    let x=2.57*k
    lump(x,localHeight(x,-1.71)-.39,-1.71,2.37,2.14,3.04,0x8f8273,.29,.11,1)
    patch(x*1.33,-2.07,.72,7,.86)
    pine(x*1.56,localHeight(x*1.56,-2.77),-2.77,k===1?5.6:7.2,-.31*k,.88,.06)
   }
   rim(0,0,-PI*.5,3.67,1.46)
 }
 finishSite(1060,630)
 // 莲花亭: compact wayside shelter. Its form and disposition are illustrative.
 begin('莲花亭',1008,1.39)
 {
   mount(396.364,1472.68,1.39)
   const h=shadowProof(0,0,4.61,4.61,-3.5,.344)
   for(let a of [-1.47,1.47])for(let b of [-1.47,1.47]){
    stonePier(a,b,h,h+2.625,.293,0x948575)
    brace(a,h+2.55,b,a*.68,0,1.4,granite,0x786f5c)
    brace(a,h+2.55,b,0,b*.68,1.4,granite,0x786f5c)
   }
   ribbons(0,0,h+2.62,3.01,3.01,0x736a5b,granite)
   summitRoof(h+3.13,5.54,1.29,.595,0x5e625f,false)
   urn(0,h+4.39,0,.58)
   seat(0,h,-1.47,2.59)
   badge(name,0,h+2.61,1.632,1.26,.394)
   pine(-3.95,localHeight(-3.95,-2.77),-2.77,4.42,-.82,.89,.17)
   patch(-2.85,-.379,.89,7,.9)
   patch(2.3,-1.74,1.03,5,1.03)
   for(let i=0;i<5;i++){
    let x=-2.17+i*1.04,z=2.355+R()*.51,y=localHeight(x,z)
    lump(x,y+.47,z,1.69,2.72,1.67,shade[i],.83,.27,1)
    brush(x,y+1.29,z+.18,1.118,8)
    brush(x+.37,y+1.16,z+.076,1.032,7)
   }
 }
 finishSite(1160,650)

 // Author façades in view-independent local planes. A positive z wall faces
 // outward. Decals sit on that wall, not above the landmark as a floating tag.
 const soots=[0x293d45,0x354b50,0x273d42,0x38505b,0x46565b]
 function wall(x,z,turn,draw){
   const [X,_,Z]=N.world(x,0,z)
   K.local(X,cy,Z,rot+turn);draw();K.local(cx,cy,cz,rot)
 }
 function casement(x,y,w,h,parts=2,level=0,tone=0x4d4740,fac=0){
   B(x,y,level+.023,w+.148,h+.166,.117,0x484744,iron,.87)
   for(let i=0;i<parts;i++){
    panel(x+(i-(parts-1)/2)*w/parts,y,level+.089,w/parts-.044,h,soots[floorColour(i+x*2+y)],glass,.96)
    if(i>0)B(x+(i-parts/2)*w/parts,y,level+.108,.052,h+.071,.061,tone,iron)
   }
   if(fac)B(x,y+h*.194,level+.118,w+.084,.061,.068,tone,iron)
   B(x,y-h*.5-.112,level+.097,w+.274,.082,.235,0xaea391,granite)
 }
 function floorColour(x){return abs(Math.floor(x*2.618))%soots.length}
 function woodwork(x,y,z,w,h,bays,rows=4,open=false,col=wood){
   B(x,y,z,w+.06,h+.07,.175,0x4d3d31,timber,.86)
   const pitch=w/bays
   for(let j=0;j<bays;j++){
    let p=x-w*.5+(j+.5)*pitch
    panel(p,y,z+.105,pitch-.093,h-.094,open?0x2d342d:soots[floorColour(p)],open?timber:glass)
    if(j)B(p-pitch*.5,y,z+.126,.094,h,.104,col,timber)
    for(let k=1;k<rows;k++)B(p,y+h*(k/rows-.5),z+.128,pitch,.052,.075,col,timber)
    if(!open)B(p,y,z+.135,.045,h-.03,.051,col,timber)
   }
 }
 function finial(x,z,y,h=3.2){
   B(x,y+.153,z,.55,.306,.55,base,granite)
   rod(V(x,y+.2,z),V(x,y+h,z),.084,.033,0xaea89b,iron,6,true)
   rod(V(x-.307,y+h*.883,z),V(x+.307,y+h*.883,z),.038,.038,quartz,iron,6,true)
 }
 // Weather station and landmark white geodesic radome. Use both OSM outlines:
 // in the prior miniature the dome had been above the hotel southeast of here.
 begin('光明顶',55429)
 {
   const a=-.7801,{width,depth,low}=anchor('气象站',a)
   let w=width-.35,d=depth-.44,y=12.62
   rect(0,low-1.1,0,w,y,d,0x9b9283,ashlar)
   B(0,-1.71,0,w+.146,.412,d+.135,0x7d7365,granite)
   B(0,-.46,0,w+.078,.169,d+.066,0xb1aa99,granite)
   B(0,y-.37,0,w+.095,.184,d+.091,0xc0b6a4,granite)
   B(0,y+.05,0,w,.188,d,0x5d605a,iron)
   const [AX,AZ]=f['圆顶基座'].xy.reduce((a,p)=>[a[0]+p[0]*.05,a[1]+p[1]*.05],[0,0])
   const ux=(AX-cx)*cos(rot)+(AZ-cz)*sin(rot),uz=(AZ-cz)*cos(rot)-(AX-cx)*sin(rot)
   // Narrow reveal and vertical slit openings on the taller observation wing.
   
   rect(-w/4,y-.11,0,w/2,14.97,d-.005,0x958774,ashlar)
   B(-w/4,15.03,0,w/2+.06,.204,d+.051,0xb9b09b,granite)
   B(-w/4,15.17,0,w/2-.65,.086,d-.73,0x6d6c63,iron)
   for(let s of [-1,1]){
     if(s===1)wall(-w/2,0,PI*.5,()=>{
      // Articulated slit windows and slender battered stone reveals, as seen
      // from the summit approach, not a control/technical reconstruction.
      for(let [i,[x,H,w,y]] of [
        [-6.76,4.87,.661,5.181],[-5.612,4.87,.661,5.181],
        [-2.339,9.42,.621,7.083],[0,7.621,.769,6.236],[2.424,9.42,.621,7.083],
        [5.621,4.816,.657,5.174],[6.762,4.816,.657,5.174]
      ].entries()){
        const m=H>6?4:3
        B(x,y,.101,w+.233,H+.387,.191,0x777162,ashlar)
        B(x,y,.217,w+.031,H+.153,.092,0x292c29,iron)
        for(let k=0;k<m;k++){
          let h=y+(k-(m-1)/2)*H/m
          panel(x,h,.27,w-.131,H/m-.179,soots[(i+k)%5],glass,.8)
          B(x,h-H/(2*m),.273,w+.047,.083,.047,0x524d45,iron)
        }
        B(x,y-H*.5-.167,.19,w+.229,.143,.273,0xb6afa0,granite)
      }
      B(0,11.221,.114,.871,.748,.265,0x61594c,ashlar)
      B(0,11.221,.264,.608,.52,.12,0x272d2d,iron)
      for(let s of [-1,1])for(let x of [3.361,8.591]){
        let width=x>8?.588:.411,z0=x>8?.883:.624
        let a=V(x*s-width*.5,-3.99,z0),b=V(x*s+width*.5,-3.99,z0)
        let c=V(b.x,14.671,.11),d=V(a.x,14.671,.11)
        quad(a,b,c,d,0xb0a492,ashlar,null,[.87,.87,1,1])
        for(let [p,q]of[[a,d],[b,c]])quad(p,q,V(q.x,q.y,0),V(p.x,p.y,0),0x9c9686,ashlar)
        B(x*s,14.616,.146,width+.057,.205,.308,0xbeb5a5,granite)
      }
     })
     wall(0,s*d*.5,s===1?0:PI,()=>{
      for(let j=0;j<13;j++){
       let x=(j-6)*3.13,q=s*x
       if(s===1&&q>-10.55)continue
       if(q<-2.5){
        let h=j%3===0?10.37:8.83
        B(x,6.61,.047,1.01,h+.63,.216,0x74685a,granite)
        for(let k=0;k<4;k++)panel(x,6.61+(k-1.5)*h*.25,.169,.72,h*.25-.211,soots[(j+k)%5],glass)
       }else{
        for(let k=0;k<3;k++)casement(x,1.772+k*3.551,1.371,2.123,2,.03,ink)
        if(j%3===1)B(x+1.56,5.741,.117,.25,13.11,.286,quartz,granite)
       }
      }
     })
     if(s===1)wall(w/2,0,-PI/2,()=>{
      for(let j=0;j<5;j++)for(let k=0;k<3;k++)casement((j-2)*3.221,1.861+k*3.417,1.683,2.12,2,.04,ink)
     })
   }
   for(let s of [-1,1]){
     B(-w/4,15.415,s*(d/2-.127),w/2+.048,.43,.268,0xb2a997,ashlar)
     B(w/4,12.933,s*(d/2-.122),w/2,.44,.257,0xb9aea0,ashlar)
     if(s===1)B(-w/2+.128,15.292,0,.263,.47,d,0xb3a796,granite)
   }
   lathe(ux,15.18,uz,[[0,6.477],[.59,6.49],[.681,6.67],[.819,6.67],[.876,6.12],[1.19,6],[1.54,4.79]],0xb8afa3,ashlar,40)
   for(let i=0;i<24;i++){
    let a=i*PI/12
    B(ux+6.367*cos(a),15.61,uz+6.367*sin(a),.39,.74,.39,0x8c8275,iron)
   }
   // Dual of a subdivided icosahedron. One white polygon per panel, with inset
   // flanges and restrained seams. A charted round base is not a measured shell.
   let up=21.898,r=6.961
   const shell=new T.IcosahedronGeometry(1,3),pos=shell.attributes.position
   const groups=new Map()
   for(let i=0;i<pos.count;i+=3){
      const a=V().fromBufferAttribute(pos,i),b=V().fromBufferAttribute(pos,i+1),c=V().fromBufferAttribute(pos,i+2)
      const tile=a.clone().add(b).add(c).normalize().multiplyScalar(r)
      for(let n of [a,b,c]){
         let key=n.toArray().map(v=>Math.round(v*1e5)).join(':')
         if(!groups.has(key))groups.set(key,[n.normalize(),[]])
         groups.get(key)[1].push(tile)
      }
   }
   const tones=[0xf4f5ed,0xfcfcfa,0xf2f5f3,0xedece7,0xf8f7f1],o=V(ux,up,uz)
   let slot=0
   for(let [n,ring]of groups.values()){
      if(n.y<-.911)continue
      const x=V().crossVectors(abs(n.y)<.95?V(0,1,0):V(0,0,1),n).normalize()
      const y=V().crossVectors(n,x)
      const angular=p=>atan2(p.dot(y),p.dot(x))
      ring.sort((a,b)=>angular(a)-angular(b))
      const center=ring.reduce((q,p)=>q.add(p),V()).multiplyScalar(1/ring.length)
      const color=tones[floorColour(++slot+.246)],ao=.891+.099*(n.y+1)*.5
      const lip=center.clone().multiplyScalar(1.004).add(o)
      const inset=ring.map(p=>p.clone().lerp(center,.022).multiplyScalar(1.0017).add(o))
      const wall=ring.map(p=>p.clone().add(o))
      for(let i=0;i<ring.length;i++){
         const j=(i+1)%ring.length
         tri(lip,inset[i],inset[j],color,finish.plain,ao)
         quad(wall[i],wall[j],inset[j],inset[i],n.y<-.1?0x9fa09e:0xb1b6af,finish.plain,null,ao*.95)
      }
   }
   shell.dispose()
   for(let [x,z,h] of [[-19.973,-7.464,18.67],[-2.681,8.39,17.76],[18.92,-7.36,8.37],[16.77,-7.26,6.82]])finial(x,z,x<0?15.16:12.73,h)
   B(3.79,13.31,-4.88,5.64,1.23,4.76,0x73736e,iron)
   B(3.79,13.97,-4.88,5.82,.166,4.94,0xa7a18b,granite)
   // Place the visible bedrock on the drop, not between the hotel and the station.
   for(let k=0;k<15;k++){
    let x=-21.32-.93*R(),z=(k-7)*1.51,y=localHeight(x,z)
    lump(x,y-.63,z,3.02+1.58*R(),3+R()*2.84,2.67+R(),shade[k%6],-.66,.22,1)
    brush(x-1.41,y+.09,z,1.01+1.36*R(),5)
   }
   for(let i=0;i<6;i++){
    let x=-w*.5+.64+i*2.07,z=10.01+R()*1.69,y=localHeight(x,z)
    lump(x,y-.32,z,3.19,3.26+R(),2.26,shade[i],.32,-.54,1)
    brush(x,y+.88,z,1+R(),8)
   }
   for(let [x,z,h,a] of [[-23.9,-8.06,6.43,.31],[-24.05,.269,4.81,.66],[-24.69,7.019,5.152,-1.16],[-12.55,12.791,4.73,-.82]]){
     let y=localHeight(x,z)
     lump(x,y-.194,z,3.276,2.644,2.585,0x978c7c,.33,.27,1)
     pine(x,y+.813,z,h,a,1.312,-.241)
     patch(x,z,1.642,7,1.182)
   }
   for(let j=0;j<17;j++){
     let z=(j-8)*1.182,x=-23.176-.741*R()
     brush(x,localHeight(x,z),z,.93+R()*1.17,7,.87)
   }
   contactField(65,36,(x,z)=>.61/(1+max(0,abs(z)-10.252)**2+max(0,abs(x)-22.141)**2),212,31,20)
 }
 finishSite(1850,740,4750)

 // Open timber galleries of the southern hills. The public memorial façade,
 // restaurant service block and temple have independent silhouettes and heights.
 function arcade({y,z=0,width,count,h,paint=0x624431,pier=0x78685a,bracket=true,bays=true}){
   let step=width/count
   for(let j=0;j<=count;j++){
    let x=-width*.5+j*step
    B(x,y+.109,z,.461,.218,.458,0xb2aa99,granite)
    lathe(x,y+.21,z,[[0,.199],[.119,.225],[.18,.174],[.275,.145]],pier,granite,8)
    post(x,y+(h+.39)/2,z,.141,h-.4,paint,timber,9)
    if(bracket){
      for(let s of [-1,1])brace(x,y+h-.286,z,s,0,1.35,timber,paint)
      brace(x,y+h-.286,z,0,1,1.48,timber,paint)
    }
    if(j<count&&bays){
     B(x+step*.5,y+h-.116,z,step+.05,.25,.318,paint,timber)
     B(x+step*.5,y+h-.332,z,step,.172,.204,0x674739,timber)
    }
   }
 }

 // Handset-scale details: discrete cap-tiles and aprons edge a roof, instead
 // of increasing the whole mesh density. cap is clipped by the caller's LOD.
 function dripEdge(x,y,z,width,depth,flare=.66,pitch=.268,colour=0x6a7778){
    const n=Math.floor(width/pitch)
    for(let k=0;k<=n;k++){
       const f=2*k/n-1
       const X=x+width*f*.5,Y=y+flare*Math.pow(abs(f),5),Z=z+.5*depth
       let tone=k%4?colour:0x708280
       rod(V(X-.01,Y+.012,Z-.187),V(X,Y+.032,Z+.121),.076,.085,tone,slate,6,true)
       if(k%2===0)rod(V(X,Y+.031,Z+.118),V(X,Y+.031,Z+.137),.047,.051,0x8e897b,granite,6,true)
    }
 }
 // Recessed casement. Broad dark openings are more faithful to shaded timber
 // than sky-blue glazed office windows. Fine lattice only on the top section.
 function latticed(x,y,z,w,h,n,tone,open=false){
    B(x,y,z,w+.106,h+.07,.174,0x241f1d,timber,.76)
    const a=w/n
    for(let i=0;i<n;i++){
      let d=x+(i-(n-1)*.5)*a
      const reveal=open&&Math.abs(i-(n-1)/2)<.71
      panel(d,y,z+.1,a-.076,h-.061,reveal?0x141912:soots[(i+floorColour(x))%5],reveal?timber:iron,reveal?.38:.47)
      B(d-a*.5,y,z+.12,.081,h+.02,.083,tone,timber,.83)
      if(reveal)continue
      B(d,y-h*.314,z+.126,a*.83,h*.313,.069,tone,timber,.83)
      B(d,y-h*.32,z+.19,a*.624,h*.216,.024,0x3a2820,timber,.91)
      for(let k of [-.147,.234,.353])B(d,y+h*k,z+.166,a+.021,.048,.056,tone,timber)
      for(let k of [-.196,.196])B(d+k*a,y+h*.167,z+.172,.043,h*.601,.062,tone,timber,.96)
    }
    B(x+w*.5,y,z+.12,.081,h,.096,tone,timber,.83)
 }
 // Short ceremonial stair *within* the front apron only. Not the OSM approach.
 function fanStairs(x,z,width,top,depth,count,baseOffset=.072){
   let y=max(localHeight(x-width*.5,z+depth),localHeight(x+width*.5,z+depth),localHeight(x,z+depth))+baseOffset
   let rise=(top-y)/count,tread=depth/count
   if(rise<=.03)return
   for(let j=0;j<count;j++){
     const v=z+(j+.5)*tread,h=top-(j+.59)*rise
     const floor=min(localHeight(x-width*.5,v),localHeight(x+width*.5,v),localHeight(x,v))-.41
     rect(x,floor,v,width,h,tread+.003,j%4===0?0x837e70:0x8d8a7d,ashlar,.94)
     B(x,h+.007,v,width+.016,.046,tread+.037,j%2?0xaaa696:0xb3ae9e,granite)
     B(x,h-.086,v+tread*.502,width-.081,.076,.011,0x696255,granite,.87)
   }
   for(let s of [-1,1]){
     let X=x+s*(width*.5+.11)
     let bot=min(localHeight(X,z),localHeight(X,z+depth),localHeight(X,z+depth*.5))-.51
     let l=V(X-.115,top+.154,z-.059),r=l.clone().add(V(.23,0,0)),p=V(X-.115,y+.173,z+depth+.041),q=p.clone().add(V(.23,0,0))
     quad(l,p,q,r,marble,granite)
     quad(q,p,V(p.x,bot,p.z),V(q.x,bot,q.z),quartz,ashlar)
     for(let [a,b]of [[p,l],[r,q]])quad(a,b,V(b.x,bot,b.z),V(a.x,bot,a.z),0xafa996,ashlar)
     B(X,y+.165,z+depth+.127,.28,.348,.27,marble,granite)
     B(X,y+.346,z+depth+.127,.301,.041,.301,0xa6a7a3,granite)
   }
 }
 function jadeFence(x,z,width,y,n){
   const d=width/n,boxH=.61
   B(x,y+.12,z,width+.143,.24,.229,0xbabbb2,granite)
   for(let i=0;i<=n;i++){
     const a=x-width*.5+d*i
     B(a,y+.518,z,.19,1.029,.19,0xc7c8c0,granite)
     B(a,y+.951,z,.223,.079,.223,marble,granite)
     B(a,y+1.056,z,.154,.124,.154,0xb4afa1,granite)
     B(a,y+1.104,z,.171,.041,.171,quartz,granite)
     if(i===n)continue
     B(a+d*.5,y+.489,z,d-.124,boxH,.121,0xb7bdb5,granite)
     B(a+d*.5,y+.497,z+.066,d-.321,boxH-.192,.035,0x999e96,granite)
     B(a+d*.5,y+.505,z+.085,d-.441,boxH-.283,.024,0xbfc1b5,granite)
     B(a+d*.5,y+.829,z,d-.135,.116,.212,0xbbb9b0,granite)
   }
 }
 function lintelPlaque(text,x,y,z,w,h){
   const dark=0x38291e,gilt=0xba9150,back=0x332820
   B(x,y,z,w+.248,h+.188,.15,dark,timber)
   B(x,y,z+.081,w+.138,h+.125,.081,gilt,iron)
   B(x,y,z+.136,w+.049,h+.03,.068,back,timber)
   B(x,y,z+.18,w-.072,h-.086,.02,0x181e22,iron)
   for(let s of [-1,1]){
     B(x+s*(w*.5-.086),y,z+.221,.023,h-.125,.043,gilt,iron)
     B(x,y+s*(h*.5-.113),z+.221,w-.143,.028,.043,gilt,iron)
     for(let q of [-1,1])B(x+s*(w*.5-.119),y+q*(h*.5-.134),z+.224,.105,.105,.054,gilt,iron)
   }
   badge(text,x,y,z+.213,w-.36,h-.238,'stone',0xf4c370)
 }
 function gallery(width,depth,h,rise,baseY,colour,rooftile,topWidth=0){
   let ty=baseY+h,back=-depth*.382,front=depth*.424
   rect(0,baseY,back+.281,width-.46,ty+.2,.62,0x554436,timber)
   rect(0,baseY,0,width-.76,ty,depth*.53,0x393832,plaster)
   arcade({y:baseY,z:front,width:width-1.04,count:rise,h,paint:colour})
   for(let s of [-1,1])for(let i=0;i<3;i++){
    const z=i*depth*.21-depth*.31
    post(s*(width-.92)*.5,baseY+h*.5,z,.16,h,colour,timber,8)
    B(s*(width-.619)*.5,baseY+h*.53,z,.136,h-.49,depth*.185,0x8e8070,ashlar)
   }
   for(let j=0;j<rise;j++){
    const w=(width-1.16)/rise
    let x=(j-(rise-1)/2)*w
    latticed(x,baseY+h*.48,depth*.268,w*.905,h*.86,Math.max(4,Math.ceil(w*1.23)),colour,j===Math.floor(rise/2))
   }
   if(topWidth>0){
    lintelPlaque('閣光慈',0,ty-.611,front+.224,topWidth,1.403)
   }
   roof(K,0,ty+.43,0,width+1.75,depth+1.42,2.17,rooftile,.72,true)
 }
 begin('慈光阁',455)
 {
   const {width,depth,low,high}=anchor('慈光阁',-.261)
   const baseY=shadowProof(0,0,width-.32,depth-.43,low-.87,high+.07)
   const woodTone=0x462723,roofTone=0x515e62
   gallery(29.9,15.8,3.7,7,baseY,woodTone,roofTone)
   gallery(26.1,12.1,2.85,7,baseY+4.63,woodTone,roofTone,4.86)
   // Two low, pale stone balustrades flank the central bay of the façade.
   for(let s of [-1,1]){
     jadeFence(s*10.43,9.167,9.248,baseY,6)
     rail([[s*14.981,baseY,6.61],[s*14.981,baseY,9.16]],.97,1.34,marble)
     fanStairs(s*3.77,depth*.5-.124,3.73,baseY,4.44,12)
     seat(s*11.49,baseY,7.97,4.48)
     // Two restrained beds and a belt of shrubs; the outer stone guard caps
     // the retaining wall without suggesting a continuation of a footpath.
     for(let i=0;i<16;i++){
       let x=s*(6.18+i*.57),z=10.03+1.72*R(),y=localHeight(x,z)
       let k=localHeight(x,12.34)
       let v=max(k+.18,baseY-.911)
       B(x,(v+y-.51)*.5,11.18,.597,v-y+.51,3.061,0x676357,ashlar)
       B(x,v,12.666,.602,.119,.231,0xb6b09e,granite)
       brush(x,v+.017,z,.821+.604*R(),7,.78)
       brush(x+.072,v+.051,12.32,.66+.581*R(),8,.73)
       if(i%3===0)brush(x,k+.007,13.015,.72+.41*R(),6)
     }
     if(s===1)patch(12.65,13.74,1.77,10,.96)
   }
   for(let i=0;i<13;i++){
    let u=(i-6)*2.2,z=-11.67+R(),y=localHeight(u,z)
    lump(u,y-.52,z,3.03,3.09+R()*2.61,2.37+R(),shade[i%6],-.24,.39)
    if(i%3===0)pine(u,y-.42,z,7.93+R()*5.2,1.13,1.49,-.11)
   }
   for(let j=0;j<11;j++){
     let z=9.761+j*.355,up=baseY-.21-.14*j
     let lo=localHeight(0,z)
     rect(0,lo-.44,z,3.24,up,.4,0x605846,granite,.74)
     brush((j%3-1)*.977,up-.051,z,1.421,10,.89)
     if(j%3===0)brush(.87,up-.063,z,1.186,8,.94)
   }
   // A stone bearing a generic site name, newly typeset to fit the surface.
   let x=-12.87,z=16.22,H=localHeight(x,z)
   slab(x,H,z,[[-1.43,1.61,1.16],[.8,1.47,1.07],[3.71,1.33,.98,-.06,.084],[4.52,1.241,.76,-.13,.09,.07,.05],[5.21,.886,.43,-.313,.17],[5.39,.45,.26,-.52,.14]],{shade:0xc8b99e,power:.57,rough:.041,ring:25,steps:3,fracture:.043,etch:{owner:name,text:'世界地质公园',x:x-.137,y:H+2.61,w:.712,h:3.878,vertical:true,bend:.08,ink:'#94432e'}})
   patch(x,z,1.67,10,.872)
   contactField(45,32,(x,z)=>.64/(1+max(0,abs(z)-10.21)**2+max(0,abs(x)-14.83)**2),166,27,19)
   // Front-piece relief. Only the drum ends and small slats disappear at range.
   detail(' · 门庭',1580)
   dripEdge(0,baseY+4.13,0,31.65,17.22,.72,.248,0x738688)
   dripEdge(0,baseY+7.91,0,27.85,13.52,.72,.252,0x738688)
   for(let s of [-1,1]){
     for(let i=0;i<32;i++){
       let x=s*(.241+i*.456)
       B(x,baseY+3.608,7.551,.142,.158,1.94,0x46302a,timber,.86)
       B(x,baseY+3.506,7.346,.094,.11,1.246,0x483528,timber,.87)
       if(i<27)B(x,baseY+7.401,5.43,.131,.14,2.541,0x3a2823,timber,.77)
     }
   }
   detail(' · 滴水瓦与椽檩',156)
   // Pines frame the façade; a literal photo/backdrop would hide the true DEM.
   pine(13.207,localHeight(13.207,16.9),16.9,8.18,2.39,1.28,.02)
   pine(-14.72,localHeight(-14.72,14.091),14.091,7.37,-1.34,.96,.017)
 }
 finishSite(1280,650,1940)
 begin('半山寺',354)
 {
   const {width,depth,high,low}=anchor('半山寺用地',-.986)
   // Site ring, not a surveyed building. The three-bay motif and framed
   // characters refer to the history of the stop, not a claim that today's
   // rest stop is an intact, functioning Buddhist shrine.
   const h=shadowProof(0,0,width-.26,depth-.38,low-.76,high-.988)
   const dark=0x55362a
   rect(0,h,-.803,10.617,h+3.886,4.691,0xcfc6ae,plaster)
   rect(0,h,-.803,10.761,h+.674,4.782,0x77695b,ashlar)
   rect(0,h+3.21,-.803,10.724,h+3.43,4.751,0x714430,timber)
   arcade({y:h,z:2.613,width:10.14,count:3,h:3.405,paint:dark})
   for(let i=-1;i<=1;i++){
     let x=i*3.374
     latticed(x,h+1.594,1.568,2.963,2.868,5,dark,i===0)
     B(x,h+.153,1.962,3.117,.274,.715,0xa89b85,granite)
     B(x,h+.068,2.378,3.147,.133,.219,0xada896,granite)
     B(x,h+2.871,2.588,3.317,.156,.187,0x6c4631,timber)
   }
   lintelPlaque('半山寺',0,h+2.922,2.716,2.244,.817)
   for(let side of [-1,1]){
     wall(side*5.372,-.881,-side*PI*.5,()=>{
       latticed(0,h+1.94,.017,2.87,1.963,7,0x574339)
       B(0,h+.851,.016,3.301,.136,.317,0x989587,granite)
       B(0,h+3.1,.19,3.26,.129,.484,0x654437,timber)
     })
     jadeFence(side*3.959,3.374,3.55,h,3)
     seat(side*3.983,h,2.934,2.636,timber)
     B(side*5.211,h+2.903,2.468,.172,.291,1.26,0x72412c,timber)
     for(let z of [-2.704,-.103,1.509])post(side*5.201,h+1.863,z,.129,3.713,dark,timber,9)
     // A low stone coping traces the landing. No stairs extrapolated to the path.
     for(let i=0;i<7;i++){
       const x=side*(.441+i*.9),z=depth*.5-.162,y=localHeight(x,z)
       let H=h-.372
       B(x,H-.055,z,.863,.251,.141,i%2?0xa6a396:0xaba698,granite)
       let rise=H-y
       if(rise>1.17){
          B(x,(y+H)*.5,z-.03,.174,rise+.068,.266,0x918672,ashlar)
          B(x,H-.217,z+.07,.256,.162,.234,0x838276,granite)
       }
     }
   }
   roof(K,0,h+3.849,.035,13.37,8.973,1.961,0x4f5d5d,.616,true)
   B(0,h+3.391,2.816,11.38,.202,.319,0x392c29,timber)
   detail(' · 三间歇脚处',1360)
   dripEdge(0,h+3.849,.035,13.37,8.973,.616,.224,0x687773)
   for(let i=-18;i<=18;i++){
     let x=.298*i
     B(x,h+3.549,3.381,.101,.12,1.816,0x674633,timber,.76)
   }
   detail(' · 檐口',186)
   pine(-6.76,localHeight(-6.76,-1.48),-1.48,7.24,-1.58,.96,.24)
   for(let j=-5;j<=5;j++){
    let x=j*1.08,z=-3.92-R()*.743
    lump(x,localHeight(x,z)-.417,z,2.34,2.13+R()*1.83,1.77,shade[abs(j)%6],.16)
   }
   // Below the retaining apron: granite spurs and endemic scrub, all outside
   // the existing tread. These break up the exposed face of the 6.7 m crossfall.
   for(let [i,[x,z,w,height,d]]of [
      [-6.034,3.134,3.971,5.446,3.552],[-5.311,4.434,3.212,4.234,2.541],
      [-3.867,4.156,2.614,3.981,2.611],[-2.127,4.163,2.36,3.745,2.02],
      [-1.939,5.001,1.887,2.378,1.972],[-.614,4.108,1.874,2.251,1.133],
      [.436,3.927,1.671,1.387,1.039],[1.387,3.819,1.361,1.351,.795],
      [3.154,3.819,1.833,1.289,.78],[4.745,3.797,1.976,1.01,.76],
      [-5.484,6.124,4.168,2.621,3.641],[-7.71,4.269,3.676,4.374,3.793],
      [-6.831,.972,3.117,3.121,3.411],[-3.751,6.195,2.031,1.871,2.513]
   ].entries()){
      let y=localHeight(x,z),H=min(h-y-.171,height)
      if(H<=.095)continue
      lump(x,y+H*.34,z,w,H*1.16,d,shade[(i+2)%6],.16*(R()-.5),-.17,1)
      let r=min(.87,H*.457)
      brush(x-.213,y+H*.877,z+.19*d,r,6,.77)
      brush(x-.513,y+H*.854,z+.07,r*.82,6,.81)
   }
   for(let s of [-1,1]){
     for(let i=0;i<9;i++){
       let x=s*(.346+i*.642),z=3.843+R()*.218
       let y=h-(.646+.832*R())
       let bottom=localHeight(x,z)
       // A raised slotted planter is anchored to the outer face.
       if(y>bottom+.28){
          B(x,y-.184,z-.183,.648,.311,.391,0x70614c,ashlar)
          B(x,y-.048,z-.186,.661,.077,.424,0xa49a85,granite)
          brush(x,y,z-.047,.574+.142*R(),6,.838)
       }
     }
   }
   cove(-6.712,5.96,2.168,1.018,8)
   pine(-6.991,localHeight(-6.991,5.974)-.102,5.974,7.142,1.728,1.436,.191)
   pine(-6.561,localHeight(-6.561,1.061),1.061,6.721,1.026,1.467,.386)
   patch(-5.43,3.46,.93,6,.94)
   contactField(21,16,(x,z)=>.61/(1+max(0,abs(z)-4.7)**2+max(0,abs(x)-6.32)**2),178,20,15)
 }
 finishSite(1330,620,1570)
 begin('天海',729)
 {
   const {width,depth,low,high}=anchor('天海',.607)
   let y=high+.074,w=width-.82,d=depth-.85
   shadowProof(0,0,w+.38,d+.49,low-.46,y)
   rect(0,y+.09,0,w,y+5.46,d,0xb4ad9d,ashlar)
   roof(K,0,y+5.94,0,w+1.81,d+1.411,2.2,0x706655,.36)
   for(let s of [-1,1]){
    wall(0,d*.5*s,s===-1?PI:0,()=>{
     for(let j=-3;j<=3;j++){
      let x=j*2.744
      casement(x,y+4.14,1.76,1.59,2)
      if(abs(j)>0)casement(x,y+1.72,1.87,2.01,3,.012,ink,1)
      else woodwork(x,y+1.48,.11,2.341,2.678,2,1,false,0x604330)
     }
     B(0,y+3.041,.089,w,.183,.26,0x706856,granite)
     B(0,y+3.184,.67,w-.29,.157,1.51,0x48524d,iron)
     for(let j=-3;j<=4;j++){
      let x=(j-.5)*2.743
      rod(V(x,y+2.71,.14),V(x,y+3.067,1.32),.059,.062,ink,iron)
     }
    })
    wall(s*w*.5,0,-s*PI*.5,()=>{
     for(let j=-3;j<=3;j++){
       casement(j*3.26,y+4.13,1.622,1.465,2,.018,ink)
       if(s===-1&&j!==0||s===1)casement(j*3.26,y+1.77,2.471,1.825,3,.019,ink)
       else woodwork(0,y+1.51,.12,2.88,2.654,2,2,false,0x553c31)
     }
     B(0,y+3.118,.39,d-.28,.171,1.38,0x575e5b,iron)
    })
   }
   // OSM node 793825314 labels this block as 天海美食广场. The position of
   // the awning and the wood-pivot doors is scenic, not a verified entry.
   const Z=d*.5
   for(let j=-3;j<=3;j++){
     let x=j*2.744
     if(j){
       const tone=j>0?0x884323:0x873229
       B(x,y+2.654,Z+.217,2.523,.457,.146,tone,timber,.96)
       B(x,y+2.403,Z+.304,2.453,.036,.089,0xc1a16b,iron)
       for(let side of [-1,1]){
         B(x+side*1.167,y+1.508,Z+.136,.11,2.03,.137,0x694a35,timber)
         B(x+side*1.137,y+.634,Z+.208,.211,.528,.234,0xa49a86,granite)
       }
     }else{
       B(0,y+1.451,Z+.311,2.682,2.55,.169,0x442b1e,timber)
       for(let side of [-1,1]){
         let u=side*.624
         panel(u,y+1.319,Z+.402,1.087,1.843,0x314445,glass)
         B(u,y+1.454,Z+.452,.032,2.01,.032,0x94836d,iron)
         B(u,y+.68,Z+.436,1.122,.043,.056,0x958160,iron)
         const t=u*.286
         B(t,y+1.313,Z+.515,.056,1.3,.056,0xc0ae8e,iron)
         for(let s of [-1,1])B(t,y+1.313+s*.538,Z+.437,.036,.039,.143,0xb9a082,iron)
       }
       B(0,y+2.682,Z+.421,2.917,.634,.128,0x2c2a24,timber)
     }
   }
   B(0,y+3.151,Z+1.16,5.861,.146,2.371,0x7a8484,iron)
   for(let j=-3;j<=3;j++){
      let u=j*.941
      B(u,y+3.087,Z+1.23,.074,.144,2.266,0x4c5354,iron)
      if(j!==0)rod(V(u,y+3.341,Z+.14),V(u,y+3.168,Z+2.253),.022,.022,0x5f655e,iron,6)
   }
   B(0,y+3.031,Z+2.351,6.18,.877,.164,0x9d7939,iron)
   B(0,y+3.045,Z+2.456,6.039,.761,.048,0x1c3e4e,iron)
   badge('天海美食广场',0,y+3.045,Z+2.491,4.738,.679,'stone',0xebbc65)
   // Coping and raised landing. Terminates inside the model envelope.
   for(let j=-2;j<=2;j++){
     let a=j*1.353,z=Z+1.247
     let l=min(localHeight(a,z),localHeight(a,Z))
     let h=max(localHeight(a,z+.88),localHeight(a,Z))+.184
     rect(a,l-.372,z,1.35,h,2.426,0x77786d,ashlar)
     B(a,h+.052,z,1.352,.11,2.454,0xb3aa95,paving)
   }
   for(let s of [-1,1]){
     B(s*6.42,y+.81,Z+1.067,5.672,.074,1.493,0xafa186,granite)
     B(s*6.42,y+.67,Z+1.067,5.539,.193,1.416,0x4c4935,granite)
     rect(s*6.42,y-.632,Z+1.067,5.526,y+.66,1.373,0x96886e,ashlar)
     for(let j=-3;j<=3;j++){
       const a=s*6.435+j*.694,z=Z+.961
       brush(a,y+.812,z,.752+.316*R(),7,.79)
       brush(a+.22,y+.843,z+.33,.472+.28*R(),5,.82)
     }
     seat(s*5.034,localHeight(s*5,15.27)+.147,15.23,2.663,timber)
   }
   contactField(38,42,(x,z)=>.57/(1+max(0,abs(z)-14.28)**2+max(0,abs(x)-10.962)**2),176,23,22)
   pine(11.26,localHeight(11.26,11.29),11.29,6.64,.045,1,-.12)
   pine(-10.48,localHeight(-10.48,15.71),15.71,5.31,.344,1.074,.23)
 }
 finishSite(1340,610,1740)
 begin('玉屏楼',4553)
 {
   const tile=0x995133,gran=0xb3a28f
   for(let [key,h,baseY,dir]of [['玉屏楼西',1643.94,1636.59,0],['玉屏楼中',1639.14,1632.24,0],['玉屏楼东',1636.68,1629.84,1]]){
     let a=.506+(dir?PI*.5:0)
     let {width,depth,low,high}=anchor(key,a)
     let w=width-.173,d=depth-.153,l=baseY-cy,t=h-cy
     rect(0,low-1.62,0,w,l,d,0x988e7e,ashlar)
     B(0,l-.02,0,w+.093,.251,d+.076,quartz,granite)
     rect(0,l+.126,-.27,w,t,d-.55,gran,ashlar)
     wall(0,d/2-.55,0,()=>{
       let n=Math.max(2,Math.floor(w/3.44)),wide=w/n
       for(let i=0;i<n;i++){
        let x=(i-(n-1)*.5)*wide
        if(i===1&&key==='玉屏楼西')woodwork(x,l+1.495,.117,wide-.46,2.95,2,1,false,wood)
        else casement(x,l+1.83,wide-.71,1.96,3,.034,ink)
        casement(x,l+5.3,wide-.38,2.18,3,.014,ink)
        if(i)B(x-wide*.5,l+5.26,.62,.239,3.91,.241,0x804e39,timber)
        if(low<l-3.27&&key!=='玉屏楼东')casement(x,l-1.742,wide-.93,1.66,2,.563,ink)
       }
       B(0,l+3.64,.611,w+.029,.793,.314,0xb1a896,ashlar)
       B(0,l+4.083,.635,w+.11,.145,.39,marble,granite)
       B(0,l+3.232,.59,w+.112,.223,.482,base,granite)
       B(0,t-.08,.639,w+.075,.241,.34,0x603925,timber)
     })
     for(let s of [-1,1])wall(s*w*.5,0,-s*PI*.5,()=>{
      for(let j=-1;j<2;j++)casement(j*d*.244,l+5,d*.183,2.16,2,.019,ink)
     })
     roof(K,0,t+.46,.126,w+1.41,d+1.95,1.564,tile,.44)
     if(key==='玉屏楼西'){
       B(0,t-.285,d*.5+.331,2.89,.641,.118,0x57382a,timber)
       badge(name,0,t-.285,d*.5+.4,2.77,.59)
     }
   }
   // Jade Screen Peak on the back of the complex. The softly domed crown is
   // made of joined, tilted granite masses rather than a second hotel block.
   mount(...f['玉屏峰'].xy,.506)
   slab(.47,0,-.03,[[-22,21.1,14.3],[1.1,19.27,13.75,.1,.61],[7.73,19.6,13.26,.24,.63,.11,-.061],[18.77,18.94,12.82,-.82,.09,-.104,.07],[23.48,15.41,11.56,-2.67,-.07,-.079,.026],[26.83,12.17,10.37,-2.92,-.37,-.149,.023],[28.17,8.12,8.08,-3.67,-1.05,-.082,.049],[28.39,3.14,4.66,-4.5,-1.03,-.054,.012]],{power:.67,steps:4,ring:39,rough:.089,fracture:.159,shade:0xa89f91,etch:{owner:name,text:'江山如此多娇',x:-.64,y:20.56,w:12.74,h:4.18,bend:.12,ink:'#835036'}})
   for(let [x,z,h,w,d,u,v,b]of [[-15.08,-.62,20.27,12.87,12.33,.51,-.17,1],[-11.15,-6.32,24.11,13.24,9.98,-2.62,-.21,2],[13.47,2.18,23.57,12.09,11.27,-2.86,.63,2],[16.98,5.37,18.34,7.92,9.02,-1.84,.34,1],[11.51,11.45,10.26,11.37,7.1,-.33,-.84,1],[-17.44,7.97,16.42,7.62,9.34,-.96,-1.4,0]]){
     let q=buttress(x,z,h,w,d,u,v,b,shade[(b+2)%6],1,.27)
     if(b<2)perched(...q,3.12,.12,1.28,.09)
   }
   for(let j=-3;j<=3;j++){
    let x=j*3.97,z=13.72+1.42*R(),y=localHeight(x,z)
    lump(x,y-.63,z,4.68,7.2,3.54,shade[abs(j)],.17,-.46,1)
    pine(x,y+2.26,z,4.26+R()*3.73,.2,1.13,.28)
   }
 }
 finishSite(2070,760,1730)

 // Quartz-feldspar joint families. Four deliberately different section types
 // (spalled spire, inclined slab, rounded arch, scarp) and site-specific silhouettes.
 // These knobs represent *relief* over the DEM, not mountains on a flat base.
 function buttress(x,z,h,w,d,lean=0,back=0,style=0,shade0=0xa39888,quality=0,turn=0,offset=0){
   let y=localHeight(x,z)+offset,s=w*.5,t=d*.5,face=style===3?.23:.1
   const p=(u,a,b,k=u,m=0,n=0)=>[h*u,a*s,b*t,lean*k,back*k,m,n]
   let ring=quality===2?25:quality===1?17:12,steps=quality===2?3:quality===1?2:1
   let forms=[
    [p(-.37,1.38,1.49,-.12),p(.1,1.27,1.11,.05),p(.33,.98,.89,.1,.13),p(.53,.83,.84,.31,.25,.04),p(.573,.91,.88,.34,.18,.04),p(.79,.63,.71,.68,-.17,-.08),p(.94,.44,.41,.91,-.23,.1),p(1,.16,.25,1,-.12,.07)],
    [p(-.48,1.46,1.18,-.23),p(.12,1.21,1.03,.08,.17,.16),p(.34,.92,.99,.31,-.12,.086),p(.53,.99,.83,.43,-.32,.07),p(.87,.82,.68,.89,.23,.14),p(.95,.77,.52,.92,.24,.09),p(1,.36,.34,1,.16,.098)],
    [p(-.47,1.18,1.21,-.12),p(.09,1.24,1.11,.01),p(.42,1,.98,.38,.08,.03),p(.69,.89,.84,.66,.28,-.11),p(.91,.71,.63,.91,.12,-.03),p(.975,.41,.44,.99,.13,.02),p(1,.23,.21,1,.09,.03)],
    [p(-.58,1.33,1.47,-.17),p(.19,1.11,1.09,.02),p(.46,1.053,1.11,.46,-.08,.03),p(.62,1.12,.98,.56,-.18,.04),p(.864,.89,.95,.81,.19,-.11),p(.96,.86,.84,.95,.067,-.143),p(1,.62,.57,1,.05,-.038)]
   ]
   let bed=forms[style];bed[0][0]=min(bed[0][0],-max(w,d)*.89)
   slab(x,y,z,bed,{shade:shade0,power:[.81,.56,.84,.59][style],rough:.115,turn,bury:true,fracture:.154+face*.34,ring,steps})
   return [x+lean,y+h-.13,z+back]
 }
 function cove(x,z,r,h,n=8,drift=0){
  for(let i=0;i<n;i++){
    let a=2.4*i,dx=(.48+.56*R())*r,q=x+cos(a)*dx,p=z+sin(a)*dx,u=h*(.52+R()*.67)
    let y=localHeight(q,p)
    lump(q,y-.19*u,p,u*(1.17+.43*R()),u*.94,u*(1+.46*R()),shade[i%6],drift+.14*a,.09*R())
    if(i%2===0)brush(q+.2*u,y+.23*u,p-.15*u,.42+.65*u,4)
  }
 }
 function perched(x,y,z,H,ang,spread,bent){pine(x,y-H*.067,z,H,ang,spread,bent)}
 // East route. The separate natural peak is at OSM node 12558506961, not on
 // the viewpoint. Eighteen little silhouettes model a rock-forest, not people.
 begin('石笋矼',170104)
 {
   const [x,z]=f['石笋峰'].xy;mount(x,z,-.638)
   const ribs=[
    [-47,-7,13.1,12,10,2.6,-.83,3],[-41.1,-2,19.5,8,10,1.87,-.82,1],
    [-34.8,-7.3,18.8,10,11,.7,-.48,2],[-31.2,-2.1,25.3,10.1,10,-2.2,-.71,0],
    [-26.3,-6,22.1,7.3,12,-2.41,-.66,1],[-22.4,-5.2,32.7,8.33,11,.83,.27,0],
    [-17.1,1.4,27.7,8,11,-2.3,-.81,1],[-13.1,1.4,21.9,8,7,.36,.14,3],
    [-7.5,-4.3,34.3,9.7,11,-1.94,.8,1],[-2.1,-2.45,39.7,12,10.8,-1.64,1.15,0],
    [3.29,-3.11,32.1,7.6,9.8,-1.17,.95,1],[8.21,-6.4,30.6,9.9,8.8,1.55,1.3,2],
    [14.1,-8,21.9,7.2,8.3,-.42,.55,1],[16.47,-4.1,27.7,8.5,8.9,.43,-.63,0],
    [23.05,-4.4,22.8,9.3,12.1,1.61,.88,2],[28.3,-7.5,31.4,9.1,8.4,-.55,.66,0],
    [34.1,-3.6,26.1,8.9,10.4,-2.63,1.17,1],[42.5,-7,18.5,12,13,-2.6,1.31,3]
   ]
   ribs.forEach(([X,Z,H,W,D,U,V,b],i)=>{
    const q=buttress(X,Z,H,W,D,U,V,b,shade[(i+3)%6],i===9||i===5?2:1,.18*(i%5))
    if([1,3,7,11,17].includes(i))perched(...q,2.19+R()*1.45,-R()*2.27,1.08,.24)
    if([3,5,8,9,10,11,15].includes(i)){
     const x=X-1.973,z=Z+D*.45
     let support=buttress(x,z,H*(.59+R()*.27),W*.55,D*.54,U*1.17,V*.65,b===0?1:0,shade[(i+4)%6],1,-.31)
     if(i%2===1)perched(...support,2.16+R()*.71,1.41,1.36,.26)
     else brush(...support,1.56,5)
    }
   })
   for(let i=0;i<15;i++){
    let x=-46+i*6.78,z=R()*9.21+5.71
    let q=buttress(x,z,7.71+R()*10.45,7.92+R()*4,9,1.43*R(),-.44,i%4,shade[(i+2)%6],0,R()-.35)
    if(i%3===2)perched(...q,3.04+R()*1.13,i*.34,1.27,-.04)
   }
   // Joined spalls change the silhouette; irregular densities leave light
   // channels and forested ledges rather than one tree centred on every tip.
   for(let i of [1,3,5,6,8,9,10,11,14,15,16]){
     let [x,z,h,w,d,u,v,b]=ribs[i]
     for(let j=0;j<3;j++){
       let s=i%3===0?-1:1,z1=z+d*(j==0?.43:j===1?.17:.21),x1=x+w*(j===2?.41:j===1?-.37:.19)*s
       let H=h*(.46+.36*R())
       let q=buttress(x1,z1,H,w*(.28+.17*R()),d*(.19+.21*R()),u*.63-.81*R(),.31,j==0?1:0,shade[(i+j)%6],0,-.04)
       if((i+j)%3===0)brush(...q,1.43+R()*.91,5)
     }
   }
   // Relief low against the near rim, leaving the actual junction unobstructed.
   mount(...f['石笋平台'].xy)
   let thorns=[[5.4,-14,9.35,3.8,5.1,1.2,0],[9.5,-15,12.7,5.7,6.2,.57,1],
    [13,-17,8.65,4.9,6.6,.71,0],[19.7,-18,13.4,6.27,7.9,1.06,1],
    [20.7,-13,8.3,5.07,5.35,1.31,3],[-12.6,-8,3.96,7.3,4.84,-.91,3]]
   thorns.forEach(([X,Z,H,W,D,U,i],j)=>{
    let q=buttress(X,Z,H,W,D,U,-.24,i,shade[(j+2)%6],1,.046*j)
    if([0,2,4,5].includes(j))perched(...q,2.8+R(),-1.08,1.17,.4)
   })
   pine(8.41,localHeight(8.41,-4.37),-4.37,6.43,.16,1.04,.47)
   cove(4.61,-3.47,2.64,1.28,8)
   cove(-6.47,-3.11,1.68,1.21,7)
   rim(0,0,-.79,3.19,1.91,6)
 }
 finishSite(2850,1090,1090)
 // 丹霞峰. Low, broad exposed slabs and two bent trees; keep the southeast
 // sector open for the winter outlook. No invented sunrise path or platform.
 begin('丹霞峰',7139)
 {
   slab(-.48,0,-.52,[[-4.49,6.8,5.22],[.116,6.07,4.99,.21,.23,.161,-.003],[.534,5.59,4.51,-.1,.08,.153,.03],[.71,3.78,3.25,-.48,-.14,.113,-.01]],{power:.728,shade:0xa39d93,rough:.044,ring:32,steps:3,fracture:.093})
   slab(2.77,0,-3.82,[[-2.73,4.6,4.8],[.84,3.86,3.21,.18,-.09,.129,.08],[1.08,3.22,2.77,.43,-.27,.131,.19],[1.19,2.49,1.95,.77,-.09,.067,.22]],{power:.62,shade:0x938d80,rough:.056,ring:21,steps:3,fracture:.07})
   slab(-3.81,0,-4.51,[[-3.71,3.68,3.27],[-.371,3.42,3.28,.17,.39,.103],[.58,2.39,2.97,.68,.37,.016,.05],[.71,2.11,2.38,.75,.27,.02,.08]],{shade:0x898074,ring:23,steps:3})
   for(let i=0;i<8;i++){
    let x=-4.7+i*1.27,z=-6.67-R()*1.48,y=localHeight(x,z)
    lump(x,y-.22,z,2.2+R()*1.47,2.16+1.6*R(),2.14+1.24*R(),shade[i%6],.32,.14)
    brush(x-.17,y-.12,z,1.33,6)
   }
   cove(5.63,-3.42,2.37,.91,12)
   cove(-6.39,1.64,2.93,1.22,12)
   cove(4.67,5.26,1.17,.28,7)
   patch(6.42,-2.67,1.69,12,.53);patch(-4.24,3.62,1.41,9,.76)
   // Windward pine with a low, horizontal trunk and a thin counter-branch.
   const baseY=localHeight(6.78,-6.44)+.16
   limb([[6.81,baseY-.38,-6.44,.26],[6.79,baseY+.61,-6.44,.184],[6.44,baseY+1.11,-6.54,.151],[5.29,baseY+1.63,-6.71,.122],[4.12,baseY+2.21,-6.65,.101],[3.42,baseY+2.65,-6.51,.052],[3.12,baseY+2.73,-6.42,.024]],bark,9,3)
   for(let [x,y,z,u,v,spread]of [[6.41,1.03,-6.43,2.2,-.26,1.2],[5.39,1.67,-6.73,.46,-2.21,1.12],[5.29,1.63,-6.71,-3.47,.7,1.5],[4.33,2.06,-6.57,-.57,-1.32,1.23],[4.12,2.21,-6.65,-.51,1.24,1.01],[3.42,2.65,-6.51,-.57,.05,1.48]]){
    tufted([[x,y+baseY,z,.095],[x+u*.71,y+baseY+.35,z+v*.72,.047],[x+u,y+baseY+.32,z+v,.012]],1,spread,.27,5)
   }
   pine(1.84,localHeight(1.84,5.33),5.33,3.08,-.35,1.24,.08)
   pine(-9.71,localHeight(-9.71,-3.09),-3.09,3.69,-2.17,1.15,.24)
   for(let i=0;i<5;i++){
    let x=-12.44+i*4.12,z=-12.34-.79*sin(i)
    let q=buttress(x,z,1.44+R()*2.27,5.11,6.47,-.48,-.44,3,shade[(i+2)%6],0,.17)
    if(i%2===0)perched(...q,2.46,.51,1.08,-.24)
   }
   // A windswept foreground at the existing 丹霞峰 point. +x follows ~120°;
   // z is cross-frame. Keep the solar sightline to the southeast unobstructed.
   setup(cx,cy,cz,.525)
   limb([[9.31,1.15,-4.74,.316],[9.16,1.88,-4.42,.287],[8.8,2.22,-4.27,.241],[8.42,2.86,-4.23,.203],[8.71,3.58,-4.01,.168],[8.47,4.18,-3.68,.159],[8.21,4.88,-3.39,.11],[7.96,5.23,-3.13,.07],[8.13,5.54,-2.81,.03]],0x55402e,10,3)
   for(let [x,y,z,u,v,w,s] of [[8.79,2.21,-4.28,-.32,.86,1.61,.68],[8.53,2.85,-4.16,.37,.63,.83,.73],[8.75,3.66,-3.99,-1.06,.83,.78,1.01],[8.55,4.18,-3.77,-.23,.84,1.81,.63],[8.22,4.89,-3.39,.35,.78,1.78,.88],[8.26,4.86,-3.46,1.31,.71,-.26,1.04],[7.96,5.23,-3.13,1.33,.55,1.07,.84]]){
     limb([[x,y,z,.103],[x+u*.32,y+v*.19,z+w*.37,.082],[x+u*.91,y+v*.43,z+w*.88,.043],[x+u,y+v,z+w,.023]],bark,7,2)
     for(let j=0;j<3;j++){
       const f=.48+.26*j,X=x+u*f,Y=y+v*f,Z=z+w*f
       pad(X,Y,Z,s*(.91+.26*R()),.48+j*1.84,.64+f*.41,7)
     }
   }
   // Small weathered plates and ground cover at the outer edge, rather than a
   // perpendicular wall on the DEM. The survey coordinate remains untouched.
   for(let [x,z,u,v,h]of [[5.82,-1.94,2.38,.9,.45],[6.32,.08,1.38,1.77,.37],[6.91,1.57,1.71,1.19,.21],[8.65,2.51,1.79,1.35,.28],[9.21,-3.44,2.15,1.84,.24],[9.44,2.31,1.01,1.14,.21]]){
     let a=localHeight(x,z)
     slab(x,a,z,[[-1,u*1.16,v*1.3],[.16*h,u*1.03,v,.02,.1,.116,-.12],[h,u*.88,v*.89,.04,-.04,.14,-.058],[h+.037,u*.45,v*.33,-.13,.021,.119,-.042]],{ring:17,steps:2,shade:shade[~~(R()*6)],power:.69,rough:.137,fracture:.12,bury:true})
   }
   patch(6.96,-2.36,1.51,17,.38);patch(8.34,2.68,1.12,14,.49)
   patch(7.24,1.26,.87,14,.194)
   patch(6.11,-.34,.86,9,.26)
   patch(6.76,-1.54,.84,12,.361);patch(5.43,1.7,.87,8,.31)
   patch(7.14,-1.81,.58,8,.43);patch(8.4,2.21,.49,9,.45)
   for(let i=0;i<6;i++){
     let z=3.13-.161*i,x=9.15+.71*i
     let y=localHeight(x,z)
     const u=.43*sin(i*2.04),h=1.15+.37*R()
     limb([[x,y-.116,z,.078],[x+u*.51,y+h*.56,z-.13,.056],[x+u,y+h,z-.36,.025]],0x574638,5,2)
     pad(x+u,y+h,z-.28,.61,i*.319,.86,5)
     pad(x+u*.26,y+h*.54,z-.37,.76,i*.673,.84,6)
   }
 }
 finishSite(1690,780)
 // 始信峰: split grain and a succession of shoulders on the drop, preserving
 // the real switchback at the summit on its south and west sides.
 begin('始信峰',1822)
 {
   let main=[
    [-14.6,-6.12,10.91,8.39,8.31,-.9,-.91,2,1],[-11.77,-11.3,15.8,7.1,6.7,-1.62,.56,1,2],
    [-17.14,-12.22,13.1,7.1,5.74,1.85,-1.65,0,1],[-9.51,-5.74,8.86,5.11,3.74,-1.23,-.61,3,1],
    [-4.2,-6.93,5.8,6.45,4.66,-.75,-.89,3,1],[-5.57,-11.5,10.47,5.13,5.86,-.36,-.98,3,1],
    [2.83,-8.22,4.55,6.72,6.37,1.42,-.81,3,1],[9.77,-2.37,11.42,7.96,9.01,.33,.41,1,2],
    [15.59,-4.18,6.99,9.46,7.41,-.22,1.13,1,1],[10.55,-9.51,8.92,5.65,8.54,.08,.57,1,1],
    [8.77,3.76,7.23,7.8,6.16,.02,-.54,2,1],[16,1.6,7.41,8.41,8.23,-.61,.33,0,1]]
   main.forEach(([x,z,h,w,d,a,b,k,q],i)=>{
    let top=buttress(x,z,h,w,d,a,b,k,shade[(i+3)%6],q,i*.19-.47)
    if([0,1,3,4,7,10,11].includes(i))perched(...top,2.37+R()*1.25,i*.673,1+R()*.11,.21)
    if([0,3,4,8,9,10].includes(i))brush(top[0],top[1]+.091,top[2],1.64,4)
   })
   rim(0,0,-1.12,2.95,2.103,5)
   cove(3.31,1.97,1.19,.767,7)
   cove(-8.11,-7.29,1.58,.969,7)
   const [x,z]=f['童子拜观音'].xy;mount(x,z,.67)
   const v=buttress(0,0,7.23,3.54,3.61,-.32,-.44,1,0x997f67,1)
   lump(v[0],v[1]+.22,v[2],1.82,1.94,1.77,0x9d8c75,.13,-.16,1)
   buttress(2.27,-3.33,10.61,4.02,5.63,.91,.91,0,0x9a907e,1)
 }
 finishSite(2010,760)
 // 狮子峰: long, lower ridge. Look along it towards the independent stone
 // in the east. Do not draw a second monkey, or a path across the gully.
 begin('狮子峰',883)
 {
   rim(0,0,-.93,3.02,2.77,6)
   for(let [x,z,h,w,d,u,v,k,p]of [[-8.1,-6.4,3.03,6.43,6.61,-.3,.6,2,1],[-5.3,-10.3,5.61,7.33,7.26,1.42,-.81,2,1],[2.91,-9.05,4.18,8.54,8.53,-1.43,-.71,3,1],[8.51,-6.97,5.84,7.81,8.61,-1.72,.42,1,2],[6.53,-1.13,2.79,5.32,6.25,.51,-.73,2,1],[9.71,3.67,1.68,6.37,7.54,-.98,.44,2,1]]){
    const q=buttress(x,z,h,w,d,u,v,k,shade[(k+p)%6],p)
    if(x<0||z< -6.98)perched(...q,2.47+1.84*R(),1.11,1.36,-.12)
   }
   cove(4.61,3.23,1.52,.97,7)
   pine(-6.2,localHeight(-6.2,-1.72),-1.72,6.26,1.23,1.15,-.81)
   patch(-6.2,-1.72,1.57,9,1.18)
 }
 finishSite(1760,720)

 // Derived *only* from the supplied graph. Positive offsets mark a rock face
 // beside the path. Width, height and colour never feed back into routing.
 function line(way,from,to){
   const e=edges.find(e=>e.way===way&&((e.a===from&&e.b===to)||(e.b===from&&e.a===to)))
   return (e?(e.a===from?e.points:[...e.points].reverse()):[]).map(([a,b])=>{
     let {x,z}=geo(a,b)
     return [x-cx,z-cz]
   })
 }
 function densify(pts,step=1.17){
   let S=[],length=0
   for(let k=1;k<pts.length;k++){
    let [x,z]=pts[k-1],[X,Z]=pts[k]
    const d=hypot(X-x,Z-z)
    if(d<.001)continue
    const n=Math.ceil(d/step)
    for(let i=k===1?0:1;i<=n;i++){
     let u=lerp(x,X,i/n),v=lerp(z,Z,i/n)
     S.push({x:u,z:v,y:localHeight(u,v),d:length+d*i/n})
    }
    length+=d
   }
   for(let [i,p]of S.entries()){
    let a=S[max(0,i-1)],b=S[min(S.length-1,i+1)]
    const d=hypot(b.x-a.x,b.z-a.z)||1
    p.nx=(b.z-a.z)/d;p.nz=(a.x-b.x)/d;p.t=p.d/length
   }
   return S
 }
 function flank(pts,sign,{margin=1.77,thick=6,H=11,bias=2.1,colour=0x938779,high=.72,cut=.19,notches=false,carved=false}={}){
   const rows=[],samples=densify(pts,carved?.67:1.01)
   const length=samples.at(-1)?.d||0
   for(let {x,y,z,nx,nz,d,t}of samples){
    let q=sin(d*.84+bias)*.27+sin(d*.27+bias*.56)*.38+.21*cos(d*2.13)+.14*R()
    let slot=(.5+.5*cos(1.77*d+.21*bias))**8
    const fall=notches?min(1,t*11.3,(1-t)*8.31):1
    const tongue=.5+.5*cos(.375*d+bias+.46*sin(.67*d))
    const cleft=notches?.11+.89*fall**.62:1
    const ribs=notches?.574+.31*tongue+.119*cos(.133*d+bias*.7):1
    const height=H*(.81+.34*sin(t*PI)+.23*q-.09*slot)*(.73+.27*Math.min(1,t*4,(1-t)*3.2))*cleft*ribs
    const r=margin+abs(q)*cut+slot*.35,wa=thick*(.79+.22*abs(q)+.23*R())
    // Closed polygon end caps at either end of the measured path read as
    // two sawn-off piers. Roll the rock back into the existing slope within
    // the surveyed length; taper nowhere near the trail centreline.
    const back=length-d,tip=min(d/(2.83+.23*sign),back/(4.26+.38*sign))
    const hood=carved?min(1,tip):1,curve=(1-(1-hood)**2)**.48
    const band=carved?.086*sin(.77*d+bias)+.069*sin(.326*d+2.411*sign):0
    const P=(v,a,k=1,twist=0)=>{
      let notch=notches?.53*tongue+.23*sin(.61*d)+.14*slot+(.47+.84*tongue)*(1-fall):0
      if(carved){
        let pivot=wa*(.55+.063*cos(3.68*bias+v*.26)),V=lerp(pivot,v,.086+.914*curve)
        const split=max(0,1-abs(v*.216-.26)),vein=sin(1.84*d-bias*.46+.23*a)**4
        const side=max(.064,r+V+notch+.194*vein*split+band*(1.05+.19*a))
        let u=sign*side+twist*q
        // Break up the top ridge. A dark return near the foot of the cliff
        // settles the lower course onto the DEM instead of a vertical cut.
        const X=x+nx*u,Z=z+nz*u,bed=localHeight(X,Z),base=min(y-1.13,bed-.64)
        const seam=.054*sin(.872*a+.34*d-.81*bias)*cos(.21*d+.18*v)
        const peak=sin(.82*d+v*.67+sign)+.14*sin(1.4*d+v*.22)
        let relief=min(1,max(0,(a-.48)/6))*(.51*peak+.87*seam-.42*slot)
        let up=y+a+relief
        if(a<-3)up=min(up,base-.73)
        let end=curve*(.82+.18*hood)
        up=lerp(min(bed-.34,y-1.03),up,end)
        return [X,up,Z,k*(.72+.28*curve)*(1+.087*peak-.154*vein+.116*seam)]
      }
      let u=(r+v+notch)*sign+twist*q
      return [x+nx*u,y+a,z+nz*u,k]
    }
    rows.push([
     P(.23,-6,.47),P(.117,-.84,.65),P(.068,.21,.56),P(.124*R(),1.07,.79),
     P(.031+q*.16,height*.29,.87-slot*.31),P(.067+q*.18,height*.43,.81-slot*.41),
     P(.183+q*.29,height*.494,.65-slot*.26),P(.099+q*.28,height*.54,.97-slot*.41),
     P(.64*high+q*.34,height*.81,1-slot*.38),P(wa*.23+.11,height*.95,.98-slot*.18,.21),
     P(wa*.43,height,.92),P(wa*.68,height*(.94+.058*q),.91),P(wa*.88,height*.88,.84),
     P(wa,height*.57,.83),P(wa+.44,-1.65,.63),P(wa+.72,-thick*1.64,.51)
    ])
   }
   N.gridRock(rows,colour,{reverse:sign<0})
 }
 // String of flaking granite below the outer staircase. Partly buried,
 // the shelf falls away instead of producing a second walking surface.
 // A narrow, scalloped lip where the rock meets the grassy or blue-grey
 // 30m raster. This is not a man-made border and never covers the tread.
 // Keep the inner course apart from the rail, including the two sharp turns.
 function graniteToe(pts,sign,uphill,tint){
   let samples=densify(pts,.347),rows=[],length=samples.at(-1).d
   for(let {x,z,nx,nz,t,d}of samples){
     const valley=(.5+.5*cos(d*1.138+.61*sin(d*.48)+sign))**2
     const bed=min(1,d*.92,(length-d)*.74)
     const seam=(.5+.5*cos(3.233*d-.36*sin(.9*d)))**5
     const wave=sin(.631*d-.46*sign)+.51*cos(1.89*d)
     const offset=1.067+.08*seam+.067*valley+.03*cos(.751*d)
     const spread=1.56+.234*wave+.428*valley
     const ledge=(fraction,rise,shade)=>{
       const r=sign*(offset+spread*fraction),X=x+nx*r,Z=z+nz*r,b=localHeight(X,Z)
       const tilt=(uphill?.125:.02)*fraction-.009
       const crack=.094*seam*min(1,.21+3.37*fraction)
       const chip=.108*wave-.059*cos(1.222*d+fraction)+.355*valley
       const u=rise<-.7?b-.735:b+tilt+lerp(-.33,rise+chip*(.43+fraction)-crack,bed)
       return [X,u,Z,shade*(1-.32*seam+.079*wave+.118*cos(2.41*d+fraction))]
     }
     rows.push([ledge(.021,-1,.32),ledge(0,.081,.505),ledge(.063,.146,.66),
       ledge(.106,.13,.55),ledge(.123,.22,.68),ledge(.21,.319,.92),
       ledge(.299,.114,.61),ledge(.386,.204,.69),ledge(.541,.414,.87),
       ledge(.709,.444,.866),ledge(.901,.266,.71),ledge(1,-1,.54)])
   }
   N.gridRock(rows,tint,{reverse:sign<0})
 }
 function weatherFoot(pts,sign,margin){
   const cloud=densify(pts,.58),ridge=[]
   for(let p of cloud){
     const {x,y,z,d,nx,nz,t}=p
     const run=min(1,9*t,10*(1-t)),j=cos(d*.527+.36*sin(.838*d))
     const reach=3.67+1.18*j+.37*cos(1.89*d),yaw=.28*cos(1.148*d)
     const layer=(off,drop,g,band=0)=>{
       const u=(margin+.18*sin(1.52*d)+.31*j*j+off*reach)*sign
       const X=x+nx*u,Z=z+nz*u,b=localHeight(X,Z)
       const steep=min(-.108,-.13-abs(.206*yaw)+band+min(0,.18*j))
       const top=min(y+steep-drop,b+1.02+.43*j+band)
       const h=drop<8?lerp(b-.31,top,run):min(b,y)-.79
       return [X,h,Z,g*(.96+.074*cos(.531*d+5.14*off)+.096*yaw)]
     }
     ridge.push([
       layer(.012,16,.42),layer(0,.23,.88),layer(.094,.03,.93,.06),
       layer(.232,.08,.82),layer(.261,.196,.57),layer(.313,.228,.73),
       layer(.501,.32,.87),layer(.78,.91,.78),layer(1,.997,.65),layer(1.04,12,.51)
     ])
   }
   N.gridRock(ridge,0x827b70,{reverse:sign<0})
 }
 // A line of sky through naturally jointed granite. Direction/closure flags
 // stay under routing control, including the segment not offered for this trip.
 begin('一线天',759)
 {
   let upper=line(712507348,name,'路口076').slice(0,6)
   if(upper.length>1){
    graniteToe(upper,1,false,0x827968);graniteToe(upper,-1,true,0x8c8274)
    flank(upper,1,{margin:1.64,H:12.94,thick:5.47,colour:0x887e74,cut:.21,carved:true})
    flank(upper,-1,{margin:1.68,H:15.25,thick:6.17,colour:0x998c80,high:.45,bias:4.3,carved:true})
   }
   const A=buttress(-14.71,-8.49,14.72,4.9,4.01,.73,-.41,1,0x918374,1)
   perched(...A,3.77,.57,1.36,.39)
   buttress(-10.8,-5.4,11.75,4.17,5.07,-.65,-.81,3,0x8b7f70,1,.41)
   let b=buttress(-3.16,-1.273,9.02,4.56,5.15,.64,.77,1,0x8d8175,1)
   perched(...b,2.96,-.31,.95,.04)
   patch(4.6,-10.1,1.68,4,1.56)
 }
 finishSite(1750,670)
 begin('百步云梯',164)
 {
   let face=line(64621366,name,'莲花亭').slice(0,10)
   if(face.length>1)flank(face,1,{margin:1.974,thick:6.7,H:12.7,bias:.7,high:1.4,cut:.57,colour:0xa4978a,carved:true})
   if(face.length>1){weatherFoot(face,-1,1.812);graniteToe(face,1,true,0x8a8176)}
   // Massive shoulder above a narrow staircase. No stand-in staircase is drawn.
   for(let [x,z,h,w,d,k] of [[4.4,-4.29,12.23,5.9,7.19,2],[11,-3.43,14.63,9.91,9.36,1],[17.33,-.71,13.22,8.04,9.36,2],[23.38,3.36,9.87,7.77,10.12,3],[29.39,5.58,7.61,8.82,10.35,1]]){
    let top=buttress(x,z,h,w,d,.83,.42,k,shade[(k+1)%6],1,.44)
    if(k===1)perched(...top,2.93,1.13,1.27,.3)
   }
   for(let i=0;i<6;i++){
    let x=1.81+i*4.68,z=8.17+i*3.02
    let v=buttress(x,z,3.17+(i%2)*1.64,4.81,4.89,-.15,.61,i%4,shade[i],0,.52)
    if(i%3===2)perched(...v,3.33,1.48,1.18,.06)
   }
   for(let i=0;i<9;i++){
    let X=2.67+i*3.43,Z=7.24+i*2.49
    cove(X,Z,1.62,1.28,6,.14)
   }
   pine(-2.83,localHeight(-2.83,5.46),5.46,5.53,.71,1.27,.34)
   patch(1.77,6.24,1.37,7,.93)
 }
 finishSite(1730,715)
 // 鳌鱼洞 OSM 64621345 is explicitly tunnel=yes. The opening covers that
 // existing alignment. The illustrated triangular roof is not a new entrance.
 begin('鳌鱼洞',64645)
 {
   let p1=line(64621345,'路口112',name),p2=line(64621345,name,'路口106')
   let path=p1.length&&p2.length?[...p1,...p2.slice(1)]:[]
   const eye=densify(path,.43).filter(n=>n.t>=.055&&n.t<=.69)
   if(eye.length){
    let ll=[],rr=[]
    for(let {x,y,z,nx,nz,d,t}of eye){
      // Section axes follow the line's overall fall, avoiding a pinched
      // corner where the original trail bends under the rock.
      let w=.58*nx-.42*.74,u=.58*nz-.42*.67,r=hypot(w,u)
      nx=w/r;nz=u/r
      const P=(off,up,k=1)=>[x+nx*off,y+up,z+nz*off,k]
      let q=.153*sin(d*2.016)+.034*R(),o=2.026+.109*cos(d*2.3),crown=4.98+q
      for(let side of [-1,1]){
       let P0=(off,up,k)=>P(off*side,up,k)
       let ext=(side===-1?4.39:2.844)+q
       const taper=side===1?1.46:1.56
       // Broken, rounded vault above the existing minimum head clearance:
       // move only the *visible* faces upward/outward, never the route,
       // slab under the walk, status gates or safety envelope.
       let frame=[P0(o+.21,-4.31,.46),P0(o,-.4,.63),P0(o+.07,1.22,.54),
         P0(o-.052,2.54,.73),P0(o-.059,3.226,.61),P0(taper+.09*sin(d*1.37),3.689,.68),
         P0(1.13+.05*cos(d*2.76+side),4.27+q,.51),P0(.63+.08*sin(d*1.27+side),4.74+q,.52),
         P0(.34+.105*cos(d*1.10+side),crown+.05,.46),P0(-.04,crown+.21,.54),
         P0(-.14,6.44+q,.85),P0(2.13,6.32+.68*q,.93),P0(ext,5.07+q,.86),
         P0(ext+q,2.93,.93),P0(ext+.13,1,.81),P0(ext,-3.35,.61)]
       if(side>0)rr.push(frame);else ll.push(frame)
      }
     }
    N.gridRock(ll,0x9f8e7b,{reverse:false})
    N.gridRock(rr,0x8e8274,{reverse:true})
    // Shell reads as part of the ridge, not a regular manmade gateway.
    // The retaining ground is left under the route; additions are off-axis.
    const q1=buttress(-7.14,.51,6.86,6.09,6.42,1.17,1.4,1,0x988b79,1,.466)
    slab(-5.05,0,.76,[[-9,1.22,1.21],[-1.39,1.17,1.45,.2,.38],[-.08,1.57,1.56,.16,.83,.17],[1.44,1.45,1.75,.07,1.16,.24],[3.67,1.39,1.34,-.26,1.23,-.34],[4.21,.71,.77,-.14,.86,.05]],{shade:0xa39080,power:.61,ring:15,steps:2,rough:.071,fracture:.092,bury:true})
    perched(...q1,2.91,1.42,1.15,.17)
    buttress(-10.91,2.21,4.59,4.83,7.3,.84,.21,0,0x8a8075,1,.33)
    buttress(-7.56,4.93,6.44,3.41,5.84,.81,-.94,2,0xb2a18f,1,.52)
    buttress(5.91,3.61,9.85,6.14,5.41,-.47,-1.1,3,0x9d9182,1,.36)
    buttress(9.39,2.21,7.04,4.41,4.69,-1,-.77,1,0x8a8578,1,.34)
    let q2=buttress(3.8,5.05,7.41,4.21,3.51,.31,-1.37,1,0xad9e86,1,.89)
    perched(...q2,3.21,1.163,1.18,-.23)
    patch(2.91,6.21,.82,5,.82)
    cove(-9.21,5.63,2,.92,6)
    let j=eye[Math.min(2,eye.length-1)],x=j.x,z=j.z
    let [A,,B0]=N.world(x,0,z)
    setup(A,cy+j.y+.24,B0,.602)
    slab(0,0,0,[[5.08,2.31,1.45],[5.95,3.33,1.84,.21,.18],[6.81,3.02,1.79,-.2,-.29,.131],[7.44,2.41,1.12,-.28,-.34,.12,.027],[7.87,1.6,.79,-.41,-.6,.11]],{shade:0xa49783,power:.63,ring:21,steps:3,rough:.102,etch:{owner:name,text:'天造',x:.13,y:6.04,w:1.92,h:1.09,bend:.1,ink:'#4d3c30'}})
    pine(-.46,7.44,-.71,2.3,.17,1.27,-.03)
    brush(1.04,7.129,-.76,.97,6)
   }
 }
 finishSite(1020,430)
 begin('鳌鱼峰',1763,.173)
 {
   // The raised, tilted shoulder extends down the slope; the viewpoint stays
   // at the mapped end. A large slab breaks proud at the upper lip.
   slab(-1.54,0,10.14,[[-19,12.86,8.57],[-9.33,13.05,7.67,.11,.57],[-3.09,13.93,7.49,-.55,-.09,.15,-.3],[.08,12.73,6.44,-.86,.09,.17,-.22],[1.71,10.65,5.53,.45,-.17,.114,-.087],[2.48,8.68,4.81,.66,.24,.04,.09],[3.04,4.28,3.71,1.38,.29,.021]],{shade:0x9e9385,steps:4,ring:29,fracture:.17,power:.67,bury:true})
   let v=buttress(12.59,7.14,9.87,9.51,9.58,-.07,-2.15,2,0xb3a48f,2,-.13)
   buttress(13.74,12.7,9.83,7.31,7.42,-.42,-1.21,3,0x93887a,1)
   buttress(-11.88,9.91,7.24,9.38,9.11,1.82,-.65,2,0xa49986,1,.71)
   buttress(-16.42,8.76,5.87,9.31,8.1,-.33,-.83,1,0x9d8e7d,1)
   for(let j=0;j<6;j++){
    let u=-14.33+j*5.47,z=16.41+R()*4.17
    let q=buttress(u,z,5.32+R()*4.13,5.96,7.18,-.26,-1.07,j%4,shade[j],1,.261)
    if(j%2)perched(...q,3.61+R(),1.42,.95,.12)
   }
   pine(-8.11,localHeight(-8.11,-1.69),-1.69,3.86,2.13,1.29,.26)
   cove(-9.62,-1.36,2.17,1.27,6)
   rim(0,0,1.94,2.68,1.714)
 }
 finishSite(2010,780)

 // High peaks. The OSM trail endpoint and the surveyed/viewpoint coordinate do
 // not coincide; they are deliberately left separate. These exposed rock ribs
 // are relief dressing. They must never be used to recompute elevation or access.
 function fluted(x,z,H,w,d,u,v,angle,tint,order=1,quality=1){
   const base=localHeight(x,z)
   const a=.5*H,b=-.16*H,h=.73*H
   let curve=[
    [-max(w,d)*1.21,w*.65,d*.71,u*-.08,v*-.11,.03,.02],
    [b,w*.61,d*.64,u*-.06,v*-.09,.12,.13],
    [H*.06,w*.53,d*.61,0,0,.21,-.12],
    [H*.27,w*.49,d*.57,u*.14,v*.16,.26,-.12],
    [a,w*.424,d*.49,u*.31,v*.27,.22,-.12],
    [h,w*.31,d*.42,u*.62,v*.63,.2,-.094],
    [H*.89,w*.216,d*.33,u*.82,v*.77,.18,-.084],
    [H*.975,w*.11,d*.21,u,v*.92,.11,-.024],
    [H,w*.06,d*.14,u,v,.004,.08]]
   if(order===1)curve.splice(5,0,[H*.55,w*.46,d*.51,u*.34,v*.31,.14,-.078])
   if(order===2){for(let i=1;i<curve.length;i++)curve[i][5]*=-1;curve[7][1]*=1.35}
   slab(x,base,z,curve,{turn:angle,shade:tint,power:.79,fracture:.083,rough:.069,ring:quality===2?29:19,steps:quality===2?3:2,bury:true})
   return [x+u,base+H-.1,z+v]
 }
 begin('天都峰',806,.332)
 {
   // A narrow dorsal ridge parallel to the closed trail, with cleft granite
   // slabs peeling away on the exposed south side. No invented staircase.
   slab(-.67,0,1.24,[
    [-19,26,7.71],[-2.42,24.87,6.54,.47,.34,.17,-.24],[2.91,23.21,6.36,.94,.71,-.03,-.13],
    [5.64,20.38,5.43,.22,.39,-.081,-.12],[8.66,16.44,4.68,-1.54,.42,-.195,-.12],
    [11.02,14.66,3.61,-1.58,.31,-.185,.17],[13.45,9.41,2.83,-1.37,.24,-.077,.2],
    [14.53,7.24,2.24,-1.73,.02,-.062,.13],[15.22,4.31,1.74,-1.72,.12,-.011,.01]
   ],{shade:0xb0a899,ring:43,steps:3,rough:.072,fracture:.113,power:.82,bury:true})
   const folds=[
     [20.17,6.21,12.66,14.6,12.63,-8.95,-4.74,.07,0,2],
     [8.72,11.74,15.92,22.32,12.33,-8.43,-7.88,-.03,1,2],
     [-3.41,13.61,14.41,16.74,15.77,-4.84,-8.66,-.13,2,2],
     [-14.61,8.93,13.91,14.77,13.61,3.68,-5.07,.33,1,2],
     [-21.83,5.32,9.04,10.92,11.07,4.08,-2.13,-.25,0,1],
     [-22.38,15.38,8.46,13.33,12.26,4.46,-6.65,-.27,1,1],
     [-29.64,15.58,6.8,8.71,14.6,4.87,-4.68,-.51,1,1],
     [11.78,22.56,10.25,10.23,15.74,-6.74,-8.41,.42,2,1],
     [21.61,18.1,9.14,14.27,16.48,-9.41,-7.76,.48,0,1],
     [28.97,10.22,8.08,10.13,13.88,-4.91,-4.64,.46,1,1],
     [-4.37,23.73,7.85,18.54,12.88,-.17,-6.09,.11,2,1]]
   folds.forEach(([x,z,h,w,d,u,v,a,k,quality],i)=>{
     const top=fluted(x,z,h,w,d,u,v,a,[0xbab1a4,0xafa799,0xa29f98,0x959389][i%4],k,quality)
     if([4,6,8,9,10].includes(i))perched(...top,3.53,1.11*i,1.31,.21)
     if(i%3===0)brush(top[0]+1.03,top[1]-.23,top[2]+1.06,1.53,7)
   })
   // The stone is attached to the exposed flank; the lettering is our
   // typesetting rather than a reproduction of any calligrapher's facsimile.
   slab(-2.04,15.14,1.16,[[-.67,2.31,.83],[-.049,2.15,.87,.1,.04,.14],[.77,1.79,.84,-.14,.21,-.075],[1.36,1.64,.53,-.22,.17,.11],[1.56,.91,.4,-.25,.07,.07]],{shade:0xaaa190,rough:.048,fracture:.038,ring:22,steps:3,power:.63,etch:{owner:name,text:'登峰造极',x:-2.28,y:15.77,bend:-.13,w:2.37,h:.61,ink:'#683522'}})
   for(let [x,z,h,w,k] of [[-6.1,18.82,5.53,6,1],[18.49,21.73,7.1,7,2],[-21.3,19.66,5.78,5.31,0],[-15.6,18.72,6.31,7.8,3],[24.48,12.54,5.43,8.3,1],[-14.19,25.34,4.86,7.49,0],[24.01,.72,5.22,6.6,3],[-26.3,4.32,6.26,8.3,2]]){
    let t=buttress(x,z,h,w,w*1.04,.16,-1.32,k,shade[k],0,.42)
    if(k===0||k===2)perched(...t,3.08,.66,1.51,-.26)
    cove(x,z,w*.62,1.72,7,.11)
   }
   for(let i=0;i<12;i++){
     const x=-17.18+i*3.43,z=-4.23-.39*sin(i*.75),t=localHeight(x,z),h=1.6+3.1*(1+sin(i*.83))*.5
     slab(x,t,z,[[-3,3,1.4],[.36,2.69,1.26],[h*.62,2.1,1.31,.66,.83,.15],[h,1.33,1.1,.91,1.66,-.073,.12]],{ring:13,steps:2,shade:shade[i%6],fracture:.13,rough:.087,power:.69,bury:true})
     if(i%2===0)brush(x,t-.02,z-1.14,.81,6,.91)
   }
   // Back of the crest, outside the tread. Smaller orange-grey joint plates.
   for(let i=0;i<6;i++){
     let x=-9.27+i*6.13,z=-13.42-1.71*sin(i*.71)
     let t=fluted(x,z,3.61+R()*4.17,8.41,5.04,1.64,1.04,.21,shade[(i+3)%6],i%3,0)
     if(i===0||i===4)perched(...t,3.56,-1.72,1.12,.37)
   }
 }
 finishSite(2330,811)

 // 莲花峰: broad central calyx, slabs separating in the lower flanks, small
 // terminal stone parapet + circular summit relief. Elevations stay on the DEM.
 begin('莲花峰',809,-.168)
 {
   slab(-.19,0,-.24,[[-11.52,15.4,17.5,-2,-1],[-.21,15.92,15.77,-1.81,-1.24,.13,-.11],[2.62,15.24,14.91,-1.24,-1.24,.08,-.24],[7.51,12.19,11.44,-1.16,-.21,.031,-.23],[10.49,9.72,9.24,-.77,-.66,.027,-.19],[13.22,6.21,6.16,-.44,-.33,.063,-.07],[14.03,5.24,4.71,-.44,-.14,-.005,-.011],[14.23,4.04,3.37,-.71,-.12]],{shade:0xb8ac9c,power:.89,ring:41,steps:4,rough:.084,fracture:.124,bury:true})
   let leaves=[
    [-9.13,7.23,12.24,20.63,11.53,6.08,-4.67,-.58,0],
    [5.77,10.51,12.11,7.14,10.07,-3.71,-8.54,-.24,2],
    [-5.81,15.14,12.23,7.61,19.46,3.73,-10.35,.31,1],
    [-16.43,12.29,9.12,9.67,18.21,8.74,-6.33,.84,1],
    [-20.26,2.74,10.11,17.13,14.36,12.73,.16,.08,0],
    [-11.87,-9.33,13.61,17.17,12.49,6.21,4.16,.64,2],
    [9.19,-9.72,11.52,12.36,9.22,-3.44,4.52,-.74,1],
    [14.62,1.47,11.4,9.47,8.93,-8.73,-.32,-.44,2],
    [20.97,-6.41,9.21,10.02,12.92,-7.32,2.41,.73,0],
    [-5.16,-23.02,9.61,13.72,21.12,.73,14.61,-.25,2],
    [-24.85,-13.67,8.51,15.73,13.91,11.81,4.62,1.04,2],
    [-20.32,24.7,6.09,11.13,15.44,7.63,-10.11,.83,1],
    [4.91,-18.61,10.1,12.7,11.62,-3.44,11.27,-.32,1]]
   leaves.forEach(([x,z,h,w,d,lean,back,turn,k],i)=>{
    let t=fluted(x,z,h,w,d,lean,back,turn,[0xa69b8b,0xb8aea1,0xb3a698,0xa8a399,0x988b7a][i%5],k,i<5?2:1)
    if(i===10||i===11||i===8||i===3||i===5)perched(...t,3.86,i*1.29,1.32,-.57)
    if(i%3===1)brush(t[0]-.42,t[1]-.82,t[2]+1.08,1.49,6)
   })
   for(let [x,z,r,h]of [[-17,5,3,1.4],[-24,22,4,2],[-10.1,18.3,4,2.2],[2.51,17.6,2.31,1.42],[7.3,8.7,1.33,1.46],[22.14,-4.11,2.93,1.83]]){
    cove(x,z,r,h,8,.32);patch(x,z,r*.6,6,1.54)
   }
   // Plinth and a few short rails stop at the summit; no visual connection
   // is invented between the two nearby OSM features.
   const c=0xb7b3ab
   let Y=14.33
   B(-.61,14.086,-.48,7.06,.49,5.04,0xbbb6aa,paving)
   B(-.61,13.76,-.48,7.19,.24,5.21,base,ashlar)
   let parapet=[[-4.02,Y,1.96],[-4.02,Y,-2.86],[-.42,Y,-2.86],[2.76,Y,-2.86],[2.76,Y,1.96]]
   rail(parapet,1.04,1.34,c)
   for(let j=0;j<5;j++){
     let x=-3.94+j*1.322
     if(j<=1||j>=4){
       let e=x+1.33
       B(x+.66,Y+.4,1.92,1.29,.74,.17,0xc4bfb3,granite)
       B(x+.66,Y+.85,1.92,1.36,.171,.23,c,granite)
       for(let X of [x,e]){B(X,Y+.54,1.92,.26,1.08,.27,c,granite);B(X,Y+1.05,1.92,.28,.13,.3,marble,granite)}
     }
   }
   const X=-.24,Z=-.68
   B(X,Y+.08,Z,1.74,.16,.79,c,granite)
   B(X,Y+.26,Z,1.53,.25,.6,0xa49883,granite)
   B(X,Y+.79,Z,1.314,1.08,.39,c,granite)
   rod(V(X,Y+1.27,Z-.193),V(X,Y+1.27,Z+.189),.662,.662,c,granite,28,true)
   rod(V(X,Y+1.27,Z+.192),V(X,Y+1.27,Z+.213),.606,.606,0x86857c,granite,28,true)
   rod(V(X,Y+1.27,Z+.214),V(X,Y+1.27,Z+.251),.585,.58,0xbab5aa,granite,28,true)
   for(let i=0;i<26;i++){
    const a=tau*i/26,u=X+.54*cos(a),v=Y+1.27+.54*sin(a)
    rod(V(u,v,Z+.231),V(u,v,Z+.273),.025,.019,0x908a7f,granite,6,true)
   }
   badge(name,X,Y+1.282,Z+.254,.79,.263,'stone',0x4d463d)
 }
 finishSite(2360,831,702)

 // Lookout scenes along the real east-west traverse. No unseen connector
 // is inferred between viewpoints, or between the lookout and a rock it faces.
 begin('北海',12751)
 {
   // The north-side view looks over the boughs towards 梦笔生花. This is a
   // landscape cue, not another model of 北海宾馆 (handled in the hotel layer).
   slab(2.16,0,1.74,[[-6.25,5.42,4.73],[-2.13,5.24,4.64,.28,.38,-.28,-.04],[-.23,4.88,4.14,.17,.26,-.21,-.03],[.05,4.81,3.62,-.17,.23,-.21,-.02],[.26,3.22,2.72,-.23,.27,-.18,-.027]],{shade:0x8e897a,ring:29,steps:2,rough:.057,power:.65,fracture:.095,bury:true})
   pine(-1.61,localHeight(-1.61,6.62),6.62,6.91,1.07,1.31,.17)
   pine(7.69,localHeight(7.69,-3.39),-3.39,6.84,-.281,1.22,.53)
   cove(-1.63,5.29,1.97,1.36,10)
   cove(6.41,-1.86,2.26,1.67,9)
   let ledge=[]
   for(let [x,z]of [[1.37,4.31],[3.77,3.64],[5.29,1.77],[5.52,-.91]])ledge.push([x,localHeight(x,z)+.39,z])
   rail(ledge,1.023,1.41,0x827663)
   for(let i=0;i<7;i++){
    const a=i*.37-.65,x=7.74*cos(a)+2.01,z=7.04*sin(a)+1.32
    let t=buttress(x,z,1.53+R()*2.12,4.12,4.1,.29,-.13,i%4,shade[i%6],0,.43*i)
    if(i>4||i<2)perched(...t,2.59,1.16,1.23,.39)
    brush(t[0],t[1]-.36,t[2],1.317,7)
   }
   patch(-1.26,-3.16,2.29,12,1.07)
   cove(-2.43,2.79,1.21,.61,8)
   patch(.76,3.86,1.37,9,.71)
   patch(5.26,-3.71,1.64,8,.66)
 }
 finishSite(1120,545,440)
 begin('白鹅岭',547)
 {
   // Low trees between the two watersheds; the location marked 飞来鼓 is a
   // VIEWPOINT in OSM, not necessarily the object. Use it as a sight line only.
   let top=buttress(4.13,-1.38,3.21,7.31,5.97,-.63,-.42,3,0x9b9186,1,.38)
   perched(...top,5.27,.66,1.36,.12)
   buttress(1.91,2.38,2.16,5.91,5.87,-.13,-1.01,1,0x9d9587,1,.58)
   cove(.17,-2.91,1.91,.92,11)
   patch(2.74,3.63,1.74,12,1.26)
   for(let [x,z,h,d,a] of [[11,1.44,4.12,4.9,.44],[14.1,2.83,5.56,5.54,.19],[18.91,4.1,6.11,5.18,2.18],[17.79,1.56,4.43,3.91,-.9],[10.9,7,5.36,6.12,-.76],[7.6,10.59,3.42,5.06,-.31],[18.24,-1.42,4.07,4.89,.33],[9.89,2.63,5.71,4.63,-.68]]){
    let t=buttress(x,z,h,d,d*1.14,.72,.46,1,shade[floorIndex(x)],1,a)
    if(x>14||x<10)perched(...t,2.9+R()*1.57,a,1.23,.57)
   }
   cove(6.54,2.91,2.23,.86,12)
   cove(.64,5.89,1.46,.68,7)
   patch(3.67,5.23,1.64,8,.67)
   const [x,z]=f['飞来鼓'].xy;mount(x,z,-.16)
   let t=buttress(-1.49,1.36,2.16,4.23,5.87,.22,.47,3,0x958b77,1,.18)
   perched(...t,5.19,3.18,1.26,.44)
   cove(-2.74,-1.76,1.81,1.52,8)
   patch(-2.28,-2.34,1.3,7,.99)
   // Round, detached cap close to (not at) the viewpoint. No claim about
   // its exact orientation relative to the mountain or the marked trail.
   let q=buttress(-2.17,8.91,5.22,6.51,5.98,.27,.12,2,0xa79b89,1,.34)
   slab(q[0],q[1],q[2],[[-.83,1.14,1.09],[.15,1.09,1.17,.18,.05,-.12],[.42,1.55,1.34,.26,.12,.11],[2.13,1.48,1.34,.18,-.04,.14,-.041],[2.48,1.18,.97,.09,-.03,.13],[2.61,.85,.77,0,-.04,.063]],{ring:21,steps:3,shade:0xa4998a,rough:.084,fracture:.053,power:.89})
 }
 finishSite(1290,654)
 function floorIndex(x){return Math.floor(abs(x)*7)%shade.length}
 // Additional pine silhouettes use *viewpoints* as anchors, not surveyed
 // living trunks. The local botanical studies are separate replaceable batches.
 function named(node,seed,angle){
   name=node;R=rng(seed);N.seed(911+seed);mount(...f[node].xy,angle)
 }
 function spray(path,r,turn=0,n=5){
   limb(path,0x624536,path[0][3]>.084?7:5,2)
   for(let j=1;j<path.length;j++){
     const [x,y,z]=path[j]
     const w=r*(.63+.4*j/path.length)
     pad(x,y,z,w,turn+.67*j,.81+.29*j/path.length,n)
     if(j===path.length-1)pad(x+.34*w,y+.27*w,z-.24*w,.73*w,.83+turn,1,n)
   }
 }
 function boughs(x,y,z,ang,len,r,du=.31,n=5){
   let u=len*cos(ang),v=len*sin(ang)
   spray([[x,y,z,r*.093],[x+u*.36,y+du*.42,z+v*.28,r*.057],[x+u*.84,y+du*.67,z+v*.92,r*.039],[x+u,y+du,z+v,r*.018]],r,ang,n)
 }
 // Damp bedding at a root collar. A sparse shadow mesh conforms to the
 // existing surface; root buttresses and spills are real branch geometry.
 function rootShade(r=1.42,tilt=0){
    contactField(r*4.8,r*4.6,(x,z)=>{
     x/=r;z/=r
     let q=(x+.14)**2+(z-.11)**2, t=(x+.47+tilt*.19)**2+(z-.09)**2
     const a=atan2(z,x),ripple=.86+.12*cos(9*a+q*.81)+.17*sin(14*a+q*.77)
     return (.68/(1+q*4.91)+.267/(1+q*.65))*ripple+.13/(1+2.7*t)
    },146,15,16)
 }
 function acornBed(x,z,r,n=17){
   // Shallow chips subdued enough not to suggest a connecting footpath.
   for(let j=0;j<n;j++){
      const a=j*2.4,t=r*(.33+.66*R()),X=x+t*cos(a),Z=z+t*sin(a),u=.088+.212*R()
      const y=localHeight(X,Z)
      if(j%5===0)brush(X,y-.044,Z,u*(1.11+1.31*R()),4,.76)
      else lump(X,y-u*.07,Z,u*1.12,u*.41,u*.873,shade[j%6],a,.029)
   }
 }
 // Individual lateral sprays for asymmetric trees. The main branch goes
 // through its support; one drooping tip survives under its outer third.
 function finger(a,b,c,w=.98,n=4){
   let [x,h,z]=a,[x2,h2,z2]=b,[x3,h3,z3]=c
   const d=atan2(z3-z2,x3-x2)
   limb([[x,h,z,.073*w],[x2,h2,z2,.041*w],[x3,h3,z3,.017*w]],bark,6,2)
   for(let i=0;i<3;i++){
     const t=.2+.4*i,side=i===1?1:-1
     let X=lerp(x2,x3,t),Z=lerp(z2,z3,t),H=lerp(h2,h3,t)
     const ang=d+(.92+.18*R())*side
     const u=.41*w*cos(ang),v=.41*w*sin(ang),q=w*(.26+.22*R())
     limb([[X,H,Z,.026*w],[X+u*.67,H+q*.32,Z+v*.67,.018*w],[X+u,H+q,Z+v,.008*w]],0x62442e,4,1)
     pad(X+u,H+q,Z+v,(.68+.23*R())*w,ang,.9+.12*R(),n)
   }
   pad(x3,h3+.12*w,z3,.72*w,d,.87,n)
 }
 named('探海松',5035,-.157)
 {
   // The extending bough curls down at the shoulder and drops below the
   // crown, rather than growing upward like a young forest tree.
   slab(.06,0,-.32,[[-3.16,1.88,2.53],[.31,1.64,2.21,.31,-.16,.14,.06],[1.77,1.49,1.91,.15,-.36,-.2,.08],[3.62,1.27,1.65,-.16,-.21,.19,-.13],[4.25,1.34,1.42,-.17,-.15,-.24,-.05],[4.47,.83,1.04,-.35,-.17,-.19,.13]],{shade:0x978c7a,ring:18,steps:2,fracture:.088,power:.61,bury:true})
   buttress(.31,-2.16,4.72,2.78,2.97,-.16,.42,1,0x908579,1,-.23)
   buttress(.77,1.29,2.42,2.93,1.76,-.18,.34,2,0x8d8072,1,.28)
   limb([[.34,2.24,.26,.27],[1.02,2.9,.32,.28],[1.31,4,.28,.24],[1.81,4.97,.21,.206],[2.44,5.38,.03,.163],[3.26,5.31,-.22,.128],[4.16,4.53,-.19,.102],[4.68,4.01,-.03,.081],[5.51,3.67,.09,.062],[6.68,3.54,.21,.023]],0x483927,10,3)
   limb([[1.28,3.73,.26,.17],[1.29,4.42,.25,.131],[1.13,5.17,.15,.108],[1.49,5.8,.3,.083],[2.02,6.27,.56,.037]],bark,7,3)
   limb([[3.28,5.36,-.22,.067],[4.31,5,.31,.054],[5.17,4.49,.78,.042],[6.64,3.77,.27,.018]],bark,6,2)
   for(let [a,b,c,r] of [
     [[1.25,4.59,.24],[.86,4.74,1.03],[.24,4.39,1.91],.8],
     [[1.51,5.75,.29],[.76,6.08,.22],[.12,5.92,.09],.76],
     [[1.51,5.79,.26],[1.78,6.22,-.38],[2.39,6.43,-.61],.74],
     [[2.03,6.28,.56],[1.8,6.44,.93],[1.91,6.42,1.12],.68],
     [[2.39,5.36,.01],[3.24,5.79,.46],[4.18,5.29,.84],.94],
     [[2.61,5.42,.03],[3.27,5.63,-.86],[3.96,5.14,-1.54],.92],
     [[3.82,4.87,-.25],[4.58,5.05,-.77],[4.86,4.67,-.99],.69],
     [[4.7,4.07,-.02],[5.19,4.37,.15],[5.67,4.04,.41],.73],
     [[5.43,3.7,.07],[5.49,3.68,-.51],[6.38,3.43,-.56],.77],
     [[5.46,3.75,.09],[6.34,3.69,.59],[6.79,3.44,.8],.78],
     [[6.58,3.6,.19],[6.82,3.66,.46],[7.43,3.6,.13],.66],
     [[1.06,2.96,.33],[1.67,2.49,1.33],[2.89,2.38,1.83],.89]
   ]){
     finger(a,b,c,1.09*r,5)
     const [u,v,w]=c
     pad(u+.19,v+.21,w-.41,.89*r,.92,1.12,5)
   }
   for(let [x,y,z,l,h] of [[1.33,4.37,.29,2.81,.62],[2.14,5.25,.18,1.87,.26],[3.28,5.33,-.22,1.52,-.27],[4.25,4.53,-.13,1.67,-.52],[5.39,3.71,.07,1.46,-.22],[1.58,2.58,1.04,1.72,.22]]){
     finger([x,y,z],[x+.56*l,y+.13,z+.23],[x+l,y+h,z+.69],.96)
   }
   limb([[1.16,3.23,.21,.13],[1.74,2.35,-.44,.096],[1.68,1.77,-1.03,.05],[1.95,.76,-.53,.013]],bark,6,2)
   cove(1.81,1.73,2.1,1.19,7)
   patch(3.84,-2.95,1.47,6,.86)
   patch(.84,1.47,1.1,7,.81)
   rootShade(2.24)
 }
 finishSite(740,481)
 named('接引松',96,.049)
 {
   // A physically separate miniature, not an extension of any path. The
   // photograph shows denser low growth and broad contorted stems over rock.
   slab(.42,0,1.28,[[-5,2.32,2.81],[.21,2.19,2.54,.16,.13,.25,.25],[1.31,2.16,2.51,-.43,.47,-.09,.16],[2.52,1.86,2.15,-.64,.99,-.13,.11],[3.71,1.28,1.76,-.67,1.04,-.36,.15],[4.22,.63,1.11,-1.1,1.35,-.28,.24]],{shade:0x9c8d76,steps:3,ring:22,power:.59,bury:true})
   buttress(-2.14,1.04,3.11,2.42,4.19,-.38,.74,1,0x988573,1,-.18)
   buttress(-3.66,2.03,4.52,3.91,4.88,.37,.6,0,0xa59883,1,.42)
   limb([[1.09,-.79,-.78,.42],[.92,.48,-.53,.38],[.74,1.16,-.75,.32],[1.04,1.63,-.99,.29],[1.51,1.98,-1.1,.237],[1.96,2.16,-1.25,.156],[2.88,2.29,-1.28,.102],[3.49,2.32,-1.07,.084],[4.14,2.19,-1.32,.052],[4.89,2.23,-1.61,.019]],bark,12,3)
   limb([[.78,1.09,-.75,.22],[.26,1.57,-1.16,.19],[-.82,1.91,-1.47,.154],[-1.16,2.16,-1.44,.119],[-1.75,2.19,-1.47,.068],[-2.16,2.51,-1.39,.039]],bark,9,3)
   limb([[1.04,1.63,-.99,.19],[.48,2.17,-1.31,.152],[.19,2.57,-1.29,.117],[.36,3.13,-1.43,.092],[1.02,3.51,-1.42,.046],[.98,4.27,-1.6,.017]],bark,8,3)
   for(let [X,Y,Z,x,y,z,r]of [[.32,1.56,-1.15,.15,1.77,-2.55,.72],[-1.19,2.14,-1.45,-1.48,2.36,-2.63,.77],[-1.74,2.2,-1.48,-2.93,2.71,-1.85,1.08],[-.79,1.89,-1.47,-1.79,2.87,-1.18,.71],[.16,2.56,-1.29,-.61,3.46,-1.83,.87],[.35,3.1,-1.42,.11,3.34,-2.21,.84],[1,3.49,-1.46,1.97,3.72,-1.91,.81],[.97,4.21,-1.61,1.11,4.34,-1.64,.74],[1.49,1.97,-1.1,2.54,2.71,-.66,.76],[1.96,2.12,-1.24,2.12,2.46,-2.06,.81],[2.87,2.27,-1.3,3.43,2.64,-2.57,.72],[3.44,2.32,-1.05,3.78,2.14,.54,.83],[4.13,2.21,-1.31,5.5,1.79,-.42,.88],[4.63,2.22,-1.42,5.64,2.49,-1.49,.8]]){
     finger([X,Y,Z],[lerp(X,x,.46),lerp(Y,y,.47)+.21,lerp(Z,z,.61)],[x,y,z],r)
   }
   for(let i=0;i<6;i++){
    let x=.44+1.3*cos(4.9*i),z=-1.09-.43*R()
    limb([[1,.91,-.76,.141],[x*.36+.64,.37,z-.22,.121],[x,.08,z,.082],[x,localHeight(x,z)-.18,z,.044]],bark,6,3)
   }
   patch(1.54,-2.32,1.36,12,1.33);patch(3.56,-.63,1.72,13,1.81)
   cove(1.43,-2.76,2.84,2.34,12)
   // Grade faces north; three buried, tapering layers meet the undercut
   // without exposing a flat bottom to the view from across the slope.
   for(let [i,[u,w,d,r]]of [[-2.88,-.93,3.76,2.16],[-.96,-1.46,4.72,2.36],[1.81,-1.71,3.72,2.41],[3.51,-1.89,3.05,1.65]].entries()){
      slab(u,0,w,[[-10,r*1.34,3.21],[ -4.81,r*.98,2.21,.12,-.26,.05,.29],[-2.51,r*.86,1.86,.14,-.26,.06,.3],[-.73,r*.73,1.59,-.26,-.13,.07,.19],[-.18,r*.53,1.03,.29,.16,.09,.22]],{ring:15,steps:2,power:.64,rough:.091,fracture:.183,shade:shade[i]})
      const y=localHeight(u,w-1.72)
      brush(u,y+.21,w-1.72,1.16,4,.67)
   }
   for(let i=0;i<4;i++){
      let x=-8.17+.8*i,z=-1.3+.21*i,y=localHeight(x,z)
      let q=buttress(x,z,2.73+.72*i,3.27,3.81,-.52,.37,i%4,shade[i],1,.34);if(i===1||i===3)perched(...q,3.75,.61,1.29,-.32)
   }
   for(let i=0;i<5;i++){
      let x=4.37+.72*i,z=.68+.52*i,y=localHeight(x,z)
      let q=buttress(x,z,1.57+R()*1.99,2.19,3.72,.49,-.74,i%4,shade[i],0,.49);if(i%2===0)perched(...q,2.68,.71,1.29,-.41)
   }
   rootShade(2.91,.81)
 }
 finishSite(730,441)
 named('连理松',4412,.42)
 {
   // Two equal leaders share the root and the lowest two metres. The crown
   // shades cross above the seam without fusing into a single opaque ball.
   roots(.46,1.77,12)
   limb([[.06,-.46,.01,.61],[.04,.36,.04,.456],[.01,1.35,.02,.353],[.08,1.82,.07,.374],[.07,2.21,.09,.311]],0x5d4433,14,4)
   for(let d of [-1,1]){
     const q=d<0?1.023:1
     let base=[[.03+.12*d,1.79,.08,.237],[.06+.33*d,2.47,.12,.265],[.55*d,4.29,-.04,.233],[.85*d,7.96*q,.15,.207],[1.09*d,11.22*q,.24,.178],[1.4*d,13.77*q,.05,.129],[1.54*d,15.28*q,.32,.049],[1.73*d,15.78*q,.21,.02]]
     limb(base,bark,11,3)
     for(let i=0;i<13;i++){
       const s=[3.51,4.74,5.75,6.46,7.24,8.41,9.79,10.74,11.43,12.29,13.21,14.24,14.74][i]
       const j=base.findIndex(p=>p[1]>s)
       let [X,Y,Z]=base[j-1],F=(s-Y)/(base[j][1]-Y),x=lerp(X,base[j][0],F),z=lerp(Z,base[j][2],F)
       let a=(d<0?PI:0)+sin(i*2.33+d*.66)*1.43
       let length=(1.93+sin(i*.254)*2.72)*(.81+.26*R()),h=.44+R()*.83
       if(i===0)length*=.69
       const u=length*cos(a),v=length*sin(a)
       const rad=.89+.52*sin(i*.241)
       finger([x,s,z],[x+.53*u,s+h*.51+.36,z+.63*v],[x+u,s+h,z+v],rad)
       if(i%2===0&&i>1)boughs(x,s,z,a+.96,length*.71,rad*.81,h)
       if(i>=2&&i<=6)limb([[x,s,z,.067],[x+u*.21,s+.17,z+v*.21,.05],[x+u*.38,s+.13,z+v*.38,.029],[x+u*.44,s-.31,z+v*.47,.018]],0x756454,5,2)
     }
     pad(...base[6].slice(0,3),1.81,d*.92,1.12,8)
   }
   acornBed(.09,.04,2.01,17)
   cove(-2.01,-.64,1.89,.77,7)
   patch(2.33,-1.05,1.72,8,.87)
   rootShade(2.7)
 }
 finishSite(727,485)
 named('龙爪松',4601,.184)
 {
   const low=localHeight
   // Five buttress roots diverge, emerging from and returning to the litter.
   // A few exposed feeders fork off each primary root.
   for(let [i,[X,Z,J,R0]]of [[-3.53,1.49,-.31,.25],[-1.62,2.71,.33,.32],[.18,3.33,-.28,.29],[2.31,2.39,.28,.26],[3.12,1.17,-.18,.21]].entries()){
     const sample=(t,a=0)=>{let x=t*X+sin(t*3.71)*J+t*(a-.16)*.36,z=t*Z+sin(t*5.46)*.14+a*.32;return [x,z]}
     const root=[[.053*X,.7,.055*Z,R0*1.57]]
     for(let [t,h,r]of [[.137,.38,1.22],[.241,.21,.94],[.398,.131,.79],[.59,.087,.67],[.82,.024,.42],[.957,.026,.31],[1.086,-.046,.19]]){
       let [u,v]=sample(t);root.push([u,low(u,v)+h,v,R0*r])
     }
     limb(root,0x674e37,9,3)
     for(let j=0;j<3;j++){
       let t=[.32,.61,.78][j],d=(j%2?1:-1)*[1.22,.97,1.18][j],r=R0*(.52-.12*j)
       let [u,v]=sample(t),[a,b]=sample(t+.12,d*.62),[x,z]=sample(t+.21,d)
       limb([[u,low(u,v)+.1,v,r],[a,low(a,b)+.038,b,r*.72],[x,low(x,z)+.04,z,r*.48],[x-.2,low(x-.2,z+.27)-.02,z+.27,r*.19]],0x75563e,5,2)
     }
   }
   for(let a of [2.88,3.8,4.96,5.46,6.2]){
      let x=cos(a),z=sin(a)
      limb([[0,.73,.04,.31],[x*.44,.38,z*.43,.23],[x*.8,low(x*.8,z*.71)+.06,z*.71,.15],[1.84*x,low(1.84*x,1.72*z)-.07,1.72*z,.053]],bark,6,3)
   }
   limb([[0,-.33,0,.74],[.04,.64,0,.52],[.05,1.42,.08,.467],[.12,3.73,.19,.42],[.16,6.91,.37,.36],[.43,8.88,.41,.23],[.26,10.41,.1,.14],[.69,11.75,.09,.066]],0x5a422e,15,4)
   for(let i=0;i<13;i++){
     const a=2.4*i,r=4.67-.143*i,h=6.65+i*.371
     boughs(.22+.012*i,h,.21,a,r,1.68-.048*i,1.13+.61*R())
   }
   for(let i=0;i<5;i++){
    let a=i*5.2+1.18
    limb([[.09,3.41+i*.53,.2,.11],[.6*cos(a),3.65+i*.54,.16+.54*sin(a),.08],[.94*cos(a),3.72+i*.54,.19+.81*sin(a),.032]],bark,6,2)
   }
   acornBed(0,1.13,2.72,33);acornBed(-2.16,-.87,1.64,17)
   patch(-3.8,-.19,1.18,11,.88)
   patch(.34,-2.38,1.25,10,.76)
   cove(3.38,-1.74,1.93,.84,8);patch(2.51,-1.35,1.91,12,1.02)
   contactField(10,9,(x,z)=>{
    const r=hypot(x,z),a=atan2(x,z)
    const dirt=.293+.25*sin(a*3.7+r)*cos(2.349*x-1.76*z)+.16*cos(11*x+7.54*z)
    const slope=(1+max(0,r-2.51)**2*.57)
    return ((1-r*.071)*dirt+.51/(1+.61*r*r)+.12*cos(13.6*a+sin(r*1.74)))/slope
   },139,28,28)
 }
 finishSite(720,499)
 named('凤尾松',2665,3.05)
 {
   roots(.29,1.21)
   limb([[0,-.78,0,.39],[0,.34,0,.33],[.19,1.71,.17,.26],[1.17,2.77,.13,.21],[2.08,4.54,.31,.15],[2.11,5.76,-.22,.13],[2.85,7.36,-.31,.07],[3.09,8.32,-.68,.026]],bark,10,3)
   for(let [i,[x,y,z,l]] of [[.27,1.89,.15,2.14],[1.17,2.77,.13,2.82],[2.08,4.54,.31,2.63],[2.11,5.76,-.22,2.67],[2.85,7.36,-.31,2.23],[3.09,8.32,-.68,1.81]].entries()){
     finger([x,y,z],[x+l*.44,y+.17,z+.37*l],[x+l*.92,y+.48,z+.56*l],l*.38,5)
     boughs(x,y,z,-1.39+.19*sin(i*2.3),l*.91,l*.41,1.22)
     if(i>1)boughs(x,y,z,-.52+.16*i,l*1.21,l*.32,.47,4)
   }
   cove(2.62,-.81,1.47,.96,9)
   patch(2.22,1.63,1.63,11,.69)
   acornBed(1.53,.19,1.47,12)
   rootShade(1.51)
 }
 finishSite(661,447)
 // Two different canopy silhouettes: a layered dome over the Dawang
 // leader, and an almost level, open-backed umbrella at Yusan.
 for(let [node,s,a,H,W,k] of [['大王松',377,1.42,13.05,7.69,0],['雨伞松',21,-.43,7.98,5.13,1]]){
   named(node,s,a)
   const king=k===0
   roots(H*.035,2.11,11)
   const trunk=king?
   [[0,-.53,.08,.66],[.26,.77,.18,.52],[.21,2.17,.26,.46],[.56,4.97,-.24,.417],[.41,7.59,-.14,.33],[.78,9.88,-.09,.24],[.55,11.27,.43,.152],[.21,12.16,.37,.043]]:
   [[.02,-.44,-.11,.378],[-.04,.52,.11,.327],[.12,1.77,.01,.295],[.03,2.91,-.06,.251],[.16,4.97,-.26,.222],[.06,5.95,.05,.149],[-.22,6.79,.09,.067],[-.41,7.56,.18,.018]]
   limb(trunk,bark,12,3)
   const branches=king?22:17
   for(let i=0;i<branches;i++){
     let t=i/(branches-1),ang=i*2.377+R()*.16
     let h=H*(king?.362+.49*t:.51+.33*t),r=W*(king?.82-.43*t*t:1.03-.53*t)*(.86+.25*R())
     let j=trunk.findIndex(v=>v[1]>h),P=trunk[j-1],Q=trunk[j],f=(h-P[1])/(Q[1]-P[1])
     let X=lerp(P[0],Q[0],f),Z=lerp(P[2],Q[2],f)
     const u=r*cos(ang),v=r*sin(ang),w=king?1.79-.41*t:1.49-.42*t
     const H1=king?h+.88+.6*R():H*(.718+.17*t+.031*R())
     const a=[X+.59*u,h+.64*(H1-h)+.16,Z+.58*v]
     const b=[X+u,H1-.1,Z+v]
     limb([[X,h,Z,w*.09],[X+.24*u,h+.087,Z+.26*v,w*.077],[...a,w*.057],[...b,w*.018]],0x604837,7,2)
     for(let d of [-1,1]){
       let A=ang+d*1.04,r0=w*(.68+.37*R()),c=r0*cos(A),g=r0*sin(A)
       let x=lerp(a[0],b[0],d>0?.2:.57),y=lerp(a[1],b[1],d>0?.2:.57),z=lerp(a[2],b[2],d>0?.2:.57)
       limb([[x,y,z,.046*w],[x+.54*c,y+.09,z+.64*g,.029*w],[x+c,y+.36,z+g,.017*w]],0x543d2e,5,2)
       pad(x+c,y+.4,z+g,w*.714,A,1.04,5)
       if((i+2*d)%4===0)pad(x+.54*c,y+.16,z+.59*g,w*.39,A+.57,1.03,3)
     }
     pad(...b,w*.91,ang,.93+.09*t,6)
     pad(...a,w*.71,ang+.31,.95,5)
   }
   for(let j=0;j<5;j++){
    let x=trunk[6][0],y=trunk[6][1],z=trunk[6][2]
    boughs(x,y,z,j*2.31,king?2.29:1.77,king?1.59:1.18,king?1.05:.64)
   }
   pad(...trunk[7].slice(0,3),H*.17,0,1.18,9)
   acornBed(.36,-.51,2.61)
   cove(-2.19,.74,1.81,.77,9)
   patch(1.67,-2.92,1.91,8,.88)
   rootShade(3.18)
   finishSite(757,511)
 }
 // Original OSM 扇子松 point retained solely as local scenery. Historic guide
 // descriptions disagree, so this is not promoted into the selectable set.
 named('扇子松',95,.43)
 {
   roots(.34,1.45)
   limb([[0,-.65,.02,.34],[.13,1.08,.18,.28],[.23,2.87,-.19,.239],[.77,4.87,-.03,.19],[1.42,6.31,.21,.139],[2.1,7.61,.17,.076]],bark,9,3)
   for(let i=0;i<7;i++){
    let t=i/6,a=-1.33+2.64*t,h=4.13+.57*sin(t*PI)
    boughs(.69,h,-.11,a,4.41-.67*abs(.5-t),1.54,2.14+.23*R(),6)
   }
   pad(2.11,7.69,.17,1.71,0,1.08,7)
   cove(.12,.74,2.11,.9,8)
   rootShade(1.67)
 }
 finishSite(712,481)
 named('清凉台',80,.774)
 {
   // An overlook with a long slot between dressed stone parapets, seen
   // above a crest. It has no graph connection and is not a walkable slab.
   const H=1.71,A=-4.57,Z=2.16,L=Z-A,stone=0xb7ae99
   slab(0,0,-.91,[[-7.41,2.49,4.68],[.07,2.14,4.43,.16,-.18,.06,.03],[.68,1.73,4.03,-.11,-.04,.07,.02],[1.41,1.54,3.91,.02,-.33,.05,.016],[1.57,1.46,3.68,.01,-.34,-.04,.016]],{ring:25,steps:3,power:.42,fracture:.091,rough:.049,shade:0xa39888,bury:true})
   B(0,H-.193,(A+Z)/2,2.66,.258,L+.37,0x8a8375,ashlar,.73)
   B(0,H-.094,(A+Z)/2,2.62,.143,L+.33,0xbeb7a6,granite,.88)
   for(let j=0;j<8;j++){
    let left=-1.278,split=.176*cos(j*1.971)
    for(let right of [split,1.278]){
      B((left+right)*.5,H-.028,A+(j+.5)*L/8,right-left-.012,.057,L/8-.012,shade[(13*j+(left<-1?0:3))%6],paving,.97+.15*R())
      left=right
    }
   }
   const rib=0xafa795
   for(let s of [-1,1]){
     const X=1.103*s
     for(let i=0;i<=4;i++){
       let z=A+i*L/4
       B(X,H+.532,z,.286,1.096,.294,stone,granite)
       B(X,H+1.084,z,.304,.081,.329,0xc9bca3,granite,.97)
       B(X,H+.082,z,.347,.183,.353,0xa39686,ashlar,.88)
       if(i<4){
         z+=L/8
         B(X,H+.131,z,.247,.23,L/4-.22,rib,granite,.79)
         B(X,H+.461,z,.173,.438,L/4-.29,0xaba088,granite,.82)
         B(X,H+.976,z,.227,.181,L/4-.276,0xb5a892,granite)
         B(X,H+1.075,z,.246,.046,L/4-.273,0xc8bca7,granite)
       }
     }
     B(.484*s,H+.468,A,.949,.423,.187,0xa49680,granite,.78)
     B(X,H-.21,Z+.199,.451,.441,.546,base,granite)
   }
   B(0,H+.108,A,2,.206,.271,rib,granite)
   B(0,H+.956,A,2,.198,.243,0xb5a88f,granite)
   B(0,H+1.073,A,2,.058,.25,0xc5b99f,granite)
   B(0,H+.491,A,.235,.983,.212,0xb1a58f,granite)
   for(let [x,z,h,w,d,s] of [[-4.94,-4.25,4.88,3.71,3.78,1],[2.05,-3.46,3.57,2.44,3.09,0],[-3.37,.27,1.31,2.49,4.39,3],[2.16,-.97,1.46,1.67,3.01,3]]){
     let q=buttress(x,z,h,w,d,.27,-.26,s,shade[s],1,.29)
     if(x<-3&&z<-2){
       let [u,v,t]=q
       limb([[u,v-.81,t,.21],[u+.18,v+.53,t-.27,.17],[u+.57,v+1.44,t-.32,.146],[u+.51,v+2.41,t-.63,.068],[u+1.67,v+3.16,t-.64,.021]],bark,8,3)
       for(let i=0;i<6;i++)boughs(u+.56,v+1.66+.14*i,t-.49,i*2.4+.08,2.06-i*.163,1.04-.019*i,.83)
       pad(u+1.59,v+3.16,t-.64,1.44,.17,1,9)
     }else if(x>2&&z<-2)perched(...q,2.41,.21,1.02,.24)
   }
   cove(-4.49,1.41,1.63,1.31,11);patch(-4.11,1.29,1.47,11,.98)
   patch(3.11,1.72,.62,8,.73)
   for(let i=0;i<11;i++){
     let x=-4.71+i*.763,z=-7.89+R()*.93,y=localHeight(x,z)
     lump(x,y-.19,z,1.23+R(),1.42+.91*R(),1.89,shade[i%6],.12*i,.18,0)
     if(i%2===0)brush(x,y+.54,z,1.29,6)
   }
   contactField(10,17,(x,z)=>.57/(1.18+max(0,abs(z+1.41)-3.55)**2+max(0,abs(x)-2.15)**2),147,16,19)
 }
 finishSite(920,471,493)
 named('徽刻',355,.43)
 {
   // An exposed face, with no invented lettering or inscription copied onto it.
   let t=buttress(.56,-.33,4.52,6.4,4.65,-.71,-.35,3,0xa79d8c,1,-.49)
   perched(...t,2.96,1.18,1.42,-.22)
 }
 finishSite(620,427)

 // 步仙桥 is a single six-metre OSM bridge segment. Its deck/rail are supplied
 // by walk.js. Dress only the two neighbouring, independently tagged tunnels
 // (586364888 in the west and 586364886 in the east). No down-cut in the DEM.
 function portal(x,z,X,Z,west){
   let a=atan2(Z-z,X-x),length=hypot(X-x,Z-z)
   mount(x,z,a)
   const L=length*(west?.854:.899)
   const bore=[],face=[],n=19,M=18
   for(let i=0;i<=M;i++){
      let u=i/M,t=u*L
      let inRow=[],outRow=[]
      for(let j=0;j<=n;j++){
       // The upper half uses the curve of an asymmetric oval; the lower
       // edges taper into the ground. A separate face returns to the arch.
       const k=(j-3)/(n-6),r=PI*max(0,min(k,1)),p=cos(r),q=sin(r),side=p<0?-1:1
       const l=min(3,j,n-j)
       const lip=sin(PI*u)
       const dr=.052*cos(4.03*t+j*.67)+.043*sin(1.81*t-.66*j)
       let x=t+.43+.16*sin(2.57*r+t)
       let y=localHeight(x,0)
       let yi=y+(l===0?-6.47:l===1?-.28:l===2?1.41:2.38+q*(1.72+.09*p))+.18*dr
       let zi=(1.711+dr+.116*lip)*p
       const w=west?(side<0?5.22:7.13):side>0?5.64:7.86
       const H=(west?18.63:20.3)*(1-.11*cos(PI*u))+.3*p
       let xo=x+(.19+1.07*q)*(2*u-1)+.66*sin(t*.57+1.8*r)*q
       let yo=y+(l===0?-12:l===1?-1.5:l===2?5.6:H*(.52+.46*q))+(dr+.1*sin(5.1*u+3*r))*(1.33+q)
       let zo=w*p*(.94+.043*lip+.71*dr+.04*cos(4.2*r+u))-.51*q
       if(west&&p<0){
          // The return path turns close underneath the western shoulder.
          // A south-facing rock canopy leaves that lower half completely free.
          const ease=v=>{let c=max(0,min(1,v));return c*c*(3-2*c)}
          yi=lerp(yi,max(yi,y+4.53),ease((x-.48)/1.05))
          yo=max(yo,y+4.74)
       }
       inRow.push([x,yi,zi,.48+.33*(1-lip)+dr])
       outRow.push([xo,yo,zo,.96+dr-.05*p])
      }
      bore.push(inRow);face.push(outRow)
   }
   const colour=west?0x9e917f:0xa79b8c
   N.gridRock(bore,0x867d73,{reverse:true,seal:false,caps:false})
   N.gridRock(face,colour,{reverse:false,seal:false,caps:false})
   for(let t of [0,M]){
      let cap=[]
      for(let h=0;h<=17;h++){
        let row=[],f=h/17
        for(let j=0;j<=n;j++){
          let [x,y,z]=bore[t][j],[u,v,w]=face[t][j],a=sin(f*PI)
          let q=.12*cos(j*.91+h*.34)+.045*sin(j*1.76-h*.68)
          let k=.75+.25*f+.14*q
          if(h===4||h===11)k-=.17*sin(j*1.88)
          let drift=1.14*a+.48*sin(j*.53+f)*a+.14*a*cos(h*.86+j*.43)
          row.push([lerp(x,u,f)+(t===0?-1:1)*(drift+q*a),lerp(y,v,f)+a*q,lerp(z,w,f)+.73*a*q,k])
        }
        cap.push(row)
      }
      N.gridRock(cap,colour,{seal:false,caps:false,reverse:t===M})
   }
   // Interleaving cap stones break up the silhouette of the hewn opening.
   if(west){
      let q=buttress(4.47,5.43,18.41,7.14,5.21,1.13,.12,2,0xa89b85,1,.33)
      perched(...q,3.37,2.36,1.34,.1)
      buttress(8.87,6.32,12.83,7.13,5.71,-.38,.92,3,0x8c8677,1,.22)
      cove(3.93,4.61,1.68,1.11,6)
      brush(.73,15.21,.95,1.73,7)
      slab(4.32,0,-1.76,[[7.42,2.7,2.61],[12.25,3.93,4.37,-.39,-.42,.06],[16.9,3.83,4.41,-.26,-.6,.17,.12],[18.24,3.53,4.22,-.22,-.44,.13,-.09],[21.28,3.13,3.16,-.32,-.56,.33,-.07],[22.53,2.44,2.3,-.41,-.52,.16,.12],[22.87,1.19,1.24,-.34,-.62,.06]],{ring:19,steps:2,power:.74,rough:.084,shade:0xaaa18f})
      pine(3.11,22.38,-2.61,3.76,1.77,1.18,.41)
      slab(5.46,0,-7.16,[[-7,2.37,3.36],[-.68,2.01,3.39,.74,-.12,.06],[3.33,1.91,3.47,.94,.13,-.13],[6.87,2.64,3.76,.51,.41,-.21,.09],[9.51,2.61,3.45,.16,.57,-.14,.08],[10.98,2.14,3.04,-.04,.41,.12],[11.41,1.34,1.83,-.28,.21,.07,-.11]],{ring:19,steps:2,rough:.091,shade:0x999382,fracture:.111,bury:true})
      pine(4.72,10.89,-7.74,3.61,1.84,1.18,.26)
      patch(5.62,-7.82,1.28,5,1.16)
   }else{
      buttress(6.43,-6.34,19.54,7.04,5.59,.65,-1.36,3,0x9e978b,1,.71)
      let b=buttress(5.83,4.74,13.02,6.67,4.62,-.92,-.73,3,0x958b7e,1,.27)
      perched(...b,4.18,1.32,1.42,.44)
      let q=buttress(10.11,9.21,22.92,9.61,7.63,-2.17,-1.61,1,0xb0a496,2,.19)
      perched(...q,2.94,1.97,1.12,.17)
      buttress(3.73,9.24,8.16,5.23,7.22,1.21,-1.44,2,0x8f897d,1,-.31)
      patch(2.88,6.72,1.27,8,.97)
   }
 }

 // A soft local ambient-shadow decal hugs the DEM. It has no depth write,
 // no hole in the terrain and no navigable geometry. It fades out at all edges.
 function contactField(w,d,fn,limit=148,n=22,m=21){
   if(typeof document==='undefined')return
   const xyz=[],rgba=[],ind=[]
   for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
     let u=i/n,v=j/m,x=w*(u-.5),z=d*(v-.5)
     const [X,,Z]=N.world(x,0,z)
     const fade=min(1,u*5,(1-u)*5,v*5,(1-v)*5)
     xyz.push(X,height(X,Z)+.025,Z)
     rgba.push(.0103,.0142,.0147,Math.max(0,min(.909,fade*fn(x,z))))
     if(i&&j){let k=j*(n+1)+i;ind.push(k-n-2,k-1,k-n-1,k-1,k,k-n-1)}
   }
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   g.setAttribute('color',new T.Float32BufferAttribute(rgba,4));g.setIndex(ind)
   const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide})
   const obj=new T.Mesh(g,mat);obj.userData.cosmetic=true;obj.name=name+' · 近景环境阴影'
   obj.raycast=()=>{};sights.add(obj);register(obj,limit)
 }
 function bridgeFeet(x,z,u,v){
   mount((x+u)/2,(z+v)/2,atan2(v-z,u-x))
   // Moss clings along the bases of the two carved portals, below eye level.
   // The southern return path is left clear; neither flank extends into the span.
   for(let [i,[X,Z,w,h,d,turn,lean]] of [
     [-4.41,3.82,3.12,3.11,5.42,.19,.42],[-3.21,4.83,2.34,2.51,5.03,-.21,.34],
     [-3.78,7.39,2.19,1.96,4.52,-.35,.31],[-4.33,8.22,3.72,1.49,5.1,-.47,-.19],
     [-7.25,7.91,4.29,2.06,3.99,-.51,.05],[-4.39,10.34,3.38,.96,3.77,.62,.06],
     [4.63,3.41,3.18,3.97,4.92,.53,-.22],[3.43,4.54,2.56,2.98,4.36,.31,-.49],
     [3.02,6.77,2.91,2.51,4.58,-.29,-.62],[2.86,9.14,3.83,1.86,3.72,.51,-.68],
     [5.4,8.84,3.93,3.93,4.03,.12,-.94],[5.48,10.85,3.31,1.46,4.28,.35,-.23],
     [-3.96,-3.25,2.27,2.34,3.31,-.26,.34],[-3.01,-4.38,1.94,1.29,3.12,-.14,.09]
   ].entries()){
      let y=localHeight(X,Z)
      let tint=[0x7b756a,0x736d60,0x767165,0x635e54,0x8a8075][i%5]
      lump(X,y+h*.042,Z,w,h,d,tint,turn,lean,1)
      if([1,3,4,6,9,11,13].includes(i)){
         brush(X+lean,y+h*.383,Z,h*.414,7,.86)
         brush(X+lean+.58,y+h*.332,Z+.22,h*.211,6,.91)
      }
   }
   pine(5.75,localHeight(5.75,8.85)+1.34,8.85,3.41,1.43,.96,-.21)
   pine(-4.67,localHeight(-4.67,8.96)+.42,8.96,2.77,2.36,1.47,-.09)
   cove(-5.13,8.94,1.77,.76,7)
   cove(4.73,8.33,1.65,.69,6)
   contactField(23,25,(x,z)=>{
     const dx=x+.08*sin(z*1.473)+.17*sin(z*.62+2)
     const gap=2.91+.116*cos(.973*z)-.1*z
     const dark=1/(1+Math.pow(abs(dx)/(gap+.76),6))
     const shade=.881/(1+.118*z*z)+.697*dark/(1+.024*z*z)
     return .18+shade+.04*sin(3.31*x+2.17*z)
   },213,37,39)
 }
 begin('步仙桥',586)
 {
   const [[x,z],[u,v]]=f['步仙桥线段'].xy
   const west=line(586364888,'路口030','路口039').at(-1)
   const east=line(586364886,'步仙桥','路口034').at(-1)
   const X=cx,Z=cz
   if(west)portal(u,v,west[0]+X,west[1]+Z,true)
   if(east)portal(x,z,east[0]+X,east[1]+Z,false)
   bridgeFeet(x,z,u,v)
 }
 finishSite(1880,715)

 // West Sea: the open/closed states and entry points are provided by data.js.
 // Granite outcrops are tied to the trail and the relief, never guide the route.
 begin('西海大峡谷',3927)
 {
   let ribs=[[-14.5,8.31,14.97,7.5,7.91,1.6,-.3,2],[-11.12,12.3,11.56,8.76,8.63,.76,1.49,3],[-16.7,6.01,10.62,6.1,4.82,1.41,.23,1],[-9.84,18.11,22.97,8.4,9.46,1.28,.86,0],[-22,12.71,17.83,9.8,11.97,1.78,-1.22,1],[-18.35,24.54,16.37,9.41,11.19,1.73,-1.36,2],[-28.42,17.91,13.17,8.56,12,2.33,.27,1],[-7.86,23.31,18.15,8.38,7.6,2.43,.57,1],[-2.17,18.4,13.76,8.47,8.31,-.64,.13,3],[4.39,28.37,14.32,10.76,11.7,-2.1,-.66,1],[26.15,19.17,17.67,7.53,10.84,1.22,-.36,2],[27.72,27.63,22.21,8.45,11.14,2.44,.79,1],[36.07,15.13,14.73,12.06,12.44,2.3,1.42,3],[33.01,26.11,20.03,10.87,12.14,.54,2.1,2],[41.81,21.76,29.73,13.39,16.82,1.54,1.21,0]]
   for(let [i,[x,z,h,w,d,u,v,k]] of ribs.entries()){
     let top=buttress(x,z,h,w,d,u,v,k,shade[(i+3)%6],1,.38*i)
     if(i===0||i===3||i===7||i===10||i===14)perched(...top,3.71+i%3,.34*i,1.22,.34)
     if(i%3===1)brush(top[0]-.46,top[1]-.33,top[2]+.91,1.98,6)
   }
   cove(-8.57,6.91,3.49,2.74,10)
   let q=buttress(-11.43,-.18,5.76,6.87,7.04,.67,.48,1,0x978c7d,1,.63)
   perched(...q,5.71,.64,1.37,.22)
   // A low rock rim outside the dead end. It does not turn the endpoint
   // into a junction or indicate that the closed trail is accessible.
   rim(2.43,2.26,1.57,2.1,1.86,4)
   cove(5.17,5.41,1.89,1.42,7)
 }
 finishSite(1850,785,440)

 // A projecting seam on the descending face. Its length comes from the actual
 // closed OSM segment. The 30 m surface gives the fall line under every vertex;
 // transverse joints and juniper clumps are decorative, not another ledge/trail.
 function shale(pts,depth=7.15,tone=0x978e7c,seed=.8){
    const fine=densify(pts,.733),rows=[]
    const Q=(x,z)=>localHeight(x,z)
    let last=0
    for(let i=0;i<fine.length;i++){
      const {x,y,z,d,t}=fine[i], a=fine[max(0,i-4)],b=fine[min(fine.length-1,i+4)]
      const len=hypot(b.z-a.z,b.x-a.x)||1
      const nx=(b.z-a.z)/len,nz=(a.x-b.x)/len
      const veins=.45*sin(d*.83+seed)+.27*sin(d*.323+2.19*seed)+.11*sin(2.1*d)+.08*R()
      const joint=(.49+.5*cos(1.61*d+.521*seed))**6
      const tide=min(1,t*7.1,(1-t)*8.4)
      const width=depth*(.87+.21*veins+.074*sin(.613*d)-.083*joint)*(.46+.54*tide)
      const margin=1.016+.153*veins+.087*joint
      const face=[]
      const edge=(along,spread,lift,shade,slip=0)=>{
        const g=margin+width*spread
        const u=x+nx*g+nz*slip,v=z+nz*g-nx*slip
        const ground=Q(u,v)
        const step=max(-.2,lift*(1+.19*veins-.126*joint))
        const h=lift<0?ground+lift:
          min(y-.29+step*.25,ground+tide*step+(y-ground)*along)
        face.push([u,h,v,shade*(.98+.094*veins-.17*joint)])
      }
      edge(0,.002,-2.02,.58)
      edge(.36,0,.164,.64)
      edge(.31,.077,.44,.79)
      edge(.34,.177,.62,.87,.123*veins)
      edge(.54,.318,.19,.94,.217*veins)
      edge(.43,.466,.54,1.04,.345*veins)
      edge(.39,.593,.183,.84,.406*veins)
      edge(.282,.603,.256,.73,.424*veins)
      edge(.241,.692,.462,.91,.45*veins)
      edge(.165,.81,.213,.98,.39*veins)
      edge(.061,.957,.41,.88,.43*veins)
      edge(0,1.046,-.65,.64,.41*veins)
      edge(0,1.056,-3.57,.61)
      rows.push(face)
      if(d-last>1.316+1.77*R()&&tide>.67){
         last=d
         const [u,h,v]=face[5+Math.floor(R()*5)]
         const y0=max(Q(u,v),h)
         const q=.327+.419*R()
         lump(u,y0-.17,v,1.916*q,.922*q,1.48*q,shade[(i+4)%6],d*.23,.15)
         if(R()<.82)brush(u-.17*nx,y0+.04,v-.17*nz,q*1.138,6,.76+.19*R())
      }
    }
    if(rows.length)N.gridRock(rows,tone)
 }
 // Fractured collars cross the exposed foot of a larger rock face. A low,
 // dark belt intersects the existing surface at both ends; vegetation grows
 // from fissures rather than an unbroken ring around each stone.
 function fissureFoot(x,z,u,v,width,h,seed=1,n=13){
   const dx=u-x,dz=v-z,L=hypot(dx,dz)
   const nx=dz/L,nz=-dx/L
   const rows=[]
   let root=[]
   for(let i=0;i<=n;i++){
      let t=i/n,w=min(1,5*t,5*(1-t))
      const fx=lerp(x,u,t),fz=lerp(z,v,t)
      const jitter=.22*sin(t*13.4+seed)+.21*sin(t*6.47-1.42*seed)+.07*R()
      const r=width*(.88+jitter)*(.54+.46*w),H=h*w*(.931+.26*sin(t*9.07+seed))
      let row=[]
      for(let [a,b,k] of [[-.56,-1,.71],[-.545,.097,.69],[-.37,.48,.79],[-.19,.87,.94],[-.15,.946,.91],[.091,.81,1],[.309,.612,.91],[.476,.193,.842],[.557,-.54,.74]]){
        const dist=(a+.16*jitter)*r,xx=fx+nx*dist,zz=fz+nz*dist
        const rip=.093*cos(3.03*i+a*4.1+seed)+.04*R()
        row.push([xx,localHeight(xx,zz)+(b<0?b*(H+1):b*H*(1+rip)-.11),zz,k*(.967+rip*.71)])
      }
      rows.push(row)
      if(i!==0&&i!==n&&i%4===0)root.push(row[3+(i%3)])
   }
   N.gridRock(rows,shade[Math.floor(abs(seed*7)%6)])
   for(let [a,y,b] of root){
      const h=max(y,localHeight(a,b))
      let r=.35+.773*R()
      brush(a,h-.12,b,r,5,.81)
      lump(a-.12,h-.22,b+.17,1.31*r,r,r*.9,0x797969,.64,.071)
   }
 }

 begin('西海大峡谷北口',321)
 {
   let track=line(64621354,name,'路口107').slice(0,5)
   if(track.length>1)flank(track,-1,{margin:1.41,thick:7.71,H:12.83,high:.97,colour:0xb0a48f,bias:2.67,cut:.398,notches:true})
   let ribs=[[-7.67,-8.73,12.64,8.23,9.46,.45,.77,1],[-15.48,-11.22,10.36,11.18,8.63,.53,.81,3],[-24.42,-11.36,16.31,10.93,13.52,.41,.47,0],[-35.64,-12.83,15.31,10.47,8.77,1.22,-.66,2],[-44.14,-14.23,12.9,11.42,12.01,1.71,-1,1],[-59.4,-15.64,19.14,10.63,9.77,1.34,-1.26,2],[-53.14,-15.1,15.8,7.63,9.13,-1.31,.72,1],[1.91,-9.7,8.41,6.74,6.97,-1.41,.93,2]]
   for(let [i,[x,z,h,w,d,u,v,k]]of ribs.entries()){
    let top=buttress(x,z,h,w,d,u,v,k,shade[i%6],1,.47*i)
    if(i%3!==1)perched(...top,4.41,.72*i,1.44,.08)
   }

   if(track.length>1)shale(track.slice(0,4),10.39,0x9a917e,2.316)
   const spurs=[
    [-4.91,9.46,5.52,7.94,7.18,.63,1.05,1],[-12.63,12.81,5.11,5.64,6.04,-.79,.31,3],
    [-18.43,10.69,6.59,6.77,6.62,1.32,.26,0],[-24.37,13.12,4.627,8.65,7.41,-.38,-.91,2],
    [-29.75,9.74,6.27,5.63,5.37,-.83,.537,1],[-36.91,10.53,3.34,8.53,9.62,.96,-1.047,3],
    [-45.42,8.52,5.94,7.75,7.12,-.94,.184,0],[-50.47,10.81,4.37,6.14,6.09,-.81,.36,2]
   ]
   for(let [i,[x,z,h,w,d,a,b,s]]of spurs.entries()){
     let t=buttress(x,z,h,w,d,a,b,s,shade[(i+1)%6],i%3===0?1:0,.713*i)
     if(i===1||i===3||i===6)perched(...t,2.61+.68*R(),1.22+.41*i,1.32,.33)
     const r=1.66+R()*.82
     fissureFoot(x-w*.58,z+d*.36,x+w*.56,z+d*.47,4.832,r,1.73*i,9)
     if(i===0||i===2||i===5||i===7)cove(x+.33*w,z+1.16,2.42,1.048,5)
   }
   fissureFoot(-57.42,5.82,-41.9,8.11,6.82,2.67,2.162,21)
   fissureFoot(-9.12,15.43,3.653,10.49,7.14,3.153,.374,17)
   fissureFoot(-3.81,5.82,8.17,4.18,4.44,1.47,1.328)
   fissureFoot(1.47,8.24,9.011,9.19,6.742,2.36,3.841)
   pine(5.23,localHeight(5.23,9.29)+1.04,9.29,4.86,2.31,1.65,.27)
   cove(-2.19,6.14,1.72,1.19,7)
   cove(-21.78,13.71,3.18,1.174,7)
   contactField(77,52,(x,z)=>{
     const spine=max(-3.4,2.7+x*.192)
     const A=max(0,x-.24,z-15,-z-15),q=(z-spine)*.21
     return (.62/(1+.064*A*A))*(.41+.33/(1+q*q)+.18*cos(1.712*x+.35*z))
   },153,58,39)
   fissureFoot(-7.91,-6.19,-22.64,-7.47,5.37,2.09,1.081,23)
   fissureFoot(-21.93,-8.866,-40.41,-7.24,5.6,3.27,2.916,25)
   fissureFoot(-47.66,-7.73,-56.1,-8.114,3.97,2.68,1.838,17)
   cove(4.61,-10.51,2.73,1.67,11)
   const upper=buttress(3.45,-9.96,7.75,6.76,6.57,1.31,-.62,0,0x9d9387,1,-.66)
   perched(...upper,4.92,1.28,.97,.44)
   let q=buttress(-1.99,-5.71,6.17,4.26,4.04,-.54,-.81,3,0x938a7e,1,.28)
   perched(...q,3.97,.51,1.17,.18)
   patch(5.32,4.22,2.43,9,1.23)
 }
 finishSite(1870,788)
 begin('西海大峡谷南口',546)
 {
   let track=line(60095485,name,'路口060').slice(0,6)
   if(track.length>1)flank(track,-1,{margin:1.47,thick:7.18,H:9.64,high:1.39,colour:0xab9e8e,bias:4.17,cut:.412,notches:true})
   let ribs=[[9.17,-16.46,8.18,12.21,10.14,-1.83,-.37,1],[5.14,-7.74,7.38,10.36,8.92,1.73,.83,2],[-2.17,-20.32,12.63,10.24,11.07,1.34,.39,1],[-13.98,-28.94,10.17,9.63,9.54,1.18,-.67,3],[-26.71,-38.91,15.26,11.84,12.04,1.31,-1.84,0],[-39.47,-43.33,19.84,11.32,12.06,-1.94,-1.09,1],[-51.74,-46.87,14.11,13.16,10.47,1.21,-.64,2]]
   for(let [i,[x,z,h,w,d,u,v,k]]of ribs.entries()){
     const q=buttress(x,z,h,w,d,u,v,k,shade[(i+1)%6],1,.21*i)
     if(i===1||i===4||i===6)perched(...q,4.81,1.76,1.29,.41)
   }
   let q=buttress(-6.41,4.38,3.94,6.27,6.31,.91,-.61,3,0x928981,1,.57)
   perched(...q,4.41,2.16,1.42,.43)

   if(track.length>1)shale(track.slice(0,5),8.46,0x898577,.617)
   const teeth=[
     [-12.26,-.237,3.128,7.42,7.14,.47,.34,2],[-14.186,-3.02,4.773,4.156,5.12,.31,.27,1],
     [-17.46,-6.43,2.844,6.97,6.32,-.66,-.12,0],[-21.24,-9.73,5.61,6.71,7.14,.87,-.41,1],
     [-25.47,-12.17,6.39,5.41,7.35,.47,-.72,3],[-28.41,-15.31,4.62,6.17,8.52,.62,.73,3],
     [-31.47,-19.37,3.97,6.82,6.04,.79,-.28,0],[-36.52,-22.37,4.68,7.34,7.46,.49,-1.33,1],
     [-42.43,-24.71,4.33,7.54,7.82,-.61,-.47,2]
   ]
   for(let [i,[x,z,h,w,d,a,b,s]]of teeth.entries()){
     let v=buttress(x,z,h,w,d,a,b,s,shade[(i+5)%6],i%3===0?1:0,.31+i*.58)
     if(i===0||i===3||i===5||i===8)perched(...v,3.23+.74*R(),1.74,1.47,.22)
     if(i%3!==1)patch(x-.37*w,z+.19*d,3.15,5,1.35)
   }
   fissureFoot(-8.146,4.31,-19.43,-2.58,6.64,2.43,.939)
   fissureFoot(-18.42,-3.82,-25.75,-12.91,6.64,2.63,1.947)
   fissureFoot(-34.43,-16.13,-43.52,-21.47,6.22,3.24,1.739)
   fissureFoot(-9.19,1.12,-5.64,9.37,4.19,1.74,1.713)
   cove(-8.47,7.72,2.32,1.56,6)
   cove(-14.93,4.54,3.12,1.33,6)
   pine(-9.93,localHeight(-9.93,5.62)-.24,5.62,6.93,1.46,1.38,.26)
   contactField(64,58,(x,z)=>{
     const A=max(0,x-1.26,x-z-4.61,z-x-18.5)
     return .49/(1+.16*A*A)*(.72+.19*cos(.42*x)+.11*sin(1.03*z))
   },156,50,46)
   fissureFoot(-3.47,-10.57,-13.17,-23.57,4.62,3.63,.379,22)
   fissureFoot(-14.36,-22.75,-30.32,-36.92,6.22,3.13,3.274,25)
   fissureFoot(4.32,-3.767,6.77,5.79,4.63,2.17,.757,14)
   cove(4.16,.21,1.63,1.37,8)
   cove(6.87,7.16,2.83,1.73,10)
   patch(3.613,5.25,2.02,6,.86)
   patch(-6.36,6.54,2.67,9,1.65)
 }
 finishSite(1790,760)

 // 三溪口. The only water surface is a short piece of the OSM stream; its
 // rendered width and ripples are illustrative. No DEM cutting or walking path.
 begin('三溪口',364880)
 {
   let pts=f['三溪口溪线'].xy.slice(13,19).map(([x,z])=>[x-cx,z-cz])
   let rows=densify(pts,.687)
   const P=[],C=[],UV=[],I=[],count=11
   let color=new T.Color()
   let [[X1,Z1],[X2,Z2]]=f['三溪口桥线段'].xy
   const X=X2-X1,Z=Z2-Z1
   function deckDistance(x,z){
     let x0=x+cx-X1,z0=z+cz-Z1
     let a=max(0,min(1,(x0*X+z0*Z)/(X*X+Z*Z)))
     return hypot(x0-X*a,z0-Z*a)
   }

   const shore=[[],[]],flow=[]
   const rad=(d,t)=>min(1,t*16,(1-t)*16)*(2.49+.46*sin(.217*d)+.38*cos(.314*d+.76)+.181*sin(1.146*d))
   for(let [i,p]of rows.entries()){
      const {x,z,nx,nz,d,t}=p
      const width=rad(d,t),bend=width*(.091*sin(d*.34+1.23)+.066*sin(d*.721)+.032*cos(d*1.71))
      const right=width*(1+.097*sin(d*.673)+.04*cos(d*2.07)),left=width*(1+.078*cos(d*.884)-.072*sin(d*2.09))
      const split=u=>bend+u*(u>0?right:left)
      const channel=u=>[x+nx*split(u),z+nz*split(u)]
      const crest=max(...[-.91,-.63,.07,.53,.93].map(u=>localHeight(...channel(u))))
      flow.push({width,bend,right,left,split,channel,crest})
   }
   for(let [i,p]of rows.entries()){
    const {x,z,nx,nz,d,t}=p,id=P.length/3
    const {width,bend,right,left,split,channel,crest}=flow[i]
    const y=.27*flow[max(0,i-1)].crest+.49*crest+.24*flow[min(flow.length-1,i+1)].crest
    const level=(u,v,l)=>{
      const g=localHeight(u,v),clear=min(1,max(0,(deckDistance(u,v)-1.55)*.47))
      // Fade toward the underside at the crossing. Not a simulation of stage,
      // discharge or flood levels: this short textured ribbon bends with grade.
      return g+.052+clear*min(1.087,max(0,y-g-.017))+.008*sin(d*2.45+l*3.535)
    }
    const shelf=.37+.63*min(1,d*.47,(rows.at(-1).d-d)*.46)
    for(let j=0;j<=count;j++){
     const v=2*j/count-1,[u,w]=channel(v)
     const h=level(u,w,v)
     P.push(u+cx,h+cy,w+cz);UV.push(v,d)
     const shadow=min(1,.468+deckDistance(u,w)*.191)
     color.set(0x214845).lerp(new T.Color(0x56745d),abs(v)**1.6)
     let light=shadow*(.92+.133*R()+.263*sin(d*.272+v*.56)+.139*cos(d*.53-v*3.71))*shelf
     C.push(color.r*light,color.g*light,color.b*light)
     if(i&&j){
       let t0=id+j-1,t1=t0+1,t2=t1-count-1,t3=t0-count-1
       I.push(t3,t0,t1,t3,t1,t2)
     }
    }
    for(let side of [-1,1]){
      const t0=.93+.057*sin(d*.547+side*1.23)+.037*sin(d*1.716)+.029*R()
      const [a,b]=channel(t0*side),water=level(a,b,side)
      const edge=shore[side===1?0:1]
      let safe=min(1,max(0,(deckDistance(a,b)-1.722)*.61),width*.68)
      const tall=(.22+.219*R()+.196*cos(d*.984+side*2.231)+.116*cos(d*.372))*safe
      let bank=[]
      for(let [o,k,c]of [[-.227,-.76,.62],[-.097,-.13,.65],[.008,.106,.68],[.174,.773,.73],[.476,.89,.87],[.74,.49,.76],[.99,.13,.71],[1.46,-.51,.67]]){
        const wing=o*(.92+.18*R()+.087*sin(d*.67))*side
        const u=a+nx*wing,v=b+nz*wing,g=localHeight(u,v)
        const fall=min(1,max(0,(deckDistance(u,v)-1.411)*.92))
        const h=k<0?g+k:min(g+1.68,max(water-.118,g)+tall*k)
        bank.push([u,g+(h-g)*fall-(1-fall)*.466,v,c*(.81+.22*R())])
      }
      edge.push(bank)
    }
   }
   for(let [index,bank] of shore.entries()){
     N.gridRock(bank,index?0x807764:0x898272,{caps:false,seal:false,reverse:index===1})
     for(let i=4;i<bank.length-3;i+=1+Math.floor(3.72*R())){
       const [a,h,b]=bank[i][3],{d,nx,nz}=rows[i],r=.33+.463*R()+.317*sin(d*.219)**2
       if(deckDistance(a,b)<1.926+r||flow[i].width<.77)continue
       const orient=atan2(-nx,nz),lift=.23*r*(R()-.51)
       lump(a,h+lift-.156*r,b,r*(1.341+.38*R()),r*.93,r*1.243,shade[(i+index)%6],orient+R()*.51,.113,0)
       if(i%4===0){
         const [u,y0,w]=bank[i][5]
         brush(u,y0-.15,w,r*(.73+.62*R()),5,.733+.293*R())
       }
       if(i%4===2){
          const [u,y0,w]=bank[i][6]
          const size=.328+.294*R()
          lump(u,y0-.091,w,.927*size,size*.62,size*1.53,0x797264,R()*.64,.097)
       }
     }
   }
   // Flat shoals, scattered within the existing bed, are distinct from
   // stepping stones. Never lay them across the path or bridge envelope.
   for(let k=0;k<17;k++){
      const i=Math.floor((.132+R()*.765)*rows.length)
      let p=rows[i],side=R()-.5
      let [a,b]=flow[i].channel(side*1.28)
      if(deckDistance(a,b)<2.38)continue
      const offset=P[3*(i*(count+1)+Math.round((side*.64+.5)*count))+1]-cy
      let r=.42+.663*R()
      lump(a,offset-.074,b,r*1.121,r*.507,r,0x776f60,dotAngle(p),.042,0,true)
   }
   function dotAngle(p){return atan2(p.nz,p.nx)}
   if(P.length){
     const g=new T.BufferGeometry()
     for(let [id,v,k]of [['position',P,3],['uv',UV,2],['color',C,3]])g.setAttribute(id,new T.Float32BufferAttribute(v,k))
     g.setIndex(I);g.computeVertexNormals();g.computeBoundingSphere()
     let surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.363,metalness:.034,side:T.DoubleSide,transparent:true,depthWrite:false})
     surface.name='三溪口 · 近岸涟漪示意'
     surface.customProgramCacheKey=()=> 'hs-landmarks-creek-2'
     surface.onBeforeCompile=s=>{
       s.vertexShader='varying vec2 hsStream;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nhsStream=uv;')
       s.fragmentShader='varying vec2 hsStream;\n'+s.fragmentShader.replace('#include <color_fragment>',[
        '#include <color_fragment>',
        'float dk=hsStream.y,vk=hsStream.x;',
        'float e=sin(dk*.814+vk*3.2)+.415*sin(dk*2.542+vk*7.22);',
        'float s=sin(4.472*dk-3.517*vk+.691*e)+.21*cos(3.172*dk+11.36*vk);',
        'float t=sin(12.135*dk+4.367*vk-1.794*s+.54*sin(43.27*vk+2.141*e));',
        'float j=sin(31.26*dk+sin(vk*24.136+s)-1.42*t+1.77*e);',
        'float bank=abs(vk);',
        'float kEdge=1.-smoothstep(.778+.043*e-.017*s,.999,bank);',
        'float kUv=length(fwidth(hsStream)),nearField=1.-smoothstep(.101,.316,kUv);',
        'float kFoam=smoothstep(.482,.944,.23*s+.439*t+.328*j+.17*e)*(.36+.64*smoothstep(.25,.98,bank));',
        'float kSun=pow(max(0.,1.-abs(.62*t+.347*s+.06*j)),14.7)*smoothstep(.383,.898,.53+.46*j);',
        'float kWet=pow(clamp(bank,0.,1.),3.67);',
        'diffuseColor.rgb*=.994+.146*s+.091*t+(.09*j+.166*kWet)*nearField;',
        'diffuseColor.rgb+=vec3(.032,.046,.051)*(s*.31+.52)*(1.-.41*kWet);',
        'diffuseColor.rgb+=vec3(.199,.212,.191)*kFoam*(.423+.577*nearField);',
        'diffuseColor.a*=kEdge*.946;'
       ].join('\n')).replace('#include <normal_fragment_maps>',[
        '#include <normal_fragment_maps>',
        'normal=normalize(normal+vec3(.101*t,.053*s,.065*j)*(.43+.57*nearField));'
       ].join('\n')).replace('#include <emissivemap_fragment>',[
        '#include <emissivemap_fragment>',
        'float aperture=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);',
        'totalEmissiveRadiance+=vec3(.289,.384,.467)*aperture*(.66+.18*s-.28*kWet);',
        'totalEmissiveRadiance+=vec3(.318,.346,.306)*(kSun+.312*kFoam)*nearField;'
       ].join('\n'))
     }
     let obj=new T.Mesh(g,surface);obj.name='三溪口 · 山涧水纹';obj.userData.landmark=name
     obj.receiveShadow=true;sights.add(obj);register(obj,713)
   }
   for(let [x,z,r,h,n]of [[-5.71,9.42,5.54,1.29,17],[10.3,1.73,4.21,1.41,11],[15.1,4.89,3.39,1.41,10],[3.91,29.75,6.46,1.78,13],[26.17,13.73,5.67,2.31,12],[-8.77,31.79,6.41,1.7,11]]){
     cove(x,z,r,h,n)
     patch(x,z,r*.72,6,1.13)
   }
   let a=buttress(-6.23,10.76,4.23,7.61,6.29,-1.08,.38,3,0x948879,1,.41)
   perched(...a,6.27,.18,1.38,.03)
   let b=buttress(26.18,6.91,7.21,8.42,7.32,-1.16,.51,1,0x8a8379,1,.17)
   perched(...b,6.77,.56,1.23,.41)
   pine(10.29,localHeight(10.29,2.11),2.11,9.46,1.136,1.27,.03)
   pine(22.43,localHeight(22.43,24.93),24.93,7.13,.91,1.34,.23)
   pine(-4.11,localHeight(-4.11,33.71),33.71,8.18,1.37,1.17,.2)
   pine(8.32,localHeight(8.32,35.41),35.41,6.21,2.91,1.16,.02)
 }
 finishSite(1170,589)

 // UI furniture, deliberately distinct from the site models. The Tianhai annex & east
 // complex use existing mapped footprints. The other 11 pins describe
 // a map location; no inferred gates, toilet doors, transfer lanes, or paths.
 // Digital map legend: ink enamel, champagne edge, local timber ribs, cloud motif.
 // The atlas reserves margins for mip filtering and uses one texture for 13 pairs.
 const icons=[
   ['黄山西大门',0, .35,3.56, 0,0],
   ['黄山北大门',0,-.76,3.56, 0,0],
   ['黄山南大门',0,-.68,3.56, 0,0],
   ['黄山东大门',0, .55,3.56, 0,0],
   ['东门游客中心',1,.18,2.84,0,0],
   ['前山登山步道',2, .12,2.06,2.39,0],
   ['后山登山步道',2,-1.09,2.06,0,2.39],
   ['北门登山步道',2,-.62,2.06,-2.38,0],
   ['北海公厕',3,-.51,1.63,0,0],
   ['排云公厕',3,-.21,1.63,0,0],
   ['云谷上站公厕',3,-.15,1.63,0,0],
   ['玉屏公厕',3,-.68,1.55,0,0],
   ['天海公厕',3,.623,2.36,0,0]
 ]
 function iconSheet(){
   if(typeof document==='undefined')return
   const sheet=document.createElement('canvas'),w=384,h=192
   sheet.width=w*4;sheet.height=h*4
   const c=sheet.getContext('2d')
   for(let [i,[title,kind]] of icons.entries()){
     c.save();c.translate(i%4*w,Math.floor(i/4)*h);c.beginPath();c.rect(0,0,w,h);c.clip()
     const night=['#353633','#163c31','#3f2d2b','#1b3d4d'][i]||['#193535','#203e44','#24453f','#234550'][kind]
     const sky=c.createLinearGradient(0,0,116,h)
     sky.addColorStop(0,night);sky.addColorStop(.87,['#201e1d','#0d2720','#261818','#0e2332'][i]||(kind===3?'#0c2831':'#142722'))
     c.fillStyle=sky;c.fillRect(0,0,w,h)
     // Tinted topographic strokes. No map or navigation data in this ornament.
     c.lineJoin='round';c.lineCap='round'
     for(let j=0;j<13;j++){
       c.strokeStyle='rgba(198,219,196,.104)';c.lineWidth=1
       c.beginPath();c.moveTo(w+9,23+j*7.6)
       c.bezierCurveTo(318,5+j*8.6,350,58+j*9.23,284,93+j*7.5)
       c.bezierCurveTo(219,122+j*5.7,135,117+j*5.37,84,h+j*4)
       c.stroke()
     }
     const warm=['#efc196','#d8dfa2','#ffd6a9','#f2cf7d'][i]||'#f0d593',cream='#fff9e3'
     c.fillStyle=warm;c.fillRect(24,33,23,3);c.fillRect(107,30,1.5,129)
     c.font='600 15px "Noto Sans CJK SC",sans-serif';c.textAlign='left';c.textBaseline='middle'
     c.fillText('地 图 标 记',127,41)
     c.strokeStyle=cream;c.lineWidth=4.6;c.beginPath()
     if(i===0){
       c.moveTo(28,66);c.lineTo(46,82);c.lineTo(49,105);c.lineTo(59,119)
       c.moveTo(68,106);c.lineTo(72,85);c.lineTo(83,78);c.lineTo(91,63);c.stroke()
       c.strokeStyle=warm;c.lineWidth=2.4;c.beginPath()
       c.moveTo(54,73);c.lineTo(62,88);c.lineTo(67,80);c.stroke()
     }else if(i===1){
       c.moveTo(57,116);c.lineTo(62,97);c.lineTo(57,71);c.moveTo(60,102);c.lineTo(35,90)
       c.moveTo(61,92);c.lineTo(78,83);c.stroke();c.strokeStyle=warm;c.beginPath()
       c.moveTo(27,89);c.quadraticCurveTo(38,79,48,90)
       c.moveTo(68,85);c.quadraticCurveTo(79,73,90,81)
       c.moveTo(41,76);c.quadraticCurveTo(58,61,70,69)
       c.moveTo(36,119);c.lineTo(84,119);c.stroke()
     }else if(i===2){
       c.moveTo(30,77);c.lineTo(61,65);c.lineTo(91,77)
       c.moveTo(39,82);c.lineTo(39,118);c.lineTo(81,118);c.lineTo(81,82);c.stroke()
       c.strokeStyle=warm;c.beginPath();c.moveTo(52,104);c.lineTo(52,94);c.lineTo(68,94);c.lineTo(68,104);c.stroke()
     }else if(kind===0){
       c.moveTo(28,116);c.lineTo(54,66);c.lineTo(74,102);c.lineTo(82,88);c.lineTo(90,105)
       c.moveTo(45,84);c.lineTo(58,92);c.lineTo(64,85)
       c.moveTo(46,118);c.lineTo(90,118);c.stroke()
       c.fillStyle=warm;c.beginPath();c.arc(83,66,7,0,tau);c.fill()
     }else if(kind===1){
       c.arc(61,94,30,0,tau);c.stroke()
       c.fillStyle=warm;c.beginPath();c.arc(61,80,3.9,0,tau);c.fill()
       c.beginPath();c.moveTo(61,92);c.lineTo(61,108);c.stroke()
     }else if(kind===2){
       c.moveTo(28,122);c.lineTo(46,122);c.lineTo(46,110);c.lineTo(61,110);c.lineTo(61,98);c.lineTo(84,98);c.stroke()
       c.strokeStyle=warm;c.beginPath();c.moveTo(34,97);c.lineTo(70,64)
       c.stroke()
     }else{
       c.fillStyle=cream;c.font='bold 37px Arial,sans-serif';c.fillText('WC',29,95,65)
       c.strokeStyle=warm;c.lineWidth=2;c.beginPath();c.moveTo(33,117);c.lineTo(86,117);c.stroke()
     }
     c.fillStyle=cream;c.font='bold 41px "Noto Serif CJK SC",STSong,serif'
     c.fillText(i===3?'黄山东门方向':title,125,93,231)
     c.fillStyle=warm;c.font='500 20px "Noto Sans CJK SC",sans-serif'
     c.fillText(['西门 · 小岭脚','北门 · 松谷','南门 · 汤口','谭家桥 · 交通点'][i]||['景 区 入 口','游 客 服 务','步 道 起 算 点','卫 生 间'][kind],126,144)
     c.restore()
   }
   const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   return new T.MeshStandardMaterial({map,roughness:.76,metalness:.02,emissiveMap:map,emissive:0x45494e})
 }
 const iconMat=iconSheet()
 function printIcon(i,x,y,z,w,turn=0){
   const g=new T.PlaneGeometry(w,.5*w)
   const uv=g.attributes.uv,u=i%4,v=Math.floor(i/4)
   for(let k=0;k<uv.count;k++)uv.setXY(k,(u+.015+uv.getX(k)*.97)*.25,(3-v+.027+uv.getY(k)*.946)*.25)
   const sign=new T.Mesh(g,iconMat)
   sign.position.copy(K.transform(x,y,z));sign.rotation.y=-rot-turn
   sign.userData.landmark=name;sign.userData.cosmetic=true;sign.name=name+' · 地图图例'
   sights.add(sign);register(sign,175)
 }
 const bronze=0x9b7e4f,gold=0xceaf70,pinBack=0x23312f
 function enamel(i,w,y){
   const h=.5*w,d=.078*w
   B(0,y,0,w+.16,h+.16,d,pinBack,iron)
   B(0,y+h/2+.093,0,w+.225,.051,d+.047,bronze,iron)
   B(0,y-h/2-.087,0,w+.19,.034,d+.024,bronze,iron)
   for(let s of [-1,1]){
     B(s*(w*.5+.052),y,0,.035,h+.111,d+.036,bronze,iron)
     B(0,y,s*(d*.5),w+.028,h+.026,.024,0x203936,iron)
     for(let side of [-1,1]){
       B(0,y+side*(h*.5+.014),s*(d*.5+.014),w+.047,.018,.014,gold,iron)
       B(side*(w*.5+.014),y,s*(d*.5+.014),.018,h+.027,.014,gold,iron)
     }
     if(iconMat)printIcon(i,0,y,s*(d*.5+.016),w,s===1?0:PI)
   }
 }
 function footBoard(index,kind,w){
   let gate=kind<2,b=gate?.71:.47
   let low=min(localHeight(-w/2,0),localHeight(w/2,0),0)
   let high=max(localHeight(-w/2,0),localHeight(w/2,0),0)
   let y=gate?1.92+high*.45:1.52+high*.48
   let foot=gate?.224+high*.73:.144+high*.62
   let W=gate?w+.356:w*.82,leg=gate?.161:.094
   if(gate)rect(0,low-.87,0,W,foot,b,0x655f54,ashlar)
   else{
     // Tapered stone foot pinned to the actual local terrain on both sides.
     // The exposed downhill side is built of staggered masonry, not a hanging
     // plaque or an unreported step in the path.
     let depth=.07+foot-low, levels=max(1,Math.ceil(depth/.237))
     rect(0,low-.91,0,W-.036,foot+.004,b-.096,0x635a50,ashlar,.72)
     const tones=[0x756e60,0x8a806d,0x766957,0x706959,0x8a7863]
     for(let r=0;r<levels;r++){
        let v=foot-.018-r*.221
        const n=2+(r%2),w0=(W+.026*r)/n
        for(let j=0;j<n;j++){
           let x=w0*(j+.5-n*.5)
           B(x,v-.119,0,w0-.009,.214,b-.043+.024*r,tones[(r*3+j*2+index)%5],ashlar,.82)
        }
     }
     for(let s of [-1,1]){
       const X=s*(W*.5-leg-.096)
       B(X,foot+.167,0,.288,.111,b*.73,0x8d806c,granite)
     }
   }
   rect(0,foot-.034,0,W+.069,foot+.075,b+.059,0xb7ae98,granite)
   rect(0,foot+.065,0,W-.123,foot+.138,b-.109,0x554034,timber)
   for(let s of [-1,1]){
     const x=s*(W*.5-leg-.096)
     let top=gate?y+w*.222:y-w*.174
     B(x,(top+foot)*.5,0,leg*1.36,top-foot,leg*1.36,0x68482f,timber)
     B(x,foot+.177,0,leg*1.66,.086,leg*1.66,bronze,iron)
     if(gate)B(x,y-w*.25-.14,0,leg*1.42,.054,leg*1.42,gold,iron)
   }
   if(gate){
     const side=w*.45,Y=y-w*.25
     if(index===0||index===2){
       rect(0,foot+.093,0,2*side+.21,Y,.33,index===0?0x8c8a77:0xb4a18b,ashlar)
       if(index===2)for(let j=-2;j<=2;j++){
         const a=j*.654
         B(a,(Y+foot)*.5,.192,.096,Y-foot,.078,0x625444,timber)
       }
     }else for(let j=-9;j<=9;j++){
        const u=side*j/9
        const c=index===1?(j%2?0x825331:0x614e31):(j%2?0x80553b:0x765239)
        rect(u,foot+.14,0,w*.034,Y,.16,c,timber,.82)
     }
     if(index===1||index===2){
       let h=y+.25*w
       B(0,h+.211,0,w+.431,.152,.433,index===1?0x543b2d:0x373b39,index===1?timber:slate)
       for(let side of [-1,1]){
         B(side*(w*.5+.154),(foot+h)*.5,.01,.13,h-foot+.24,.372,0x725438,timber)
         B(side*(w*.5+.154),h+.247,0,.18,.2,.484,bronze,iron)
       }
       if(index===2){
         for(let i=-17;i<=17;i++){
            let x=i*.123
            rod(V(x,h+.343,-.016),V(x,h+.236,.339),.041,.048,0x4c5553,slate,7,true)
            rod(V(x,h+.343,-.016),V(x,h+.236,-.339),.041,.048,0x4c5553,slate,7,true)
         }
         B(0,h+.372,0,w+.827,.088,.135,0x525c5b,slate)
       }
     }
     B(0,Y-.159,0,w*.926,.063,.2,bronze,iron)
   }
   enamel(index,w,y)
   const envelope=[[W*.5,b*.5],[-W*.5,b*.5],[-W*.5,-b*.5],[W*.5,-b*.5]].map(([x,z])=>{let [u,,v]=N.world(x,0,z);return [u,v]})
   const shadeObj=contact(T,sights,height,envelope,y+w*.25,name+' · 贴地影',null,.76)
   if(shadeObj)register(shadeObj,93)
   if(gate)for(let s of [-1,1]){
     let x=s*(w*.5+1.42),z=-.16-R()*.38,u=localHeight(x,z)
     lump(x,u+.07,z,2.68,.99+.76*R(),1.51,shade[index],R()*1.3,.05,1)
     brush(x-s*.56,u+.417,z,.56,5)
     let a=x-s*.67
     lump(a,localHeight(a,z+.63),z+.63,1.21,.75,1.016,shade[index+1],.1,.16,0)
     patch(x,z+1.17,.81,7,.73)
     cove(x-s*.24,z+1.057,.761,.518,5)
   }
   const slopes=[[.84,1.58],[1.14,1.34],[.86,1.31],[.9,1.62],[1.13,1.43]]
   const pos=gate?[
     [-.53,.66,.71],[.39,.69,.81],[-1.51,.74,.84],[1.44,.93,.71],[0,.95,.46],
     [1.26,1.3,.44],[-1.41,1.34,.38],[-2.04,.83,.68],[2.29,1.56,.77]
   ]:{
     5:[[.78,.57,.56],[.12,.46,.27],[1.39,.03,.79],[1.72,-.16,.6],[1.24,.62,.47]],
     6:[[.64,.49,.56],[.03,.513,.31],[1.27,.46,.78],[-.2,.53,.27],[-.7,.62,.34]],
     7:[[-.54,.39,.69],[-1.26,.37,.89],[.13,.42,.36],[-.84,.82,.38],[-1.4,-.44,.74]],
     10:[[-.58,.4,.44],[.18,.47,.58],[.82,.93,.85],[1.18,-.21,.85],[1.1,.51,.78]],
   }[index]||[[-.77,.38,.57],[.53,.38,.49],[-1.1,.64,.73],[1.21,.19,.66],[.18,.57,.23]]
   for(let [j,[x,z,r]] of pos.entries()){
      const t=localHeight(x,z),q=(R()-.5)*.12
      const [a,b]=slopes[(j+index)%slopes.length]
      lump(x,t+q,z,a*r,r,b*r*.83,shade[(j+index)%6],.57*R(),q*.43)
      if(j!==1)brush(x+.041,t+r*.221,z+.03,r*.574,4,.84)
      let xx=x+.11*R(),zz=z+.239*R()+.143
      brush(xx,localHeight(xx,zz),zz,.276,4,.87)
   }
   contactField(gate?12:5.4,gate?6.2:4.6,(x,z)=>{
     let X=max(0,abs(x)-W*.524),Z=z-.167
     return .607/(1+2.4*X*X+3.27*Z*Z)+.19*max(0,1-.384*abs(z))
   },117,17,12)
   if(gate){
     let s=index%2?-1:1,x=(3.331+R())*s,z=-2.6-R()
     pine(x,localHeight(x,z)-.1,z,4.42+R(),s*.8,.82,-.18*s)
   }
 }
 for(let [i,[label,kind,az,w,X,Z]] of icons.entries()){
   if(!at[label]||label==='天海公厕'||label==='东门游客中心')continue
   begin(label,91933+i)
   mount(cx+X,cz+Z,az)
   footBoard(i,kind,w)
   finishSite(497,269,431)
 }

 // Small Tianhai service building. Polygon: OSM way 705327535, building=yes.
 // No surveyed façade, number of floors, or entrance location in the extract.
 // The map pin marks the vicinity, not a verified door or confirmed opening.
 begin('天海公厕',327535)
 {
   const xy=f['天海服务'].xy
   let Y=cy,heights=xy.map(([x,z])=>height(x,z)-Y),top=max(...heights)+3.42
   for(let [i,[x,z]] of xy.entries()){
     const [u,v]=xy[(i+1)%xy.length],theta=atan2(z-v,x-u),W=hypot(u-x,v-z)
     setup((x+u)*.5,Y,(z+v)*.5,theta)
     const low=Math.min(heights[i],heights[(i+1)%xy.length])-.46
     rect(0,low,-.144,W,1.495,.29,0x7a7467,ashlar,.86)
     rect(0,1.48,-.166,W,top,.296,0xc8bfaa,plaster)
     B(0,1.498,.015,W+.06,.086,.105,0x898174,granite)
     B(0,top-.173,.047,W+.06,.22,.18,0x71523a,timber,.8)
     B(-W*.5,top*.5+.29,-.052,.132,top-.42,.25,0x684a37,timber)
     const n=Math.max(1,Math.floor((W-.26)/1.4)),w=(W-.36)/n
     for(let j=0;j<n;j++){
       const a=(j-(n-1)*.5)*w
       if(i===0&&Math.abs(a)<1.3)continue
       panel(a,2.893,.019,w-.221,1.244,soots[floorColour(i+j)],glass)
       for(let k=-3;k<4;k++)B(a,2.893+k*.183,.088,w-.177,.088,.166,0x61412e,timber)
       B(a,2.177,.059,w-.149,.084,.183,0x918776,granite)
     }
     if(i===0){
       B(0,2.751,.008,3.211,1.585,.144,0x473b31,timber)
       setup((x+u)*.5-.153*sin(theta),Y,(z+v)*.5+.153*cos(theta),theta)
       enamel(12,icons[12][3],2.752)
     }else{
       let a=W*.5-.211
       let bot=localHeight(a,.166)-.11
       post(a,(top+bot)/2,.133,.046,top-bot,0x50483d,iron,8)
       for(let j=0;j<2;j++)post(a,j*1.24+2.56,.132,.067,.073,bronze,iron,8)
     }
   }
   const [X,Z]=at[name]
   setup(X,Y,Z,.623)
   B(-2.634,top-.19,-3.011,10.304,.223,5.33,0x554331,timber)
   B(-.138,top-.23,2.088,5.317,.292,5.051,0x554331,timber)
   roof(K,-2.627,top,-3.011,11.09,6.247,1.74,0x4c5958,.08)
   setup(X-.131*cos(.623)-1.844*sin(.623),Y,Z-.131*sin(.623)+1.844*cos(.623),.623+PI/2)
   roof(K,0,top-.05,0,6.51,6.158,1.31,0x4c5958,.08)
   const shadeObj=contact(T,sights,height,xy,5.77,name+' · 基础影',null,.62)
   if(shadeObj)register(shadeObj,193)
   setup(X,Y,Z,.623)
   for(let j=0;j<7;j++){
     let u=-3.91-R()*2.32,v=.649+j*.825
     lump(u,localHeight(u,v)-.09,v,1.61,1.55,.9,shade[j%6],.54,.11)
     brush(u-.25,localHeight(u,v)+.22,v,.77,6)
   }
 }
 finishSite(727,355,913)

 // East visitor centre · OSM way 1265451250, v2. The outer podium follows
 // all 20 unique corners without modifying the terrain. The architects' folded
 // stone ribs, inset glazing, timber screen and ceremonial crossbeam are motifs
 // interpreted from published design views and opening photographs, not surveyed
 // interiors, entrances, floors, ticket lines, or any connecting footway.
 // u: north, v: east. Axes rotated within this model only.
 begin('东门游客中心',1265451250)
 {
   const X=8280,Z=-620,Y=315.8,home=-PI/2
   const base=()=>setup(X,Y,Z,home)
   base()
   const outline=f['东门游客中心'].xy
   const P=outline.map(([x,z])=>[Z-z,x-X])
   const q=(x,y,z)=>V(x,y,z)
   const ivory=0xd9d4c6,bone=0xc1baaa,pale=0xc8c4b7,lin=0x998e7c,clove=0x73533c,metal=0x564e45
   const cuts=[-88,-46,-29,-16,17,51,70,97]
   const deck=v=>v<-46?1.84:v<-29?1.84-1.06*(v+46)/17:v<-16?.78-.78*(v+29)/13:v<17?0:v<51?-3.16*(v-17)/34:v<70?-3.16-1.11*(v-51)/19:-4.27
   const clip=(pts,L,greater)=>{
     const inside=v=>greater?v>=L:v<=L
     let out=[]
     const add=([x,z])=>{if(!out.length||hypot(out.at(-1)[0]-x,out.at(-1)[1]-z)>.00002)out.push([x,z])}
     for(let i=0;i<pts.length;i++){
       const [x,z]=pts[i],[u,v]=pts[(i+1)%pts.length],a=inside(z),b=inside(v)
       if(a)add([x,z])
       if(a!==b)add([lerp(x,u,(L-z)/(v-z)),L])
     }
     if(out.length>1&&hypot(out[0][0]-out.at(-1)[0],out[0][1]-out.at(-1)[1])<.00002)out.pop()
     return out
   }
   // Piecewise floor plate, clipped exactly at the grading knots. Texture
   // coordinates remain continuous across each facet (not across the whole map).
   const floorAt=([u,v])=>q(u,deck(v),v)
   const plan=T.ShapeUtils.triangulateShape(P.map(([u,v])=>new T.Vector2(u,v)),[])
   for(let ids of plan){
     for(let k=1;k<cuts.length;k++){
       const poly=clip(clip(ids.map(i=>P[i]),cuts[k-1],true),cuts[k],false)
       for(let j=2;j<poly.length;j++){
         const a=floorAt(poly[0]),b=floorAt(poly[j-1]),c=floorAt(poly[j])
         const dir=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)
         if(abs(dir)>.0001)tri(a,dir>0?b:c,dir>0?c:b,0xbeb7a9,paving,.97)
       }
     }
   }
   // Panelled lower volume embedded into the coarse source surface. It never
   // cuts the DEM. Recessed shadow bands modulate the high north-east edge.
   for(let [i,[x,z]]of P.entries()){
     const [X2,Z2]=P[(i+1)%P.length],dx=X2-x,dz=Z2-z,L=hypot(dx,dz)
     const n=Math.ceil(L/3.4),stops=Array.from({length:n+1},(_,j)=>j/n)
     if(abs(dz)>.001)for(let v of cuts){let h=(v-z)/dz;if(h>0&&h<1)stops.push(h)}
     stops.sort((a,b)=>a-b)
     const point=(t,dh,e=0)=>q(x+dx*t-dz*e/L,deck(z+dz*t)+dh,z+dz*t+dx*e/L)
     for(let j=1;j<stops.length;j++){
       let a=stops[j-1],b=stops[j]
       if((b-a)*L<.0005)continue
       const A=point(a,0),B2=point(b,0)
       const low=Math.min(localHeight(A.x,A.z)-A.y,localHeight(B2.x,B2.z)-B2.y)-.77
       const face=(l,h,e,c,k,oc=1,u=a,v=b)=>quad(point(u,l,e),point(v,l,e),point(v,h,e),point(u,h,e),c,k,[u*L,l,v*L,l,v*L,h,u*L,h],oc)
       face(Math.min(low,-.54),-.27,0,0x878376,ashlar,[.69,.67,.93,.95])
       face(-.28,0,.02,pale,granite)
       quad(point(a,0,-.04),point(b,0,-.04),point(b,0,.22),point(a,0,.22),pale,granite)
       face(-.34,0,.219,bone,granite)
       for(let h=-2.1;h-1.49>low+.16;h-=3.955){
         if((b-a)*L<1.43)continue
         const u=a+.166/L,v=b-.166/L
         face(h-1.71,h+.055,.035,0x383c37,timber,.78,u,v)
         for(let k=0;k<=3;k++){
           const y=h-.21-.412*k
           face(y-.123,y,.114,k%2?0x796b58:0x827363,iron,.91,u,v)
         }
         face(h-1.91,h-1.73,.088,0xafa896,granite)
       }
     }
   }
   // A family of white trapezoidal "mountain folds", not generic box roofs.
   // Separate spans preserve expansion seams, bronze returns and green skylights.
   const fold=(a,v,w,d,h,hand=1,count=4,pitch=0)=>{
     let top=deck(v-d*.5)+.23,bottom=deck(v+d*.5)-.16
     const z0=v-d/2,z1=v+d/2
     const profile=(k=0,plus=0)=>{
       let A=[[-.5+.043*k,0],[-.369+.032*k,.757-.095*k],[.232-.043*k,1-.121*k],[.49-.041*k,0]]
       if(hand<0)A=A.reverse().map(([x,y])=>[-x,y])
       return A.map(([x,y])=>[a+x*w,y>0?top+y*h+plus:bottom-.17])
     }
     const P3=([x,y],z)=>q(x,y,z)
     function cladding(points,a0,a1,tone,kind,ao){
       for(let j=1;j<points.length;j++){
         let u=points[j-1],r=points[j]
         quad(P3(u,a0),P3(u,a1),P3(r,a1),P3(r,a0),tone,kind,[u[0]+u[1],a0,u[0]+u[1],a1,r[0]+r[1],a1,r[0]+r[1],a0],ao)
       }
     }
     function rim(A,C,z,tone,kind,oc){
       for(let j=1;j<A.length;j++)quad(P3(A[j-1],z),P3(A[j],z),P3(C[j],z),P3(C[j-1],z),tone,kind,null,oc)
     }
     for(let i=0;i<count;i++){
       const z=z0+i*d/count,D=d/count,accent=(count-i-1)*pitch
       const u=profile(0,accent),r=profile(1,accent),C=profile(.137,accent)
       cladding(u,z+.022,z+D-.022,i%3===0?0xd2cdc3:ivory,granite,[.88,.949,1,.96])
       cladding(C,z-.048,z+D+.04,0x655f54,ashlar,.74)
       cladding(r,z,z+D,0x7b6850,timber,.62)
       const h1=P3(u[1],0),h2=P3(u[2],0)
       const across=(f,k,y=0)=>h1.clone().lerp(h2,f).add(V(0,y,k))
       if(i>0&&i<count-1||i===0&&count===3){
          const q=z+D*.19,p=z+D*.75
          quad(across(.14,q,.052),across(.14,p,.052),across(.923,p,.052),across(.923,q,.052),0x343e3d,iron)
          for(let j=0;j<9;j++){
             const f=.15+j*.085
             quad(across(f,q+.092,.125),across(f,p-.092,.125),across(f+.082,p-.092,.125),across(f+.082,q+.092,.125),i%2?0x456065:0x526768,glass,[0,0,0,1,1,1,1,0])
          }
       }
       // Alternate thermal seams on the oblique flanks, standing back
       // behind the white folded ribs rather than a flat wall of plaster.
       if(i>0){
          for(let side of [0,2]){
             const M=P3(u[side],0),N=P3(u[side+1],0)
             const out=side===0?-.082:.082
             const span=(t,k,Y=0)=>M.clone().lerp(N,t).add(V(out,Y,k))
             let m=.22*D
             quad(span(.045,z),span(.045,z+m),span(.927,z+m),span(.927,z),0x334c4d,glass,[0,0,1,0,1,1,0,1])
             for(let k=0;k<=4;k++)rod(span(.042,z+k*m/4),span(.932,z+k*m/4),.066,.066,0x91897b,iron,4)
             for(let k=1;k<=5;k++)rod(span(.145*k,z),span(.145*k,z+m),.052,.052,0x5d584d,iron,4)
          }
       }
       if(i===0)rim(u,r,z-.014,pale,granite,.84)
       rim(u,r,z+D+.024,i+1===count?ivory:bone,granite,1)
       if(i+1<count&&pitch>.05){
         const next=profile(0,accent-pitch),t=z+D-.016
         tri(P3(u[0],t),P3(u[1],t),P3(next[1],t),lin,ashlar)
         quad(P3(u[1],t),P3(u[2],t),P3(next[2],t),P3(next[1],t),lin,ashlar)
         tri(P3(u[2],t),P3(u[3],t),P3(next[2],t),lin,ashlar)
       }
       for(let j=1;j<u.length-1;j++)rod(P3(u[j],z-.012),P3(u[j],z+D-.013),.083,.083,0xe0ded2,iron,5)
     }
     const C=profile(.93)
     cladding(C,z0+.46,z1-.47,0x6c6860,iron,.8)
     function section(z,dir,ret){
       const G=profile(.888,ret),x1=G[0][0],x2=G[3][0]
       const pick=x=>{
          let j=x<G[1][0]?0:x<G[2][0]?1:2
          return lerp(G[j][1],G[j+1][1],(x-G[j][0])/(G[j+1][0]-G[j][0]))
       }
       const n=Math.ceil((x2-x1)/1.46)
       let stops=Array.from({length:n+1},(_,i)=>lerp(x1,x2,i/n)).concat([G[1][0],G[2][0]]).sort((a,b)=>a-b)
       for(let i=1;i<stops.length;i++){
         const x=stops[i-1],u=stops[i],width=u-x
         if(width<.009)continue
         const ys=pick(x),ye=pick(u),yb=bottom-.17
         const l=q(x,yb,z),r=q(u,yb,z),s=q(u,ye,z),t=q(x,ys,z)
         const shade=([0x2a4147,0x334647,0x324747,0x3a4c4d,0x3a4847,0x41504e])[Math.floor(R()*6)]
         if(abs(ys-yb)<.003)tri(l,r,s,shade,glass)
         else if(abs(ye-yb)<.003)tri(l,s,t,shade,glass)
         else quad(l,r,s,t,shade,glass,[0,0,1,0,1,1,0,1],[.58,.54,.94,.64])
         if(i>1&&width>.21){
           rect(x,yb,z+dir*.184,.15,ys,.43,i%2?clove:0x855837,timber)
           rect(x,yb,z+dir*.405,.024,ys,.024,0xbd9161,iron)
         }
         for(let y=top+4.02;y<min(ys,ye)-.086;y+=3.93)
            B((u+x)*.5,y,z+dir*.041,width+.014,.13,.12,0x514b40,iron,.74)
       }
       for(let j=1;j<G.length;j++)rod(P3(G[j-1],z+dir*.14),P3(G[j],z+dir*.14),.134,.134,0x5d4b3c,iron,5)
     }
     section(z1-1.23,1,0);section(z0+1.18,-1,pitch*(count-1))
     rect(a,bottom-.86,v,w*.855,top+.02,d-.13,lin,ashlar)
   }
   // Terraced blocks on the north, southwest and southeast of the platform.
   fold(60.6,71.15,42.5,37.77,15.8,1,3,.52)
   fold(65.9,34.86,46,33.88,20.67,1,4,.56)
   fold(71.5,1.15,38.2,31.05,17.67,1,3,.51)
   fold(68.6,-25.59,37.2,20.7,14.08,1,2,.26)
   fold(77.49,-56.31,41.21,39.39,18.68,1,4,.46)
   fold(-80.93,70.26,41.47,37.16,14.23,1,3,.45)
   fold(-60.48,-52.43,53.81,44.3,20.13,1,4,.43)
   fold(-43.1,-17.86,49.4,23.36,16.01,1,3,.62)
   detail(' · 折峰石幕',2340)

   // Central timber comb and stone ribbon. Site title is newly typeset,
   // with no use of the original sign lettering or photographic textures.
   const beamZ=47.18,beamY=deck(beamZ)+7.56
   for(let i=-25;i<=25;i++){
     let d=abs(i),x=-4.4+i*1.714,w=d>=15?.437:.284
     let low=d>=17?deck(beamZ)-.39:beamY-(d>12?3.897:d>8?2.862:1.884)
     rect(x,low,beamZ,w,beamY+.056,.767,i%3?0x855029:0x96613b,timber)
     rect(x-w*.36,low+.024,beamZ+.39,.064,beamY+.026,.08,0xbf8354,iron)
   }
   B(-4.4,beamY+.61,beamZ,91.97,1.433,1.931,ivory,granite)
   B(-4.4,beamY-.091,beamZ,92.07,.117,2.038,metal,iron)
   B(-4.4,beamY+1.379,beamZ,92.349,.11,2.282,bone,iron)
   B(-4.4,beamY-1.88,beamZ+.03,31.3,.379,.726,clove,timber)
   for(let s of [-1,1]){
      B(-4.4+s*18.31,beamY-2.821,beamZ+.03,8.773,.379,.77,clove,timber)
      B(-4.4+s*23.016,beamY-3.771,beamZ+.03,5.824,.379,.77,clove,timber)
      B(-4.4+s*34.403,beamY-5.76,beamZ+.03,19.383,.379,.77,clove,timber)
      for(let d of [23.74,32.3,41.24]){
        let x=-4.4+s*d
        rect(x,deck(beamZ)-.33,beamZ,.673,beamY,1.53,0x734727,timber)
        rect(x,deck(beamZ)-.513,beamZ,.855,deck(beamZ)+.531,1.746,0x726654,ashlar)
      }
      let a=-4.4+s*4.03
      for(let j of [-1,1])B(a+j*1.05,beamY+2.23,beamZ+.62,.084,2.22,.128,0x827049,iron)
      badge(s===-1?'黄':'山',a,beamY+3.253,beamZ+.89,4.806,4.61,'ink',0xe9b960,685)
      badge(s===-1?'HUANG':'SHAN',a,beamY+.688,beamZ+1.061,5.522,1.504,'ink',0x977039,420)
   }
   // Dark recesses on the uphill service loggia. Inner decorative space only.
   for(let [x,z,w] of [[-48.13,-2.16,67.6],[21.4,-32.51,54.6],[42.44,-18,7.14]]){
     let h=6.02+deck(z)
     B(x,h,z,w,.794,5.14,pale,granite)
     B(x,h+.53,z,w-.19,.279,4.64,0x647044,leaf)
     B(x,h-2.99,z-2.45,w-.21,5.67,.185,0x39474b,glass,.91)
     for(let i=1;i<5;i++)B(x,h-.48-.146*i,z+2.35,w-.14,.068,.097,0x826040,timber)
     B(x,h-4.63,z-2.312,w-.14,.159,.141,0xbda580,ashlar)
     B(x,h-1.71,z-2.334,w-.14,.097,.115,metal,iron)
     B(x,h-.67,z+2.38,w-.14,.11,.151,metal,iron)
     let count=Math.ceil(w/5.138)
     for(let i=0;i<=count;i++){
       let u=x+(i/count-.5)*(w-.772)
       B(u,h-3.242,z+2.04,.598,6.43,.516,pale,granite,.83)
       B(u,h-3.248,z-1.96,.293,5.87,.287,0x985e37,timber,.77)
       if(i<count)for(let k=1;k<4;k++)B(u+(w-.772)*k/(count*4),h-3.224,z-2.267,.086,5.91,.129,0x664632,timber)
     }
   }
   for(let i=0;i<6;i++){
      let v=54.22+i*2.85
      B(-4.02,deck(v)+.054,v,68.11,.14,.48,i%2?0x939288:0x877e70,granite,.96)
   }
   for(let i=0;i<9;i++){
      let v=28.8+i*1.44
      B(-4.53,deck(v)+.057,v,66.3,.218,.38,0xaa9f8e,granite)
   }
   function court(x,z,w,d,water=false,trees=0){
      const y=deck(z)
      const t=water?.095:.446
      B(x,y+t*.34-.29,z,w,.86+t*.58,d,water?0x7c837f:0x998d7a,granite)
      B(x,y+t+.201,z,w-.43,.156,d-.38,water?0x376261:0x567034,water?glass:leaf,.93)
      for(let s of [-1,1]){
         B(x,y+t+.241,z+s*(d-.15)*.5,w,.133,.224,pale,granite)
         B(x+s*(w-.15)*.5,y+t+.241,z,.19,.133,d,pale,granite)
      }
      if(water){
        for(let i=0;i<7;i++){
           let a=x+(.5-R())*(w-.92),b=z+(.5-R())*(d-.94)
           B(a,y+t+.29,b,.22+R()*1.29,.037,.072,0x74999d,glass)
        }
      }else{
        let n=Math.min(12,Math.floor(w*1.36))
        for(let i=0;i<n;i++){
           let u=x+(i+.5-n/2)*(w-.55)/n
           brush(u,y+t+.21,z+.23*sin(i*2.67),min(.97,d*.57)*(.71+R()*.61),3,.91)
        }
        for(let i=0;i<trees;i++){
           let u=x+(i+.5-trees/2)*w/trees
           pine(u,y+t+.21,z,2.55+R()*2.86,-.48+R()*2,.96,-.28+R()*.51)
        }
      }
   }
   court(-44,76.3,22.8,7.92,true);court(21,76.3,30.16,7.92,true)
   court(-30.41,17.3,18.9,4.82,false,3)
   court(-51.4,10.3,14.36,5.31,false,2)
   court(-69.5,24.1,20,5.87,false,3)
   court(-63.31,38.7,19.89,5.22,false,3)
   court(18.8,1.14,19.74,4.02,false,2)
   court(26.4,17.3,16.93,4.37,false,2)
   court(35.44,-22.1,8.1,2.48,false,1)
   court(-4.11,-17.34,18.79,3.78,false,3)
   court(4.8,-41.54,19.3,4.13,false,2)
   court(-46.87,-28.06,19.07,2.55,false,2)
   court(-14.38,-2.77,10.03,2.3,false,1)
   court(-14.42,72.33,8.74,4.23,false,2)
   court(3.1,86.11,12.31,2.38,false,1)
   court(-30.41,86.21,23.11,2.81,false,2)
   court(29.38,86.43,18.04,2.77,false,2)
   court(-8.46,-48.34,27.61,6.8,false,3)
   court(17.4,-49.72,14.84,5.11,false,3)
   // The southern rim and east apron stay within their existing wall band.
   // Split the high retaining face into vents, corner reveals and planted bays.
   for(let j=0;j<=24;j++){
      const x=-108.71+7.921*j,z=91.326+(x+69.6)*.00537
      let g=localHeight(x,z+.86),top=deck(z)-.41
      const rib=j%4===0
      rect(x,g-1.12,z+.148,rib?1.076:.334,top+.142,.806,rib?0xc5bbaa:0x998d7d,ashlar,.8)
      if(j>0){
        let h=top-(j%4===1?1.07:1.17)
        B(x-3.956,h,z+.519,7.87,.648,1.265,lin,granite)
        B(x-3.956,h+.368,z+.67,7.911,.172,1.117,0x787a55,leaf)
        for(let k=0;k<4;k++)brush(x-7.085+k*1.986,h+.321,z+1.034,1.404+R()*.48,4,.79)
      }
      if(j%3!==1)pine(x,localHeight(x,z+5.19)-.44,z+5.19,min(12.7,max(7.6,(top-g)*.84+R()*3.41)),j*.374,1.014,-.28)
      if(j%5===3)pine(x+2.498,localHeight(x+2.498,z+3.711)-.27,z+3.711,6.93,j*.74,.941,.19)
   }
   for(let i=-2;i<=3;i++){
     let x=i*7.924-5.735,z=91.76
     let y=localHeight(x,z)-.91,h=deck(z)-1.37
     if(h-y<2.3)continue
     const P=(s,t)=>V(x+s*4.086,t,z+(h-t)*.213)
     quad(P(-1,h),P(1,h),P(1,y),P(-1,y),i%2?0x39494e:0x3c5156,glass,[0,1,1,1,1,0,0,0])
     for(let s=-.98;s<1;s+=.24)rod(P(s,y),P(s,h),.107,.082,s<-.94?0xc7c2b2:0x7b563a,timber,4,true)
     for(let y0=h-3;y0>y;y0-=3.44)rod(P(-1,y0),P(1,y0),.089,.089,lin,iron,4)
   }
   // Tall columnar lights read as a scale cue in the square; not route markers.
   for(let [x,z] of [[-58.6,13.86],[-21.96,20.56],[18.11,5.29],[41.16,18.68],[-68.62,41.96],[11.46,-14.84],[-61.17,12.22]]){
      const h=deck(z)
      post(x,h+2.09,z,.061,4.78,metal,iron,6)
      B(x,h+4.438,z,.144,.121,.726,lin,iron,.86)
      B(x,h+4.361,z,.124,.068,.592,0xfad8a4,finish.lamp)
   }
   // The explicit "map marker" stands at the exact project point. The plate is
   // separated from the ceremonial façade so it is not mistaken for a gate.
   const [tx,tz]=at['东门游客中心']
   const py=Y+deck(tx-X),w=icons[4][3]
   setup(tx,py,tz,home-.263)
   B(0,.112,0,3.69,.282,.825,lin,ashlar)
   B(0,.269,0,3.81,.114,.845,ivory,granite)
   for(let s of [-1,1]){
     // Keep each post 26.76 mm behind its enamel face, front and back.
     B(s*1.24,1.157,0,.145,1.793,.200,clove,timber)
     B(s*1.24,.43,0,.248,.146,.348,bronze,iron)
   }
   for(let i=-7;i<=7;i++)B(i*.15,.634,0,.086,.677,.104,i%2?0xae7b51:clove,timber)
   enamel(4,w,1.806)
   base()
   const shadeObj=contact(T,sights,height,outline,14.12,name+' · 底座影',null,.72)
   if(shadeObj)register(shadeObj,645)
 }
 finishSite(1565,724,1940)

 // North-west face of Tiandu Peak seen through the Welcoming Pine. The same
 // 30 m DSM determines aspect and relief at every patch; rock fabric is not a
 // surveyed cliff or a summit-height correction. Clear of every sampled tread.
 begin('天都峰',83507)
 name='天都峰 · 西北岩壁'
 {
   const shoulders=[
    [[1134,1891,17,12],[1141,1899,10,16],[1154,1909,14,20],[1164,1922,15,22],[1178,1928,10,16],[1188,1929,10,18],[1195,1947,12,16],[1201,1959,14,17],[1213,1966,17,13]],
    [[1123,1973,16,18],[1116,1981,12,14],[1103,1995,10,18],[1087,2003,14,21],[1069,2009,12,18],[1080,2021,13,14],[1095,2031,18,19]],
    [[1194,2004,14,18],[1206,2001,14,19],[1217,1994,9,20],[1228,1991,9,17],[1243,2006,13,21],[1255,2014,8,19],[1268,2009,9,21],[1281,1998,18,26]],
    [[1284,1943,20,16],[1301,1940,14,18],[1318,1936,12,17],[1330,1921,12,19],[1342,1912,11,16],[1357,1894,15,22],[1369,1905,11,18],[1378,1904,8,16]],
    [[1287,2031,12,12],[1298,2024,15,17],[1304,2011,9,17],[1319,2005,13,22],[1330,1999,10,17],[1341,1990,12,20],[1356,1987,9,18],[1369,1983,12,18],[1384,1972,15,20],[1396,1962,12,17],[1412,1947,14,17],[1429,1944,12,18]]
   ]
   const colours=[0x998f83,0xadaaa0,0x82867f,0xa59d91,0x878985,0x959493]
   let i=0
   for(let band of shoulders)for(let [x,z,w,d] of band){
      i++
      const du=(height(x+7,z)-height(x-7,z))/14,dv=(height(x,z+7)-height(x,z-7))/14
      const theta=atan2(-du,dv),slope=hypot(du,dv)
      if(slope<.422)continue
      mount(x,z,theta)
      const topShift=.327*d,topX=w*(.188*R()-.089)
      const head=min(13.63,max(3.4,localHeight(topX,topShift)+1.32+R()*1.724))
      const heel=min(-.53*d,localHeight(0,-.677*d))-.186
      const seam=i%4===1?.061:.13,p=.54+.258*R()
      slab(0,0,0,[
        [heel-.72*d,.61*w,.514*d,0,-.46*d,.01,.03],
        [heel,.583*w,.497*d,-topX*.77,-.396*d,.042,.078],
        [heel*.506,.56*w,.456*d,-topX*.48,-.27*d,.078,.146],
        [-.39,.53*w,.413*d,topX*.097,-.125*d,.126,.146],
        [head*.452,.476*w,.383*d,topX*.32,.045*d,.101,.141],
        [head*.72,.419*w,.341*d,topX*.61,.125*d,.077,.193],
        [head*.932,.299*w,.239*d,topX*.84,.234*d,.069,.097],
        [head,.124*w,.115*d,topX,topShift,.041,.028]
      ],{shade:colours[(i*5+Math.floor(2*R()))%6],power:p,rough:.069+.027*R(),ring:15+(i%3),steps:2,fracture:seam,bury:true})
      if(i%3!==1){
        let x=w*(i%2?.346:-.303),v=-.493*d,y=localHeight(x,v)
        let e=d*.193,u=w*.183,h=min(13.4,max(4.1,(head-y)*.383))
        slab(x,y,v,[
          [-d*.849,1.46*u,e*1.55,0,-.244*d],
          [-d*.354,1.37*u,e*1.31,0,-.116*d,.06,.11],
          [-.12,u*1.09,e*1.1,-x*.03,-.013*d,.092,.173],
          [h*.67,u,e*.937,-x*.16,.126*d,.136,.114],
          [h*.852,u*.76,e*.79,-x*.24,.174*d,.137,.107],
          [h,u*.36,e*.43,-x*.28,.219*d,.077,.035]
        ],{rough:.094,fracture:.11,ring:12,steps:1,shade:colours[(i*3+1)%6],power:.57,bury:true})
      }
      // Drop each lower rib into a jointed apron following this *same* slope.
      // Warm quartz on top, a cooler grey and slate lichen on the wet toe.
      const facets=[]
      for(let m=-6;m<=6;m++){
        let j=m/6
        const ripple=sin(1.134*m+i*.86)+.53*cos(1.82*m-i*.9)
        const groove=Math.pow(max(0,cos(1.79*m+i*.349)),6)
        const X=w*(j*.72+.061*ripple)
        const proj=.59+.12*ripple-.27*j*j
        let band=[]
        for(let n=0;n<8;n++){
          const u=X+w*((n-3)*.012+.031*sin(i+m+.68*n)),q=n/7
          const v=d*(q*1.25-.99-proj*.57+.047*cos(2.32*m+n*.45))
          const base=localHeight(u,v)
          const taper=min(1,(1-Math.abs(j))*5.4,q*3.57,(1-q)*3.97)
          const h=base+(n===0||n===7||Math.abs(m)===6?-.58:
            taper*(.28+min(w,d)*max(.017,.06+.036*ripple-.041*groove)+.13*cos(n*.8+m*.6)))
          band.push([u,h,v,(.69+.11*q+.083*ripple-.135*groove)*(.72+.28*taper)])
        }
        facets.push(band)
      }
      N.gridRock(facets,i%3===1?0x878883:i%3===0?0x837e76:0x827f78,{reverse:true,caps:false,seal:false})
      if(i%4===1||i===10||i===35){
         const h=2.96+R()*2.59
         pine(topX,head-.12,topShift,h,1.74+i*.31,1.59,.27)
         brush(topX-.34,head-.31,topShift-.36,1.73,4,.75)
      }
   }
 }
 finishSite(1914,810,760)
}
