# 西湖漫游 · Dot02

这是以 Park01 接手包和 Dot01 为基线的可编辑副本，不是原始全量制作归档。启动地点在武状元坊外侧。体验沿廊步行，点右下角金色 **走到霁虹桥**。距离是工程坐标的米制近似，不是实地测距或导航依据。

## 在 Windows 上打开

**只想游玩：** 独立成品 WestLake-Dot02.html 直接下载到本机，用近期 Chrome 或 Edge 打开。需 WebGL 2 和可用的硬件加速。全部模型和导览均在文件内，不要求登录、联网或开启本地服务。普通预览器可能不执行脚本。无需解压源工程。

**想编辑：** 解压整个工程到新目录。打开含本文件的文件夹，在终端用 Node.js 24 运行：

```powershell
node dot.mjs check-dot02
node dot.mjs dev 3000
```

打开 http://127.0.0.1:3000/ 。按 Ctrl+C 停止服务。可改用其他端口，开发入口使用随包的浏览器依赖，无需 npm 安装。旧版说明 START_HERE.md 和 dot/Dot01.md 保留原样。**node dot.mjs check** 依然校验初始 Park01 的 315 个文件，升级版出现源码变化符合预期；不要用重写原始校验表的方式让它通过。**check-dot02** 用独立清单核验本次交付。制作后做自己的快照，保留这两份清单。

## 操作

- 金色按钮只在坊前后、符合起步条件的 2.5D 步道上出现。起点、临水转角、西岸、穿廊、霁虹桥共 5 站。拖动进度条、点击站名、暂停或切换 1 / 2 / 4 / 8 倍。入口至桥心约 279.07 m，按项目 1.66 m/s 约 168 秒。若从牌坊内侧开始，路程相应缩短。它截取原 570 m 游线的一段，并没有替换或挤占原 7 条游线。
- WASD 或方向键可随时接管，Shift 快走，触控可用摇杆，滚轮或双指缩放。B 开关高位跟随，P 比较长焦与正交，V 回到常规镜头后切第一、第三人称。1 / 2 / 3 为漫步、游船、鸟瞰。M 景点导览、R 游线、C 拍照、U 隐藏界面、H 打开帮助和画质。按 Esc 退出当前菜单或游线。
- 视角北向固定，人物转向不带着相机旋转。走进廊下时，人物上方的遮挡局部淡出，阴影与倒影仍保留原屋顶。近景加载和动态阴影围绕人物，而非高位镜头。手机建议横向操作。若帧率低，请在 H 中选择流畅；接触阴影和柔光在该档关闭。
- 调试链接示例：`/?view=gate&time=afternoon&camera=25d`。追加 `&camera=ortho` 时应先移除原 camera 参数。`&yuhu02=0` 仅关闭新增四层，`&yuhuDetail=0` 同时关闭两代浴鹄湾增量，`&cut=0` 关闭局部淡出。关闭近景层不等于回退历史版本。
- 16 组拖动对照页另交付。对照均直接取自游戏画布，未做二次调色。Dot01 是上轮运行版，不是更早的 Park01。

## 增量如何拆分

| 入口 | 工作范围 |
|---|---|
| field/dot02-yuhu/index.js | 牌坊石阶木作、分区花境、湿石荷塘、廊灯柱脚。四个键 gate / garden / bank / gallery 分别换装、关闭或移除；详见同目录 README.md。为解释性布景，非实景扫描。 |
| src/dot02-light.js、shaders.js | 石材、木纹、瓦垄、树皮、草坪、逆光透叶、岸线水色与水面阴影。统一沿用工程的颜色空间。 |
| src/dot02-lamps.js | 从现有灯具几何选附近最多 12 个发光点，近似灯下暖色漫射、镜面与水面响应。没有逐盏光追阴影。 |
| src/dot02-optics.js、renderer.js | 深度接触阴影、局部光晕、边缘和高光响应。低性能模式和动态降档保留原有直出路径。 |
| src/dot02-garden.js、dot02-crossings.js、fixtures.js、trees.js | 草簇和灌木俯视补面、路肩、路面交汇裁边、灯座和座椅五金、折枝与细梢。只改渲染几何，保留路径中心线与原碰撞层。 |
| src/follow25.js、dot02-window.js、explore.js、visitors.js | 跟随、缩放、遮挡、角色穿戴、步态、待机和方向阻尼。 |
| src/dot02-walk.js、ui.js、atlas.js | 不跳点接入原游线，行进、跳站、接管与小地图。 |
| dot.mjs、field/cli.mjs | 只在工作副本注册新增目录的开发 / 离线打包入口。保留原景点、Park01 叠加与 14 个精修槽。 |

不要用原始 npm run dev 来验收完整 31 景点，裸入口只含 29 个。若需回迁，先复制一份目标工程，在副本逐项比对，不要整体覆盖含手工成果的目录。原来的 scripts/online.mjs、scripts/online-entry.mjs、authoring、assets、public、Blender、已有 GLB 与锁文件均未改写。

## 构建与复验

构建和浏览器测试需要开发依赖及 Chromium。初次运行 npm ci 需要安装依赖；开发预览不需要。输出到新文件，不覆盖旧版。

```powershell
npm ci --no-audit --no-fund
node field/cli.mjs verify Park01
node field/cli.mjs offline Park01 --out exports/WestLake-Dot02-local.html
npm test
node tests/follow25.mjs
node tests/dot02.mjs
node field/dot-yuhu/test.mjs
node field/dot02-yuhu/test.mjs
```

保持开发服务在 3000 端口，另开终端。将 CHROME_PATH 改成实际浏览器可执行文件，或安装 Playwright Chromium。PowerShell 示例：

```powershell
$env:CHROME_PATH = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$env:BASE = "http://127.0.0.1:3000/"
node dot/smoke.mjs $env:BASE
node dot/follow25-browser.mjs $env:BASE
node dot/dot02-browser.mjs
node field/reader-test.mjs
$env:OUT = "QA/new-run"
node dot/dot02-atlas.mjs
$env:XH_FILE = "1"
node field/offline-test.mjs exports/WestLake-Dot02-local.html
```

离线交互另可将 BASE 改为绝对 file:/// 路径，指定新的 OUT 再执行 dot/dot02-browser.mjs。导出相同的对照原帧：在两个端口分别启动 Dot01 和 Dot02，从当前副本执行以下命令。生成文件不可与已有输出重名。

```powershell
$env:W = "1440"; $env:H = "900"; $env:Q = "high"; $env:RAW = "1"
$env:PLAN = (Get-Content dot/evidence/high-after.json -Raw -Encoding UTF8 | ConvertFrom-Json).plan -join ","
$env:BASE = "http://127.0.0.1:3001/"; $env:OUT = "QA/raw01"; node dot/dot02-atlas.mjs
$env:BASE = "http://127.0.0.1:3000/"; $env:OUT = "QA/raw02"; node dot/dot02-atlas.mjs
node dot/dot02-compare.mjs
node dot/dot02-compare-test.mjs
```

## 已验证与未达标

- dot/evidence/regions.md 是六区地点清单。map31.json、final.log 包含每个入口的实际渲染结果和开发态验证；每个地点可打开，没有检测到 WebGL 错误或者精修加载错误。不是 31 套独立重制的证明。
- auto-before / auto-after 是自动画质的 14 次对位；high-before / high-after 和 pairs.json 是高画质 16 组原始画布对位数据，模拟时刻 13.5 s，船头摆动高度统一锁在中值。对位核查相机位置、四元数、视场角、分辨率和时段；不保证不同 GPU 的逐像素输出完全一致。render.triangles 包含阴影、反射等多次绘制；trees 是实例计数，不是树木株数或资源体积。
- 原手动测试覆盖 237.7 m 至霁虹桥入口。新增游线按 0.1 m 取样 2,791 点，覆盖坊外至主桥桥心，测试跳站、暂停、加速、手动接管、人物落脚和原七线保留。新增场景单元测试另核验可回收、可替换、四季和净空。
- 断网打开成品，实测跟随、进度条、投影、切换游线、画质、卫星图、苏堤站名和拍照。浏览器为 Linux 上的 Chromium / WebGL 2 软件渲染；手机尺寸是视口模拟，不是实体设备。未在用户的 Windows 显卡测帧率、温度或持续运行表现。
- **本版不是全图 3A 终稿。** 只有浴鹄湾做了专项场景层。其余地点以共享材质、植被、照明、镜头和交互升级为主。远山、城区和树冠仍混用简模与贴片，人物不是扫描角色。遮挡窗口边缘可见点阵，低档画面会变软。当前接手包没有完整 GIS、全湖 Blender 总装、六桥 Blender 原件及 4K 材质源库；完整工程回迁应保留手工件并创建新版本。没有对原 Drive 文件或线上站点作写入。
