# 杭州西湖 · Dot 接手说明

本包是当前 Park01 的可编辑工作副本。首轮任务是把浴鹄湾「武状元坊 → 南岸 → 西廊 → 霁虹桥」做成可操控人物的 2.5D 跟随样板。保持当代杭州实景风格。保留其他区域、苏堤、漫步、游船、鸟瞰和导览。这个包交接的是改造前版本，参考画面在 `dot/before-wuzhuang.jpg`。

## 确认接手

解压到独立目录。进入含本文件的 WestLake 根目录，推荐 Node.js 24，先执行以下两条命令，无需下载依赖。

```sh
node dot.mjs check
node dot.mjs dev 3000
```

第一条使用 dot/baseline.json 校验收到的文件，并核对 28 个 GLB 和两个 Blender 原件。应显示 Park01、31 个景点、7 条游线、14 个模型位。只在改动前要求全部匹配。改完后用它查看哪些原文件变化，新文件另列。第二条启动开发服务，默认仅限本机。端口被占用时可换末尾数字。进入 http://127.0.0.1:3000/?view=wuzhuang&time=day&quality=eco ，也可将 view 换成 yuhu、lang、baybridge 或 su。项目采用 WebGL 2。若远程预览要求监听所有网卡，按当前平台要求设置 HOST，只使用私有预览。

修改 src 或 field 下已有的网页源文件后刷新浏览器。增加文件、调整清单或重新导出后重启开发服务。dot.mjs 从本地文件提供浏览器模块，使用 dot/vendor 下的依赖，使用标准贴图。需要改依赖时按锁文件安装后执行 node dot/vendor.mjs。正式构建继续走原有 field/cli.mjs。不要用 npm run dev 的老入口来验收 Park01，老入口只有 29 个基础景点。

如果接收端没有命令执行能力，请明确告知能否解压、读取和编辑文件，先交付可核对的代码改动。不要把阅读交接说明当成已运行或验证。

## 首轮改造与验收

1. 在独立版本中实现可切换、可调参的高位斜俯视跟随。比较正交和长焦弱透视的构图，默认固定水平朝向，平滑跟随，可缩放，人物转身时镜头保持稳定，关闭跟随视角的步伐晃动。保留原来的视角与操作。先做可玩的样板，等用户确认后再扩大范围。
2. WASD 以屏幕方向移动。让人物朝实际前进方向转身，停步时稳定。上坡、台阶、窄桥、廊柱和岸线检查脚底接触、碰撞与遮挡。走过树冠和屋檐时保持人物清晰可见。照顾触屏操作。
3. 优先改善人物轮廓、步态、衣着和接地阴影，再细化武状元坊、霁虹桥和水岸。保留原始模型与原始地理比例。需要生图或裁切时按用户要求用其侧边栏内置浏览器的网页版 GPT，保存原图和可复现步骤。如果当前环境没有该入口，先完成可独立开发的部分。
4. 实测从武状元坊走到霁虹桥，过桥转身、缩放、穿廊、切换游船和鸟瞰、返回步行，按 G 确认浴鹄湾和苏堤的导览。交付可以打开的试玩、同机位前后对照、测试结果、改动清单、补丁或可回迁的增量包。实测与未验证项分开列。

## 改动位置

| 文件 | 用途 |
| --- | --- |
| src/explore.js、src/input.js | Explorer.tick、updateCamera、toggleView，键鼠和触控。移动方向和相机朝向分离 |
| src/visitors.js、src/world.js、src/contacts.js | 人物骨架与步态、地表、桥面、碰撞和行走层 |
| src/main.js、src/renderer.js、src/shaders.js | 主循环、镜头、反射、阴影、材质和画质选项。注意水面反射及拾取对透视相机的假设 |
| src/focus.js、src/places.js | 搜索 gardenGate 和 wuzhuang 定位武状元坊。field-gate 是公交站 |
| field/reader.js、field/ui.js、field/cli.mjs | 导览图、布景界面、Park01 构建流程 |
| authoring/field/Park01/field.json、src/refined.js | 8 个原部件和 6 个新增布景的版本清单、远近模型与回退 |
| scripts/online.mjs、scripts/online-entry.mjs | 归档后新增的快速加载脚本。正式高清网页构建完成后使用，基础开发不依赖它们 |

## 正式构建与测试

一次性安装开发依赖。若没有网络，先使用上面的开发入口。构建输出每次换一个新目录名。

```sh
npm ci --no-audit --no-fund
node field/cli.mjs verify Park01
node field/cli.mjs build Park01 --out exports/Dot01
node scripts/serve.mjs exports/Dot01
```

运行正式预览前先停止占用同一端口的开发服务。另一个终端运行以下测试。浏览器测试需 Chromium，可用 CHROME_PATH 指定可执行文件。基础 npm test 检查 29 个基础景点；dot/smoke.mjs 检查完整的 31 个景点，开发和构建入口均适用。

```sh
npm test
node dot/smoke.mjs http://127.0.0.1:3000/
```

## 精修和回迁

- 随包有霁虹桥 authoring/assets/yuhu-jihong/Stone02.blend 与苏堤御碑亭 authoring/assets/su-stele/Stone02.blend。两件都可单独编辑。保留原件，先复制新版本。例如执行 `node scripts/revision.mjs asset yuhu-jihong Stone02 DotBridge01`，再用 Blender 4.5 LTS 打开同目录的 DotBridge01.blend。可用 `node pipeline/cli.mjs inspect yuhu-jihong DotBridge01` 检查。XH_MODEL、XH_WEB 和 XH_WEB_FAR 分别维护。不要改写旧快照或直接替换带哈希的模型。
- 这是网页开发和两件独立模型的工作包。原始 GIS、高清纹理库、全湖 Blender 总装、六桥的 Blender 原件、4K 导出材质、Windows 依赖缓存仍由原始 2.88 GB 工程保留。无需为了接入首轮镜头和人物改造重建西湖。随包保留原始脚本及手册，其中涉及全量制作的命令需在完整工程的独立副本执行。
- 回迁时保留目录层级，按 dot/baseline.json 比对共同源文件，逐个合并改动及新增模块到完整工程的工作副本。单独补入两个在线脚本，不覆盖用户已有手工文件。不要用本包目录整体替换完整工程。完整工程先建立新总装和新资产版本，再按 field/布景手册.md 导出新快照。自动生成的底模、已发布的 Park01 和手工件彼此独立。
- 完整归档为 西湖工程-Windows完整版.zip。原始归档 SHA-256 为 d741006e45cf2f3f524fe94f7ab18b8c084072d7ec3761901cd8000d99bc0a57。数据和运行库署名见 public/NOTICE.txt。
