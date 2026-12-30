# 黄山地表｜数据说明
原始数据：[Copernicus DEM GLO-30 Public，2021](https://registry.opendata.aws/copernicus-dem/)，[N30E118 单幅 GeoTIFF](https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N30_00_E118_00_DEM/Copernicus_DSM_COG_10_N30_00_E118_00_DEM.tif)。WGS84 经纬度，EGM2008 高程。DSM 反映地表，含树冠和建筑。纹理、岩色、松树、云雾、光影是根据坡度、遮挡及美术需要制作的示意，并非正射照片。
produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
本项目以 118.16° E, 30.14° N 为局部原点，东西、南北分别按 96300、110900 米/度近似，约 23.65 公里见方。源数据约 30 米级，以变间距网格重采样，中心 14 米的插值间距并不代表实际分辨率。地形与路径共用三角形插值。中心区与 AWS Terrain Tiles Terrarium 瓦片独立对照 2120 点（东经 118.131–118.183，北纬 30.12–30.159），高差绝对值中位数 8.1 米，95 分位 37.6 米。对照值只是数据间的差异，不是相对实测高程的精度。不能据此判断出入口、台阶、崖壁边界或具体高差。路线以现场指示和官方公告为准。
复现：下载以上 GeoTIFF 为 terrain-source.tif，安装 Python 3 及 numpy、Pillow、scipy，在隔离副本中运行 python terrain-generate.py（这是基础格网生成器；网页另有卫星图和美术材质）。可选对照瓦片为 z13 的 6784–6785/3375–3377。

复核可选项：将六张 Terrarium 瓦片按 {x}-{y}.png 命名，设置 HS_TILE_DIR 指向各图所在目录，来源 https://registry.opendata.aws/terrain-tiles/ 。瓦片并未嵌入模型，只用于对照。


## 远山与真彩

- 近山主格网仍为 527 × 527，保持原 23.65 公里核心范围与原始高度。局部路肩以可切换视觉处理减轻斜坡吞没路缘，不改变寻路高度。真实地表分辨率不足以表示悬崖下的栈桥、准确岩缝或洞顶，远景也不是所有真实山峰的逐一建模。
- 另外四片 Copernicus GLO-90 延长远山至拍摄区域外约 64 公里，接缝、空气散射和远处地球曲率为示意，不用于路线、气象或地理测量。
- 2026 年 12 月 1 日北京时间约 10:59 的 [Sentinel‑2C L2A · 50RPU](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a/items/S2C_50RPU_20261201_0_L2A)。10 米真彩按北向覆区裁剪并作可读性拉伸，20 米分类和同景红、近红外只辅助材质。10 米影像不是门位级地图，暗谷仍有阴影。三维近距离回到程序地表避免放大像素。影像不显示当前雪况或道路开放性。
- 晨间光路按 2026 年 12 月 20 日 UTC+8、丹霞峰 30.1440836°N / 118.1573259°E，以 [NOAA 计算说明](https://gml.noaa.gov/grad/solcalc/calcdetails.html)和[公式](https://gml.noaa.gov/grad/solcalc/solareqns.PDF)估算。无遮挡日出以太阳中心 −0.833° 计约 06:59。另取示意岩台 +0.81 米、眼高 +1.62 米，沿当时方位采样模型；约 795 米外山脊可遮住低位太阳，日心估计约 07:35 前后才越过。太阳每天方位、仰角均变化，未计现场树枝、雾、宿雾折射等；不是第二个准确日出时间。高空视图提升约 338 米，不能代替人眼判断。
- 源栅格见高程与影像包 geodata；附带最小区域的 TCI、SCL 和元数据，不含整轨影像。红、近红外两片源栅格另在源码 tools/strata/reference 供重烘。许可和数据说明如下。


[Copernicus 高程模型许可与署名](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM)；[Sentinel 数据使用条件](https://dataspace.copernicus.eu/terms-and-conditions)。

© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

Contains modified Copernicus Sentinel data (2026).

## V14｜林下与岩壁材质

来源均为 Poly Haven 的 CC0 1.0 纹理，许可 https://polyhaven.com/license 。以下为通用石面、苔藓、林下腐殖层与树皮的艺术表现，不是黄山现场纹理或新增测绘数据。离线将漫反射、环境遮蔽与切线法线贴图重新调色、压缩与合并（石面以色差通道保留 XY 微法线）；不改变高程、路径或卫星底图；离线产品不会访问这些外部网址。

- terrain-quartz.webp (1024², 569210 bytes) · https://polyhaven.com/a/rock_face_03 · Dario Barresi、Rico Cilliers · CC0 1.0
  - V14 WebP SHA-256: 0a8c5b4f5e9169cec40e86dd0108718ed8f0f5edd1ca00690744e65f079a905c
  - https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rock_face_03/rock_face_03_diff_1k.jpg SHA-256: ea48e0e47ad42c8bd312476178b1248ec66f0eb19156a26a1c222f2a40caaf2d
  - https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rock_face_03/rock_face_03_ao_1k.jpg SHA-256: be3536db0cf69c950fff97a196310f486cef8b23d16e6eb48743a58fadef0917
  - https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rock_face_03/rock_face_03_nor_gl_1k.jpg SHA-256: c6423169583f31715cf0636954bad524e806848a5f2861fcea6794275f726ff0
- terrain-lichen.webp (1024², 481910 bytes) · https://polyhaven.com/a/mossy_rock · Rob Tuytel · CC0 1.0
  - V14 WebP SHA-256: 37f7f3557fa6caf88158a3edc6066ab0423898ef223a0e8877db8b0446494594
  - https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/mossy_rock/mossy_rock_diff_1k.jpg SHA-256: 4dbf37f1b0465c9c8914213163923be159716f5b97fb6946437b6c5e143ef540
  - https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/mossy_rock/mossy_rock_ao_1k.jpg SHA-256: 00856838c04dfc778dd830d6e92d0f77effb8286c32d8068f2cf48a02a31cdaa
  - https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/mossy_rock/mossy_rock_nor_gl_1k.jpg SHA-256: 232cdd6a9fdfd01bb8bb1f8f604c53dbca79fa0d3d7995edf85c9945757aa8df
- terrain-duff.webp (1024², 509728 bytes) · https://polyhaven.com/a/forest_leaves_02 · Rob Tuytel · CC0 1.0
  - V14 WebP SHA-256: 4ce2205469ffde9e557e41b5874ae4bfdcd674cffefb6a1d978efb0aa0b90715
  - https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/forest_leaves_02/forest_leaves_02_diffuse_1k.jpg SHA-256: 2bac85cdc76927fa7dc311037bbbc4dfa2633ea56eb0a24c9cabe163a68c9aa5
  - https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/forest_leaves_02/forest_leaves_02_ao_1k.jpg SHA-256: b11e01b3c5d1ca4e1d4770f7cde2849e60589e37719f8ea667f607c2a07445ed
  - https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/forest_leaves_02/forest_leaves_02_nor_gl_1k.jpg SHA-256: cf6a40ab24f44d3e891a92a1c252416ed1192af54ac92a5704bdfbda0805e290
- terrain-plate.webp (512², 70740 bytes) · https://polyhaven.com/a/pine_bark · Dimitrios Savva · CC0 1.0
  - V14 WebP SHA-256: 1796e42cf2fc5df2b287b5c369a65d0dddca5d9332905f66c034f9a3f5eaa8cc
  - https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/pine_bark/pine_bark_diff_1k.jpg SHA-256: 89ddfbff0388d30caff902ba600cdf75eb1e651ca71ece6594b5a9b27abb47ab
  - https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/pine_bark/pine_bark_ao_1k.jpg SHA-256: 10dc4aba5e505b28ed3cfafa7c44309b87a97aa03ad4ed99280361a77c10bb44
  - https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/pine_bark/pine_bark_nor_gl_1k.jpg SHA-256: 666e5f175a010f12577687dd8029125bff99110e6a97958afb295b34266437db

## V14｜松针图集

terrain-lingpine.webp 为本版确定性代码原创绘制的 12 格模型图集，涵盖枝条、松冠、灌木、草本和树皮，不是真实植物调查或现场照片。未使用外部图片。SHA-256: 6e843387b93d3f04a2687182e000de6283364d3097666886f761ff4b4528f756
