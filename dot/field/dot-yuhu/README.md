# 浴鹄湾近景附加层 · Dot01

该目录只增加场景节点，不写回 Blender、GLB、模型槽位、路网、原始地形或碰撞。构件的样式、尺寸与植被分布为美术估算，不是文保测绘。本模块只依赖已有 three 和项目几何工具，无外部纹理请求。

在 prepareFocus(w) 和场景材质初始化之后、R.index() 之前接入：

```js
import {yuhuDetails} from '../field/dot-yuhu/index.js'
R.scene.add(yuhuDetails(w,R.mats))
```

第三参数独立控制三个部件。例：`{arch:false,bank:myBank}` 关闭门坊附加层、替换水岸、保留桥饰。替换函数签名为 `(w,m)=>void`，通过 m.solid 或 m.mat(key) 添加网格，沿用 src/mesh.js 的 Model。坐标为项目世界坐标 [东,高,负北]，单位米。修改建筑锚点或原始几何后应复核以下约束：

* arch：沿 src/focus.js 中 gardenGate 的位置和缩放，瓦垄插值跟随 src/city.js 的 8×4 坡面；入口不增加独立障碍物。
* bridge：仅装饰 w.ji.segments[4] 露天段的 32 跨石栏，不另建 Stone02 已覆盖的廊顶或立柱。替换桥时若不兼容，设 bridge:false。
* bank：按 w.coast、w.lake 和 w.path 采样避开步道；固定随机序列，最多 40 丛，手工替换可单独关掉。

在项目根目录执行 `node field/dot-yuhu/test.mjs`，经 dot/vendor 直接加载随包地理数据与源码，检查网格合法性、确定性、通行净宽、关闭开关和 24,000 三角形预算。测试不替代浏览器视觉验收。若宿主开发入口以白名单提供文件，请只对外提供本目录下的 index.js，不公开测试和工程文件。
