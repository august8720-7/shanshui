// 从项目根目录运行 node dot/tests/h09w-journey.mjs，使用已运行的 8124 开发页。
// 全程仅通过鼠标、键盘、刷新控制游戏。dev 只读观测，无注入进度或移动。
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'

const root = process.cwd()
const requireDot = createRequire(join(root, 'dot/package.json'))
const { chromium } = requireDot('playwright')
const base = 'http://127.0.0.1:8124/'
const parent = resolve(root, 'dot/.build/lake-review')
assert(existsSync(join(root, 'dot/tests/h09w-browser.mjs')), '请在项目根目录运行')
mkdirSync(parent, { recursive: true })
const dir = mkdtempSync(join(parent, 'run-'))
const file = name => join(dir, name)
const save = (name, data) => writeFileSync(file(name), data, { flag: 'wx' })
const temp = file('runtime')
mkdirSync(temp)
for (const key of ['TMP', 'TEMP', 'TMPDIR']) process.env[key] = temp
console.log(dir)
const report = {
  started: new Date().toISOString(), base, viewport: { width: 1600, height: 900 },
  browser: 'Edge 无头，默认动画', playwright: requireDot('playwright/package.json').version,
  input: '键鼠、地图按钮和刷新。点船坐标取自 1600×900 长桥默认视角的预跑投影。仅只读 dev 检查模式、坐标、按键和泊位。进度仅从页面及存储读取。',
  events: [], errors: [], warnings: [], shots: []
}
const log = (step, data = {}) => {
  report.events.push({ step, at: new Date().toISOString(), ...data })
  console.log(step, JSON.stringify(data))
}
let browser, page
async function shot(name) {
  save(name + '.jpg', await page.screenshot({ type: 'jpeg', quality: 90, timeout: 15000 }))
  report.shots.push(name + '.jpg')
}
const ui = id => page.locator('#wl-story-' + id)
const press = key => page.keyboard.press(key)
const progress = () => page.evaluate(() => JSON.parse(localStorage.getItem('westlake-h-folds-v1') ?? '[]'))
const position = () => page.evaluate(() => {
  const { ex, night } = window.dev
  return { area: document.querySelector('#area').innerText, mode: ex.mode, x: ex.p.x, z: ex.p.z,
    phase: night.shore.state, yaw: ex.yaw, body: ex.bodyDir }
})
async function ready() {
  await page.waitForFunction(() => window.dev?.night?.shore && document.body.dataset.ready === 'true',
    null, { timeout: 90000 })
  await page.locator('#wl-overview-toggle').waitFor()
  await page.waitForFunction(() => document.querySelector('#area')?.innerText === '武状元坊')
  assert.equal(page.url(), base)
}
async function travel(id, area) {
  await press('KeyM')
  const choice = page.locator('#list [data-place="' + id + '"]')
  await choice.waitFor()
  const count = await page.locator('#list [data-place]').count()
  assert.equal(count, 31)
  assert((await choice.innerText()).includes(area))
  await choice.click()
  await choice.waitFor({ state: 'hidden' })
  await page.waitForFunction(name => document.querySelector('#area').innerText === name, area)
  log('M 选景', { count, ...await position() })
}
async function hold(key, task) {
  await page.keyboard.down(key)
  try { return await task() } finally { await page.keyboard.up(key) }
}
const marks = []
async function talk(person, stamp, key) {
  await ui('prompt').waitFor()
  assert((await ui('prompt').getAttribute('aria-label')).includes(person))
  await press('KeyE')
  await ui('card').waitFor()
  const name = await ui('title').innerText()
  assert(name.startsWith(person))
  assert.equal(await ui('take').innerText(), '留在湖笺')
  await shot('talk-' + key)
  const line = await ui('line').innerText()
  assert(line.length > 0)
  await ui('take').click()
  assert.equal(await ui('title').innerText(), stamp)
  const keys = await progress()
  marks.push({ name, stamp, key })
  assert.deepEqual(keys, marks.map(m => m.key))
  const message = await ui('kicker').innerText()
  if (marks.length === 3) assert.equal(message, '发现一张完整湖笺')
  log('E 交谈并留在湖笺', { name, line, stamp, keys, message, ...await position() })
  await ui('back').click()
  await ui('archive').waitFor()
  assert.equal(await ui('archive').getAttribute('aria-label'), '查看湖笺，已收录 ' + keys.length + ' 片')
}

async function boatTrip() {
  await travel('chang', '长桥公园')
  await page.waitForFunction(() => window.dev.night.shore.moored?.d.id === 'chang-n')
  const dock = await page.evaluate(() => window.dev.night.shore.moored.d)
  const click = { x: 1005, y: 567 }
  log('长桥北岸点船', { dock, click })
  await shot('boat-before')
  await page.mouse.click(click.x, click.y)
  await page.waitForFunction(() => window.dev.night.shore.state === 'step')
  await page.waitForFunction(() => window.dev.ex.mode === 'boat' && window.dev.night.shore.state === 'idle')
  const boarded = await position()
  log('已登船', boarded)
  const away = await hold('KeyS', async () => {
    await page.waitForFunction(p => window.dev.ex.keys.has('KeyS') &&
      Math.hypot(window.dev.ex.p.x - p.x, window.dev.ex.p.z - p.z) >= 4, boarded)
    return position()
  })
  assert.equal(away.mode, 'boat')
  await page.waitForFunction(() => !window.dev.ex.keys.has('KeyS') && window.dev.night.shore.selected?.id === 'chang-n')
  await shot('boat-away')
  const start = await position()
  const distance = (boarded.x - start.x) * dock.nx + (boarded.z - start.z) * dock.nz
  log('S 倒船离岸', { distance, away, start })
  assert(distance >= 4)
  // 在每个动画回调读取游戏当时的位置，包含靠岸、踏步和步行三段。
  const samples = await hold('KeyW', () => page.evaluate(d => new Promise(resolve => {
    const rows = [], begin = performance.now()
    function frame() {
      const { ex, night } = window.dev
      const dx = ex.p.x - d.land.x, dz = ex.p.z - d.land.z
      const row = { ms: Math.round(performance.now() - begin), x: ex.p.x, z: ex.p.z,
        phase: night.shore.state, mode: ex.mode, w: ex.keys.has('KeyW'),
        forward: dx * d.nx + dz * d.nz, cross: dx * d.nz - dz * d.nx,
        cue: document.querySelector('#wl-dock-cue strong').textContent }
      rows.push(row)
      if (row.ms > 25000 || !row.w || (row.mode === 'walk' && row.phase === 'idle' && row.forward >= 1.45))
        return resolve(rows)
      requestAnimationFrame(frame)
    }
    frame()
  }), dock))
  save('shore.json', JSON.stringify(samples, null, 2))
  await shot('boat-land')
  const stages = samples.filter((row, i) => i === 0 || row.phase !== samples[i - 1].phase || row.mode !== samples[i - 1].mode)
  const last = samples.at(-1)
  const walking = samples.filter(row => row.phase === 'idle' && row.mode === 'walk')
  const extra = last.forward - (walking[0]?.forward ?? 0)
  log('W 从船到岸持续前进', { stages, last, frames: samples.length, extra })
  assert(samples.every(row => row.w), 'W 在落地前松开')
  assert.deepEqual(stages.map(row => row.mode + '/' + row.phase).filter(s => s !== 'boat/idle'),
    ['boat/float', 'walk/step', 'walk/idle'])
  assert(walking.length >= 2 && extra >= 1 && last.forward >= 1.45, '落地后没有继续向岸内走')
  assert(walking.every((row, i) => Math.abs(row.cross) < .25 && (!i || row.forward >= walking[i - 1].forward - .02)))
}
async function journal() {
  await ui('archive').click()
  await ui('folds').waitFor()
  assert.equal(await ui('title').innerText(), '西湖折页')
  assert.equal(await ui('take').innerText(), '保存湖笺')
  const stamps = await ui('folds').locator('b').allInnerTexts()
  assert.deepEqual(stamps, marks.map(m => m.stamp))
  return { stamps, keys: await progress(), detail: await ui('folds').innerText() }
}
async function verifyFile() {
  const [download] = await Promise.all([page.waitForEvent('download'), ui('take').click()])
  assert.equal(await download.failure(), null)
  const name = download.suggestedFilename()
  assert.equal(name, '西湖折页.png')
  const bytes = readFileSync(await download.path())
  save(name, bytes)
  const saved = readFileSync(file(name))
  assert.equal(saved.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  const result = await page.evaluate(async data => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    const width = image.naturalWidth, height = image.naturalHeight
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    ctx.drawImage(image, 0, 0)
    const ink = [0, 1, 2].map(i => {
      const pixels = ctx.getImageData(110 + i * 237, 349, 180, 77).data
      let count = 0
      for (let j = 0; j < pixels.length; j += 4) if (pixels[j + 1] < 170 && pixels[j + 3] > 220) count++
      return count
    })
    return { width, height, ink }
  }, saved.toString('base64'))
  log('下载并重新解码', { name, bytes: saved.length, sha256: createHash('sha256').update(saved).digest('hex'), ...result })
  assert.equal(result.width, 1120)
  assert.equal(result.height, 720)
  assert(result.ink.every(count => count > 100), '导出中有空白印记')
}

try {
  browser = await chromium.launch({ channel: 'msedge', headless: true,
    args: ['--disable-background-networking', '--disable-component-update', '--no-first-run'] })
  report.version = browser.version()
  page = await browser.newPage({ viewport: report.viewport, acceptDownloads: true, serviceWorkers: 'block' })
  page.setDefaultTimeout(20000)
  page.setDefaultNavigationTimeout(90000)
  page.on('pageerror', e => report.errors.push(e.message))
  page.on('requestfailed', r => report.errors.push([r.url().slice(0, 160), r.failure()?.errorText]))
  page.on('response', r => { if (r.status() >= 400) report.errors.push([r.status(), r.url()]) })
  page.on('console', m => {
    const msg = m.text().slice(0, 300)
    if (m.type() === 'error') report.errors.push(msg)
    if (m.type() === 'warning' && !report.warnings.includes(msg)) report.warnings.push(msg)
  })
  await page.route('**/*', r => new URL(r.request().url()).origin === new URL(base).origin ? r.continue() : r.abort())
  await page.goto(base)
  await ready()
  assert.deepEqual(await progress(), [])
  const gate = await position()
  log('武状元坊，空白湖笺', gate)
  await shot('gate')
  await press('KeyO')
  await page.locator('[data-wl-air="return"]').waitFor()
  assert(await page.evaluate(() => window.dev.night.air.active))
  await shot('overview')
  await press('Escape')
  await page.waitForFunction(() => !window.dev.night.air.active)
  const back = await position()
  log('O 和 Esc 返回', back)
  assert.deepEqual([back.x, back.z, back.mode], [gate.x, gate.z, gate.mode])
  await hold('KeyW', () => page.waitForFunction(p => Math.hypot(window.dev.ex.p.x - p.x, window.dev.ex.p.z - p.z) > .55, gate))
  await talk('阿岚', '瓦沿', 'rain')
  await boatTrip()
  await talk('陈叔', '摇橹', 'paddle')
  await travel('ping', '平湖秋月')
  await talk('阿棠', '水月', 'moonmark')
  const before = await journal()
  log('刷新前', before)
  await page.reload()
  await ready()
  const after = await journal()
  log('刷新后', after)
  await shot('journal-reload')
  assert.deepEqual(after, before)
  await verifyFile()
  assert.deepEqual(report.errors, [])
  report.passed = true
} catch (e) {
  report.passed = false
  report.failure = e.stack
  if (page && !page.isClosed()) await shot('failure').catch(() => {})
  process.exitCode = 1
  console.error(e)
} finally {
  await browser?.close()
  report.finished = new Date().toISOString()
  save('result.json', JSON.stringify(report, null, 2))
  console.log(report.passed ? 'PASS' : 'FAIL', file('result.json'))
}
