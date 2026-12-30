import {railTime} from './dot03-clock.js'
import {walkRate} from './dot03-response.js'
import {seasons} from './seasons.js'
import {book} from './stamps.js'
import {icon} from './icons.js'
import {skies} from './renderer.js'
import {modes,measure} from './explore.js'
import {places,itineraries} from './places.js'
const ctrl=(name,i,title,size=21,cls='')=>`<button type="button" class="${cls} round" data-act="${name}" aria-label="${title}" title="${title}">${icon(i,size)}</button>`
export function interfaceHTML(){
 return `
 <div class="haze"></div>
 <div class="identity">
  <div class="logotype"><h1>西湖漫游</h1><span class="seal">杭州</span></div>
  <button class="location" data-act="map" title="切换景点">${icon('pin',16)}<b id="area">长桥公园</b>${icon('down',14)}</button>
 </div>
 <div class="tools">
  <button id="time-switch" class="pill pearl" data-act="sky" aria-haspopup="true" aria-expanded="false" aria-label="切换时段与季节"></button>
  ${ctrl('sound','muted','开启环境音',21,'pearl')}
  ${ctrl('photo','camera','拍摄照片 (C)',21,'pearl')}
  ${ctrl('full','fullscreen','全屏漫步 (F)',19,'pearl wide')}
  ${ctrl('help','help','操作与设置 (H)',21,'pearl')}
 </div>
 <div id="sky-menu" class="float-menu" hidden>
  <div><h3>时段</h3>
  ${Object.entries(skies).map(([id,o])=>`<button data-sky="${id}">${icon(o.icon,20)}<span>${o.label}</span>${icon('check',16)}</button>`).join('')}
  </div><div><h3>四季</h3>
  ${Object.entries(seasons).map(([id,o])=>`<button data-season="${id}">${icon(o.icon,19)}<span>${o.title}</span>${icon('check',16)}</button>`).join('')}
  </div>
 </div>
 <div id="markers"></div><svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" id="footsteps" hidden></svg><div id="target" hidden></div>
 <button data-act="nearWalker" class="small-dark" id="walker-focus" aria-label="拉近镜头，回到人物身边" hidden>${icon('person',15)}<span>拉近人物</span></button>
 <button data-act="north" id="turn-home" class="small-dark" aria-label="镜头朝北，复位俯仰角 (N)" title="镜头朝北，复位俯仰角 (N)" hidden><i></i><span>朝北</span></button>
 <button id="map-btn" data-act="map" aria-label="打开游览地图" title="游览地图 (M)">
  <canvas id="mini"></canvas><span class="north">N</span>
  <i>${icon('map',19)}</i>
 </button>
 <div id="joystick" aria-label="触控移动"><span class="stick-arrows"></span><i></i></div>
 <div id="mode-area">
  <div id="modes">
   ${Object.entries(modes).map(([id,name],i)=>`<button class="mode" title="${name} (${i+1})" aria-pressed="false" data-mode="${id}">${icon(id,22)}<span>${name}</span></button>`).join('')}
  </div>
  <div id="tip"></div>
 </div>
 <div class="quick">
  <button data-act="follow25" class="small-dark" aria-pressed="false" title="开启或关闭 2.5D 斜俯视跟随 (B)">2.5D</button>
  <button data-act="forward" class="small-dark" hidden aria-pressed="false" aria-label="看向前方 (T)" title="看向前方 (T)">朝前</button>
  <button data-act="view" class="small-dark round lens-choice" aria-label="切换人称" title="切换第一或第三人称 (V)"></button>
  <button data-act="map" class="discover" aria-label="打开全湖地图 (M)" title="全湖地图 (M)">${icon('map',21)}<span>全湖地图</span><kbd>M</kbd></button>
 </div>
 <div id="extra">
  <button data-act="tower" class="pearl secondary" hidden>${icon('pagoda',20)}<span>登塔远眺</span></button>
  <button data-act="fountain" class="pearl secondary" hidden>${icon('music',18)}<span>点亮喷泉</span></button>
  <button data-act="bell" class="pearl secondary" hidden>${icon('bell',18)}听钟</button>
  <button data-act="miniRoute" class="pearl secondary" hidden>${icon('play',13)}<span></span></button>
 </div>
 <div class="right-controls">
  ${ctrl('boost','fast','快走','21','small-dark')}${ctrl('auto','play','持续前进','16','small-dark')}
 </div>
 <section class="voyage" hidden>
  <div class="now-row"><b id="route-name"></b><span id="length"></span><span id="remaining" title="按当前游览速度估算的剩余场景时间"></span><button type="button" id="trip-stop-toggle" data-act="tripStops" aria-controls="stops" aria-expanded="false" aria-label="展开站点" hidden>站点</button>${ctrl('stop','close','结束游览',17)}</div>
  <div class="timeline">
   ${ctrl('pause','pause','暂停',16)}
   <div class="route-line"><input type="range" id="position" min="0" max="1000" value="0" step=".01" aria-label="游览进度" aria-description="拖动预览沿途。方向键前后两秒，Shift 加方向键前后十五秒，均按基础速度计算。"><span class="route-ticks" aria-hidden="true"></span><span class="route-peek" aria-hidden="true" hidden></span></div>
   <button data-act="speed" id="speed" aria-label="切换游览速度" title="切换游览速度">1×</button>
  </div>
  <div id="stops"></div>
 </section>
 <div class="osm">© OpenStreetMap contributors</div>
 <div id="note" role="status" aria-live="polite"></div>
 `
}
export function libraryHTML(){
 return `
 <button data-act="clean" id="restore" class="pearl round" aria-label="显示界面" hidden>${icon('eye',19)}</button>
 <div class="dimmer" id="map-layer" hidden>
  <section class="map-panel" role="dialog" aria-modal="true" aria-label="西湖全湖地图">
   <div class="chart-visual">
    <canvas id="atlas" aria-label="西湖游览地图，轻点任意可通行的位置可前往，滚轮或双指可缩放"></canvas>
    <div class="compass"><b>北</b><span></span></div>
    <button data-act="basemap" class="chart-basemap pearl" aria-pressed="false" title="切换导览图与卫星底图">${icon('layers',16)}<span>卫星图</span></button>
    <div class="chart-zoom">
     ${ctrl('center','locate','定位到当前位置',18)}
     ${ctrl('expandMap','plus','放大地图',18)}
     ${ctrl('contractMap','minus','缩小地图',18)}
     ${ctrl('fit','scan','显示全湖',18)}
    </div>
    <div class="chart-hint" hidden>点选位置前往 · 水面可乘船</div>
    <small>© OpenStreetMap contributors · Copernicus DEM / Sentinel-2</small>
   </div>
   <aside class="library">
    <div class="map-heading"><h2>全湖地图</h2><button id="visited" data-tab="marks" title="打开十景印记，保存纪念笺"></button></div>
    <p class="chart-guide"><span><i aria-hidden="true"></i>当前位置</span><span><i aria-hidden="true"></i>所选游线</span></p>
    <nav id="tabs"><button data-tab="places" class="chosen">景点直达</button><button data-tab="trips">自动游览</button></nav>
    <label id="spot-find">
     <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" viewBox="0 0 22 22" aria-hidden="true"><circle cx="9" cy="9" r="6.4"/><path d="m14 14 6 6"/></svg>
     <input type="search" autocomplete="off" spellcheck="false" id="spot-search" aria-label="搜索景点、桥或古迹" placeholder="搜索景点、桥或古迹">
     <span id="spot-count" role="status" aria-live="polite"></span>
    </label>
    <p id="spot-empty" hidden>没有找到这个地点。试试「桥」或「亭」。</p>
    <div id="list"></div>
   </aside>
   ${ctrl('close','close','关闭地图',22,'close-button pearl')}
  </section>
 </div>
 <div class="dimmer" id="help-layer" hidden>
  <section class="manual" role="dialog" aria-modal="true" aria-label="游玩指南">
   <div class="map-heading"><h2>游玩指南</h2>${ctrl('close','close','关闭指南',22,'close-button')}</div>
   <p class="intro">点路行走。按 V 或点「近看门楼」可从 2.5D 切到近身跟随，再次切换进入平视。点「2.5D」回到高位；游线会沿前路取景，拖动画面自由观察，点「朝前」恢复。从地图选择景点后，点右下角的看景按钮即可在原地平视主景。远景时点「拉近人物」或迈步会自动收近镜头。点地图上的「十景印记」可查看足迹，保存纪念笺。</p>
   <div class="keytips">
    ${[['W A S D','移动'],['Shift','加速'],['拖动','环顾四周'],['滚轮','拉近或拉远'],['1 / 2 / 3','漫步、游船、鸟瞰'],['B','高位跟随'],['Q / E','环绕人物'],['N','镜头朝北'],['T','看向前方'],['P','切换投影'],['V','切换人称'],['M','游览地图'],['R','自动游览'],['H','游玩指南'],['C','拍照'],['Space','前进或暂停'],['U','隐藏界面'],['F','全屏'],['Esc','返回']].map(([key,label])=>`<div><kbd>${key}</kbd><span>${label}</span></div>`).join('')}
   </div>
   <div class="touch-tips">左侧摇杆移动，右侧拖动环顾，双指缩放。鸟瞰时点选岸边或湖面即可进入。点击右下角的人物图标可以切换人称。</div>
   <p class="hintline">点地面会在近处绕开树木与桥柱，按方向键或推动摇杆即可接管。游船时左右转向，切回漫步会到最近的岸边。鸟瞰时拖动旋转，右键拖动平移。</p>
   <div class="setting" id="projection-setting" hidden><b>2.5D 投影</b><div><button data-act="north" class="small-dark" title="镜头朝北 (N)">朝北</button> <button data-act="projection25" class="small-dark" title="切换投影 (P)">投影</button></div></div>
   <div class="setting"><b>画面质量</b><span>${[['eco','流畅'],['auto','自动'],['high','精细']].map(([v,l])=>`<button data-quality="${v}">${l}</button>`).join('')}</span></div>
   <div class="setting"><b>接触阴影与柔光</b><button data-act="optics" id="optics-switch" class="switch" aria-label="接触阴影与柔光" role="switch" aria-checked="true"></button></div>
   <div class="setting"><b>景点标注</b><button data-act="pins" id="pin-switch" class="switch" role="switch" aria-checked="true"></button></div>
   <div class="help-actions"><button data-act="home">${icon('reset',16)}回到长桥</button><button data-act="clean">${icon('hide',16)}隐藏界面</button><button data-act="helpFull">${icon('fullscreen',16)}<span>全屏漫步</span></button></div>
   <details><summary>模型与资料来源</summary><p>以今天的杭州西湖为原型，按真实岸线与高程构建。建筑高度、外观、园林和桥梁细节含艺术化近似。地面游览以室外为主，建筑内部未复刻。仅供虚拟游览。</p><p>地图 © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap 贡献者</a>，ODbL 1.0。高程源自 Copernicus DEM GLO-30。卫星图采用 2026 年 11 月 30 日 Sentinel-2 影像，每像素约 10 米。部分材质与天空来自 Poly Haven（CC0）。</p></details>
  </section>
 </div>
 <div class="dimmer" id="photo-layer" hidden>
  <section class="photo-card" role="dialog" aria-modal="true" aria-label="照片预览">
   <img id="snap" alt="新拍摄的西湖照片">
   <div><b id="caption"></b><a id="save" download="西湖漫游.png">${icon('download',18)}保存照片</a>${ctrl('close','close','关闭照片')}</div>
  </section>
 </div>
 `
}
const key=(text)=>`<kbd>${text}</kbd>`
export function tips(ex){
 const touch=matchMedia('(pointer:coarse)').matches
 if(ex.deckView)return '拖动环顾 · 按 Esc '+ex.deckView.end
 if(touch)return ex.mode==='air'?'拖动旋转 · 双指缩放 · 点选前往':'摇杆移动 · 拖动环顾'
 if(ex.route)return '拖动环顾 <em></em> '+key('W')+' 接管移动'
 if(ex.mode==='air')return icon('mouse',16)+' 拖动旋转 <em></em> 滚轮缩放 <em></em> 点选前往'
 const movement=ex.mode==='boat'?key('W')+key('S')+' 进退 <em></em> '+key('A')+key('D')+' 转向':key('W')+key('A')+key('S')+key('D')+' 移动'
 return movement+'<em></em>'+icon('mouse',16)+' 拖动环顾 <em></em>'+key('Shift')+' 加速'
}
const table={su:'bridge',chang:'sunset',yuhu:'bridge',baybridge:'bridge',ji:'place',duan:'bridge',lei:'pagoda',moon:'moon',lotus:'leaf',fish:'leaf',willow:'leaf',ping:'moon',bell:'bell',peaks:'mountain',bai:'walk',bao:'pagoda',hu:'place',island:'boat',ruan:'leaf',west:'walk',stele:'place',wuzhuang:'place',renfeng:'place',court:'leaf',lang:'bridge',xiling:'bridge',wushan:'pagoda',fountain:'music',yue:'place'}
export function makeList(ex,tab){
 if(tab==='marks')return book(ex)
 if(tab==='trips')return itineraries.map(t=>{
  const leg=ex.trips[t.id]
  const foot=t.mode==='walk'
  const mins=Math.max(1,Math.round(railTime(leg,leg.length)/(foot&&!ex.R?.classicWalk?walkRate:leg.speed)/60))
  const duration=(foot?'步行约 ':'船游约 ')+(mins>=60?Math.floor(mins/60)+' 时 '+mins%60:mins)+' 分 · 可快进'
  return `<article class="trip" data-trip="${t.id}">
  <h3>${icon(t.mode,20)}${t.title}</h3><p>${t.what}</p>
  ${leg.stops?.length?`<div class="nodes">${leg.stops.map((s,i)=>`<button data-leg="${t.id}" data-progress="${s.d}">${s.name}</button>`).join('')}</div>`:''}
  <div class="trip-foot"><small>${measure(leg.length)}${duration?'<span>'+duration+'</span>':''}</small><button class="start" data-start="${t.id}">${icon('play',12)} 开始游览</button></div>
  </article>`
 }).join('')
 const here=ex.mode==='air'?null:ex.currentArea().id
 return places.map((p,i)=>`
 ${i===0?'<h4>推荐游览</h4>':i===4?'<h4>西湖十景与沿湖景点</h4>':p.id==='stele'?'<h4>苏堤与浴鹄湾小景</h4>':''}
 <button data-place="${p.id}" ${here===p.id?'aria-current="location"':''} class="spot${i<4?' feature':''}">
  <i>${icon(table[p.id]||'pin',22)}</i>
  <span><b>${p.id==='su'?'苏堤 · 苏堤春晓':p.title}</b><small>${p.detail}</small></span>
  ${here===p.id?'<em class="located">当前位置</em>':ex.visited.has(p.id)?'<em class="walked">已游</em>':icon('right',16)}
 </button>`).join('')
}
