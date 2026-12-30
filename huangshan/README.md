# 黄山漫游

本机电脑版，2026 年 12 月 30 日。双击根目录的 **打开山水之间.cmd** 后选择黄山，也可以直接双击 **打开黄山-Dot.cmd**。本机验收后已更新[公开版黄山](https://mountain-lake-exhibit.pages.dev/huangshan/)，从[山水之间](https://mountain-lake-exhibit.pages.dev/shanshui/) 也可进入。

## 从大门出发

从东门广场上台阶，向左沿游客中心的南廊走过连廊和石门溪，经过白亭站拱门后登上东海索道。九天峰只过站。到十八罗汉峰站走出站台，沿轩辕云道去石笋矼。

- **自己走**时按 W 前进，S 后退，A、D 向路面两侧移动。按住 Shift 快走。拖动看四周，滚轮缩放，0 回正。也能点前方路面。
- **自动走**用空格开始或暂停，方向键能接管。右下角可以变速。换乘、弯道及站内会减速。没有选定方向时在岔路口停下，点选方向或按数字键。到尽头可原路折返。
- **找位置**用 M 打开全山图。看「在此」标记和箭头，对照左边的来路、下一处与距离。点「附近」看脚下，点「看全程」同时找回当前位置和目的地。右上小窗能回到全山。O 是立体俯看，拖动平移，按住 Shift 拖动旋转。Esc 回来。
- **换行程**用 R 选游线。选「沿路前往」保留原地点。只有明确设为起点、换出发门或打开指定位置链接才另起一段。点「上一处」能回到切换前的位置。刷新恢复位置并暂停，不使用浏览器定位。
- **看风景**用 V，左右切换云海、迎客松、西海峰林、步仙桥、石笋矼、始信峰和光明顶。U 收起界面，轻点画面或再按 U 恢复，Esc 返回。H 打开帮助和画质。需要平面游览可用 [平面入口](http://127.0.0.1:8125/huangshan/trip.html)。

南门在温泉岔口选慈光阁或云谷寺，分别去玉屏或白鹅岭。北门走景交车和登山步道。西大门、太平索道、西海地轨和关闭步道沿用项目限制。地图可看位置，不代表可以进入。西海饭店北楼和步道的投影重合处保留剖视说明，不能据此推断现场有通廊。

## 修改位置

| 内容 | 入口 |
| --- | --- |
| 网页、画面和控制 | `summit/index.html`、`main.mjs`、`ink.css`、`controls.mjs` |
| 路网与唯一位置 | `routes.mjs`、`journey.mjs`、`orientation.mjs`、`bookmark.mjs` |
| 全山图、小地图、立体俯看和平面模式 | `paper.mjs`、`atlas.mjs`、`flat.mjs`、`camera.mjs` |
| 车站、缆车与景交车 | `architecture.mjs`、`court-roofs.mjs`、`stations.mjs`、`transport.mjs` |
| 山径、地形与植被 | `trail.mjs`、`landings.mjs`、`geology.mjs`、`stream.mjs`、`botany.mjs`、`pines.mjs`、`canopy.mjs`、`verge.mjs`、`summits.mjs` |
| 人物与接触 | `travellers.mjs`、`gait.mjs`。衣装、关节和鞋底接触计算复用西湖 |
| 遮挡和视野 | `sight.mjs`、`sections.mjs`、`mist.mjs`、`horizon.mjs`，山体与建筑原件不改 |

本机服务只监听 127.0.0.1。作品集和黄山使用 8125，西湖使用 8124。黄山的网页、控制和地图全部从 `summit/main.mjs` 独立构建。首次启动使用电脑已有的 Python、Node.js 和 `dot/node_modules`。开发时改动运行文件后刷新即可，改服务本身需重启服务。运行 `node huangshan/tools/build-summit.cjs` 可在 `huangshan/.build/summit-client/inputs.json` 检查依赖。

山体、建筑、地理清单、云雾、松树和风化细节等沿用原有数据与美术。旧控制器、跳站程序和旧地图脚本未接入本机黄山页面。作品集另保留 AUGust 主页使用的协议标识，当前黄山版本单独由 `/mountain-version.txt` 标明。个人网站发布由同级 one-piece-fighter/scripts/packageSummit.py 生成，完整网站版本见 STATUS.md。

## 复验

从 GitHub 下载的源码可按[根目录说明](../README.md)安装依赖，再运行 `验收山水之间.cmd --portable`。选景页和资料许可已随源码提供，无需历史原包。以下完整复验需要保留本机归档与原提交。

在项目根目录运行 `验收山水之间.cmd --full`。保留原件核对和西湖原操作检查，黄山从新入口验证，包括实际走完东门到石笋矼。测试用 Edge，主测窗口 1920 × 1080。还会随机交叉测试按键和地图，在行车、登乘、索道和转镜中逐帧记录位置，并在不同地形上核对远山遮挡。输出目录带有独立时间戳。

- `--gallery` 运行定点抽查并拍摄东门实际游览。加上 `--long` 才逐处静置 30 秒。静置抽查分四个独立的 1080p 浏览器，各处保留完整时长，帧率测试另行单独运行。
- `--long` 检查反复切换、黄山后山行走、西湖连续游览与静置。计时和录屏分开。使用同一台电脑接电比较，起步、异常停顿和绘制分辨率分别记录。
- `--detail` 单测镜头跟随、索道升降、途中折返和弯道，不做额外高分辨率宣传片。
- 检查单条路线时用 `node huangshan/tools/enter-mountain.cjs 新记录名 east`。记录名请用未用过的英文、数字和连字符。末项可换为 `jade`、`cloud` 或 `north`。加 `--film` 需本机 FFmpeg，录制静音实机画面。
- `node huangshan/tools/summit-views.cjs 记录名` 从真实选景入口采集大地图、立体俯看及实景机位。加 `--cover` 单拍选景页的西海峰林，不会自动替换现有封面。
- `node huangshan/tools/summit-orbit.cjs 记录名 16` 在 19 个落点各做一周鼠标环视，记录同一姿势分别在独立和正常深度下可见的像素面积。对低于 58% 的画面另作人工复看。
- `node huangshan/tools/summit-audit.cjs 记录名 --linger` 跑原定的 100 组可游视角与 1 个受限对照。有两对地名对应相同的可站坐标，用 `--linger --extra --pair 102 103` 在另一个记录名下补测两个路段，或用 `--linger --extra` 一次跑完 100 个不同落点的 102 组取景和受限对照。加 `--single` 改为单窗口顺序执行。只复查指定编号时，在命令末尾附加用空格隔开的编号。移动和观看指标不能代替实际看图。
- `node huangshan/tools/endurance.cjs 记录名 mountain 1800 --fine` 单跑清晰档后山步行。启动、录像和计时分别运行。开发时 `--full` 保留原件校验与西湖全项，把原有跳站操作检查改为新入口连续行程检查。
- `node huangshan/tools/summit-steps.cjs 记录名` 只用日常按键和页面按钮，从普通选景页走到白亭站，进吊厢，折返到东门。不写入场景状态，也不预置途中位置。
- `node huangshan/tools/summit-routing.mjs 记录名` 用另一种算法核对每一对路口、每段路上的抽样点和目的地。`node huangshan/tools/summit-footing.cjs 记录名` 独立读取实机鞋底和可见路面网格，两项已纳入完整验收。

- `node huangshan/tools/summit-passage.cjs 记录名` 检查三条索道两端的乘降提示和轩辕云道急弯。沿步道前后各走三档速度，在每帧分别向人物的头、胸和前方步道投射线段，检查是否被新增岩体挡住。完整验收也会运行此项。

## 地理依据与原件

[本轮路线和图形依据](../docs/西湖漫游_20261230-0126_黄山行程与位置依据_v001.md)　·　[建筑来源](v15/site/models-sources.md)　·　[原限制](v15/site/data-sources.md)。复看与问题记录保存在本机 `docs/西湖漫游_20261230-0401_黄山五方复看与修订_v001.md`。

地形使用 Copernicus，路网及位置参考 © OpenStreetMap contributors。站内、前场人行线、桥梁、车辆运动、岗亭、挡土墙、乔灌木和附岩细节含【推断】。本作品不提供现场导航或实时运营信息。

保留根目录原包、`v15/`、`visual/` 与 `play/`，验收对照原始指纹。早期恢复工作的范围和复现限制仍见版本库中 `eaccfa2` 对应的黄山 README。原始材料只作本地依据，不要把私有工程当作网页发布。
