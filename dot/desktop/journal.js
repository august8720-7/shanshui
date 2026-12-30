// This souvenir uses the project's own navigable west-lake sunset view.
// Keep H09W's dimensions, collection order, file name, and offline operation.
import {byClue,colorInk,districts} from '../src/wl-night/cast.js'
import {byId} from '../src/places.js'

const faces={
  rain:'M-19 -6 Q-7 -3 0 -12 Q7 -3 19 -6 M-15 -3 H15 M-11 -2 V11 M11 -2 V11 M-16 12 H16 M-6 5 H6',
  shadow:'M-13 -13 H13 V13 H-13 Z M-8 -8 H8 V8 H-8 Z M0 -12 L12 0 L0 12 L-12 0 Z',
  paddle:'M-20 4 Q-9 18 17 6 L21 1 Q-2 5 -20 4 M-12 3 Q-8 -15 7 -7 L12 1 M-19 -12 L-4 11 M-19 16 H9',
  willow:'M-17 -12 Q-1 -16 15 -7 M-11 -12 Q-4 -4 -12 11 M-1 -11 Q6 -2 -1 16 M9 -9 Q16 -2 11 9 M-12 0 L-7 -2 M0 6 L5 2 M11 0 L15 -2',
  lotus:'M0 14 Q-4 4 0 1 Q8 -17 18 -12 Q17 3 2 3 Q-17 2 -18 -11 Q-6 -14 0 1 M0 1 Q-8 -10 0 -17 Q9 -9 0 1 M-14 11 Q-1 8 12 11',
  moonmark:'M-10 -4 A10 10 0 1 0 10 -4 A10 10 0 1 0 -10 -4 M-17 10 Q-10 8 -3 10 T11 10 M-6 15 H7',
  evening:'M-18 -2 Q-6 -1 0 -12 Q6 -1 18 -2 M-9 1 V12 M9 1 V12 M-15 12 H15 M-4 6 H4 M15 -14 A3 3 0 1 0 21 -14 A3 3 0 1 0 15 -14',
  bell:'M-13 7 C-7 1 -14 -10 0 -11 C14 -10 7 1 13 7 Z M-9 2 H9 M0 -11 V-16 M-4 10 Q0 17 4 10 M-17 -6 Q-21 -1 -18 3 M17 -6 Q21 -1 18 3'
}
const locations=new Map(districts.filter(q=>q.host).map(q=>[q.host.key,byId[q.key==='gate'?'wuzhuang':q.key]?.title]))
let plate
function still(){
  if(plate)return plate
  const source=new Image()
  source.src='/desktop/jihong.webp'
  plate=source.decode().then(()=>source).catch(()=>null)
  return plate
}

// A successful collection only adds marks. Two windows can overwrite the
// old JSON list in opposite orders, but they never erase each other's
// per-mark entries. The list remains readable by the recovered edition.
export function joinEntries(ids,read,key,redraw,env=window){
  const names=Object.keys(byClue),prefix=key+'.stamp.'
  function collect(storage,extra){
    const current=read(storage.getItem(key))
    for(const id of current)ids.add(id)
    if(extra)for(const id of read(extra))ids.add(id)
    for(const id of names)if(storage.getItem(prefix+id)==='1')ids.add(id)
    return current
  }
  function commit(storage,current){
    for(const id of ids){
      if(names.includes(id)&&storage.getItem(prefix+id)!=='1')storage.setItem(prefix+id,'1')
    }
    if(current.size!==ids.size)storage.setItem(key,JSON.stringify([...ids]))
  }
  function store(){
    try{
      const storage=env.localStorage
      commit(storage,collect(storage))
      return true
    }catch{return false}
  }
  function sync(extra){
    const count=ids.size
    try{
      const storage=env.localStorage,current=collect(storage,extra)
      if(current.size&&ids.size>current.size)commit(storage,current)
    }catch{/* The live page can still retain its own marks. */}
    if(count!==ids.size)redraw()
  }
  // A new page may have missed every notification, even pageshow.
  try{collect(env.localStorage)}catch{/* Private or blocked storage. */}
  env.addEventListener('storage',e=>{
    if(e.newValue==null||!e.key)return
    if(e.key===key)sync(e.newValue)
    else if(e.key.startsWith(prefix))sync()
  })
  env.addEventListener('pageshow',()=>sync())
  return store
}

function type(g,text,x,y,size,ink='#224a43',font='SimSun,serif',weight=500) {
  g.font=weight+' '+size+'px '+font;g.fillStyle=ink;g.fillText(text,x,y)
}
function mark(g,id,x,y,w){
  const cue=byClue[id],tone=colorInk[cue.part],cx=x+39
  g.save()
  g.lineWidth=1.6;g.lineCap='round';g.lineJoin='round';g.strokeStyle=tone
  g.beginPath();g.arc(cx,y+43,28,0,Math.PI*2);g.stroke()
  g.translate(cx,y+43);g.lineWidth=1.8;g.stroke(new Path2D(faces[id]));g.restore()
  type(g,cue.part,x+83,y+11,29,tone,'KaiTi,STKaiti,serif',700)
  type(g,cue.suffix,x+84,y+50,18,'#485951')
  type(g,locations.get(id)||cue.title.split(' · ')[0],x+10,y+87,16,'#6a776d')
  g.fillStyle='#9e998348';g.fillRect(x+10,y+114,w-28,1)
}
export async function paintFold(ids,button){
  button.disabled=true
  try{
    const entries=[...ids].filter(id=>byClue[id])
    const canvas=document.createElement('canvas')
    canvas.width=1120;canvas.height=720
    const g=canvas.getContext('2d')
    g.textBaseline='top'
    g.fillStyle='#f8f3e6';g.fillRect(0,0,1120,720)
    const cover=await still()
    if(cover){
      const h=cover.width*250/1032
      g.drawImage(cover,0,(cover.height-h)*.55,cover.width,h,44,40,1032,250)
    }else{
      g.fillStyle='#456d5d';g.fillRect(44,40,1032,250)
    }
    const veil=g.createLinearGradient(44,0,710,0)
    veil.addColorStop(0,'#0c302df0');veil.addColorStop(.55,'#0f2d2c89');veil.addColorStop(1,'#102f2600')
    g.fillStyle=veil;g.fillRect(44,40,1032,250)
    type(g,'山 水 之 间     /     杭 州',86,79,19,'#f3dfb6')
    type(g,'西湖折页',83,122,66,'#fff7e1','KaiTi,STKaiti,serif',700)
    type(g,'浴鹄湾  ·  霁虹桥畔',88,226,21,'#fff9e6')
    g.fillStyle='#ac4936';g.fillRect(1004,61,48,48)
    g.strokeStyle='#fff0ca';g.lineWidth=1.2;g.strokeRect(1008,65,40,40)
    type(g,'湖',1015,72,27,'#fff2cf','KaiTi,serif',700)
    const single=entries.length<=4
    const n=4
    const dx=974/n
    entries.forEach((id,i)=>mark(g,id,74+(i%n)*dx,326+Math.floor(i/4)*137,dx))
    if(single){
      if(entries.length===3){
        g.lineWidth=1.8;g.strokeStyle='#aa4d37'
        g.strokeRect(916,339,90,89);g.strokeRect(920,343,82,81)
        type(g,'西 湖',926,349,29,'#9e4231','KaiTi,STKaiti,serif',700)
        type(g,'漫 游',926,385,29,'#9e4231','KaiTi,STKaiti,serif',700)
      }
      const first=byClue[entries[0]]
      const line=first.line.length<=46?first.line:first.reply
      type(g,line,86,494,Math.min(25,Math.floor(931/line.length)),'#2c5048','KaiTi,STKaiti,serif')
      type(g,'——  '+first.title,88,542,17,'#667268')
    }
    g.fillStyle='#a6a489';g.fillRect(84,610,953,1)
    type(g,'一路相逢　·　'+entries.length+' 枚印记',84,637,20,'#29584d')
    type(g,'数字漫游纪念　 / 　© OpenStreetMap contributors',638,641,15,'#616e65','system-ui,sans-serif')
    const blob=await new Promise(ok=>canvas.toBlob(ok,'image/png'))
    if(!blob)throw Error('无法保存湖笺')
    const uri=URL.createObjectURL(blob),link=document.createElement('a')
    link.href=uri;link.download='西湖折页.png';link.click()
    setTimeout(()=>URL.revokeObjectURL(uri),8000)
    button.textContent='已生成湖笺 · 再保存'
  }catch(error){
    button.textContent='保存失败 · 再试一次'
    console.warn('湖笺导出未完成',error)
  }finally{button.disabled=false}
}
