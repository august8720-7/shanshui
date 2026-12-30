# 在 Windows 上打开、制作与渲染

## 先判断需要哪些工具

| 工作 | 需要 | 建议版本或用途 |
| --- | --- | --- |
| 玩离线版 | Edge 或 Chrome，硬件加速，WebGL 2 | 打开独立 HTML，不用安装开发依赖 |
| 查看、编辑 .blend | Blender | 推荐 4.5 LTS 最新维护版本，保留随附的 glTF 2.0 导出器和 Cycles |
| 制作工具、网页构建、中文侧栏后台任务 | Node.js 与 npm | 24 LTS x64。工程使用 24.22.3、npm 11.19.1，按 package-lock.json 安装 |
| 重新提取 OSM、处理 DEM、生成高清贴图、配乐 | CPython | 3.12 x64，建议独立虚拟环境。Blender 脚本用 Blender 自己的 Python |
| 输出 MP4 | FFmpeg 与 ffprobe | 工程使用 7.1.5，需包含 libx264、AAC 和常用滤镜 |
| 查看和编辑地理图层 | QGIS 或其他 GIS 软件 | 可选。支持 WGS84、GeoTIFF、GeoJSON 和 OSM PBF |
| 编辑代码和版本管理 | 任意代码编辑器，Git 与大文件存储 | 可选。小文本进 Git，巨型二进制使用支持大文件的存储 |

先双击根目录的 **Windows-开始.cmd**。它在本机检查常用路径、PATH 和 NVIDIA 显存信息，显示启动选项。脚本不改系统环境变量或驱动。按 W 调用默认程序打开高清离线网页，推荐设置 Edge 或 Chrome。按 I 才会在线安装 Node 项目依赖，已有 node_modules 时会停止。只检查可在命令提示符中运行 `Windows-开始.cmd --check`。未找到一般指当前路径和常见目录里没有检测到，不能据此排除其他盘存在便携安装。

官方入口包括 [Blender 4.5 LTS](https://www.blender.org/download/lts/4-5/)、[Node.js](https://nodejs.org/)、[Python](https://www.python.org/downloads/windows/)、[NVIDIA 驱动](https://www.nvidia.com/Download/index.aspx)、[FFmpeg](https://ffmpeg.org/download.html) 与 [QGIS](https://qgis.org/)。如果 PC 已有这些软件，先核对版本即可。

## 提取顺序

将全部需要的包解压到同一父目录，例如 D:\Projects。每个包自带 WestLake 顶层目录，最终应看到 D:\Projects\WestLake\package.json。使用短路径可降低 npm 包、长哈希名以及深层目录超过旧版工具路径限制的概率。建议用 NTFS 和支持 ZIP64、UTF-8 的解压工具。

| 包 | 内容 | 适用情况 |
| --- | --- | --- |
| 西湖工程-Windows | 下列三包合并的工程与检查清单 | 推荐入口 |
| 核心 | 两个可直接玩的离线 HTML、源码、脚本、插件、R2 便携总装、精修件、网页 2K 材质包、几何缓存 | 先体验制作流程 |
| 原始地理与素材 | 浙江 OSM、DEM、卫星原图与窗口、原生经纬度图层、原始字体、环境与配乐等 | 重做地理和素材 |
| 高清材质与总装 | R2HD、Studio-02、Tour-02、WestGallery，55 张 4K EXR 和 4 张 8K HDR | 需同时有核心 |
| Windows 离线依赖 | npm 压缩包、Windows x64 Python 3.12 wheel | 环境程序已装好而网络有限 |
| 网页 4K 材质 | 11 类表面的 4K 网页贴图与配套天空，带独立校验 | 加装后可直接执行 npm.cmd run build:4k |
| 超清 01 至 05 | 8K EXR 和 16K HDR，分五包 | 只需补齐镜头用到的组 |
| 早期底模与版本记录 | 旧底模、旧总装和前期代码快照 | 比较升版，R2 可独立运行 |
| 影片原始帧、4K 母版 | 逐帧素材和可再调色的成片输入 | 用于后期 |

全套工程与二进制母材解压占用约 7 GB。保留压缩包、临时缓存、渲染结果和第二套工作副本时，建议预留 25–40 GB。动画序列的额外空间按实测单帧文件大小乘帧数估算。不要反复解压整包到已开始编辑的目录。

## 初始化

以下命令在 WestLake 根目录的 PowerShell 执行。显式使用 npm.cmd，避免与终端环境的脚本执行设置冲突。

~~~powershell
node.exe --version
npm.cmd --version
npm.cmd ci --no-audit --no-fund
npm.cmd run studio -- doctor
npm.cmd run studio -- verify R2 --scene Walk-02
npm.cmd run studio -- verify R2HD --scene Studio-02
~~~

只装了核心时省略最后一行。若安装了多版 Blender，可以为当前终端选择指定的可执行文件。当前工作目录路径中有空格时也支持。

~~~powershell
$env:BLENDER = 'C:\Program Files\Blender Foundation\Blender 4.5\blender.exe'
& $env:BLENDER --version
npm.cmd run studio -- doctor
~~~

### 离线构建

在一份尚未建立 node_modules 的工程副本中，解压「Windows 离线依赖」后运行以下命令。此步骤替代在线 npm ci。

~~~powershell
npm.cmd run deps:local
npm.cmd test
~~~

脚本只在临时目录改写锁文件中的下载来源，核对全部 118 个发行包的 SHA-512。npm 使用空缓存、offline 与 ignore-scripts 安装并核对版本，然后将成功的 node_modules 移入项目。不会覆盖现有安装。Windows 原生安装在模拟检验中装入 115 项，另三项是 WebAssembly 备用依赖。缓存与当前锁文件配套。更改锁文件后应为新版本准备另一套缓存。

仅在需要 Python 数据工具时执行以下步骤。在线安装使用第一段，离线安装使用第二段。

~~~powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --only-binary=:all: --require-hashes -r requirements-windows.lock
~~~

~~~powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --no-index --find-links win-cache\wheels --only-binary=:all: --require-hashes -r requirements-windows.lock
~~~

不用激活环境也能直接调用 `.\.venv\Scripts\python.exe`。若使用其他平台，可从 requirements-lock.txt 重建同一套包版本。原始锁和 Windows wheel 清单请保留，升级时另建虚拟环境。

## Ultra 7 255HX、RTX 5070 Ti、32 GB RAM 的起步设置

1. 插电并接入独显，在 NVIDIA 应用中检查 Studio 驱动。显存大小以本机信息为准。系统内存与显存分开计算。
2. 在 Windows「系统 → 显示 → 图形」把 Blender 和游玩的浏览器设为高性能 GPU。在浏览器里开启图形加速。进入网页版按 H，先选「自动」，再切到「精细」比较移动和拍照。
3. 在 Blender「编辑 → 偏好设置 → 系统 → Cycles 渲染设备」选择 OptiX 和独显，在渲染属性选 Cycles 与 GPU 计算。视口可先用实体模式。需要专注桥或碑时，建议只开局部精修件。
4. 从 1280×720、16–32 采样的小样确认几何，再用 2560×1440、64 采样试光。最终可试 3840×2160、128–256 采样和降噪。显存或内存紧张时先去掉额外的 8K 材质、16K 天空与全森林替换，保留高精度母版。
5. 考虑只提高画面前景的贴图清晰度。EXR、HDR 在磁盘上的压缩体积不能代表解码后的占用，同时开启多个场景、浏览器与高分辨率贴图时需要观察任务管理器。这里的设置是建议起点，未对这台具体电脑做帧率或渲染耗时承诺。

## 直接出图

每次用新的 --name。命令在单独的 Blender 后台进程工作，默认输出带显示变换的 16 位 PNG、场景线性 32 位 ZIP 压缩 EXR、参数记录 shot.json 和校验记录 inputs.json。文件在 renders/镜头名。原总装、材质和偏好设置保持原样。

~~~powershell
npm.cmd run studio -- render Studio-02 --name DayTest --camera 2 --sky day --size 1280x720 --samples 16 --device AUTO --sync --format png
npm.cmd run studio -- render Studio-02 --name SuDay --camera 3 --sky day --size 3840x2160 --samples 128 --device OPTIX --sync
npm.cmd run studio -- render Studio-02 --name LongBridge --camera 1 --sky sunset --forest full --size 3840x2160 --samples 128 --device OPTIX --sync
npm.cmd run studio -- render Studio-02 --name Timber --camera 27 --sky afternoon --textures beam --exposure 1.36 --size 3840x2160 --samples 192 --device OPTIX --sync
~~~

最后一条需要超清 01。命令行的 AUTO 会尝试可用的 GPU，找不到则选 CPU。指定 OPTIX 但设备不可用时会报错，避免误以为正在 GPU 渲染。显存不足不会自动更换渲染方案，可尝试较低的临时设置或 --device CPU。仅缺少 OpenImageDenoise 的 Blender 发行版需要 --no-denoise。

| 超清组 | --textures 可用键 | 作用 |
| --- | --- | --- |
| 01 | wood、beam、tile | 木甲板、木梁、灰瓦 |
| 02 | slab、stone、cobble | 石板、石材、铺地 |
| 03 | wall、road、rock | 砖墙、路面、山石 |
| 04 | bark、grass | 树皮、草地 |
| 05 | --sky day、afternoon、sunset 或 night，另加 --high-sky | 用对应 16K 环境替换 8K 环境 |

多个材质键用英文逗号连接。PowerShell 中写作 `--textures 'wood,beam'`。--sync 让独立件内仍标记为自动材质的表面在临时渲染副本中采用当前底模的材质。自定义材质请先移除 xh.web 属性。若不希望替换任何材质，省略 --sync。--forest full 将额外的 40,900 株园区树切到细节树原型，远山仍保留远景林冠。真实位移贴图作为独立节点保留，启用前要校准尺度、增加细分并核对 UV。

### 常见现象

- 总装体积很小是因为引用外部库。若显示紫色，优先检查是否完整解压了高清包和核心包。检查「文件 → 外部数据 → 报告丢失的文件」及 verify 命令输出。
- 在材质预览中看不到渲染后的雾、天空、日落方向或合成结果时，先在 Cycles 进行小样。网页与 Cycles 灯光、渲染器和动态效果不同。
- 运行中的桌面 Blender 找不到新安装的 node.exe 时，重新启动 Blender，或从能正确执行 node.exe 的终端启动 Blender。
- 若离线页面空白，在 Edge 或 Chrome 的独立标签页中打开，确认 WebGL 2 可用。企业策略禁用本地 HTML 时可在本机用 npm.cmd run dev 并访问终端输出的地址。
