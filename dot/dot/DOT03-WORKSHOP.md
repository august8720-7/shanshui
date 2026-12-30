# 继续制作 Dot03：替换、重建、逐项复验

这里把“原数据”“表现层”“验证材料”分开。先保留解压原件，在新的项目副本上试改。不需要重建整座西湖。

## 1　从原件到屏幕

| 层 | 入口 | 交接约束 |
|---|---|---|
| 原地理与模型 | `public/lake.bin`、`authoring/field/Park01/field.json`、`authoring/field/Park01/models/`、`authoring/assets/` | 本轮未改原湖、道路、两份 Stone02、32 份原 GLB 或历史清单。泊位、桥梁、城市不等于现场实时测绘 |
| 原景点和装配 | `src/places.js`、`field/{places,slots,ui,reader}.js`、`field/cli.mjs` | 沿用原数据，开发和离线打包均经 field 适配。14 个手工槽分近远两份；四个旧公共 GLB 另计 |
| 湖岸和园林 | `src/dot03-{soil,landings,gutter,margins,ledge,wash,estuary}.js` | 优先读取宿主三角面和地形。场景覆盖层不再反写路网；水下湿痕只供着色 |
| 树冠和地被 | `src/dot03-{glen,canopy,thicket,shrubs,tea,prune,screen,meadow-stream,heath,herbarium,leaf-bed}.js` | 以枝、叶、茶丛、草皮和季节落叶分层。远景有贴片与距离分档。落叶要查叠铺石面，不能只取底图高度 |
| 人文 | `field/dot03-heritage/index.js` 及 [分件手册](../field/dot03-heritage/README.md) | 31 地点、65 组可单独替换的分件。已知宿主才显示依赖其几何的附件。清理要释放新增接触和自有网格，不能释放旧材质 |
| 远城 | `src/dot03-{streets,street-stream,windows,roofline,crown}.js` | 房体、导航常驻，立面和屋顶细饰按格加载并回收。按原边界绘制，禁止将窗格、檐线当成真实建筑模型 |
| 活物与船 | `src/dot03-{person,seam,sleeves,tailor,contact,people,figures,koi,lotus,heron,ferry,scull,loom,riverfolk}.js` | 人体结构、脚底接触、摆渡和近岸动态分别处理。步态、船桨和水波关联运动相位，非表演捕捉 |
| 人、镜头与交互 | `src/{explore,follow25,input,ui}.js`、`src/dot03-{response,shoulder,lens,passage,pockets,arrivals,wayfinder,clock,scrub}.js` | 运动按仿真时间积分；高位长焦、正交、近肩、平视各有职责。相机回避不应移动景点。手动输入接管，不重写线路 |
| 光与材质 | `src/{renderer,shaders}.js`、`src/dot03-{brightwater,current,resolve,haze,firmament}.js` | 折射、船尾涟漪、倒影、地面色和边缘处理分开。保留节能和自动策略，软件渲染与原生显卡的采样策略不同 |
| 启动与打包 | `dot.mjs` 与 `field/cli.mjs` | 开发预览依赖随包 vendor 和映射，不要改输出 HTML 里的打包字符串。手改源码后在新路径重建 |

表中 `{a,b}` 表示可以分别打开的文件，不是实际文件名。`src/main.js` 是查各层装配次序最好的入口。此前的浴鹄湾层还在 `field/dot-yuhu` 和 `field/dot02-yuhu`。

### 用西湖作坊定位一个部件

双击本目录的 [WORKSHOP.html](WORKSHOP.html)。无需网络、服务器或显卡。试搜“映波桥”，按 Enter，定位到苏堤层的 `su-yingbo`；也可以输入 `quay:0` 定位到湖滨木平台。上方是**整层 / 分件**。先选择要改的范围，再看右侧文件名与手工槽提示。

- 默认是在斜上方看新增件。“另一面”是绕竖直轴转半圈的另一张正投影。仅画新作，原建筑主体、GLB 和地形不在图里。图中杆件的缺口、悬空或底面不能单独用于判断游戏穿帮。线框、铜木色和明暗只辅助读结构。
- 点“平面定位”看 X、Z 轴上的顶视图和实际外接范围。到达点在框外时，勾选“带上入口和整层”。分散在整段苏堤的灯椅可能缩成数点，去掉该选项或回斜俯视放大。
- 有“看局部”选项时，默认放大一组相邻的完整三角面。取消勾选回到完整选件。分组按水平网格靠近和三角片连接关系确定，不是语义分割，也可能把相连的两件视为一组。数字按原范围报告。
- “整层”和分件都可能叫 `field-gate`。整层关闭的是整个站点补细，分件只关当前候车构件。页底代码明确区分这两个范围。页内只负责生成示例，不直接写入源码，不读取剪贴板。先复制项目，在副本试开关。
- 如已有自定装配参数，请保留它们，只合并所选 `key`，不要整段覆盖。用自己的工厂替换时还要检查挂接、位置、光照和碰撞；主题码、开关试验和关闭分件并不会自动把一份新 GLB 对到正确位置。

#### 如何复验索引

`dot03-plates.cjs` 复用场景的实际建模函数、顶点缓冲与实例矩阵，使用 CPU 深度缓冲输出两向斜视及顶视。31 个整层、65 个分件，各 3 张，33 个分散项目各增 2 张局部，共 354 张索引图；全部嵌在本地页面中，不进入游戏。生成器不会读取你的浏览历史、上传或下载文件。

```powershell
node dot/dot03-plates.cjs --check
python dot/dot03-workbench.py --check
python dot/dot03-proof-table.py --check
```

第一条从场景独立构建 31 处并逐一关掉，对 65 个分件分别检查关闭前后其余分件、存储与展开面数、接触列表，最后恢复默认构件重新计数。可对照 [heritage-switches.json](evidence03/heritage-switches.json)。第二条按重新生成的 PNG、索引和模板逐字节核对；不同 Node / zlib 版本可能使编码字节不同。第三条核对 [逐帧数据表](evidence03/FRAME-LEDGER.csv) 与 [复核说明](evidence03/README.md) 是否仍与出包数据一致，**不会重测画面**。这些是随源码附加的检查，不重复计入 59 项主程序离线测试。

以上命令在项目根目录执行，使用随包的程序依赖；建议 Node 24 与 Python 3.10+。生成一份新索引用 `python dot/dot03-workbench.py --out WORKSHOP-next.html`。脚本读取默认场景和默认工厂；如果暂时在主入口传了开关，先还原原装配调用。如果下一版重命名了地点、拆组或更改了结构约束，请同步维护 `field/dot03-heritage/catalog.mjs` 和模板。不要反复重写已交付的原版目录。

### 分件操作示例

```powershell
node field/dot03-heritage/catalog.mjs
node field/dot03-heritage/catalog.mjs fountain --json
node field/dot03-heritage/catalog.mjs su-yingbo
node field/dot03-heritage/test.mjs --details --faces --furniture --road-fit --depth
```

先用目录查原锚、尺寸和宿主，再在独立工厂中换件。比如重做映波桥新增细饰，将自有工厂注册到 `heritage(w,R.mats,{refined:()=>R.refined,fittings:{'su-yingbo':myFactory}})`。工厂签名、热替换和清理范例在分件手册中。既有精修 GLB 不依赖这些装饰才能加载。**换过原件时不要把陌生 SHA 强制加入挂件名单**；重新测附着点、碰撞和三机位后再建新规格。应同时重算任何依赖其高度的落叶、接缝和镜头避让数据。

### 归因试验

开发服务启动后，在 `http://127.0.0.1:3000/` 后加参数。先固定 `?view=gate&time=afternoon&season=autumn&camera=25d&quality=high`；再在末尾一次只追加一个下面的开关。开关不是“完整回到旧版”，只改变一个层或策略。

| 追加参数 | 用于定位 |
|---|---|
| `&actor=classic` / `&stride=park` | 对照旧玩家外观 / 通过地图开启游线时的旧速度 |
| `&heritage=0` / `&stripe=0` | 暂撤人文层与关联桥头收边 / 还原原标线 |
| `&yuhu02=0` / `&yuhuDetail=0` | 关闭前版浴鹄湾第二组 / 两组局部场景层 |
| `&passage=0` | 查看原路线为何会蹭柱栏。只做开发诊断，不是建议的游玩方式 |
| `&trees=park` / `&leafFall=0` / `&prune=0` | 旧树策略 / 不布落叶 / 排查草木对构件的让位 |
| `&streets=0` / `&crowns=0` | 立面细饰 / 屋顶层 |
| `&pond=park` / `&birds=park` / `&craft=park` | 池塘、鸟、船各自回退，不清除基础景物 |
| `&shoal=0` / `&penumbra=0` | 浅水局部效应 / 阴影过渡 |

## 2　路线不是重画出来的

原 7 条线路保持可用。`yuhu`、`su`、`bai`、`loop` 是步行；`bridges`、`lake`、`cove` 是水路。武状元坊到霁虹桥是原浴鹄湾线的接入段，**不是第八条独立线路**。出发点在门外，先验证当前脚下至原步道的连接，再沿原路步行。默认接入约 282.55 米；未启用避让时约 279.07 米。

原来只判断“这个点可以走”会漏掉上身与长椅、栏杆、廊柱相交。新层在浴鹄湾和环湖两条步行线上加 14 段可撤销的局部避让，用实际弧长重新计算行走进度与停靠位置。不移动原站点，不改原资产。

- [同场开关对照](evidence03/FOOTPATH.json)：同一份 Dot03 结构、近远 GLB、回退件、人船体盒。按间距不超过 9.7 厘米采样，原线 237,689 个位置、140 个路线里程点有体盒重叠；修正线 237,785 个位置，未发现重叠。按路线和里程去重，**不代表 140 处独立地物或 140 次实际摔碰**。局部变长所以两次总样本数不同。
- 全量验证另在避让段两侧加密到 1.1 厘米，共 261,325 个样本；这一口径不和上面的两次相加。简化体盒不包括所有四肢、树叶、自由移动和任意镜头，也不能保证任意未来新模型不穿插。
- 相机专项 24 个受控测试、4,986 帧。在这些拐角样本里，旧策略中被遮挡的帧为 191，新策略为 0。只说明这些路径、相机参数和采样，不能推断全世界永远无遮挡。

复验或替换模型后生成**候选稿**。下面的 `cmd /d /c` 只为在 Windows 上将 stdout 以原字节写到新文件，避免旧版 PowerShell 把 JSON 写成 UTF-16。

```powershell
node dot/dot03-crossings.mjs --both --solids --fallback --source
node dot/dot03-crossings.mjs --both --solids --fallback --assert
node dot/dot03-crossings.mjs --both --solids --fallback --dense --assert
node tests/camera-bends.mjs --full
mkdir QA03\new-route
cmd /d /c "node dot/dot03-crossings.mjs --source --both --solids --fallback --loose --bands --sight > QA03\new-route\scan.json"
cmd /d /c "node dot/dot03-bake-steps.mjs QA03\new-route\scan.json > QA03\new-route\pockets-draft.js"
```

最后两条使用**较宽**的离线规划体型，不与常规模型的定量对照混用。对新稿先与 `src/dot03-pockets.js` 做差异检查，再在独立分支试换，重跑路径、相机及实走复验。原扫描范围是为交接模型的已知窄点设的；若用户另建建筑或路线，需要增加新的检查窗口，不能把旧结果外推。

## 3　重建与核验

`node dot.mjs dev 3000` 和 `check-dot03` 无需 npm。以下**开发者**流程需要安装锁定依赖；如果没有本地 npm 缓存会访问包源，建议先做源码副本。命令均在解压后的 `WestLake-Dot03` 根目录执行。

```powershell
npm ci
node field/cli.mjs verify Park01
node field/cli.mjs offline Park01 --out exports/WestLake-Rebuilt.html
node dot/dot03-audit.mjs QA03/cpu-new
```

目标 HTML 必须是新文件名。验证覆盖脚本规范、继承数据、两代场景层、当前组件、人物动作、相机、交互数学、路径和工具统计，不会代替浏览器检查。项目哈希或 Node 版本变化时使用新的输出目录。要只测某组可先 `node dot/dot03-audit.mjs --list`。

### 浏览器实测

开发机需 Playwright 对应的 Chromium，或将 `CHROME_PATH` 指向本机 Chromium 可执行文件。Windows 默认走浏览器提供的渲染路径；要主动对照软件环境，可在当前 PowerShell 临时设置 `$env:XH_GPU="0"`。最终成品的官方记录使用无外网的 Chromium / 软件 WebGL 2。浏览器窗口尺寸和触控事件模拟不等于实体手机。

```powershell
node dot/dot03-capture.mjs exports/WestLake-Rebuilt.html QA03/rebuilt --list
node dot/dot03-capture.mjs exports/WestLake-Rebuilt.html QA03/rebuilt --only=places-01,bridges,touch
node dot/dot03-capture.mjs exports/WestLake-Rebuilt.html QA03/rebuilt --continue
node dot/dot03-capture.mjs exports/WestLake-Rebuilt.html QA03/rebuilt --merge
```

每批在独立浏览器中打开 `file:` 成品，拒绝外部请求，失败批次保留，只有满足全部断言的批次才入选。首次可以只运行第二条。要完整复核再续跑第三条；程序会核对已有成功批次的脚本与成品 SHA。发生文件变更应换输出根目录，不能拼接不同版本。`session` 实录不用调试参数，按正常键鼠操作；固定机位使用固定仿真时刻；其余交互既有真实输入也有专门的诊断机位，细节见各自脚本。

- 证明包有 `Atlas/Dot02` 原片，已含输入清单和原始相机参数。把它保存到 `QA03/base` 后，用以下命令生成**新的**原片对照页。对照脚本会拒绝机位、季节、时间段或原模型档位不匹配的两组图。
- `dot/dot03-compare-test.mjs` 只在本地打开对照页，测试拖动、筛选、说明和原片下载，不使用 WebGL。
- 若使用 `dot/dot03-session.mjs --encode`，需 ffmpeg 和 ffprobe。指定 `OUT` 为成功批次对应的 `take-…` 目录，`OUTPUT` 为新的 MP4。脚本从原始浏览器时间戳生成可变帧率文件并检查每次显示时间，不插补中间帧。

```powershell
node dot/dot03-compare.mjs QA03/base QA03/rebuilt/atlas exports/Rebuilt-Compare.html QA03/rebuilt-pairs.json
node dot/dot03-compare-test.mjs exports/Rebuilt-Compare.html QA03/rebuilt-viewer
```

`dot/dot03-review.mjs`、`dot/dot03-pack-audit.py` 和 `dot/dot03-package.py` 是本次发行的封装脚本，使用原发行目录名及旧版快照，不能直接套用到修改过的发行物；输出目录冲突时会拒绝覆盖。给下一版发包时应另建版本目录、记录预期哈希和所有旧版基线，保留现有可回退路径。


### 普通打开方式的独立复核

另附 [入口测试脚本](evidence03/browser/test.cjs)。它直接打开本地 HTML，不使用特殊网址参数、测试时钟、镜头注入或游戏内部调试接口。需要与上文一致的 Playwright 环境；可选的 Chromium 路径环境变量是 `CHROMIUM`。请用空的输出目录，脚本会写入每步截图与 JSON。下面的中文路径可替换为自己的文件。

```powershell
node dot/evidence03/browser/test.cjs "D:\测试目录\西湖 03#漫游.html" large     QA03/out-large
node dot/evidence03/browser/test.cjs "D:\测试目录\西湖 03#漫游.html" touch     QA03/out-touch
node dot/evidence03/browser/test.cjs "D:\测试目录\西湖 03#漫游.html" large-tour QA03/out-map
node dot/evidence03/browser/test.cjs "D:\测试目录\西湖 03#漫游.html" touchtour QA03/out-map-touch
```

`large`、`touch` 复核高位、近肩、平视三个镜头；另两组从高位打开地图，点集贤亭。四份原始报告在同一目录，以实测模式名命名。期间留意报告中的 `over`：采集时检查按钮中心是否被其他元素挡住、是否出屏，不能由此推断所有触控设备和系统缩放都正常。它与 [可选的绘制提交间隔样例](evidence03/browser/device-example.json) 分开记录。前者走普通单文件，后者仅供本机服务下对比档位。实际发行包请先核对 [复核摘要](evidence03/review.json) 的 SHA-256。
