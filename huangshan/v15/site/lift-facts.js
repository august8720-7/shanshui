// Public whole-line facts, not specifications derived from the model. The
// stations and pylon controls are only the subset present in the OSM extract.
const operator='https://www.hstd.com/core/'
export const cableFacts=[
 {distance:6638,rise:1197,towers:31,kind:'环线吊厢',note:'东门上山；全程约 30 分钟。九天峰上下客未核实，按全程乘坐。',source:'https://static.cninfo.com.cn/finalpage/2026-03-14/1225009507.PDF#page=3',look:'https://www.cnmn.com.cn/ShowNews1.aspx?id=471762'},
 {distance:2666,rise:775,towers:18,kind:'8 人吊厢',note:'后山入口，向白鹅岭、始信峰方向。',source:operator+'ygsd.html'},
 {distance:2600,rise:871,towers:12,kind:'8 人吊厢',note:'前山入口，向玉屏楼、迎客松方向。',source:operator+'ypsd.html'},
 {distance:3709,rise:1014,towers:6,kind:'往复式大吊厢',note:'北门一侧，跨山谷至丹霞峰下。',source:operator+'tpsd.html'},
 {distance:892,rise:497,kind:'双车地面缆车',note:'沿轨道往复，不是空中索道。',source:operator+'xhgglc.html'}
]
export const lengthText=n=>n.toLocaleString('zh-CN')+' 米'
export function lineGaps(line){
 const t=line.facts.towers,n=line.anchors.length-(line.index?2:3)
 return t?'图中仅按 OSM 的 '+n+' 个支架点绘制；公开资料为 '+t+' 座。':'两端站点可核；地轨线形与支承均为示意。'
}

