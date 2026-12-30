# 西湖 · 浙石木瓦（候选）

这是 Dot04 的一组可拆人文表面与小构件。**新增石缝、材料、屋脊和收边均是【推断】美术处理，不是扫描、现状记录、历史复原或现场导航。** 不替代原 GLB、Blender、地形、整座建筑、标牌或行程。

## 画面变化

- 湖滨三公园、雷峰塔前、保俶塔基、南屏晚钟、双峰插云、岳庙门庭、城隍阁前、湖心亭与苏堤碑亭，合计九个原石坪使用横向错缝、温凉分区、低反差锤凿与干湿石面。按各原程序石坪的八个方向、边长和世界米制阶段贴合，**不是第二层平面**。
- 现有 30 组程序屋面的底面以当地瓦作风格重新处理搭接、瓦色和近距细光。已由 Dot03 几何罩住的底层只使用弱的瓦釉变化，不再叠一套瓦垄。可选的端瓦批仅用于作者把相应旧屋檐装饰主动卸载后的替代设计，默认不装。
- 保俶塔原程序塔体的素墙增加错缝砖皮，在同一标高中绕八面；三潭石塔在水线附近有局部微湿、水成矿点和差异反光，不改塔轮廓、孔洞、基座或灯色。
- 武状元坊、子久草堂的独立轻量屋脊先核对各自 9 个真实源网格屋脊点，再沿原脊线走向增加黛灰压条，留出旧吻端，新增不超过 0.221 米且不越过原脊顶 (A01r)；两组是项目上的创作，不复制现场吻兽。作为原占位的一部分，若安装对应手工 GLB，它们将随原占位一起隐藏，而非覆盖新部件。
- 有效的 6 处既有步道末端加极薄的半埋整石和碎角（含湖心亭端点，沿原步道边不超过 0.43 米）。每段需通过原路索引的毫米级轮廓表，遇相交道路、坡度过大、树根或湖水，宁可略过，不增路、不改行走高度或通行权限。

## 在当前场景接入

复制 **整个目录** 到有已封存 Dot04/兼容 Dot05 的副本。首次仅复用原项目材质和各灯光 Uniform，不需要下载素材。

```js
import {finish05} from '../field/dot05-buildings/index.js'
const foreground=focus(w,R.mats,true),historic=monuments(w,R.mats)
const revised=params.get('finish05')==='0'||params.get('heritage')==='0'?null:
  finish05(w,historic,{
    mats:R.mats,focus:foreground,
    roof:params.get('tiles05')!=='0',weathering:params.get('patina05')!=='0',
    ridges:params.get('ridges05')!=='0',edges:params.get('threshold05')!=='0',
    ends:params.get('ends05')==='1'
  })
R.scene.add(foreground,historic)
```

位置在原 `R.scene.add(focus(...),monuments(...))` 的同处，早于 `bindSlots()` 和 `R.index()`；不要因此改别处的模型装配顺序。`dot.mjs` 的 dev 服务和 `field/cli.mjs` 的离线构建清单都要包含此目录（见随包接入差异）。室外行走、阴影模式、天空、贴图颜色和渲染上限仍由原 Renderer 控制。

- 诊断和静态复原：`?finish05=0` 不装新层；编辑入口内也可以 `revised.setEnabled(false)` 或 `revised.dispose()`，卸载可幂等。编辑器卸载后应重新 `R.index()`，避免保留原已不挂接的对象索引。
- 区域 `{hu:false}` 可以整个跳过，所有 profile key 与原 Dot03 地区标志一致。材质接点/模型尺寸未知时保持原材质；屋脊原网格变化也跳过。
- 默认原屋面几何仍在，仅重着色程序材质。要使用 `ends:true`，请先移除相应原 Dot03 瓦端装饰，否则可能产生两套瓦当；它不是完成版默认效果。
- 新材质不调用远端图片、外置深度读回或额外渲染通道。渲染过程中其他项目设置仍共享原 Uniform。阴影光栅无需新增 geometry pass，搭接材质不会改变水反射或高光路线。新屋脊和短收口可能正常出现在原有倒影中。
- 不触碰原 Blender、28 GLB、其他模型槽，不增碰撞、不写 `World`；属于装饰层，不调整相机、地物海拔、地物地图指纹或旧范围。

## 复核

```sh
node field/dot05-buildings/test.mjs
node field/dot05-buildings/test.mjs --fallback-ends
node dot.mjs dev 3419
# 再开另一终端（或同一执行容器，在后台启动上条），配置 Playwright 和 Chromium。
PLAN=gate-eye,gate-roof OUT=../evidence-gates node field/dot05-buildings/screening.mjs
```

前两项核对 28 份近远模型 SHA、原庭院/门楼几何、地形、游线、空间索引和阻挡体的摘要不变；在样板场景检查开关、重复卸载、变形宿主跳过以及引用共享 Uniform；不会把外部改好的材质恢复成我们的原件。最后一项在实际项目编辑入口上用真实 WebGL2 验证，锁定镜位、尺寸、DPR、时刻和光影条件，只开关本层。接入后仍需对整站复验（显卡/系统差异、不同相机和滑动是否卡顿）。

屋面不包含真实高清现场材质，未能消除远景的简单体块及旧模型本身的接缝。门庭石材及三潭水线是创作约定；软件 WebGL 通过不等于 Windows 真机帧率或全图 3A。

