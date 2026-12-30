# 山水之间

[在线游览](https://mountain-lake-exhibit.pages.dev/shanshui/)　·　[黄山](https://mountain-lake-exhibit.pages.dev/huangshan/)　·　[西湖](https://mountain-lake-exhibit.pages.dev/westlake/)

[![从东门进黄山，或去长桥看雷峰夕照](docs/shots/github/gallery-1920.jpg)](https://mountain-lake-exhibit.pages.dev/shanshui/)

从黄山东大门走过石门溪，到白亭站乘东海索道。也可以从杭州武状元坊出发，穿过浴鹄湾，在长桥公园登船。两地都能随时停下、转身、看地图，再从脚下继续走。

| 黄山 · 东大门 | 西湖 · 武状元坊 |
| --- | --- |
| [![东大门广场](docs/shots/github/huangshan-play.jpg)](huangshan/README.md) | [![武状元坊](docs/shots/github/westlake-play.jpg)](dot/README.md) |
| 按 **R** 选「东海入山」，点「沿路前往」。前往白亭站的约 373 米可以自己走。 | 点「走到霁虹桥」沿水边走。到长桥公园点船登船，对准岸边踏步按 **W** 上岸。 |

## 在自己的电脑上运行

Windows 上使用 Python 3.12、Node.js 24 和支持 WebGL 2 的浏览器。[下载源码压缩包](https://github.com/august8720-7/shanshui/archive/refs/heads/main.zip)并解压，或用 Git 克隆仓库。在项目根目录打开 PowerShell，首次运行时联网安装项目依赖。

```powershell
npm.cmd ci --prefix dot --ignore-scripts --no-audit --no-fund
.\打开山水之间.cmd
```

之后双击 **打开山水之间.cmd** 即可。启动器在本机提供 [选景页](http://127.0.0.1:8125/) 和 [西湖服务](http://127.0.0.1:8124/)。直接打开 HTML 文件无法加载全部资源。西湖首次进入会现场生成部分模型，可以在本机服务运行后用 `node dot/tools/prepare-land.mjs` 预生成缓存。

**移动** 用 WASD，按住 Shift 快走。空格开始或暂停自动游览，拖动环顾，滚轮缩放，0 回正。按 **M** 找自己，**R** 选路线，**V** 远眺，**O** 俯看，**Esc** 返回。按 **U** 收起界面，**H** 打开帮助。

## 开发与验证

| 内容 | 入口 |
| --- | --- |
| 黄山连续行程、乘降、地图与镜头 | [黄山说明](huangshan/README.md) · [游览代码](huangshan/summit/) · [全山定位示例](docs/shots/summit/visit/here.jpg) |
| 西湖场景、游船、湖笺与人物 | [西湖说明](dot/README.md) · [电脑版](dot/desktop/) · [场景](dot/field/) |
| 选景、双景启动、资源检查 | [选景文件](shared/gallery/) · [启动器](tools/open_suite.py) · [复验入口](tools/verify_l4.py) |

在安装了 Microsoft Edge 的 Windows 电脑上，从根目录运行以下命令。测试前请确认本机的 8124、8125 端口没有运行另一份副本。

```powershell
.\验收山水之间.cmd --portable
```

这项检查会从选景页分别进入两地，验证返回、地图、路线限制、索道和西湖上下船、湖笺保存等操作。输出放在 `huangshan/.build/` 与 `dot/.build/`。可查看[独立副本的入口记录](docs/shots/github/gallery.json)和[黄山路线复算](docs/shots/summit/checks/routing/routing.json)。

本仓库提供可编辑源码、运行所需模型与地形、依赖锁文件、测试和精选实机图。历史压缩包、本机工作记录、原始录像和生成缓存另存。原工程的 `--full` 还会比对历史提交和原包，只能在保留这些材料的环境中完成。

## 地理与许可

地理数据含 © OpenStreetMap contributors、Copernicus 资料。道路与山径有通行限制，部分站台、桥梁、植被及地形为艺术示意。游览路线不能用作现场导航，开放情况以景区为准。

[黄山行程与位置依据](docs/西湖漫游_20261230-0126_黄山行程与位置依据_v001.md)　·　[黄山来源](huangshan/summit/sources.html)　·　[西湖资料与许可](shared/gallery/westlake/LICENSES.html)　·　[西湖完整署名](dot/public/NOTICE.txt)　·　[选景字体许可](shared/gallery/media/OFL.txt)
