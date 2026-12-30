import {byClue,colorInk} from './cast.js'

const abs=Math.abs
const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
const key='westlake-h-folds-v1',choices=new Set(Object.keys(byClue))
export function readSeen(raw){
 try{
  const saved=JSON.parse(raw??'[]')
  return new Set(Array.isArray(saved)?saved.filter(x=>choices.has(x)):[])
 }catch{return new Set()}
}
const startClues=()=>{try{return readSeen(localStorage.getItem(key))}catch{return new Set()}}
export function talkClear(w,p,q){
 const d=Math.hypot(q.x-p.x,q.z-p.z),n=Math.max(1,Math.ceil(d/.23))
 if(d>3.05||Math.abs(w.floor(q.x,q.z)-w.floor(p.x,p.z))>.56)return false
 if(w.passage?.crosses?.(p.x,p.z,q.x,q.z))return false
 for(let i=1;i<n;i++){
  const k=i/n,x=p.x+(q.x-p.x)*k,z=p.z+(q.z-p.z)*k
  if(w.building(x,z)||w.collision(x,z,false,.17)||w.lake(x,z)&&!w.path(x,z,true)&&!w.building(x,z,true))return false
 }
 return true
}
const icon='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 4.5h14.5a1 1 0 0 1 1 1V20H5a1 1 0 0 1-1-1V4.5Z"/><path d="M7 7h5m-5 4h9m-9 4h9M7 3v3M17 3v3"/></svg>'
const word='打招呼'
export function mountStory(game){
 const {w,ex,R,ui}=game,app=document.getElementById('app')
 const root=document.createElement('div')
 root.id='wl-story'
 root.innerHTML=`
 <button type="button" id="wl-story-prompt" hidden title="打招呼 (E)">
  <kbd>E</kbd><span id="wl-story-short">${word}</span>
 </button>
 <button type="button" id="wl-story-archive" class="pearl" hidden aria-label="查看湖笺">${icon}<span>湖笺</span></button>
 <section id="wl-story-card" role="dialog" aria-labelledby="wl-story-title" hidden>
  <div class="wl-story-kicker"><span id="wl-story-kicker">湖边偶遇</span><button type="button" id="wl-story-close" aria-label="关闭交谈">×</button></div>
  <h2 id="wl-story-title"></h2>
  <p id="wl-story-line"></p>
  <p id="wl-story-action"></p>
  <div id="wl-story-folds" hidden></div>
  <div class="wl-story-actions">
   <button type="button" id="wl-story-take">留在湖笺</button>
   <button type="button" id="wl-story-back">继续漫步</button>
  </div>
 </section>`
 document.getElementById('hud').append(root)
 const s=id=>root.querySelector('#wl-story-'+id),prompt=s('prompt'),short=s('short'),archive=s('archive'),card=s('card'),cl=s('close')
 const title=s('title'),line=s('line'),action=s('action'),folds=s('folds'),kicker=s('kicker'),take=s('take'),back=s('back')
 const seen=startClues(),spoken=new Set(),v=ex.pilot.root.position.clone()
 let target=null,selected=null,state='',end=0,facing=null,gesture=null,stamp=null,previousFocus=null,markedAt=0
 let focus=null,savedSite='',nextCheck=0,lastText=''
 function visibleButton(){
  archive.hidden=seen.size===0||state!==''||game.night.air?.active||ui.hide
  archive.setAttribute('aria-label','查看湖笺，已收录 '+seen.size+' 片')
 }
 const dropCue=()=>{target=null;focus=null;prompt.hidden=true;markedAt=0}
 const stopRecord=()=>{card.hidden=true;app.classList.remove('wl-talking');state='';selected=null;facing=null;visibleButton()}
 function clear(transfer=false){
  dropCue();stopRecord()
  if(transfer===true)previousFocus=null
 }
 function close(restoreFocus=true){
  const p=previousFocus
  clear()
  if(restoreFocus){
   if(p?.isConnected&&p!==prompt&&p.getClientRects().length)p.focus({preventScroll:true})
   else R.canvas.focus({preventScroll:true})
  }
  previousFocus=null
 }
 function show(type){
  previousFocus=document.activeElement
  state=type
  card.hidden=false;prompt.hidden=true;app.classList.add('wl-talking')
  visibleButton()
  cl.focus({preventScroll:true})
 }
 function compose(k,t,l,a){
  kicker.textContent=k;title.textContent=t;line.textContent=l;action.textContent=a
  line.hidden=!l;action.hidden=!a
 }
 function near(tgt){
  const n=tgt?.neighbor
  if(!n||ex.mode!=='walk'||!game.night.people?.hosts.some(d=>d.neighbor.nid===n.nid))return false
  const d=Math.hypot(n.q.x-ex.p.x,n.q.z-ex.p.z)
  return d<2.98&&d>.53&&talkClear(w,ex.p,n.q)
 }
 function blocked(){
  return ex.mode!=='walk'||!!ui.modal||ui.hide||ui.taking||!!game.night.air?.active||
   !!game.night.shore?.isStepping?.()||!!ex.route?.playing
 }
 function speak(tgt){
  if(state||blocked()||!near(tgt))return false
  selected=tgt.neighbor
  const profile=selected.profile
  facing={id:selected.nid,person:ex.p}
  gesture={id:selected.nid,start:game.time}
  const repeat=spoken.has(profile.key)||seen.has(profile.key)
  spoken.add(profile.key);ex.resetMove();game.triggerFrame=true
  if(repeat){
   compose('湖边再遇',profile.title,'又见面了。还在找喜欢的那一处吗？','')
  }else{
   compose('湖边偶遇',profile.title,profile.line,profile.reply)
  }
  folds.hidden=true;take.hidden=seen.has(profile.key);take.textContent='留在湖笺'
  take.dataset.intent='store';back.textContent='继续漫步'
  show('talk');end=game.time+27
  return true
 }
 function journal(){
  if(!seen.size||ui.modal||game.night.air?.active)return
  ex.resetMove()
  const unlocked=seen.size>=3
  compose('漫游拾景',unlocked?'西湖折页':'西湖湖笺',
   unlocked?'三片印记已经凑成一张湖笺。你喜欢哪一段，就把那一段留在纸上。':'沿湖走走，遇见愿意和你说两句话的人。凑齐三片印记，会多出一张湖笺。','')
  folds.replaceChildren()
  for(const id of seen){
   const clue=byClue[id]
   const leaf=document.createElement('div')
   leaf.style.setProperty('--wl-stamp',colorInk[clue.part])
   const name=document.createElement('b'),subtitle=document.createElement('small')
   name.textContent=clue.part;subtitle.textContent=clue.suffix
   leaf.append(name,subtitle);folds.append(leaf)
  }
  if(seen.size<3){
   for(let i=seen.size;i<3;i++){
    const leaf=document.createElement('div');leaf.className='wl-stamp-empty';leaf.textContent='留白';folds.append(leaf)
   }
  }
  folds.hidden=false
  take.hidden=!unlocked;take.textContent='保存湖笺';take.dataset.intent='save'
  back.textContent='继续漫步';show('archive')
 }
 function doTake(){
  if(take.dataset.intent==='save'){
   saveCard(seen);take.textContent='已保存一张湖笺';return
  }
  if(!selected?.profile||state!=='talk')return
  const was=seen.size,part=selected.profile.part
  seen.add(selected.profile.key)
  try{localStorage.setItem(key,JSON.stringify([...seen]))}catch{}
  compose(seen.size===3&&was<3?'发现一张完整湖笺':'已留在湖笺',
   part,seen.size>=3&&was<3?'三片印记合起来，是一张可以保存的《西湖折页》。':'这一笔留下了。继续走，下一个人也许看见不同的西湖。','')
  take.textContent='看湖笺';take.dataset.intent='open'
 }
 function sync(){
  if(blocked()){
   dropCue()
   if(state&&(game.night.air?.active||ui.hide||game.night.shore?.isStepping?.()||ex.mode!=='walk'))stopRecord()
   visibleButton();return
  }
  if(state==='talk'){
   if(!near({neighbor:selected})||game.time>end){close(false);return}
  }
  if(state){visibleButton();return}
  visibleButton()
  if(game.time>=nextCheck){
   nextCheck=game.time+.11
   const host=game.night.people?.hosts??[]
   const ranked=[]
   for(const a of host){
    const n=a.neighbor,dist=Math.hypot(n.q.x-ex.p.x,n.q.z-ex.p.z)
    if(dist>(focus===n.nid?2.94:2.63)||dist<=.55)continue
    const heading=ex.bodyDir,turning=abs(turn(heading,bearing(ex.p,n.q)))
    if(turning>2.02&&dist>1.36)continue
    if(!talkClear(w,ex.p,n.q))continue
    const score=dist+.21*turning-(focus===n.nid?.62:0)
    ranked.push({a,score})
   }
   ranked.sort((a,b)=>a.score-b.score)
   const pick=ranked[0]?.a??null
   if(pick?.neighbor.nid!==focus){focus=pick?.neighbor.nid??null;markedAt=game.time}
   target=pick
  }
  if(!target||game.time-markedAt<.13){prompt.hidden=true;return}
  const {neighbor:a,floor}=target
  const c=ex.displayCamera
  v.set(a.q.x,floor+1.85,a.q.z).project(c)
  const px=(v.x+1)*R.w/2,py=(1-v.y)*R.h/2
  if(v.z>1||px<22||px>R.w-22||py<32||py>R.h-31){prompt.hidden=true;return}
  const compact=R.w<600
  // On touch, pin the sole actionable greeting above the walking controls;
  // on desktop, keep the label next to the actual person without covering it.
  if(compact){
   prompt.style.left='50%';prompt.style.top='';prompt.classList.add('wl-prompt-fixed')
  }else {
   prompt.classList.remove('wl-prompt-fixed')
   prompt.style.left=Math.max(80,Math.min(R.w-80,px+36))+'px'
   prompt.style.top=Math.max(30,py-20)+'px'
  }
  const text=seen.has(a.profile.key)?'再聊一句':word
  if(lastText!==text){lastText=text;short.textContent=text}
  prompt.setAttribute('aria-label',text+'：'+a.profile.title)
  prompt.hidden=false
 }
 function keyDown(e){
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing||e.defaultPrevented)return
  if(e.code==='Escape'&&state&&!ui.modal){
   close();e.preventDefault();e.stopPropagation();return
  }
  if(state&&(/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code))){
   close(false);return
  }
  if(e.code==='KeyE'&&!e.target?.closest?.('input,textarea,[contenteditable]')&&!ui.modal){
   if(state&&!e.repeat){close();e.preventDefault();e.stopPropagation()}
   else if(target&&!prompt.hidden){if(!e.repeat)speak(target);e.preventDefault();e.stopPropagation()}
  }
 }
 prompt.addEventListener('click',()=>speak(target))
 archive.addEventListener('click',journal)
 cl.addEventListener('click',()=>close())
 back.addEventListener('click',()=>close())
 take.addEventListener('click',()=>take.dataset.intent==='open'?journal():doTake())
 window.addEventListener('keydown',keyDown,true)
 return {
  sync,clear:()=>clear(true),get facing(){return facing},
  click(x,y){
   if(state){close(false);return false}
   if(!target||prompt.hidden||blocked())return false
   const a=target.neighbor
   v.set(a.q.x,target.floor+1.03,a.q.z).project(ex.displayCamera)
   const px=(v.x+1)*R.w/2,py=(1-v.y)*R.h/2
   if(Math.hypot(x-px,y-py)>18)return false
   return speak(target)
  },
  gesture(a,t){
   if(gesture?.id!==a.nid)return null
   const d=t-gesture.start
   if(d<0||d>1.3)return null
   return {lift:Math.sin(Math.PI*Math.min(1,d/1.3))*(.81+.18*Math.sin(d*17)),nod:Math.min(.17,Math.max(0,d-.61)*.55)}
  }
 }
}

function saveCard(seen){
 const canvas=document.createElement('canvas');canvas.width=1120;canvas.height=720
 const g=canvas.getContext('2d')
 g.fillStyle='#f5ecda';g.fillRect(0,0,1120,720)
 const tone=g.createLinearGradient(0,0,1120,720);tone.addColorStop(0,'#f9f2df');tone.addColorStop(1,'#e8dbbc')
 g.fillStyle=tone;g.fillRect(25,25,1070,670)
 g.strokeStyle='#8c9066';g.lineWidth=2;g.strokeRect(42,42,1036,636)
 g.textBaseline='top';g.fillStyle='#32584a';g.font='500 25px serif';g.fillText('山水之间   /   西湖漫游',88,86)
 g.fillStyle='#193e32';g.font='600 66px serif';g.fillText('西湖折页',85,137)
 g.fillStyle='#4e6454';g.font='26px serif';g.fillText('走了几段路，遇见几个人。',90,247)
 const arr=[...seen].map(id=>byClue[id])
 arr.forEach((clue,i)=>{
  const x=95+(i%4)*237,y=334+Math.floor(i/4)*131
  g.fillStyle='#f8f2e2';g.fillRect(x,y,210,108)
  g.strokeStyle=colorInk[clue.part];g.lineWidth=1.7;g.strokeRect(x+8,y+8,194,92)
  g.fillStyle=colorInk[clue.part];g.font='600 32px serif';g.fillText(clue.part,x+22,y+20)
  g.fillStyle='#556558';g.font='21px serif';g.fillText(clue.suffix,x+22,y+64)
 })
 g.fillStyle='#627b69';g.font='18px serif';g.fillText('一封来自数字西湖的漫游纪念，不是实景照片。',91,633)
 canvas.toBlob(blob=>{
  if(!blob)return
  const uri=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=uri;a.download='西湖折页.png';a.click();setTimeout(()=>URL.revokeObjectURL(uri),8000)
 },'image/png')
}
