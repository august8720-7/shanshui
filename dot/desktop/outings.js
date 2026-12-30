// Original stylised visitors for the lake. Coordinates are relative to
// the existing traveller's hip, neck, shoulders and ankle pivots, in metres.
// 【推断】衣着、表情和步态是场景演绎，不对应任何具体游客。
import {Batch} from '../src/mesh.js'
import {sin,cos,TAU,shade,smooth} from '../src/math.js'

const clothes=[
  [0xddd6bf,0x445250,0x764933,0x465f5a],
  [0xb24f3a,0xddd3bb,0x573728,0x34484a],
  [0x3d6469,0x9b8d74,0x624638,0xadb497],
  [0xc8953e,0x345064,0x905d3d,0xeee0b7],
  [0x637fa2,0x403c43,0x542e20,0xbabbaa],
  [0xbd8a77,0x584339,0x43443c,0xe1ca97],
  [0x82917b,0x373e43,0x723c25,0xbbb090]
]
const winter=[0x385a62,0x8c3c3a,0x384b50,0xb07736,0x3b4b68,0x886258,0x646441]
const hands=[0xe7b694,0xe6ab83,0xc5926a,0xf0be98,0xd49f7a,0xe8b590,0xd7a078]
const hair=[0x282329,0x35262a,0x211e1a,0x312625,0x302827,0x423332,0x514e4b]
const sides=[-1,1]
const shell=[.96,1.045,1.0]

// Sew an elliptical garment along its centreline. Each row is height,
// half widths, depth offset and baked value. Normals follow both slopes.
function contour(b,rows,c,n=12,fold=.012){
  for(let i=0;i<rows.length;i++){
    const [y,w,d,z=0,value=1,x=0]=rows[i]
    const a=rows[Math.max(0,i-1)],r=rows[Math.min(i+1,rows.length-1)]
    for(let j=0;j<=n;j++){
      const angle=TAU*j/n,u=sin(angle),v=cos(angle)
      const fluting=fold*(sin(angle*5+y*11.2)+.38*cos(angle*7-y*18.6))
      const scale=1+fluting
      const rise=((a[1]-r[1])*u*u+(a[2]-r[2])*v*v)/Math.max(.0001,r[0]-a[0])
      const inv=1/Math.hypot(1,rise)
      const k=b.vertex([x+w*scale*u,y,z+d*scale*v],[u*inv,rise*inv,v*inv],
        shade(c,value*(1+fluting)),j/n,y)
      if(i&&j)b.ind.push(k-n-2,k-n-1,k,k-n-2,k,k-1)
    }
  }
}
function seam(b,points,r,c){
  for(let j=1;j<points.length;j++)b.tube(points[j-1],points[j],r,r,c,5)
}
function ballCap(b,w,c,v){
  // A continuous low band sits outside the hairline. The panels gather at
  // a stitched button. The bill curves down towards the temples.
  const rim=shade(c,.69),top=shade(c,1.06)
  contour(b,[[.146,.096*w,.104,-.003,.67],[.149,.105*w,.116,-.004,.84],
    [.156,.107*w,.118,-.004],[.167,.107*w,.118,-.004],[.19,.104*w,.115,-.005],
    [.219,.094*w,.103,-.006],[.241,.073*w,.079,-.009],[.256,.038*w,.042,-.014],
    [.261,.003,.004,-.015]],c,20,.007)
  contour(b,[[.149,.106*w,.117,-.004,.72],[.152,.107*w,.119,-.004],
     [.155,.108*w,.119,-.004]],rim,20,.002)
  for(let i=0;i<6;i++){
    const a=TAU*i/6
    const points=[[.163,.107,.119,-.004],[.19,.105,.116,-.005],[.219,.095,.104,-.006],
      [.242,.074,.08,-.009],[.256,.038,.043,-.014],[.261,0,0,-.015]]
    seam(b,points.map(([y,rx,rz,z])=>[rx*w*sin(a),y,z+rz*cos(a)]),.00155,shade(c,.884))
  }
  const base=b.pos.length/3
  for(let j=0;j<=14;j++){
    const t=(j-7)/7,x=.097*t*w,y=.159-.017*t*t
    for(let k=0;k<=2;k++){
      const z=-.058-.068*k+(.007+.034*k)*t*t
      const i=b.vertex([x,y-.003*k+.002*k*(2-k),z],[t*.38,.966,-.056],k===2?rim:c,j/14,k/2)
      if(j&&k)b.ind.push(i-4,i-1,i,i-4,i,i-3,i,i-1,i-4,i-3,i,i-4)
    }
    if(j){
      const point=k=>b.pos.slice((base+k*3+2)*3,(base+k*3+2)*3+3)
      b.tube(point(j-1),point(j),.0032,.0032,shade(c,.84),5)
    }
  }
  b.orb(0,.261,-.015,.012,.006,.012,top,10,4)
  // The back strap sits across the seam instead of intersecting the skull.
  b.box(0,.16,.115,.067*w,.014,.005,rim)
  b.box(.014*w,.16,.119,.014,.016,.004,v===2?0xa29674:0x736457)
}
function spectacles(b,w,c,round){
  for(const s of sides){
    const rim=[]
    for(let k=0;k<=16;k++){
      const t=k/16*TAU,a=sin(t),d=cos(t)
      const x=.036+.0289*a,y=.102+(round?.021:.016)*d*(round?1:1+.38*a*a)
      rim.push([x*s*w,y,-.115+.009*a*a+.009*a])
    }
    seam(b,rim,.00135,c)
    b.tube([.065*s*w,.108,-.097],[.091*s*w,.108,.002],.002,.002,c,6)
  }
  seam(b,[[-.009,.104,-.113],[0,.109,-.116],[.009,.104,-.113]],.002,c)
}
function hairline(b,locks,w,shape,grown){
  const n=28,k=10,part=shape===5?-1:1
  for(let i=0;i<=k;i++)for(let j=0;j<=n;j++){
    const a=j/n*TAU,u=sin(a),v=cos(a),t=i/k
    const side=.5+.5*v,front=smooth(.13,.88,-v)
    const low=.083-.034*v+.023*front+.011*(.5+.5*u*part)-grown*side*side*.034+.008*front*sin(5*a+.58*shape)+.006*side*cos(8*a+shape)
    const f=-.44+2.011*t+.034*sin(4*a+shape)*t*(1-t)
    const strand=(.0028*cos(12*a+3*t)+.0031*sin(7*a-2.4*t+shape))*(1-t)
    const ex=.104*w*(1+.052*t*part*u)+strand
    const z=.111+.006*front+strand
    const shift=.008*part*t*t
    const y=low+(.245+.011*sin(3*a+.7*shape)*cos(f)-low)*sin(t*1.571)
    const r=Math.max(0,cos(f))*(1+.014*(1.-front))
    const highlight=.83+.31*sin(a*7+t*3+shape)+.163*cos(a*10-t*2.17)+.24*smooth(0,.9,t)
    const idx=b.vertex([ex*u*r+shift,y,.003+v*z*r],
      [u*cos(f),sin(f),v*cos(f)],shade(locks,highlight),j/n,t)
    if(i&&j)b.ind.push(idx-n-2,idx-n-1,idx,idx-n-2,idx,idx-1)
  }
}
function bareHand(b,side,skin){
  // Four fingers bend towards the palm. The thumb opposes on the inside.
  const shadeSide=shade(skin,.89)
  contour(b,[[-.308,.018,.034,-.008,.74],[-.295,.023,.041,-.006],
    [-.268,.026,.043,-.003],[-.244,.024,.031,-.003,.85],[-.229,.029,.032,-.004,.78]],skin,11,0)
  for(let k=0;k<4;k++){
    const z=-.036+.018*k,l=[.051,.059,.055,.042][k]
    const root=[.004*side,-.291,z],mid=[-.003*side,-.29-l*.61,z+.001],tip=[-.016*side,-.29-l,z+.003]
    b.tube(root,mid,.012,.0098,shadeSide,7)
    b.tube(mid,tip,.0098,.0084,skin,7,true)
    b.orb(...tip,.0084,.0082,.0084,skin,6,4)
  }
  b.tube([-.012*side,-.252,-.019],[-.023*side,-.281,-.046],.014,.012,skin,8,true)
  b.orb(-.024*side,-.286,-.046,.01,.018,.013,skin,7,4)
}
function portrait(b,look,v){
  const skin=hands[look],locks=hair[look],style=(look+v*3)%7,cap=style===4||style===2&&v!==1
  const w=[1,.951,1.052][v]*(1+.031*cos(look*2.9))
  const lean=look%2?.923:1.01
  contour(b,[
    [-.002,.019,.034,-.049,.71],[.008,.046*lean,.052,-.042,.83],[.025,.057*lean,.067,-.031,.92],[.041,.066*lean,.078,-.022,.95],
    [.063,.077,.089,-.017],[.084,.084,.093,-.015],[.095,.086,.094,-.014],
    [.111,.084,.094,-.011,.89],[.128,.088,.096,-.011,.98],[.158,.08,.086,-.007,.93],
    [.18,.063,.066,-.006,.82],[.202,.034,.042],[.211,.002,.002]
  ].map(([y,a,...rest])=>[y,a*w,...rest]),skin,18,0)
  const dark=shade(locks,.64)
  contour(b,[[-.062,.047,.044,.004,.64],[-.04,.052,.052,.003,.68],[-.009,.051,.053,.001,.77],
    [.014,.056,.058,.001,.85],[.037,.062,.063,.001,.91],[.075,.062,.061,.004,.75]],skin,14,.001)
  for(const s of sides){
    const x=s*w
    b.orb(.085*x,.082,.001,.012,.024,.014,skin,6,4)
    b.orb(.034*x,.101,-.10,.014,.006,.0056,0xefe3c8,8,4)
    b.orb(.033*x,.102,-.105,.0072,.0059,.004,0x342d28,8,4)
    b.orb(.031*x,.104,-.108,.0018,.0017,.0012,0xf2ead4,6,3)
    seam(b,[[.019*x,.102,-.106],[.034*x,.108,-.107],[.048*x,.103,-.096]],.0017,dark)
    seam(b,[[.018*x,.119,-.106],[.034*x,.122,-.101],[.056*x,.117,-.086]],.0026,dark)
    b.orb(.081*x,.131,-.021,.011,.032,.038,locks,8,5)
    seam(b,[[.013*x,.119,-.106],[.031*x,.123,-.103],[.052*x,.118,-.086]],.0017,dark)
  }
  if(style===6||v===1&&style===2)spectacles(b,w,style===6?0x4c3c38:0x352d2a,v===1)
  b.tube([0,.115,-.102],[0,.079,-.111],.0046,.0094,shade(skin,.934),9,true)
  b.orb(0,.079,-.111,.0108,.0059,.0088,shade(skin,1.027),10,6)
  const smile=sin(look+1.7*v)*.002
  seam(b,[[-.021,.05+smile,-.101],[0,.046,-.105],[.021,.05+smile,-.101]],.00165,0x864a43)
  b.orb(0,.0435,-.104,.012,.0019,.0017,0xb97966,8,4)
  const covered=cap||style===0
  if(covered){
    b.orb(0,.125,.032,.093*w,.092,.071,locks,16,8)
    b.orb(0,.166,-.004,.093*w,.057,.105,locks,16,8)
    b.orb(-.04,.151,-.071,.051,.022,.04,locks,10,5,.29)
  }else hairline(b,locks,w,style,style===5?1:0)
  const tied=style===1||style===3||style===5
  if(tied){
    b.orb(0,.089,.078,.083,.117,.062,locks,12,6)
    if(style===1)b.orb(.014,.176,.113,.054,.05,.055,locks,10,6)
    else{
      b.tube([0,.133,.112],[.009,-.038,.149],.043,.05,locks,9,true)
      b.orb(0,.115,.121,.046,.018,.043,0x8c513b,9,4)
    }
  }else if(cap){
    ballCap(b,w,style===2?(v===2?0x6e7575:0x514944):0xbb7853,v)
  }else if(style===0){
    const straw=0xddc295
    contour(b,[[.154,.116,.123],[.158,.174,.177,0,.71],[.164,.177,.183],
      [.17,.115,.126],[.218,.11,.115],[.246,.098,.096],[.25,.003,.003]],straw,22,.023)
    b.post(0,.175,0,.126,.017,0x64534b,.122,17)
  }
}
function jacket(b,look,v,season){
  const [shirt,,leather,trim]=clothes[look],cold=season==='winter'
  const mode=(look+2*v)%4,style=look+v*7
  const c=shade(cold?winter[look]:shirt,shell[v])
  const hem=cold?-.127:mode===1?-.088:-.046
  const volume=(cold?1.12:1)*(look%2?.956:1.017)
  const row=[[hem-.012,.173,.113,0,.63],[hem-.008,.211,.135,0,.79],[hem+.008,.207,.137,0,.91],[hem+.042,.194,.133],
    [.088,.181,.121,0,.95],[.113,.179,.118,0,.86],[.126,.175,.114],
    [.196,.16,.109],[.28,.174,.121,-.005],[.339,.188,.128,-.006],
    [.417,.198,.117,0,1.05],[.455,.21,.107],[.484,.204,.099],
    [.509,.169,.087],[.535,.108,.077],[.546,.078,.07,0,.77]]
  contour(b,row.map(([y,w,d,...x])=>[y,w*volume,d*volume,...x]),c,16,.021)
  contour(b,[[.51,.061,.062],[.542,.054,.053,0,.71],[.555,.049,.047,0,.77]],hands[look],14,0)
  if(cold||mode===3){
    contour(b,[[.477,.107,.109,0,.62],[.506,.124,.12,-.006],[.53,.116,.116,-.01,.77],
      [.565,.11,.109,0,1.07],[.59,.087,.077,0,.84]],trim,14,.051)
    contour(b,[[.279,.034,.011,-.127,.8,.033],[.286,.039,.014,-.131,.98,.03],
      [.338,.041,.012,-.137,1,.026],[.412,.042,.016,-.125,.96,.006],
      [.513,.04,.018,-.112,.88,-.043],[.54,.033,.019,-.112,.89,-.067]],trim,10,.041)
    for(let i=-2;i<=2;i++)b.tube([.033+.013*i,.287,-.128],[.031+.014*i,.252+.006*(i%2),-.127],.003,.0024,trim,4)
  }else{
    contour(b,[[.494,.108,.091],[.524,.095,.085],[.547,.09,.084,0,.73],
      [.556,.077,.077],[.549,.058,.062]],mode===2?trim:shade(c,.73),12)
  }
  if(mode!==2){
    const line=row.slice(1,13).map(([y,,d,z=0])=>[.005,y,z-d*volume-.005])
    seam(b,line,.0044,shade(c,.61))
    if(mode===1){
      for(const pt of line.filter((_,i)=>i%3===1))b.orb(...pt,.009,.009,.006,trim,6,4)
    }else b.box(.006,.394,-.132*volume,.011,.041,.008,0xb7a174)
  }
  const stitch=shade(c,.84)
  seam(b,[[-.152*volume,.421,.079*volume],[-.064*volume,.407,.117*volume],
    [.06*volume,.407,.117*volume],[.154*volume,.421,.08*volume]],.0028,stitch)
  if(style%3===1){
    // A small satchel, with a curved strap going over a single shoulder.
    seam(b,[[-.142,.107,.147],[-.074,.206,.124],[.057,.39,.13],[.122,.486,.083],
      [.125,.524,.041],[.121,.526,-.028],[.096,.467,-.113],[.03,.343,-.147],
      [-.10,.136,-.123],[-.17,.09,-.052],[-.191,.077,.036],[-.158,.092,.104]],.013,leather)
    contour(b,[[-.044,.06,.047,.147,.64,-.135],[-.026,.094,.053,.145,.86,-.136],
      [.084,.097,.054,.142,1,-.138],[.113,.088,.048,.143,1.06,-.139],
      [.123,.058,.038,.145,.92,-.142]],leather,14,.025)
    b.box(-.138,.071,.19,.153,.073,.022,shade(leather,.88))
    b.box(-.14,.039,.203,.021,.032,.009,0xc49754)
  }else if(style%3===0){
    const bag=look%2?trim:leather,edge=shade(bag,.64)
    for(const s of sides){
      seam(b,[[s*.148,.181,.165],[s*.132,.503,.086],[s*.136,.523,-.016],
        [s*.122,.422,-.105],[s*.129,.251,-.092],[s*.175,.151,.057]],.019,edge)
    }
    contour(b,[[.074,.066,.035,.149],[.116,.135,.076,.167],[.218,.146,.089,.161],
      [.366,.135,.078,.151],[.424,.115,.081,.152],[.441,.057,.041,.154]],bag,14,.022)
    b.orb(0,.197,.234,.118,.078,.045,shade(bag,.89),12,6)
    seam(b,[[-.114,.264,.204],[0,.272,.263],[.114,.264,.204]],.005,edge)
    b.box(.063,.255,.25,.012,.026,.009,0xcca567)
  }
}
function sleeve(b,part,look,v,side,season){
  const skin=hands[look],cold=season==='winter',short=season==='summer'
  const c=shade(cold?winter[look]:clothes[look][0],shell[v]),k=cold?1.11:1
  if(part==='arm'){
    const rows=[[-.358,.012],[-.336,.048],[-.304,.061],[-.277,.065],[-.269,.061],[-.226,.066],
      [-.18,.064],[-.111,.068],[-.055,.071],[-.017,.074],[.008,.072],[.022,.066],[.04,.05],[.05,.03],[.053,.006]]
    contour(b,rows.map(([y,r])=>[y,k*r,k*r*1.07,0,1+y*.43,-side*.028*smooth(-.049,.051,y)]),c,12,.028)
  }else{
    const color=short?skin:c
    contour(b,[[-.247,.033,.035],[-.221,.041,.041],[-.19,.046,.047],[-.106,.053,.053],
      [-.082,.06,.058,0,.86],[-.066,.054,.057],[-.036,.061,.057],[.017,.054,.05]]
      .map(([y,a,d,z,m])=>[y,k*a,k*d,z,m]),color,10,.025)
    if(!short){
      b.post(0,-.234,0,.047*k,.026,shade(c,.74),.046*k,13)
      b.post(0,-.233,0,.048*k,.003,shade(c,.61),.048*k,12)
      if(side<0&&(look%3===1||v===1)){
        b.post(0,-.249,0,.043,.018,0x423933,.044,12)
        b.orb(-.042,-.238,0,.006,.015,.016,0xc49b67,9,5)
        b.orb(-.046,-.238,0,.004,.012,.013,0x303d40,9,5)
      }
    }
    bareHand(b,side,skin)
  }
}
function trousers(b,part,look){
  const cloth=clothes[look][1],c=[0x4e423b,0xc2bcae,0x9a9087,0x413639,0x907b66,0xbbaba0,0x423933][look]
  if(part==='leg')contour(b,[[-.467,.029,.031],[-.433,.066,.071,-.003,.83],[-.403,.07,.077,-.006],
    [-.37,.066,.077,-.004,.91],[-.348,.069,.075],[-.291,.074,.081],[-.164,.089,.093],
    [-.077,.099,.098],[.071,.093,.099]],cloth,11,.016)
  else if(part==='shin')contour(b,[[-.389,.059,.065,.006,.72],[-.374,.059,.065,.009],[-.353,.053,.062,.012],
    [-.34,.057,.059,.014,.83],[-.329,.055,.065,.015],[-.221,.057,.069,.018],
    [-.104,.068,.078,.013],[-.038,.071,.066,.003],[.02,.064,.063],[.048,.045,.045],[.059,.005,.005]],cloth,11,.014)
  else{
    contour(b,[[-.063,.052,.094,-.042],[-.059,.064,.125,-.052],[-.037,.065,.127,-.051]],
      look%3?0x898273:0x272424,14)
    contour(b,[[-.037,.065,.127,-.051],[-.021,.064,.123,-.054],[.006,.06,.107,-.041],[.024,.056,.066,.004],
      [.046,.055,.058,.001],[.054,.054,.059,.001],[.068,.05,.049,.002]],c,14,.006)
    contour(b,[[-.042,.066,.128,-.051,.78],[-.036,.066,.128,-.051]],shade(c,.74),14,.004)
    b.box(0,.002,.07,.032,.041,.009,shade(c,.77))
    for(let i=0;i<3;i++)b.tube([-.029,.022-i*.007,-.062-i*.016],[.029,.022-i*.007,-.065-i*.016],.003,.003,shade(c,.72),4)
  }
}

export function outings(R){
  // Bounded by seven palettes, three silhouettes, and seasonal layers.
  // Rigid garments share their arrays. The hip seam alone is pose-dependent.
  const wardrobe=new Map()
  function piece(part,side,look,v,weather){
    const season=weather==='spring'?'autumn':weather
    const fixed=part==='leg'||part==='shin'||part==='shoe'
    const key=[part,part==='hand'||part==='arm'?side:0,look,fixed?0:v,fixed||part==='face'?'':season].join('/')
    if(!wardrobe.has(key)){
      const b=new Batch()
      if(part==='face')portrait(b,look,v)
      else if(part==='chest')jacket(b,look,v,season)
      else if(fixed)trousers(b,part,look)
      else sleeve(b,part,look,v,side,season)
      const g=b.geometry()
      g.name='湖畔游人 · '+key
      wardrobe.set(key,g)
    }
    return wardrobe.get(key)
  }
  return function visitor(mats,solver,build,index){
    let current=-1,sky=''
    const make=(part,side)=>{
      const g=piece(part,side,index%7,Math.floor(index/7),R.season)
      return part==='leg'?g.clone():g
    }
    const actor=build(mats,solver,make)
    for(const {upper,side} of actor.arms)upper.position.x=side*.17
    actor.root.name='湖畔游人'
    actor.outing=(e,w,time)=>{
      // Appearance follows the visitor, not their current slot in the pool.
      const id=e.r.id,look=e.neighbor?.look??(id%7)
      const v=e.neighbor?.profile?0:Math.floor(id/7+id*.3087)%3
      const style=look+v*7
      if(style!==current||sky!==R.season){
        const fit=(node,part,side=1)=>{node.children[0].geometry=piece(part,side,look,v,R.season)}
        fit(actor.head,'face');fit(actor.torso,'chest')
        for(const {upper,forearm,side} of actor.arms){fit(upper,'arm',side);fit(forearm,'hand',side)}
        for(const {leg,shin,shoe} of actor.legs){
          fit(shin,'shin');fit(shoe,'shoe')
          leg.children[0].geometry.setAttribute('color',piece('leg',1,look,v,R.season).attributes.color)
        }
        current=style;sky=R.season;actor.root.userData.look=style
      }
      const breath=time*(1.07+.09*(id%5))+id*2.31
      const glance=sin(.71*time+id*.51)*smooth(.61,.98,cos(time*.51+id*3.7))
      return {w,p:e.q,scale:e.scale,floor:e.floor,heading:e.yaw,look:e.yaw+.56*glance,breath}
    }
    return actor
  }
}

