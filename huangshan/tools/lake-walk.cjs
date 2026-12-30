// The lake half of the continuous portfolio walk. Use ordinary controls
// throughout. Scene state is observed for assertions, never written.
const assert=require('node:assert/strict')
const {mooredBoat}=require('./desktop-view.cjs')

module.exports=async function lakeWalk(page,{log,shot,dwell=()=>Promise.resolve(),mark=()=>{}}){
  const key=k=>page.keyboard.press(k),wait=t=>page.waitForTimeout(t)
  const click=sel=>page.locator(sel).click({timeout:8500})
  const until=(test,arg=null)=>page.waitForFunction(test,arg,{timeout:20000})
  const point=()=>page.evaluate(()=>({x:dev.ex.p.x,z:dev.ex.p.z}))
  async function hold(code,test,arg){
    await page.keyboard.down(code)
    try{await until(test,arg)}finally{await page.keyboard.up(code)}
  }
  async function visit(id){
    await key('m');await dwell(1260)
    await click('#list [data-place="'+id+'"]')
    await wait(1650)
  }
  const stamps=[]
  async function talk(name,title){
    const prompt=page.locator('#wl-story-prompt')
    await prompt.waitFor({timeout:6800})
    assert((await prompt.getAttribute('aria-label')).includes(name))
    await dwell(960);await key('e')
    const card=page.locator('#wl-story-title')
    await card.waitFor()
    assert((await card.innerText()).startsWith(name))
    await wait(1440);await dwell(1010);await click('#wl-story-take')
    assert.equal(await card.innerText(),title)
    stamps.push(title);await wait(1000)
    await click('#wl-story-back')
    await wait(360)
    log('湖笺',name,title,await point())
  }
  await hold('w',p=>Math.hypot(dev.ex.p.x-p.x,dev.ex.p.z-p.z)>.55,await point())
  await talk('阿岚','瓦沿')
  mark('bridge');await visit('baybridge')
  await shot('west-bridge')
  const bank=await point()
  await dwell(1160);await key('v')
  await page.locator('#lake-vista[open]').waitFor()
  await dwell(1310);await page.selectOption('#lake-vista select','yuhu')
  await wait(1000);await key('u');await wait(2450);await shot('bay')
  await key('u');await click('#lake-vista [data-time]')
  await wait(850);await key('u');await wait(2850);await shot('sunset')
  await key('Escape');await wait(770)
  assert.deepEqual(await point(),bank)
  await dwell(1070);mark('causeway');await key('r');await dwell(1490);await click('#list [data-trip="su"]')
  await until(()=>dev.ex.route?.playing&&dev.ex.route.d>1)
  const start=await point()
  await wait(3440)
  const along=await point()
  assert(Math.hypot(along.x-start.x,along.z-start.z)>.5)
  await shot('su')
  await page.keyboard.down('w')
  try{await until(()=>!dev.ex.route?.playing);await wait(1230)}
  finally{await page.keyboard.up('w')}
  await wait(450)
  log('苏堤连续步行后手动接管',start,along,await point())

  await dwell(630);mark('boarding');await visit('chang')
  await until(()=>dev.night.shore.moored?.d.id==='chang-n')
  const dock=await page.evaluate(()=>dev.night.shore.moored.d)
  await shot('at-dock');await dwell(1470);await mooredBoat(page)
  await until(()=>dev.ex.mode==='boat'&&dev.night.shore.state==='idle')
  const origin=await point()
  await dwell(700);await hold('s',o=>Math.hypot(dev.ex.p.x-o.x,dev.ex.p.z-o.z)>4,origin)
  await until(()=>dev.night.shore.selected?.id==='chang-n')
  await wait(690);await shot('offshore')
  const off=await point()
  await dwell(1250);mark('landing');await hold('w',d=>dev.ex.mode==='walk'&&dev.night.shore.state==='idle'&&
    (dev.ex.p.x-d.land.x)*d.nx+(dev.ex.p.z-d.land.z)*d.nz>=1.45,dock)
  await wait(430)
  assert(await page.evaluate(()=>dev.w.walkable(dev.ex.p.x,dev.ex.p.z,.17)))
  log('长桥上下船和继续前进',origin,off,await point())
  await talk('陈叔','摇橹')
  mark('journal');await visit('ping')
  await talk('阿棠','水月')
  await click('#wl-story-archive')
  await wait(1200)
  assert.deepEqual(await page.locator('#wl-story-folds b').allInnerTexts(),stamps)
  await shot('fold');await wait(1200);await dwell(1110);await click('#wl-story-back')
  await wait(610)
}
