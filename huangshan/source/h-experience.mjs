// Recovered from RC03 L2 using the published module and names in the Dot development record.
import { mapGraph, trailLabel, quick, gates, gateKey, shortName, visibleName, clamp, meters, northLocal, isFork, forkHere, nextFork, departure, remainingLabel } from "./h-graph.mjs";
import { stagedWalk, screenDrive, lookClearance, chooseLocalSupport, damping, choiceNear, allowAcknowledgement, landscapeLens } from "./h-locomotion.mjs";
import { overlook } from "./h-overlook.mjs";
import { overviewTerrain } from "./h-overlook-render.mjs";
import { catalog, sureLines } from "./h-catalog.mjs";
import { horizon } from "./h-horizon.mjs";
import { compass } from "./h-compass.mjs";
import { scenery } from "./h-scenery.mjs";
var DEG = Math.PI / 180, defaultYaw = -0.55;
var directions = /* @__PURE__ */ new Map([["w", "w"], ["a", "a"], ["s", "s"], ["d", "d"], ["arrowup", "w"], ["arrowleft", "a"], ["arrowdown", "s"], ["arrowright", "d"], ["shift", "shift"]]), element = (l, m = {}) => Object.assign(document.createElement(l), m), PREFERRED = /* @__PURE__ */ new Set(["西海大峡谷北口", "西海大峡谷南口"]);
var isGap = (l) => l === "路口075" || l === "路口061", cleanText = (l) => String(l ?? "").slice(0, 100);
function deep(l, m, M = {}) {
  return "#" + new URLSearchParams({ [l]: m, ...M });
}
var plate = ['<div class="hTop" role="banner" aria-label="黄山漫游工具"><div class="hBrand"><a id="hsPortfolio" href="../" aria-label="返回作品集"><span aria-hidden="true">⌂</span></a><div><strong aria-label="黄山漫游"><span class="hBrandLong">黄山漫游</span><span class="hBrandShort" aria-hidden="true">黄山</span></strong><small id="simplePlaceName">东大门</small></div></div>', '<div class="hMenu"><button id="simpleStart" type="button" aria-haspopup="dialog" aria-label="换出发点"><span class="hBtnLong">换出发点</span><span class="hBtnShort" aria-hidden="true">出发点</span></button>', '<button id="simpleMap" type="button" aria-haspopup="dialog" aria-label="打开全山平面地图"><span class="hBtnLong">全山地图</span><span class="hBtnShort" aria-hidden="true">地图</span> <kbd>M</kbd></button>', '<button id="hsGod" type="button" aria-pressed="false">上帝视角 <kbd>O</kbd></button><button id="simpleHelp" type="button" aria-haspopup="dialog" aria-label="操作帮助">?</button></div></div>', '<div class="hRegion"><header><strong id="simpleMetric">位置示意</strong><small id="simpleCaption">东门方向 · 模拟起点</small></header>', '<div class="hShort"><button id="hsNearby" type="button" aria-haspopup="dialog">附近地点</button><button id="hsPaiyun" type="button">排云型旅</button></div></div>', '<canvas id="hsOverRoutes" aria-hidden="true" hidden></canvas><div id="hsOverPins" hidden></div>', '<div id="hsPlaceMark" class="hWorldMark" hidden><span></span><b></b></div><div id="hsAvatarMark" class="hAvatarMark" aria-hidden="true" hidden>你</div>', '<div id="hsWaymark" class="hWaymark" aria-hidden="true" hidden><svg viewBox="0 0 22 16"><path d="M 2 8 h 15 M 12 3 l 6 5 -6 5"/></svg><span>沿路前进</span></div>', '<div id="hsJourney" aria-label="上山流程" hidden><ol></ol><span id="hsJourneyNote"></span></div>', '<div id="hsOverBar" class="hOverBar" hidden><p><b>上帝视角</b> <span>拖动或 WASD 平移 · 滚轮缩放 · 点景点或浅绿线</span></p><div><button id="hsOverHere" type="button">看我附近</button><button id="hsOverAll" type="button">全山适配</button><button id="hsOverBack" type="button">返回漫游</button></div><small>浅绿可落脚 · 红色受限 · 灰色接入待核 · 金色索道</small></div>', '<div id="hsDock" class="hDock"><section id="hsSegment" class="hSegment" aria-label="当前步道" hidden>', '<div class="hSegmentTop"><span id="hsSegmentTitle"></span><small id="hsSegmentMeta"></small></div><label class="hSeek"><span class="hsVisuallyHidden">拖动步行进度</span><input type="range" id="hsWalkSeek" min="0" max="1" step=".05" value="0"></label>', '<div class="hSegmentButtons"><button id="hsTurn" type="button">换方向</button><button id="hsTrailAhead" type="button">下一段</button></div></section>', '<section id="simpleTask" class="hTask" hidden><p id="simpleNext"></p><button id="simplePrimary" type="button"></button></section>', '<div id="hsConversation" class="hConversation" hidden><button id="hsTalk" type="button">打个招呼 <kbd>E</kbd></button><p id="hsReply" role="status" hidden></p></div>', '<div id="hsKeys" class="hKeys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 行走 <i></i> 拖动环顾 <i></i> <kbd>Shift</kbd> 加速</div>', '<div id="hsTouch" class="hTouch" hidden><div class="hStickGroup"><button id="hsStick" type="button" role="button" aria-label="拖动方向摇杆（松手停止）"><span class="hAxis"></span><span class="hKnob"></span></button><button id="hsBoost" type="button" aria-pressed="false">加速</button></div><span id="hsTouchHint">拖动行走 · 松手停</span></div></div>', '<div class="hZoom" role="group" aria-label="三维镜头缩放"><button id="simpleZoomIn" type="button" aria-label="放大 3D 视野">＋</button><button id="simpleZoomOut" type="button" aria-label="缩小 3D 视野">－</button><button id="simpleReset" type="button" aria-label="视野回正">◎</button></div>', '<div id="simpleMsg" class="hToast" role="status" hidden></div><a href="./sources.html" class="hCredit">© OpenStreetMap · Copernicus DEM</a>', '<dialog class="hDialog" id="simpleStartDialog" aria-labelledby="hsStartTitle"><div class="hPanel"><div class="hDialogTop"><div><small>有路线与仅看位置分开</small><h2 id="hsStartTitle">从哪里出发？</h2></div><button type="button" data-dismiss aria-label="关闭">×</button></div><div id="simpleGateRows"></div><p>这是景观漫游。没有核实的门站接驳不会画成步道。</p></div></dialog>', '<dialog class="hDialog hAtlas" id="simpleAtlasDialog" aria-label="全山平面地图"><div class="hAtlasTop"><strong>全山地图</strong><button type="button" data-dismiss aria-label="关闭全山地图">×</button></div><div id="simpleAtlasFrame"></div></dialog>', '<dialog class="hDialog" id="hsNearDialog" aria-labelledby="hsNearTitle"><div class="hPanel"><div class="hDialogTop"><div><small id="hsNearMode"></small><h2 id="hsNearTitle">附近地点</h2></div><button type="button" data-dismiss aria-label="关闭">×</button></div><label id="hsSearchLine" class="hSearch"><span class="hsVisuallyHidden">搜索地点</span><input id="hsSearch" placeholder="搜索排云型旅、山峰、索道或站点" autocomplete="off" maxlength="36"></label><div id="hsNearRows"></div></div></dialog>', '<dialog class="hDialog" id="simpleHelpDialog" aria-labelledby="hsHelpTitle"><div class="hPanel"><div class="hDialogTop"><div><small>默认 2.5D 跟随</small><h2 id="hsHelpTitle">怎样玩</h2></div><button type="button" data-dismiss aria-label="关闭">×</button></div>', "<dl><dt>行走</dt><dd>W / S 沿已有步道前后走，A / D 沿画面左右选择方向；Shift 加速。手机拖摇杆，松手停。也可点当前步道前方一小段，再让角色走过去。</dd>", '<dt>浏览与快移</dt><dd>拖动画面环顾。O 打开上帝视角，点景点或浅绿色步道可快速到达；Esc 返回原处。M 打开独立平面地图。</dd><dt>安全边界</dt><dd>关闭、无接驳或不能站立的地点只看位置。选景点先看原标记；落脚若在近侧步道，界面会说清，不会凭空接路。</dd><dt>同行游客</dt><dd>走近可打招呼。角色和对话是演示，不代表现场状态。</dd></dl><p><a href="../">返回山水之间作品集</a></p></div></dialog>'].join("");
function launchH({ T, V, canvas, by, geo, height, network, cable, route, aim, setMode, camera, ctrl, close, land, sites, renderer, gateFixture, scene, quality, frost, shade }) {
  let calm = matchMedia("(prefers-reduced-motion: reduce)"), coarse = matchMedia("(pointer: coarse)"), graph = mapGraph({ network, route }), table = new Map(catalog.map((e) => [e.name, e])), actor = network.person, clear = lookClearance({ T, height, sites, cable, gateFixture }), kind = "gate", label = "东大门", notice = "", gate = "east", episode = null, currentRail = null, pad = null, landing = null, mapAnchor = null, selectCenter = null, terrainRenderer = null, rendering = false, view = null, goalHalf = 23, half = 23, stand = V(), actorTarget = V(), yaw = defaultYaw, tilt = 43 * DEG, targetYaw = yaw, targetTilt = tilt, desire = V(), buttons = {}, root, top, over, lookTarget = V(), cam = V(), save = null, time = 0, lastHud = 0, lastLoc = 0, lastMotionEvent = 0, startFrame = true, action = null, shownTask = "", shownBranches = "", nearMode = "place", nearArms = [], planPlay = false, warnTimer = 0, talkTimer = 0, returnFocus = null, iframe = null, atlasReady = false, joystick = null, jsX = 0, jsY = 0, boost = false, sceneFocusUntil = 0, anchorReady = false, greeting = null, socialNear = null, talkAt = -10, wasTouch = false, seekActive = null, touchStamp = 0, touches = /* @__PURE__ */ new Map(), held = /* @__PURE__ */ new Set(), localActors = [], sticky = { x: 0, z: 0, distance: 0 }, gestures = { valid: false, mode: "", fx: 0, fy: 0, dist: 0, start: 0, pinch: false }, walkClear = (e, t, n) => clear(e, t, n) && localActors.every((o) => !o.visible || Math.hypot(o.position.x - e, o.position.z - t) > 0.68);
  walkClear.sweep = clear.sweep;
  let staged = stagedWalk({ actor, height, clear: walkClear }), setText = (e, t) => {
    let n = buttons[e];
    n && n.textContent !== t && (n.textContent = t);
  }, hasModal = () => buttons.hsPanorama?.open || dialogs().some((e) => e?.open), dialogs = () => ["simpleAtlasDialog", "simpleStartDialog", "simpleHelpDialog", "hsNearDialog"].map((e) => buttons[e]);
  function tell(e, t = 3100) {
    let n = buttons.simpleMsg;
    n && (clearTimeout(warnTimer), n.textContent = cleanText(e), n.hidden = false, warnTimer = setTimeout(() => {
      n.hidden = true;
    }, t));
  }
  function task(e, t, n, o = "") {
    if (!buttons.simpleTask) return;
    let p = [e, t, o].join("|");
    action = n, shownTask !== p && (shownTask = p, buttons.simpleTask.hidden = !t, buttons.simpleTask.dataset.action = o, setText("simpleNext", e || ""), setText("simplePrimary", t || ""));
  }
  // Keep the original short route link. Inspection angles belong to this
  // history entry only and can never supply a new path or a free coordinate.
  let writtenView=null;
  function validView(v){
    return v&&[v.yaw,v.pitch,v.range].every(Number.isFinite)&&
      Math.abs(v.yaw)<=Math.PI*2+.001&&Math.abs(v.pitch)<=.421&&v.range>=.62&&v.range<=2.7;
  }
  function setHash(e,t,n={}){
    const o=deep(e,t,n);
    const v=e==="walk"?route.getViewH?.():null;
    const state=validView(v)?{walkLink:o,lens:v}:null;
    if(o===location.hash&&!state)return;
    try{
      history.replaceState(state,"",o);
      writtenView=state?.lens||null;
    }catch{/* Location and controls stay usable even without writable history. */}
  }
  function pin(e) {
    let t = table.get(e);
    if (t?.xz?.length === 2) {
      let [p, i] = t.xz, r = height(p, i);
      if (Number.isFinite(p + r + i)) return { x: p, z: i, y: r, fixed: true };
    }
    let n = by.get(e), o = n && geo(n.lon, n.lat);
    return !o || !Number.isFinite(o.x + o.z) ? null : { ...o, y: height(o.x, o.z) };
  }
  function person() {
    if (kind === "walk") {
      let e = actor.visible && actor.position ? actor.position : route.current();
      return e ? { x: e.x, z: e.z, y: e.y, name: label } : null;
    }
    return kind === "overlook" ? save?.here || null : actor.visible && ["gate", "station", "place"].includes(kind) ? { ...actor.position, name: label } : mapAnchor ? { ...mapAnchor, name: label } : null;
  }
  // Keep the framing calculated at entry (including map-to-footpath offsets).
  let homeLens,returnView=null,resumeMap=null;
  function rememberLocation(){
    if(returnView)return returnView;
    if(!actor.visible||!["walk","gate","place"].includes(kind))return null;
    const cursor=kind==="walk"?route.cursor:null;
    return {
      kind,gate,label,hash:location.hash,episode,foot:actor.position.clone(),heading:actor.rotation.y,
      camera:{yaw,targetYaw,tilt,targetTilt,half,goalHalf,at:stand.clone(),desired:desire.clone()},
      path:cursor&&{names:[...cursor.chosen],d:cursor.d,view:route.getViewH()}
    };
  }
  function backToPath(){
    const before=returnView;
    if(!before)return;
    if(before.path){
      episode=before.episode;
      const p=before.path;
      startWalk(p.names,p.d,{label:before.label,gate:before.gate,view:p.view});
    }else{
      if(before.kind==="gate")atGate(before.gate);
      else if(restore(before.hash)&&location.hash!==before.hash){
        // Restoring from a saved link intentionally skips recording. A return
        // from a restricted view must put the old link back for reload too.
        history.replaceState(null,"",location.pathname+location.search+before.hash);
      }
      actor.position.copy(before.foot);actor.rotation.y=before.heading;
      const c=before.camera;
      stand.copy(c.at);desire.copy(c.desired);
      ({yaw,targetYaw,tilt,targetTilt,half,goalHalf}=c);
      putView(0);
    }
    hud(0,true);
  }
  function rememberLens() {
    homeLens = { yaw:targetYaw, tilt:targetTilt, half:goalHalf, target:desire.clone() };
  }
  function usePoint(e, t = {}) {
    mapAnchor = e, selectCenter = t.mark ? e : null, centerTo(e, t.half || 23);
  }
  function centerTo(e, t = goalHalf) {
    desire.set(e.x, e.y, e.z);
    let n = anchorReady ? Math.hypot(stand.x - e.x, stand.y - e.y, stand.z - e.z) : 1 / 0;
    if ((!anchorReady || n > 128 || calm.matches && n > 16) && (stand.copy(desire), half = t, anchorReady = true, n > 150 && root && !calm.matches)) try {
      root.animate([{ opacity: 0.69 }, { opacity: 1 }], { duration: 235, easing: "ease-out" });
    } catch {
    }
    goalHalf = t;
  }
  function clearMotion() {
    guide?.stop();
    if (held.clear(), touches.clear(), gestureReset(), over?.active && over.clearInput(), staged.stop(), route.clearInput?.(), route.setDriveH?.(null), route.cancelH?.(), boost = false, buttons.hsBoost?.setAttribute("aria-pressed", "false"), joystick !== null && buttons.hsStick?.hasPointerCapture?.(joystick)) try {
      buttons.hsStick.releasePointerCapture(joystick);
    } catch {
    }
    joystick = null, jsX = jsY = 0, stickKnob();
  }
  function fresh(e, t = true) {
    resumeMap=null;
    blockedFor=0;
    returnView=null;
    if(buttons.hsBackToPath)buttons.hsBackToPath.hidden=true;
    if (clearMotion(), t) for (let n of dialogs()) n?.open && n.close();
    kind === "overlook" && exitOver(false), currentRail && currentRail.l.ride(null), currentRail = null, planPlay = false, e !== "walk" && (setMode("orbit"), close(), ctrl.enabled = false, ctrl.clearPending?.(), network.move(null), actor.visible = false), staged.cancel(), hideCrowd(), pad = landing = null, selectCenter = null, kind = e, notice = "", greeting = null, socialNear = null, buttons.hsReply && (buttons.hsReply.hidden = true), yaw = targetYaw = defaultYaw, tilt = targetTilt = 43 * DEG, sceneFocusUntil = time + 0.72, shownBranches = "", startFrame = true;
  }
  function gateSteps(e, t) {
    episode = { key: e, step: t };
  }
  function lineFor(e) {
    let t = gates[e];
    return t?.line && cable.lines.find((n) => n.name === t.line);
  }
  function allowed(e) {
    return !!(e && !e.closed && !route.blocked.has(e.name));
  }
  function setLocal(e, t = {}) {
    let n = chooseLocalSupport({ ...e, wishX: t.x ?? e.x, wishZ: t.z ?? e.z, height, clear, limit: t.probe ?? 0, known: !!t.known });
    return n ? (staged.plant(n, { extent: t.radius ?? 0, pad: t.pad ?? 0.023, heading: t.heading ?? 1.02 }), pad = { ...n, radius: t.radius ?? 0, hasRoad: !!t.hasRoad, pad: t.pad ?? 0.023 }, n) : (actor.visible = false, null);
  }
  function atGate(e, t = true) {
    let n = gates[e], o = n && pin(n.name);
    if (!o) return false;
    tilt=targetTilt=43*DEG;
    if (fresh("gate"), label = n.label, gate = e, gateSteps(e, 0), notice = n.stage, usePoint(o, { mark: n.limited, half: e === "west" ? 13 : e === "north" ? 17 : e === "east" ? 8.4 : 10.4 }), e === "west" && (yaw = targetYaw = -0.661), e === "north" && (yaw = targetYaw = 0.71), e === "south" && (yaw = targetYaw = 0.442), e === "east") {
      let p = setLocal(o, { x: o.x - 1.4, z: o.z + 2.07, radius: 4.2, known: true, pad: 0.06, probe: 2.2 });
      p && centerTo(p, 8.4);
    }
    return e === "south" && setLocal(o, { x: o.x + 1.25, z: o.z + 2.63, radius: 2.4, known: true, probe: 1.48, pad: 0.052 }), n.limited ? task(n.warning, "找附近可走段", () => openNearby("alternate"), "alternate") : allowed(lineFor(e)) ? task(n.warning, "前往" + n.entry, () => atStation(n.entry, e), "transfer") : task("此索道在本演示中不可乘。", "查看其他入口", openStarts, "blocked"), t && setHash("start", e), rememberLens(), hud(0, true), true;
  }
  function atStation(e, t = null, n = true) {
    let o = pin(e);
    if (!o) return false;
    let p = t || Object.keys(gates).find((y) => gates[y].entry === e || gates[y].upper === e) || null, i = cable.lines.find((y) => y.a === e || y.b === e), r = i?.b === e;
    return fresh("station"), label = e, gate = p, gateSteps(p, r ? 3 : 1), notice = (r ? "索道上站" : "索道下站") + " · 站点标记", usePoint(o, { mark: true, half: 31 }), actor.visible = false, allowed(i) ? r ? upperTask(p, e, i) : task("已到 " + e + "。选择乘索道，不另画未核实接驳。", "坐" + i.name, () => ride(i.name, 0, false, true, p), "ride") : (notice = "受限站点 · 只看位置", task("这里不作乘降或换乘。", "看其他地点", () => openNearby("alternate"), "alternate")), n && setHash("place", e), rememberLens(), hud(0, true), true;
  }
  function upperTask(e, t, n) {
    let o = gates[e], p = o?.upper === t ? o.trail : null, i = p && route.policy.plan(p);
    if (i) {
      let r = i.at(0), y = pin(t), v = y ? Math.hypot(r.x - y.x, r.z - y.z) : NaN, te = t + "到步道起点" + (Number.isFinite(v) && v >= 3 ? "约 " + meters(v) : "的最后接驳") + "未核实；本演示在已绘步道起点落脚。";
      t === "十八罗汉峰站" && (te = "站房至已绘起点待核，三维直接落在轩辕云道原路端。"), task(te, t === "十八罗汉峰站" ? "沿轩辕云道出发" : "从已绘步道出发", () => startWalk(p, 0, { label: t, gate: e }), "onTrail");
    } else {
      let r = graph.nextArms(t, "", 3);
      r.length ? task("站房仅作位置参考。选已绘步道落脚，不经过未核实接驳。", "选择下一段", () => openBranches(r, "已绘步道"), "nextTrail") : task("没有核实连续步道。不在这里补线。", "去上帝视角", () => enterOver(false), "overlook");
    }
  }
  function ride(e, t = 0, n = false, o = false, p = null) {
    let i = cable.lines.find((te) => te.name === e);
    if (!allowed(i)) return tell("这条索道只展示位置，不开放乘坐。"), false;
    let r = p || Object.keys(gates).find((te) => gates[te].line === e), y = clamp(Number(t) || 0), v = i.at(y);
    return !v || !Number.isFinite(v.x + v.y + v.z) ? false : (fresh("rail"), label = e, gate = r || null, gateSteps(gate, 2), currentRail = { l: i, at: y, down: n, sign: n ? -1 : 1 }, planPlay = o, notice = "在缆车上 · 加速预演", i.ride(y, n), usePoint(v, { half: 55 }), aimAtRail(), rememberLens(), railTask(), syncRideHash(), hud(0, true), true);
  }
  function syncRideHash() {
    if (!currentRail) return;
    let { l: e, at: t, down: n } = currentRail;
    setHash("ride", e.name, { at: t.toFixed(3), ...n ? { down: "1" } : {} });
  }
  function railTask() {
    if (!currentRail) return;
    let { l: e, at: t, down: n } = currentRail;
    if (n ? t <= 0 : t >= 1) {
      if (gateSteps(gate, 3), n) {
        task("已到 " + e.a, "看下站", () => atStation(e.a, gate), "lowerStation");
        return;
      }
      upperTask(gate, e.b, e);
    } else planPlay ? task("索道加速预演 · 非实际时刻", "暂停乘车", () => {
      planPlay = false, railTask(), syncRideHash();
    }, "pauseRide") : task(n ? "沿索线向下站" : "沿索线向上站", "继续乘车", () => {
      planPlay = true, railTask();
    }, "playRide");
  }
  function aimAtRail() {
    if (!currentRail) return;
    let { l: e, at: t, down: n } = currentRail;
    mapAnchor = e.at(t);
    let o = e.at(clamp(t - 2e-3)), p = e.at(clamp(t + 2e-3)), i = Math.atan2(p.x - o.x, p.z - o.z);
    anchorReady || (targetYaw = Number.isFinite(i) ? i + (n ? 0.6 : -0.78) : defaultYaw), mapAnchor && desire.set(mapAnchor.x, mapAnchor.y + 1.7, mapAnchor.z);
  }
  function startWalk(e, t = 0, n = {}) {
    let o = route.policy.plan(e);
    if (!o?.legs?.length) return tell("当前位置没有确认的连续步道，保持原处。"), false;
    let p = clamp(Number(t) || 0, 0, o.length), i = kind, r = n.view ?? (n.keepLens && kind === "walk" ? route.getViewH?.() : null);
    return fresh("walk"), label = visibleName(n.label) ? n.label : shortName(e.find(visibleName) || ""), gate = n.gate ?? (n.keepEpisode ? gate : null), gate ? gateSteps(gate, 3) : episode = null, notice = "沿已有步道 · 非导航", route.anchor(e, p, false, false, "iso") ? (r ? route.restoreViewH?.(r) : glideTo(o, p), n.record !== false && setHash("walk", e.join(","), { d: p.toFixed(2) }), route.setDriveH?.(null), touchStamp = time, seekActive = p, task("", "", null), hud(0, true), i === "overlook" && !calm.matches && root.animate && root.animate([{ opacity: 0.76 }, { opacity: 1 }], { duration: 230 }), true) : (tell("已绘步道无法接入，未移动。"), false);
  }
  function glideTo(e, t) {
    if (!e?.glide) return false;
    let n = e.glide(Math.max(0, t - 0.35)), o = e.glide(Math.min(e.length, t + 5.5)), p = o.x - n.x, i = o.z - n.z;
    if (Math.hypot(p, i) < 0.19) return false;
    let r = Math.atan2(p, i) + 0.28 - Math.PI * 0.78, y = Math.atan2(Math.sin(r), Math.cos(r));
    return route.restoreViewH?.({ yaw: y, pitch: 0, range: 0.67 });
  }
  function previewOnly(name){
    const start=gates[gateKey.get(name)];
    if(start)return !!start.limited;
    const line=cable.lines.find(q=>q.a===name||q.b===name||q.name===name);
    return !!(by.get(name)?.closed||route.policy.stop(name)||PREFERRED.has(name)||line&&!allowed(line));
  }
  function offerReturn(before,ok){
    if(before&&ok){
      returnView=before;
      buttons.hsBackToPath.textContent="‹ 回到"+before.label;
      buttons.hsBackToPath.hidden=false;
    }
    return ok;
  }
  function goto(e, t = {}) {
    let n = String(e ?? "").trim().slice(0, 90);
    if (!n) return false;
    const y=previewOnly(n);
    if(y&&over.active)exitOver(true);
    const before=y?rememberLocation():null;
    const station=name=>offerReturn(before,atStation(name,null,t.record!==false));
    if(gateKey.has(n))return offerReturn(before,atGate(gateKey.get(n),t.record!==false));
    if(["白亭站","慈光阁站","松谷站","云谷寺站"].includes(n))return station(n);
    let o = cable.lines.find((v) => v.name === n);
    if (o) return allowed(o) ? ride(n, 0, false, false) : pin(o.b) ? station(o.b) : (tell("索道不开放。"), false);
    let p = pin(n), r = table.get(n);
    if (!p) return tell("没找到这个地点。"), false;
    tilt=targetTilt=43*DEG;
    if (fresh("place"), episode = null, gate = null, label = shortName(n), usePoint(p, { mark: true, half: t.half ?? (n === "排云型旅" ? 34 : r?.kind === "peak" ? 30 : 26) }), n === "排云型旅" && (yaw = targetYaw = 2.33), y) notice = "受限 · 只看位置", task("此处不作为走路或乘车的起点。", "找附近可走段", () => openNearby("alternate"), "alternate");
    else {
      let v = graph.pathLandmark(n, p.x, p.z, 74, { height, stand: clear, preferred: quick[n] || [] }), te = chooseLocalSupport({ ...p, height, clear, known: false, limit: 0 });
      landing=v;
      if(te&&(!v||v.gap>5.2&&!stage.covered(te))) {
        setLocal(p,{radius:2.92,pad:.025});
      }else if(v){
        staged.plant(v.at,{extent:0,pad:Math.max(.023,v.at.y-height(v.at.x,v.at.z))});
        pad={...v.at,hasRoad:true,gap:v.gap,radius:0};
      }
      if(v){
        const me = Math.round(v.gap);
        notice = pad?.hasRoad && me > 1 ? "位于附近步道" : "原地观景";
        const be = n;
        const note = me > 1 ? northLocal(v.at.x - p.x, v.at.z - p.z).text + "侧步道 · 距景点中心约 " + meters(v.gap) : "从脚下的步道出发";
        task(note, "沿步道走", () => startWalk(v.names, v.d, { label: be }), "onTrail");
      } else pad ? (notice = "地图中心 · 小范围观景，不连步道", task("这里只模拟观景。未核实能从此接入步道。", "找附近步道", () => openNearby("alternate"), "alternate")) : (notice = "地图中心 · 没有可用落脚", task("地标、陡坡或未核接驳仅供观看；不把人物放进去。", "另选落脚", () => openNearby("alternate"), "alternate"));
    }
    if (n==="西海大峡谷") {
      tilt=targetTilt=29*DEG; yaw=targetYaw=-.43;
      half=goalHalf=32;stand.copy(p);stand.y+=6.5;desire.copy(stand);
    }
    if(before){
      offerReturn(before,true);
      notice="受限 · 正在远望";
    }
    if (!y && actor.visible) {
      // Fit the player and the landmark without changing survey positions.
      const dx=actor.position.x-p.x,dz=actor.position.z-p.z,span=Math.hypot(dx,dz);
      if(span>6) yaw=targetYaw=Math.atan2(dx,dz)+0.97;
      tilt=targetTilt=43*DEG;
      if(n==="迎客松"){yaw=targetYaw=-1.93;tilt=targetTilt=30*DEG}
      if(n==="光明顶"){yaw=targetYaw=-1.05;tilt=targetTilt=21*DEG}
      const mid=V().copy(actor.position).lerp(p,0.48);
      if(n==="光明顶"){mid.x-=4;mid.y+=7.8;mid.z-=6}
      if(n==="迎客松"){mid.copy(actor.position).lerp(p,.56);mid.y+=1.4}
      stand.copy(mid);desire.copy(mid);
      half=goalHalf=n==="光明顶"?20.8:n==="迎客松"?11.8:Math.max(10.4,span*0.39+5.1);
      if(n==="排云型旅"){
        yaw=targetYaw=1.40;tilt=targetTilt=46*DEG;half=goalHalf=13.4;
        stand.copy(actor.position).lerp(p,.22);stand.y+=1.25;desire.copy(stand);
      }
    }
    rememberLens();
    return t.record !== false && setHash("place", n), hud(0, true), true;
  }
  function restore(e = location.hash) {
    let t = new URLSearchParams(e.replace(/^#/, ""));
    if (t.has("start") && atGate(t.get("start"), false) || t.has("place") && goto(t.get("place"), { record: false })) return true;
    if (t.has("walk")) {
      let n = t.get("walk").split(",");
      const record=history.state;
      const lens=record?.walkLink===e&&validView(record.lens)?record.lens:null;
      if(n.length>=2&&n.length<=4&&n.every(o=>by.has(o))&&startWalk(n,Number(t.get("d"))||0,{record:false,view:lens})){
        writtenView=lens;
        return true;
      }
    }
    if(t.has("ride")&&ride(t.get("ride"),Number(t.get("at"))||0,t.get("down")==="1"))return true;
    if(t.has("sun")&&goto("丹霞峰")||t.has("detail")&&goto(t.get("detail")))return true;
    const ok=atGate("east",true);
    if(e)tell(t.has("ride")?"该线路未开放乘坐，已回到东大门。":
      "该位置或路线当前不可用，已回到东大门。可从附近地点另选。",6500);
    return ok;
  }
  function enterOver(e = false) {
    if(root.hasAttribute("data-quiet"))toggleQuiet();
    saveCursor();
    if (over.active) {
      e && over.nearHere();
      return;
    }
    let t = person();
    save = { here: t, avatar: actor.position.clone(), visible: actor.visible, kind, place: location.hash, shot: route.getViewH?.(), cursor: kind === "walk" ? route.cursor : null, clouds: land.clouds?.visible, planPlay, notice, episode, label, gate, selectCenter, pad, landing, camera: { stand: stand.clone(), target: desire.clone(), half, goalHalf, yaw, targetYaw, tilt, targetTilt } }, clearMotion(), kind === "walk" && (setMode("orbit"), close(), network.move(null), ctrl.enabled = false), land.clouds && (land.clouds.visible = false), actor.visible = false, planPlay = false, kind = "overlook", rendering || (terrainRenderer = overviewTerrain({ T, land, renderer }), rendering = true), terrainRenderer?.enable(), over.begin(t, { target: ctrl.target.clone(), eye: camera.position.clone(), half: save.kind === "walk" ? route.projection?.half || 23 : half }), e && over.nearHere(), root.dataset.stage = kind, root.dataset.lens = "overview", buttons.hsGod.setAttribute("aria-pressed", "true"), buttons.hsOverBar.hidden = false, buttons.hsDock.hidden = true, buttons.hsJourney.hidden = buttons.hsPlaceMark.hidden = buttons.hsAvatarMark.hidden = buttons.hsWaymark.hidden = true, buttons.hsGod.firstChild.nodeValue = "返回漫游 ", hud(0, true);
  }
  function exitOver(e = true) {
    if (!over.active) return false;
    let t = save;
    if (save = null, over.end(), terrainRenderer?.disable(), land.clouds && typeof t?.clouds == "boolean" && (land.clouds.visible = t.clouds), buttons.hsGod.setAttribute("aria-pressed", "false"), buttons.hsGod.firstChild.nodeValue = "上帝视角 ", buttons.hsDock.hidden = false, buttons.hsOverBar.hidden = true, root.dataset.lens = "iso", view = null, e && t) if (t.cursor?.route) episode = t.episode, startWalk(t.cursor.chosen, t.cursor.d, { label: t.label, gate: t.gate, view: t.shot });
    else {
      kind = t.kind, label = t.label, gate = t.gate, episode = t.episode, notice = t.notice, actor.position.copy(t.avatar), actor.visible = t.visible, planPlay = t.planPlay, selectCenter = t.selectCenter, pad = t.pad, landing = t.landing;
      let n = t.camera;
      stand.copy(n.stand), desire.copy(n.target), { half, goalHalf, yaw, targetYaw, tilt, targetTilt } = n, anchorReady = true, putView(0), kind === "rail" && railTask();
    }
    else kind = "gate";
    return hud(0, true), true;
  }
  function toggleOver() {
    over.active ? exitOver(true) : enterOver();
  }
  function pickRoad(e) {
    if (!e?.offer) return tell("该处没有可走的已绘步道。"), false;
    let t = graph.seek(e);
    if (!t) return tell("这段步道无法作为独立落脚。"), false;
    let n = visibleName(t.names[0]) ? t.names[0] : visibleName(t.names[1]) ? t.names[1] + "附近" : "已绘步道";
    return startWalk(t.names, t.d, { label: n });
  }
  function mapClick(e, t) {
    if (hasModal()) return;
    if (over.active) {
      over.select(e, t);
      return;
    }
    let n = worldAt(e, t);
    if (n) if (kind === "walk") {
      let o = graph.look(n.x, n.z, 7.2, { allowRestricted: true });
      if (!o) return;
      if (!o.offer) {
        tell("此路段受限，保持当前位置。");
        return;
      }
      let p = route.cursor, i = graph.inProgress(o);
      if (i == null) {
        tell("不是当前连续步道。点「下一段」或用上帝视角。");
        return;
      }
      if (Math.abs(i - p.d) > 74) {
        tell("超过近处步行范围。可拖路线进度或用上帝视角快移。");
        return;
      }
      guide?.stop();
      route.walkToH?.(i) && (tell("沿原步道走到标记处。", 1900), sticky.distance = i, sticky.x = o.at.x, sticky.z = o.at.z);
    } else pad && pad.radius && !staged.seek(n.x, n.z) && tell("只在当前示意小坪内移动。去下一站请点下方按钮。", 2800);
  }
  let ray = new T.Ray(), nearPoint = V(), farPoint = V();
  function worldAt(e, t) {
    let n = e / innerWidth * 2 - 1, o = 1 - t / innerHeight * 2;
    nearPoint.set(n, o, -1).unproject(camera), farPoint.set(n, o, 1).unproject(camera);
    let p = ray;
    if (p.origin.copy(nearPoint), p.direction.copy(farPoint).sub(nearPoint).normalize(), p.direction.y > -0.012) return null;
    let i = 0, r = 2, y = 1, v = V(), te = (ve) => {
      p.at(ve, v);
      let be = height(v.x, v.z);
      return Number.isFinite(be) ? v.y - be : 1 / 0;
    };
    for (let ve = 0; ve < 27; ve++) {
      if (te(r) <= 0) {
        y = 0;
        break;
      }
      if (i = r, r = r * 1.44 + 1, r > 9800) break;
    }
    if (y) return null;
    for (let ve = 0; ve < 18; ve++) {
      let be = (i + r) * 0.5;
      te(be) > 0 ? i = be : r = be;
    }
    let me = p.at((i + r) * 0.5, V());
    return me.x < -11826 || me.x > 11826 || me.z < -11826 || me.z > 11826 ? null : me;
  }
  const landscape=landscapeLens({height});
  function putView(e) {
    if (over.active) {
      view = over.show(e, aim);
      return;
    }
    if (kind === "walk") {
      view = null;
      return;
    }
    if (!mapAnchor) return;
    currentRail ? aimAtRail() : actor.visible && (kind === "gate" || kind === "place" || kind === "station") && time > sceneFocusUntil && (staged.step.speed > 9e-3 || kind === "gate" && gate === "east") && desire.copy(actor.position);
    let n = calm.matches ? 1 : 1 - Math.exp(-Math.max(1e-3, e) / 0.172);
    stand.lerp(desire, n), half += (goalHalf - half) * n;
    let o = Math.atan2(Math.sin(targetYaw - yaw), Math.cos(targetYaw - yaw));
    // Limit angular velocity on a large reset and drop frames. Small mouse
    // moves retain the original response time, including at 120 Hz.
    const step=Math.min(.034,e);
    yaw+=calm.matches?o:clamp(o*(1-Math.exp(-step/.082)),-step*4.75,step*4.75);
    tilt=calm.matches?targetTilt:damping(tilt,targetTilt,step,.103);
    let p = 34, i = half / Math.tan(p * DEG * 0.5) + (kind==="place"?18:0);
    lookTarget.copy(stand);
    if(kind!=="rail")lookTarget.y+=1.22;
    if(kind==="place"){
      const pose=actor.visible?stage.solve(actor.position,yaw,tilt,e,calm.matches||startFrame):{yaw,pitch:tilt};
      startFrame=false;
      if(actor.visible){
        const amount=Math.min(1,Math.abs(pose.shift)*1.35+pose.lift*2.6);
        lookTarget.lerp(actor.position,amount*.87);
        lookTarget.y+=amount*1.3;
      }
      landscape.frame(cam,lookTarget,actor.visible?actor.position:null,pose.yaw,pose.pitch,half,camera.aspect,i);
    }else{
      cam.set(lookTarget.x + Math.sin(yaw) * Math.cos(tilt) * i, lookTarget.y + Math.sin(tilt) * i, lookTarget.z + Math.cos(yaw) * Math.cos(tilt) * i);
    }
    let r = height(cam.x, cam.z);
    Number.isFinite(r) && (cam.y = Math.max(cam.y, r + 4.2)), aim(lookTarget, cam), view = { iso: 1, first: 0, half, fov: p, distance: cam.distanceTo(lookTarget) };
  }
  function controls() {
    let e = (held.has("d") ? 1 : 0) - (held.has("a") ? 1 : 0) + jsX, t = (held.has("w") ? 1 : 0) - (held.has("s") ? 1 : 0) + jsY, n = Math.max(1, Math.hypot(e, t)), [o, p] = screenDrive(e / n, t / n, yaw);
    return { x: o, z: p, boost: boost || held.has("shift"), paused: hasModal() };
  }
  let blockedFor=0;
  function moveOnPad(dt) {
    if(!staged.active||!actor.visible||over.active)return;
    const input=controls(), moved=staged.update(dt,input);
    if(input.paused||!pad?.radius||Math.hypot(input.x,input.z)<.03||moved){
      blockedFor=0;
      return;
    }
    blockedFor+=dt;
    if(blockedFor>.32){
      blockedFor=-Infinity;
      tell(kind==="gate"&&buttons.simpleTask.dataset.action==="transfer"
        ?"小坪到这里就停了。点「"+buttons.simplePrimary.textContent+"」预演接驳。"
        :"这里不能继续走。可转身，或打开附近地点选步道。",3000);
    }
  }
  function saveCursor(){
    if(kind!=="walk"||over.active)return;
    const t=route.cursor;
    if(!t?.chosen?.length||!Number.isFinite(t.d))return;
    const v=route.getViewH?.();
    if(seekActive!=null&&Math.abs(t.d-seekActive)<.005&&writtenView&&v&&
      Math.abs(writtenView.yaw-v.yaw)+Math.abs(writtenView.pitch-v.pitch)+Math.abs(writtenView.range-v.range)<.0001)return;
    setHash("walk",t.chosen.join(","),{d:t.d.toFixed(2)});
    touchStamp=time;
    seekActive=t.d;
  }
  function tick(e) {
    if (time += e, kind === "walk" && !over.active) {
      if(time-touchStamp>.66){saveCursor();touchStamp=time;}
      return false;
    }
    if (currentRail && planPlay && !hasModal() && !over.active) {
      let t = currentRail, n = clamp(t.at + t.sign * e / 21);
      const arrived = t.down ? n < 1e-4 : n > 0.9999;
      t.at = arrived ? (t.down ? 0 : 1) : n;
      t.l.ride(t.at, t.down);
      if(arrived){planPlay = false;railTask();syncRideHash()}
    }
    moveOnPad(e);
    if(!over.active&&!hasModal())localCrowd(e);else hideCrowd();
    putView(e);
    return true;
  }
  function localCrowd(e) {
    const canMeet = kind === "gate" && gate === "east" && !!network.makeVisitorH && !!pad;
    if (!canMeet) {
      hideCrowd();
      return;
    }
    let n = pin(gates.east.name);
    if (!localActors.length && n) for (let [o, p] of [[0, [-3.17, 2.62, 9199944]], [1, [0.86, 3.03, 4284275]], [2, [2.98, 1.36, 6124113]]].slice(0, innerWidth < 328 ? 2 : 3)) {
      let [i, r, y] = p, v = network.makeVisitorH?.(y, false, o);
      if (!v?.userData?.pose) continue;
      let te = chooseLocalSupport({ x: n.x + i, z: n.z + r, height, clear, limit: 1.5, known: true });
      if (!te) {
        v.visible = false;
        continue;
      }
      v.userData.localBase = te, v.userData.localPhase = 0, v.userData.localTime = time, v.userData.walk = stagedWalk({ actor: v, height, clear }), v.userData.walk.plant(te, { extent: 1.47, pad: 0.049, heading: 0.73 + o * 0.41 }), allowAcknowledgement(v), localActors.push(v);
    }
    for (let [o, p] of localActors.entries()) {
      if (!p.userData.localBase) continue;
      p.visible = true;
      const base=p.userData.localBase,walk=p.userData.walk;
      const elapsed=time-p.userData.localTime+o*7,period=17.8+o*4.72;
      const phase=elapsed/period,cycle=Math.floor(phase);
      const pause=.18+.22*(.5+.5*Math.sin(cycle*1.97+o));
      const destination=cycle*2.4+o*.74;
      const targetX=base.x+.82*Math.sin(destination);
      const targetZ=base.z+.74*Math.cos(destination);
      let vx=targetX-p.position.x,vz=targetZ-p.position.z;
      const playerGap=actor.visible?Math.hypot(actor.position.x-p.position.x,actor.position.z-p.position.z):99;
      if(phase-cycle<pause||playerGap<1.18||greeting?.object===p)vx=vz=0;
      walk.update(e,{x:clamp(vx*.86,-.51,.51),z:clamp(vz*.86,-.51,.51)});
    }
  }
  function hideCrowd() {
    for (let e of localActors) e.visible = false, e.userData.walk?.stop();
  }
  function project(e, t, n) {
    return actorTarget.set(e, n, t).project(camera), { x: (actorTarget.x + 1) * innerWidth / 2, y: (1 - actorTarget.y) * innerHeight / 2, z: actorTarget.z };
  }
  function placeMarks() {
    let e = buttons.hsPlaceMark;
    if ((kind === "place" || kind === "station" || kind === "gate" && gates[gate]?.limited) && selectCenter && !hasModal()) {
      let p = project(selectCenter.x, selectCenter.z, selectCenter.y + (kind === "gate" ? 3.7 : kind === "station" ? 8 : 1.5));
      e.hidden = !(p.z > -1 && p.z < 1 && p.x > 32 && p.x < innerWidth - 32 && p.y > 100 && p.y < innerHeight - 92), e.hidden || (e.style.left = p.x + "px", e.style.top = p.y + "px", e.lastChild.textContent = label + (kind === "gate" ? " · 原位置" : kind === "station" ? " · 站点" : " · 中心标记"));
    } else e.hidden = true;
    let n = buttons.hsAvatarMark;
    if (kind === "place" && actor.visible) e.hidden=true;
    if (!actor.visible || !["gate", "station", "walk", "place"].includes(kind) || hasModal()) {
      n.hidden = true;
      return;
    }
    let o = project(actor.position.x, actor.position.z, actor.position.y + 1.79);
    n.hidden = o.z > 1 || o.z < -1 || o.x < 10 || o.x > innerWidth - 10 || o.y < 80 || o.y > innerHeight - 139, n.hidden || (n.style.left = o.x + "px", n.style.top = o.y - 12 + "px");
  }
  function showWaymark() {
    let e = buttons.hsWaymark;
    if (kind !== "walk" || hasModal()) {
      e.hidden = true;
      return;
    }
    let t = route.cursor, n = t?.route;
    // Don't indicate a way across a junction before a direction was chosen.
    const next=n&&t.d<=9&&nextFork(t);
    if (!n || t.d > 9 || n.length - t.d < 3 || (next && next.d-t.d<5.2) || (forkHere(t)?.d>0)) {
      e.hidden = true;
      return;
    }
    let o = n.glide(t.d + 2.35), p = n.glide(t.d + Math.min(5.2, n.length - t.d)), i = project(o.x, o.z, o.y + 0.26), r = project(p.x, p.z, p.y + 0.26), y = Math.hypot(r.x - i.x, r.y - i.y);
    e.hidden = !(y > 8 && r.z > -1 && r.z < 1 && r.x > 25 && r.x < innerWidth - 25 && r.y > 123 && r.y < innerHeight - 150), e.hidden || (e.style.left = r.x + "px", e.style.top = r.y + "px", e.querySelector("svg").style.rotate = Math.atan2(r.y - i.y, r.x - i.x) + "rad");
  }
  function segmentHud() {
    let e = buttons.hsJourney;
    if (!episode?.key || kind === "overlook") {
      e.hidden = true;
      return;
    }
    let { key: t, step: n } = episode, o = gates[t], p = o.limited ? "closed" : allowed(lineFor(t)) ? "open" : "closed";
    e.hidden = false;
    let i = [t, n, p].join("/");
    if (e.dataset.flow === i) return;
    e.dataset.flow = i;
    let r = o.limited ? [o.label, "只看位置"] : [o.label, o.entry, o.line, "山上步道"];
    e.querySelector("ol").replaceChildren(...r.map((v, te) => {
      let me = element("li", { textContent: v });
      return te === n && me.setAttribute("aria-current", "step"), te < n && (me.dataset.step = "done"), o.limited && te === 1 && (me.dataset.step = "closed"), me;
    })), setText("hsJourneyNote", o.limited ? "没有开放步道" : n === 0 ? "接驳预演" : n === 1 ? "接下来乘索道" : n === 2 ? "加速预演 · 非实际时长" : "请从已绘步道出发");
  }
  let lastEndpoint,continuation;
  function onward(path){
    if(lastEndpoint!==path){
      lastEndpoint=path;
      const last=path.legs.at(-1);
      continuation=last&&graph.nextArms(last.b,last.a,1).length>0;
    }
    return continuation;
  }
  function routeHud(e) {
    let t = route.cursor, n = buttons.hsSegment;
    if (kind === "walk" && t?.route) {
      n.hidden = false;
      let o = t.route, p = o.legs.find((be) => t.d < be.end) || o.legs.at(-1);
      label=trailLabel(t);
      let r = shortName(t.chosen.at(-1)), y = visibleName(p?.b) ? shortName(p.b) : r, v = o.length - t.d, te = t.chosen.some(isGap), me = te ? "百步云梯接驳待核 · 不越过空白" : v < 0.13 ? "到达已绘路端 · " + r : "沿步道走向 " + y + " · 余 " + remainingLabel(v);
      const here=forkHere(t), upcoming=nextFork(t);
      if(here&&here.d>0&&!te)me="已到岔口 · 请选择方向";
      else if(upcoming&&!te)me="前方岔口 · "+remainingLabel(upcoming.d-t.d)+" · 终点 "+r;
      setText("hsSegmentTitle", me), setText("hsSegmentMeta", meters(t.d) + " / " + meters(o.length) + (o.up > 1 ? " · ↑ " + meters(o.up) : "")), setText("simpleCaption", overlap?"楼廓与步道重叠 · 剖视示意，请勿穿楼":(p?.grade > 25 ? "陡段 · " : "") + "已有步道"), (!wasTouch || e) && (buttons.hsWalkSeek.max = String(o.length), buttons.hsWalkSeek.value = String(t.d), buttons.hsWalkSeek.setAttribute("aria-valuetext", "已走 " + meters(t.d) + "，剩 " + remainingLabel(v)));
      let ve = v < 0.132;
      const terminal=ve&&!te&&!onward(o);
      setText("hsTrailAhead",terminal?"另选起点":ve?te?"找附近步道":"下一段步道":"附近岔路");
      buttons.hsTrailAhead.disabled=false;
      setText("hsTurn",terminal?"原路返回":"换方向");
      buttons.hsTurn.disabled=false;
      task("", "", null);
    } else n.hidden = true;
  }
  function socialHud() {
    let e = buttons.hsConversation;
    if (over.active || hasModal() || !["gate", "walk", "place"].includes(kind)) {
      e.hidden = true, socialNear = null;
      return;
    }
    if (socialNear = choiceNear({ actor, visitors: [...localActors, ...network.visitorsH || []], clear, stage: kind }), greeting && !greeting.object.visible && (greeting = null, buttons.hsReply.hidden = true), greeting?.object?.userData.hSocial) {
      let t = greeting.object, n = actor.position.x - t.position.x, o = actor.position.z - t.position.z, p = Math.hypot(n, o), i = t.userData.hSocial, r = time - greeting.t;
      i.warmth = p < 4.1 ? Math.min(clamp((r + 0.026) / 0.19), clamp((2.45 - r) / 0.55)) : 0, i.looking = clamp(Math.atan2(Math.sin(Math.atan2(n, o) - t.rotation.y), Math.cos(Math.atan2(n, o) - t.rotation.y)), -1, 1), i.warmth || (buttons.hsReply.hidden = true, greeting = null);
    }
    e.hidden = !socialNear && !greeting, buttons.hsTalk.disabled = !socialNear || time - talkAt < 1.16;
  }
  function sayHi() {
    if (!socialNear || over.active || hasModal() || time - talkAt < 1.16) return;
    if(root.hasAttribute("data-quiet"))toggleQuiet();
    let e = socialNear.object;
    allowAcknowledgement(e), greeting = { ...socialNear, t: time }, talkAt = time;
    let t = kind === "gate" ? ["早。白亭站是下一站，这处小坪只是漫游起点。", "你好。去白亭站要先换乘；这里不直接连到山道。", "早。要是想先看全山，打开上帝视角找找东海索道。"] : kind === "walk" ? ["你好。我停一下，让你先走。", "抬头看看山脊。前行沿浅绿标记的已绘步道。", "你好。上帝视角可以看下个景点，返回时还在刚才的路上。"] : ["你好。要继续走，可以先看附近的已绘步道。"], n = t[socialNear.slot % t.length];
    setText("hsReply", n), buttons.hsReply.hidden = false, buttons.hsConversation.hidden = false;
  }
  function visualControls() {
    let e = kind === "walk" || actor.visible && (pad?.radius > 0 || pad?.hasRoad);
    setText("hsTouchHint", kind === "walk" ? "上推沿步道前进 · 松手停" : "拖动行走 · 松手停"), buttons.hsKeys.hidden = !e || coarse.matches || innerWidth < 738, buttons.hsTouch.hidden = !e || !(coarse.matches || innerWidth < 738);
  }
  function hud(e = performance.now(), t = false) {
    if (!root) return;
    guide?.update(kind,person(),t ? 0 : time);
    if (over.active) {
      over.paint(), t && (setText("simplePlaceName", "全山 · 上帝视角"), setText("simpleMetric", "同一片 3D 地形"), setText("simpleCaption", "实线可落脚 · 关闭路段不可走"), root.dataset.stage = kind, root.dataset.lens = "overview");
      return;
    }
    placeMarks();
    showWaymark();
    if (!t && e - lastHud < 94) return;
    lastHud = e, root.dataset.stage = kind, root.dataset.lens = "iso", routeHud(t), segmentHud(), visualControls(), socialHud();
    let n = person();
    buttons.hsPaiyun.hidden=kind!=="gate"||gate!=="east";
    setText("simplePlaceName", label), setText("simpleMetric", n && Number.isFinite(n.y) ? "海拔约 " + Math.round(n.y) + " m" : "位置示意"), kind !== "walk" && setText("simpleCaption", notice + (currentRail ? " · " + Math.round(currentRail.at * 100) + "%" : "")), (t || e - lastLoc > 345) && (lastLoc = e, hereEvent());
  }
  function setKey(e, t) {
    if (t) guide?.stop();
    if (t ? held.add(e) : held.delete(e), !over.active) {
      if (kind === "place" && landing && pad?.hasRoad && t && e !== "shift") {
        let n = landing, o = label;
        startWalk(n.names, n.d, { label: o }) && (held.add(e), route.setInput(e, true));
        return;
      }
      kind === "walk" && route.setInput(e, t);
    }
  }
  function zoom(e, t = null, n = "auto") {
    if (over.active) {
      over.zoom(e, t, n);
      return;
    }
    kind === "walk" ? route.zoom(e) : goalHalf = clamp(goalHalf * e, 5, kind === "rail" ? 154 : 107);
  }
  function resetLens() {
    if (over.active) {
      over.home(false);
      return;
    }
    if (kind === "walk") {
      let e = route.cursor;
      glideTo(e?.route, e?.d) || route.faceForward();
      return;
    }
    if (!homeLens) return;
    targetYaw = homeLens.yaw;
    targetTilt = homeLens.tilt;
    goalHalf = homeLens.half;
    if (kind !== "rail") desire.copy(homeLens.target);
  }
  function modal(e) {
    if (!e) return;
    if(root.hasAttribute("data-quiet"))toggleQuiet();
    buttons.simpleMsg.hidden=true;
    for (let n of dialogs()) n !== e && n.open && n.close();
    clearMotion();
    if(e.open)return;
    // A shortcut often starts at BODY, which cannot take focus back from
    // an embedded map. Give the dialog a focusable return target instead.
    if(document.activeElement===document.body)root.focus({preventScroll:true});
    returnFocus=document.activeElement;
    e.showModal();
  }
  function openAtlas() {
    let e = buttons.simpleAtlasDialog;
    if(e.open){e.close();return;}
    if(kind==="walk"){
      label=trailLabel(route.cursor);
      resumeMap=guide.pauseForMap();
    }
    if(!iframe){
      iframe=element("iframe",{title:"黄山可缩放平面地图",src:"./trip.html?embed=1"});
      // Expose the embedded page's own loading or error state as soon as
      // it has loaded, even when no map-ready message will arrive.
      iframe.addEventListener("load",()=>{e.dataset.frameLoaded="true";hereEvent();});
      buttons.simpleAtlasFrame.append(iframe);
    }
    modal(e);
    hereEvent();
  }
  function hereEvent() {
    if (!atlasReady || !buttons.simpleAtlasDialog?.open || !iframe?.contentWindow) return;
    let e = person();
    if (!e || !Number.isFinite(e.x + e.z)) return;
    let t = table.has(e.name) ? e.name : [...gateKey.keys()].find((n) => shortName(n) === e.name) || "";
    iframe.contentWindow.postMessage({ type: "huangshan-atlas:here", x: e.x, z: e.z, name: t }, location.origin);
  }
  function acceptAtlas(e) {
    if (!iframe || e.origin !== location.origin || e.source !== iframe.contentWindow) return;
    let t = e.data;
    if (t?.type === "huangshan-atlas:ready") {
      // Embedded only. Keep the public standalone map intact and offer
      // a single, persistent escape next to the map's title.
      const embedded=iframe.contentDocument;
      if(embedded){
        embedded.addEventListener("keydown",toggleMapKey,true);
        for(const id of ["mapBack","headBack","backWorld"]){
          const duplicate=embedded.getElementById(id);
          if(duplicate)duplicate.style.setProperty("display","none","important");
        }
      }
      // Ready is sent once. Closing before it arrives must not break
      // the next visit, or pull keyboard focus away from the trail.
      atlasReady=true;
      buttons.simpleAtlasDialog.dataset.atlasReady="true";
      if(buttons.simpleAtlasDialog.open&&!calm.matches)iframe.focus({preventScroll:true});
      hereEvent();
      return;
    }
    if(!buttons.simpleAtlasDialog.open)return;
    if (t?.type === "huangshan-atlas:close") {
      buttons.simpleAtlasDialog.close();
      return;
    }
    t?.type !== "huangshan-atlas:pick" || typeof t.value != "string" || t.value.length > 80 || !["start", "place"].includes(t.kind) || (buttons.simpleAtlasDialog.close(), t.kind === "start" ? atGate(t.value) : goto(t.value));
  }
  function openStarts() {
    modal(buttons.simpleStartDialog);
  }
  function drawNear(e = "") {
    let t = buttons.hsNearRows;
    if (nearMode === "branches") {
      t.replaceChildren(...nearArms.map((y) => {
        let v = y.mode === "seek" ? "在当前已绘步道快移，不跨空白" : y.mode === "walk" ? "沿当前步道走 · "+remainingLabel(y.d-route.cursor.d) : (y.direction||"沿步道")+" · "+meters(y.length)+(y.up>1?" · 爬升 "+meters(y.up):""), te = () => {
          if (y.mode === "seek") {
            route.seekH?.(y.d), hud(0, true);
            return;
          }
          if (y.mode === "walk") {
            guide.walk(y.d,y.fork);
            return;
          }
          startWalk(y.names, y.d, { keepEpisode: true });
        };
        return nearRow(y.name, v, te, y.mode === "seek" ? "快移" : y.mode === "walk" ? "步行" : "走这段");
      }));
      return;
    }
    let n = person() || mapAnchor, o = e.trim().normalize("NFKC").toLowerCase(), i = catalog.filter((y) => y.xz && y.kind !== "junction").filter((y) => !o || [y.name, ...y.aliases || [], y.region].some((v) => String(v).toLowerCase().includes(o))).map((y) => ({ q: y, dist: n ? Math.hypot(y.xz[0] - n.x, y.xz[1] - n.z) : 0 })).sort((y, v) => (o ? +(v.q.name.toLowerCase() === o) - +(y.q.name.toLowerCase() === o) : 0) || y.dist - v.dist), r = [];
    if (nearMode === "alternate" && n && !o) {
      const exclude=kind==="walk"?new Set(route.cursor.route._roads):null;
      let y = graph.look(n.x, n.z, 5600, { exclude,test: (v) => v.gap>=1&&clear(v.at.x, v.at.z, v.at.y) });
      y?.offer && graph.seek(y) && r.push(nearRow("另起点 · 已绘步道", "直线 " + meters(y.gap) + "；这是快速移到另一处，不是门站接驳。", () => pickRoad(y), "快速落脚")), r.push(nearRow("上帝视角", "从附近俯看，点浅绿色步道选择另一起点。", () => enterOver(true), "看步道"));
    }
    nearMode === "alternate" && !o && (r.push(nearRow("全山地图", "平面图只看方位，也可搜索和选另一起点。", openAtlas, "看地图")), i = i.filter(({ q: y }) => shortName(y.name) !== label));
    for (let { q: y, dist: v } of i.slice(0, o ? 28 : nearMode === "alternate" ? 6 : 9)) {
      let te = previewOnly(y.name), me = te ? "只看位置" : y.name === "排云型旅" ? "丹霞峰下 · 重点住宿" : y.region || "景点", ve = o && y.name.toLowerCase() === o ? "地点名称完全匹配" : "地图直线 " + meters(v);
      r.push(nearRow(shortName(y.name), [me, ve].join(" · "), () => goto(y.name), te ? "看位置" : "去此处", y.name));
    }
    t.replaceChildren(...r), r.length || t.append(element("p", { textContent: "没有找到这个地点。可以试试「排云」「东海」或「始信峰」。" }));
  }
  function nearRow(e, t, n, o, p = e) {
    let i = element("button", { type: "button", className: "hChoice" });
    i.dataset.point = p, o === "看位置" && (i.dataset.locked = "true");
    let r = element("span");
    return r.append(element("strong", { textContent: e }), element("small", { textContent: t })), i.append(r, element("em", { textContent: o })), i.onclick = () => {
      buttons.hsNearDialog.close(), n();
    }, i;
  }
  function openNearby(e = "place") {
    nearMode = e, nearArms = [], buttons.hsSearchLine.hidden = false, buttons.hsSearch.value = "", setText("hsNearTitle", e === "alternate" ? "另选落脚" : "附近地点"), setText("hsNearMode", e === "alternate" ? "不跨未知接驳 · 只跳到另一个起点" : "点地点先看中心 · 直线不是步行距离"), drawNear(), modal(buttons.hsNearDialog);
  }
  function openBranches(e, t = "下一段可走路") {
    if (!e?.length) {
      openNearby("alternate");
      return;
    }
    nearMode = "branches", nearArms = e, buttons.hsSearchLine.hidden = true, setText("hsNearTitle", t), setText("hsNearMode", "每个选项与对应路口已有步道相接"), drawNear(), modal(buttons.hsNearDialog);
  }
  function branchMenu() {
    let e = route.cursor;
    if (!e?.route) {
      openNearby("alternate");
      return;
    }
    let t = e.route, here=forkHere(e), n = here || t.stops.find((i) => i.d > e.d && (visibleName(i.name) || isFork(i))) || t.stops.at(-1);
    if(t.length-e.d<.132&&!e.chosen.some(isGap)&&!onward(t)){
      openNearby("alternate");
      return;
    }
    if (isGap(n.name) || e.chosen.some(isGap) && t.length - e.d < 0.2) {
      tell("未核实接驳，不越过路端。"), openNearby("alternate");
      return;
    }
    if (!here && n.d-e.d>.035) {
      const i=shortName(n.name), r=n.d-e.d, y=[];
      y.push({name:"走到"+i,mode:"walk",d:n.d,fork:isFork(n)?n:null});
      if(r>10)y.push({name:"快移到"+i,mode:"seek",d:n.d});
      openBranches(y,(isFork(n)?"前方岔口":"下一个已绘地点")+" · "+remainingLabel(r));
      return;
    }
    const o=t.legs.find(i=>i.b===n.name&&Math.abs(i.end-n.d)<.05)?.a;
    const a=t.at(Math.max(0,n.d-5)),b=t.at(n.d);
    const incoming=n.d>.1?northLocal(b.x-a.x,b.z-a.z):null;
    const p=graph.nextArms(n.name,o,6);
    for(const arm of p){
      const path=route.policy.plan(arm.names);
      if(path)arm.direction=departure(path,incoming);
    }
    if (p.length === 1 && t.length - e.d < 0.17) {
      let i = p[0];
      startWalk(i.names, i.d, { label: n.name, keepEpisode: true, keepLens: true });
      return;
    }
    openBranches(p,isFork(n)?"岔口 · 选择方向":"下一段可走路");
    if(incoming&&p.length)setText("hsNearMode","按来时方向判断左右 · 小地图上北下南");
  }
  function reverse() {
    let e = route.cursor, t = e.route, n = e.chosen.slice().reverse(), o = route.policy.plan(n);
    if (!t || !o) {
      tell("找不到可以原路返回的步道。");
      return;
    }
    let p = o.length - e.d, i = o.at(p), r = t.at(e.d);
    if (Math.hypot(i.x - r.x, i.z - r.z) > 1) {
      tell("返程与已绘路线不一致，保持当前位置。");
      return;
    }
    if(startWalk(n, p, { label, keepEpisode: true })&&p<.14)tell("已转向来路 · 可按 W 或自动走");
  }
  function gestureReset() {
    gestures = { valid: false, mode: "", fx: 0, fy: 0, dist: 0, start: 0, pinch: false };
  }
  function gap() {
    if (touches.size < 2) return 0;
    let [e, t] = touches.values();
    return Math.hypot(e.x - t.x, e.y - t.y);
  }
  function centerPinch() {
    let [e, t] = touches.values();
    return t ? { x: (e.x + t.x) * 0.5, y: (e.y + t.y) * 0.5 } : e;
  }
  function stickKnob() {
    let e = buttons.hsStick;
    e && (e.style.setProperty("--hx", (jsX * 30).toFixed(1) + "px"), e.style.setProperty("--hy", (-jsY * 30).toFixed(1) + "px"));
  }
  function driveStick(e) {
    guide?.stop();
    let t = buttons.hsStick, n = t.getBoundingClientRect(), o = e.clientX - n.left - n.width * 0.5, p = e.clientY - n.top - n.height * 0.5, i = Math.hypot(o, p), r = Math.max(10, n.width * 0.385), y = clamp((i - 6) / Math.max(1, r - 6));
    jsX = i > 0 ? o / i * y : 0, jsY = i > 0 ? -p / i * y : 0, stickKnob();
    let v = kind;
    if (v === "place" && landing && pad?.hasRoad && y > 0.11) {
      let te = landing, me = [jsX, jsY], ve = joystick, be = label;
      if (startWalk(te.names, te.d, { label: be })) {
        jsX = me[0], jsY = me[1], joystick = ve;
        try {
          t.setPointerCapture(e.pointerId);
        } catch {
        }
        v = "walk", stickKnob();
      }
    }
    v === "walk" && stickRoute();
  }
  function stickRoute() {
    let e = route.cursor, t = e.route;
    if (!t || route.setDriveH == null) return;
    if (Math.hypot(jsX, jsY) < 0.12) {
      route.setDriveH(null);
      return;
    }
    let o = t.glide(e.d - 0.9), p = t.glide(e.d + 0.9), i = p.x - o.x, r = p.z - o.z, y = Math.max(0.1, Math.hypot(i, r)), v = camera.position.x - ctrl.target.x, te = camera.position.z - ctrl.target.z, me = Math.atan2(v, te), [ve, be] = screenDrive(jsX, jsY, me), Un = Math.abs(jsY) >= Math.abs(jsX) * 0.72 ? jsY : (ve * i + be * r) / y;
    route.setDriveH(clamp(Un, -1, 1), boost);
  }
  let guide,panorama;
  function toggleMapKey(e){
    if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||
      e.key.toLowerCase()!=="m"||!buttons.simpleAtlasDialog.open||
      e.target?.closest?.("input,textarea,select,[contenteditable]"))return;
    e.preventDefault();e.stopPropagation();
    if(!e.repeat)buttons.simpleAtlasDialog.close();
  }
  function toggleQuiet() {
    const quiet=root.toggleAttribute("data-quiet");
    buttons.hsQuiet.setAttribute("aria-pressed",String(quiet));
    if(quiet)document.activeElement?.blur();
  }
  function mount() {
    document.documentElement.dataset.simple = "yes", root = element("div", { id: "simple25", className: "hsExplore" }), root.dataset.lens = "iso", root.innerHTML = plate, document.body.append(root);
    for (let i of [root, ...root.querySelectorAll("[id]")]) buttons[i.id] = i;
    root.tabIndex=-1;
    const quiet=document.createElement("button");
    quiet.id="hsQuiet";quiet.type="button";
    quiet.title="隐藏界面 · 按 U 或 Esc 恢复";
    quiet.setAttribute("aria-label","隐藏界面");
    quiet.setAttribute("aria-pressed","false");
    quiet.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5"/><circle cx="12" cy="12" r="2.4"/></svg>';
    quiet.onclick=toggleQuiet;
    buttons.hsQuiet=quiet;
    const back=document.createElement("button");
    back.type="button";back.id="hsBackToPath";back.hidden=true;
    back.title="回到原处 · Esc";back.onclick=backToPath;
    buttons.hsBackToPath=back;
    buttons.hsNearby.after(back);
    buttons.simpleHelp.before(quiet);
    const reveal=document.createElement("button");
    reveal.id="hsReveal";reveal.type="button";reveal.textContent="显示界面 · U";
    reveal.onclick=toggleQuiet;root.append(reveal);
    buttons.simpleHelp.title="操作帮助 · H";
    const help=buttons.simpleHelpDialog.querySelector("dl");
    help.insertAdjacentHTML("beforebegin",'<div class="hsQuality">'+quality.panel()+'</div>');
    quality.bind();
    const hideHints=()=>root.setAttribute("data-started","");
    const seen=new MutationObserver(()=>{
      if(document.querySelector("#arrival")?.hidden){
        seen.disconnect();setTimeout(hideHints,11000);
      }
    });
    const arrival=document.querySelector("#arrival");
    if(arrival&&!arrival.hidden)seen.observe(arrival,{attributes:true,attributeFilter:["hidden"]});
    else setTimeout(hideHints,11000);
    root.addEventListener("keydown",event=>{
      if(event.key==='Tab')root.removeAttribute("data-started");
    });
    // Mouse clicks should not leave Space bound to the last action. Preserve
    // normal tab navigation and activation for keyboard-only visitors.
    root.addEventListener("click",event=>{
      const button=event.target.closest("button");
      if(event.detail>0&&button&&button===document.activeElement&&!button.closest("dialog"))button.blur();
    });
    buttons.hsKeys.insertAdjacentHTML("beforeend",'<span class="hsWheel">滚轮缩放</span>');
    help.insertAdjacentHTML("afterbegin",'<dt>快捷操作</dt><dd>滚轮缩放，按 0 回正。空格控制自动走或索道暂停，按钮获得焦点时空格操作该按钮。V 远眺，左右键换景，U 隐藏或恢复界面，Esc 回到原处。</dd>');
    over = overlook({ T, V, camera, height, graph, catalog, roads: graph.roads, lines: sureLines, canvas, quieter: calm, deck: buttons.hsOverRoutes, markers: buttons.hsOverPins, pickPlace: goto, pickRoad, notify: tell }), buttons.simpleMap.onclick = openAtlas, buttons.simpleStart.onclick = openStarts, buttons.simpleHelp.onclick = () => modal(buttons.simpleHelpDialog), buttons.hsGod.onclick = toggleOver, buttons.hsOverBack.onclick = () => exitOver(true), buttons.hsOverHere.onclick = () => over.nearHere(), buttons.hsOverAll.onclick = () => over.home(false), buttons.simplePrimary.onclick = () => action?.(), buttons.simpleZoomIn.onclick = () => zoom(0.81), buttons.simpleZoomOut.onclick = () => zoom(1.2345679), buttons.simpleReset.onclick = resetLens, buttons.hsNearby.onclick = () => openNearby("place"), buttons.hsPaiyun.onclick = () => goto("排云型旅"), buttons.hsTurn.onclick = reverse, buttons.hsTrailAhead.onclick = branchMenu, buttons.hsTalk.onclick = sayHi;
    guide=compass({root,buttons,graph,catalog,route,network,ctrl,camera,land,frost,openAtlas,tell,scene,choose:branchMenu});
    panorama=horizon({camera,ctrl,land,frost,scene,root,buttons,clearMotion});
    addEventListener("pagehide",saveCursor);
    addEventListener("pointerup",saveCursor);
    let e = buttons.hsWalkSeek;
    e.addEventListener("change",saveCursor);
    e.addEventListener("pointerdown", () => wasTouch = true);
    for (let i of ["pointerup", "pointercancel", "change", "blur"]) e.addEventListener(i, () => wasTouch = false);
    e.addEventListener("input", (i) => {
      guide.stop();
      let r = +i.target.value;
      Number.isFinite(r) && kind === "walk" && (route.seekH?.(r), lastMotionEvent = time, hud(0, false));
    });
    let t = buttons.simpleGateRows;
    for (let [i, r] of Object.entries(gates)) t.append(nearRow(r.label, r.signal + " · " + r.warning, () => atGate(i), r.limited ? "看位置" : "从这里出发", r.name));
    let n = false;
    buttons.hsSearch.addEventListener("compositionstart", () => {
      n = true;
    }), buttons.hsSearch.addEventListener("compositionend", () => {
      n = false, drawNear(buttons.hsSearch.value);
    }), buttons.hsSearch.addEventListener("input", () => {
      n || drawNear(buttons.hsSearch.value);
    });
    for (let i of dialogs()) i.querySelector("[data-dismiss]").onclick = () => i.close(), i.addEventListener("close", () => {
      if(hasModal())return;
      if(returnFocus?.isConnected&&!returnFocus.hidden)returnFocus.focus({preventScroll:true});
      if(i.contains(document.activeElement))root.focus({preventScroll:true});
    }), i.addEventListener("click", (r) => {
      r.target === i && i !== buttons.simpleAtlasDialog && i.close();
    });
    addEventListener("keydown",toggleMapKey,true);
    buttons.simpleAtlasDialog.addEventListener("close",()=>{
      const resume=resumeMap;
      resumeMap=null;
      if(resume&&!document.hidden&&!hasModal()&&kind==="walk")resume();
    });
    addEventListener("message", acceptAtlas), addEventListener("keydown", (i) => {
      if (i.isComposing || i.ctrlKey || i.altKey || i.metaKey || i.target?.matches?.("input,textarea,select,[contenteditable]:not([contenteditable=false])") || hasModal()) return;
      let r = i.key.toLowerCase();
      if (r==="escape"&&returnView&&!over.active&&!root.hasAttribute("data-quiet")){
        i.preventDefault();
        if(!i.repeat)backToPath();
        return;
      }
      if(r==="v"&&!over.active){
        i.preventDefault();
        if(!i.repeat){
          if(root.hasAttribute("data-quiet"))toggleQuiet();
          buttons.hsVista.click();
        }
        return;
      }
      if (r==="h"||r==="?") {
        i.preventDefault();
        if(!i.repeat)buttons.simpleHelp.click();
        return;
      }
      if ((r==="u"&&!over.active) || r==="escape"&&root.hasAttribute("data-quiet")) {
        i.preventDefault();
        if(!i.repeat)toggleQuiet();
        return;
      }
      if (r===" " && (kind==="walk"||kind==="rail"&&currentRail&&["playRide","pauseRide"].includes(buttons.simpleTask.dataset.action)) && !i.target?.closest?.("button,a,summary")) {
        i.preventDefault();
        if(!i.repeat)(kind==="walk"?buttons.hsAuto:buttons.simplePrimary).click();
        return;
      }
      if (r === "escape" && over.active) {
        i.preventDefault(), exitOver(true);
        return;
      }
      if (r === "o") {
        i.repeat || (i.preventDefault(), toggleOver());
        return;
      }
      if (r === "m") {
        i.repeat || (i.preventDefault(), openAtlas());
        return;
      }
      if (r === "e" && socialNear) {
        i.repeat || (i.preventDefault(), sayHi());
        return;
      }
      if (r === "+" || r === "=" || r === "-") {
        i.preventDefault(), zoom(r === "-" ? 1.18 : 0.8475);
        return;
      }
      if (r === "0") {
        i.preventDefault(), resetLens();
        return;
      }
      if (directions.has(r)) {
        if (i.preventDefault(), over.active) {
          const key=directions.get(r), step=i.shiftKey?66:33;
          if(key==="a")over.pan(step,0);
          if(key==="d")over.pan(-step,0);
          if(key==="w")over.pan(0,step);
          if(key==="s")over.pan(0,-step);
          return;
        }
        if(!i.repeat||held.has(directions.get(r)))setKey(directions.get(r), true);
      }
    }), addEventListener("keyup", (i) => {
      let r = directions.get(i.key.toLowerCase());
      r && setKey(r, false);
    }), addEventListener("blur", clearMotion), document.addEventListener("visibilitychange", () => {
      if(document.hidden){resumeMap=null;saveCursor();clearMotion();}
    });
    let o = buttons.hsStick;
    o.addEventListener("pointerdown", (i) => {
      joystick === null && (i.preventDefault(), joystick = i.pointerId, o.setPointerCapture(i.pointerId), driveStick(i));
    }), o.addEventListener("pointermove", (i) => {
      i.pointerId === joystick && driveStick(i);
    });
    for (let i of ["pointerup", "pointercancel", "lostpointercapture"]) o.addEventListener(i, (r) => {
      joystick === r.pointerId && (joystick = null, jsY = jsX = 0, stickKnob(), route.setDriveH?.(null), staged.stop(false));
    });
    o.addEventListener("keydown", (i) => {
      (i.key === "Enter" || i.key === " ") && (i.preventDefault(), setKey("w", true));
    }), o.addEventListener("keyup", (i) => {
      (i.key === "Enter" || i.key === " ") && (i.preventDefault(), setKey("w", false));
    }), o.addEventListener("blur", () => setKey("w", false)), buttons.hsBoost.onclick = () => {
      boost = !boost, buttons.hsBoost.setAttribute("aria-pressed", String(boost)), kind === "walk" && stickRoute();
    };
    let p = (i) => {
      if (kind === "walk" || hasModal()) return;
      i.preventDefault();
      let r = clamp(i.deltaY * (i.deltaMode === 1 ? 14 : i.deltaMode === 2 ? 190 : 1), -182, 182);
      zoom(Math.exp(r * 228e-5), { x: i.clientX, y: i.clientY }, "wheel");
    };
    canvas.addEventListener("wheel", p, { passive: false }), buttons.hsOverPins.addEventListener("wheel", p, { passive: false }), canvas.addEventListener("pointerdown", (i) => {
      if (hasModal() || i.button !== 0 && i.pointerType !== "touch") return;
      let r = { x: i.clientX, y: i.clientY };
      touches.set(i.pointerId, r), touches.size === 1 ? (gestures = { valid: true, mode: kind, fx: r.x, fy: r.y, dist: 0, start: time, pinch: false }, over.active && i.pointerType === "mouse" && over.scrubStart()) : gestures.pinch = true, kind !== "walk" && canvas.setPointerCapture(i.pointerId);
    }), canvas.addEventListener("pointermove", (i) => {
      let r = touches.get(i.pointerId);
      if (!r) {
        over.active && i.pointerType === "mouse" && over.hover(i.clientX, i.clientY);
        return;
      }
      let y = gap(), v = { x: i.clientX, y: i.clientY }, te = v.x - r.x, me = v.y - r.y;
      if (gestures.dist += Math.hypot(te, me), touches.set(i.pointerId, v), kind !== "walk") {
        if (touches.size > 1 && y > 5) {
          gestures.pinch = true, zoom(y / Math.max(5, gap()), centerPinch());
          return;
        }
        if (!gestures.pinch && !(gestures.dist < 5)) {
          if (over.active) {
            over.pan(te, me);
            return;
          }
          targetYaw += te * 55e-4, targetTilt = clamp(targetTilt + me * 285e-5, Math.min(homeLens?.tilt ?? Infinity,30*DEG), 57 * DEG);
        }
      }
    });
    for (let i of ["pointerup", "pointercancel", "lostpointercapture"]) canvas.addEventListener(i, (r) => {
      if (!touches.has(r.pointerId)) return;
      touches.delete(r.pointerId);
      let y = i === "pointerup" && touches.size === 0 && gestures.valid && gestures.mode === kind && !gestures.pinch && gestures.dist < 6.5 && time - gestures.start < 0.7 && Math.hypot(r.clientX - gestures.fx, r.clientY - gestures.fy) < 8;
      touches.size || (gestureReset(), over.active && r.pointerType === "mouse" && over.scrubCommit()), y && mapClick(r.clientX, r.clientY);
    });
  }
  function renderOverview() {
    return over.active && !!(view && terrainRenderer?.render(camera, view.half, ctrl.target));
  }
  const stage = scenery({ T, V, scene, camera, renderer, canvas, ctrl, land, network, sites, cable, route, height, quality, frost, shade, clear, graph, calm });
  // The old lens points at the middle of the view. In an orthographic
  // projection a displaced player needs a parallel ray through their own feet.
  const eye={position:V()},axis=V(),toChest=V();
  let nearPadding=18;
  let lastSight=-1,overlap=false;
  function sightline(section){
    const enabled=actor.visible&&!buttons.hsPanorama?.open&&["place","walk","station","gate"].includes(kind);
    if(!enabled){overlap=false;return section(camera,actor,false);}
    if(camera.projectionMatrix.elements[11]!==0)return section(camera,actor,true);
    camera.getWorldDirection(axis);
    eye.position.copy(actor.position);eye.position.y+=1.02;
    const distance=toChest.subVectors(eye.position,camera.position).dot(axis);
    eye.position.addScaledVector(axis,-Math.max(distance+(kind==="walk"||kind==="place"?nearPadding:0),1));
    if(time-lastSight>.075){
      lastSight=time;
      toChest.copy(actor.position);toChest.y+=1.02;
      const hidden=!overlap&&clear.obscured(eye.position,toChest);
      const mark=buttons.hsAvatarMark;
      if(mark&&mark.classList.contains('behind')!==hidden){
        mark.classList.toggle('behind',hidden);
        mark.textContent=hidden?'你在建筑后方':'你';
      }
    }
    overlap=section(eye,actor,true,stage.enabled);
    return overlap;
  }
  function lens(e, t, n) {
    const distant=panorama?.();
    // A steep uphill slope can intersect the near face of the orthographic
    // frustum when looking downhill. Extend only depth, never the map scale.
    const m=e.projectionMatrix.elements;
    if(!distant&&(kind==="walk"||kind==="place")&&m[11]===0){
      if(kind==="walk"&&actor.visible){
        const eye=e.position,aim=ctrl.target;
        const yaw=Math.atan2(eye.x-aim.x,eye.z-aim.z);
        const d=eye.distanceTo(aim),pitch=Math.asin((eye.y-aim.y)/d);
        const pose=stage.solve(actor.position,yaw,pitch,t,calm.matches||startFrame);
        startFrame=false;
        if(pose.shift||pose.lift){
          const r=Math.cos(pose.pitch)*d;
          eye.set(aim.x+Math.sin(pose.yaw)*r,aim.y+Math.sin(pose.pitch)*d,aim.z+Math.cos(pose.yaw)*r);
          e.lookAt(aim);
        }
      }
      e.updateMatrixWorld();
      nearPadding=landscape.depthMargin(e.matrixWorld.elements,m);
      m[14]-=nearPadding*m[10];
      e.projectionMatrixInverse.copy(e.projectionMatrix).invert();
    }else e.updateMatrixWorld();
    stage.frame(t,n,{kind:distant?'horizon':kind,actor,label});
  }
  return { mount, restore, tick, hud, openAtlas, go: goto, tell, renderOverview, lens, sightline, preparing:stage.preparing, paused:hasModal, get projection() {
    return view;
  }, get active() {
    return true;
  } };
}
export {
  launchH
};
