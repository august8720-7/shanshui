# 西湖漫游 Dot04：静态试玩与编辑工程分开

单文件 **WestLake-Dot04.html** 是离线下载版，打开即可玩。只有在要给其他人一个浏览器直接打开的地址时，另用公开试玩编译；不要上传源码 ZIP，也不要公开旧版工作区。

从一个干净的 Dot04 副本运行（使用已有锁定依赖）：

```sh
python3 dot/dot04-public.py --out exports/public-westlake --audit exports/public-westlake-licenses.json
node dot/dot04-hosting.mjs exports/public-westlake exports/public-westlake-http.json
```

不注册账号、不自动发布。这两条只写入新的本地目标目录。公开运行件是 `public-westlake` 下的 index.html 和旁边的相对资源；网站可放在子路径，如 `/westlake/`（末尾保留斜杠）。若确定合入一个已有作品集并保留其站根，第一条可加 `--portfolio-back`，在游玩指南里加一个返回作品集链接。独立部署至根目录时不要加。

- 访客不需要游戏账号、后端服务、数据库、密钥或定位权限。远端请用 HTTPS 静态托管；浏览器需支持 WebGL 2。托管服务若自己要求登录，不算通过，须在无登录的新会话核查。
- 模型、地图、前向跟随、键鼠/触控保留。公开包不含编辑器、GLB 母版、Blender、源码映射、原始地理文件、私有证据、测试项目或调试入口。浏览器仍会下载游戏运行必需的压缩内容，不能把浏览器游戏当数字版权管控。
- 保留同站 `LICENSES.html`、`NOTICE.txt` 和字体 OFL。公开 ODbL 下载是衍生的局部米制线面，不包含 GPS、行政界线、原始 GIS、完整地理底模或高程矩阵。运行用的局部地形是经艺术处理的可玩场景，不能用作现实测绘或导航。
- 此处的命令只验证本地分包和同站资源。真正上线后，需用无账户的新会话直接点入口，检查首屏、全湖图、景点跳转和全屏；不要用私有预览页面证明公众访问。
