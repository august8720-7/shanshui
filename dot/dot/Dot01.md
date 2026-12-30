# Dot01 · 浴鹄湾漫步样板
基于交接包 Park01。没有替换模型清单、GLB、Blender 原件、地理数据、旧在线入口或已经发布的 Park01。

## 试玩
离线 HTML 用支持 WebGL 2 的新版 Chrome/Edge 双击打开，默认从武状元坊进场。WASD 或触屏摇杆移动；B 开关 2.5D、P 对比正交与弱透视，滚轮/双指缩放；1/2/3 切换漫步/游船/鸟瞰；G 看当地导览，M 看完整地图。网页初次载入需等待资源解析，移动设备性能取决于其图形能力。
源代码预览：`node dot.mjs dev 3000`，访问 `http://127.0.0.1:3000/?view=wuzhuang&time=day&camera=25d`。可追加 `yuhuDetail=0` 对比原场景。

## 回迁
先在完整西湖工程上建立独立副本。用 git apply --check 验证 `Dot01.patch`，再用 git apply 应用；有用户改动或交接版本有差异时逐文件合并，不强制应用。详见补丁；`dot.mjs` 是轻量接手包专用入口，不必覆盖另一套启动工具。
`src/follow25.js` 集中视角和遮挡轮廓；`field/dot-yuhu/` 是独立资产模块，可关、可替换。大量原始资产仍归档于 2.88 GB 完整工程。新件是程序化网页细节，不是 Blender 精修或测绘复原。
`npm test`，`node tests/follow25.mjs`，`node field/dot-yuhu/test.mjs`。浏览器验收：`node dot/follow25-browser.mjs http://127.0.0.1:3000/`（Chromium 用 CHROME_PATH 指定）。
