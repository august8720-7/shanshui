# 八道桥面｜西湖 Dot05 · B02r

本组只整理原程序石板和栈道表面，不修改桥、护栏、柱、铺面位置或地势。材质是对西湖造作的【推断】表现，不是景区实测或现状报告。

若 Dot03 已铺上逐片青石，基底材质本来就被遮住。B02r 给实际露出的原石板批次增添沿路径衰减的湿沿与踩磨层，保留原石块、砖缝和凸凹材质。集贤亭眼前使用原 Dot03 石铺板，木质只作为底模回退；不把石廊换成木桥。

|设施|处理|
|---|---|
|断桥、锦带桥、西泠桥、双投桥|对每个实际铺面的原 UV 米制比例做错缝青石、磨平棱角、局部深浅与弱接缝。|
|苏堤、白堤|同一行走轮廓，铺面的石班尺度更清楚；不穿过苏堤六桥的原手工面，也不改道路标线。|
|集贤亭步廊、浴鹄湾短码头|新增程序木板的跨向、倒角、包边内的木节和局部潮痕。旧梁和水下桩保留。|

SSAO、植物、水、天气、角色、其他建筑和源 GLB 一律继续用项目自己的组件。原手工件所在旧铺面仍由项目槽位控制，有手工替代时此模块不会往 GLB 上叠画。只替换原 8 个底面的材质引用和 14 组已露出石板材质的引用，不新增三角形、纹理、碰撞代理、地理数据或摄像机。

## 接入

在原 `R.scene.add(ground,paths(w,R.mats,true))` 同处接住而非替换原路，等原来的人文层装配完毕后拿其实际石板。
若项目把这两次构建分开，顺序保持不变。不要把总世界和含 GLB 的场景传作原路。

```js
import {bridgeFinish05} from '../field/dot05-bridge/index.js'
const bridges=paths(w,R.mats,true) // 原道路建筑步骤
R.scene.add(ground,bridges)
// 后续原 heritage 和 leafFloors 建好，但 R.index() 之前
const existingDetail=leafFloors.find(x=>x.name==='湖上造物 · Dot03')
const bridgeStyle=params.get('finish05')==='0'||params.get('heritage')==='0'||params.get('bridge05')==='0'?
  null:bridgeFinish05(bridges,{w,heritage:existingDetail})
```

本地服务的 `dot.mjs`、离线打包的 `field/cli.mjs` 加上同名目录。可独立于屋脊、石坪或门庭材质施工。运行时 `bridgeStyle.setEnabled(false)` 恢复原材质引用，`dispose()` 重复调用安全，只释放自己派生的 22 个材质。在检查到新插件替换材质后，卸载不会擅自覆盖艺设者的替代品。相机、轮廓、LOD 和碰撞层没有更新，不需要重烘游线。

## QA

```sh
node field/dot05-bridge/test.mjs
node field/dot05-bridge/test.mjs --exposed
node dot.mjs dev 3419
# 另一终端中（或同一执行容器），已有 Playwright/Chromium：
PLAN=duan,ji OUT=../evidence-B02 node field/dot05-bridge/screening.mjs
```

CPU 检查原项目顶点和阻挡体摘要、28 件近远源模型、八个底面宿主、上层 14 个批次及卸载次数。画面对照由编辑入口在软件 WebGL2 输出原始 PNG，仅切这些桥面材质，时辰、季节和镜头固定。硬件速度、极远 subpixel、不同天候和现实路况均不能从这项验收推断。

