# 山上酒店及景点 · 建模核查记录

## 能证实的内容

- 数据源：© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)，ODbL 1.0。models-geometry.py 读取 data-osm.xml 并生成 models-geometry.js；仅作局部 WGS84 米制投影和厘米级数值舍入，精度不等于实测厘米级。底图中的楼座不是按导览图估画。
- [排云型旅 relation 18114926](https://www.openstreetmap.org/relation/18114926)：四个独立外环 133585163、705333633、705333634、705333635。主楼东侧邻接 [way 1504804540](https://www.openstreetmap.org/way/1504804540) 的末端，后者仅能确认步行接近方向，**不能证明入口门洞的位置**，也不要和更靠西北的排云山庄旧标混同。
- [排云型旅项目照片](https://www.hfse.cn/ueditor/php/upload/image/20230317/1679046622313423.jpg)（[项目页面](https://www.hfse.cn/home/category/detail/id/441.html)）：可见两层前立面、浅石色面墙、深灰梁柱、玻璃大窗、上挑灰瓦檐、门匾、石狮和石铺小平台。照片仅作建模参考，不随项目分发。
- [西海饭店 relation 18114929](https://www.openstreetmap.org/relation/18114929)：713332499、1320213401；[外形参考](https://www.chinadiscovery.com/huangshan-tours/huangshan-comfortable-hotels/xihai-hotel.html)。
- [北海宾馆](https://www.openstreetmap.org/way/133585081)、[狮林大酒店](https://www.openstreetmap.org/way/133585083)、[白云一号楼](https://www.openstreetmap.org/way/133585649)、[白云宾馆](https://www.openstreetmap.org/way/137552729)、[光明顶山庄](https://www.openstreetmap.org/way/137554299)、[玉屏楼宾馆](https://www.openstreetmap.org/way/214338195)按照各自建筑轮廓构建。
- 运营方预订与名称请查看[黄山旅游官方平台](https://www.huangshan.com.cn/list/hotel?m_id=730&page=1)。外观参考：[北海宾馆改造报道](https://www.sohu.com/a/937077081_121124407)、[白云宾馆](https://www.chinadiscovery.com/huangshan-tours/huangshan-comfortable-hotels/baiyun-hotel.html)、[玉屏楼](https://www.anhuitravel.com.tw/Anhui_Scenery/Anhui_Attractions/Attractions.aspx?cid=62&id=804&t=2)。以上均不代表本周实时运营状态。

## 示意与待核

酒店除上述外环及排云前立面可见特征之外，楼层数、配色、屋面、正门、平台、挡墙、临崖关系和翼楼称呼均为程序化示意，不能据此判断入口或实际通行；楼座会随地形栅格简化。未核验所有酒店当日营业、目前装修后轮廓、准确门位、门口台阶数、无障碍情况。入口应以现场标识为准。

景点坐标查 field-points.csv；松树、奇石、亭子、观景小品与崖壁造型为视觉识别符号，不是实景复刻。部分小品为避让步道在标注点附近微调数米。百步云梯的路面与护栏由步道模块按底图路网和高程生成；没有单独编造登山路径。地质小品不用于通行判断，模型未覆盖真实洞内、建筑内部与全部护栏。主要景点仍需按实拍或实测数据逐个复核。


## 补充核验 · 冬季路线试走

这里的「六家」指进入酒店检索的经营点，不是模型外环数量。三维保留 12 条建筑外环，共 7 个建模组（另含光明顶山庄作环境建筑）。排云型旅是行程唯一住宿；其余酒店不表示推荐或可预订。

- [排云型旅 · 运营方资料](https://www.hstd.com/core/paiyunloubingguan.html)将酒店置于西海景区丹霞峰下。三维以真实轮廓、项目公开的两层前立面和东侧支路作为辨认依据。建筑中心不等于门口，步道演示停在已绘端点，不在空地上自动接线。
- [观景处](https://www.openstreetmap.org/node/793825144)与[石猴](https://www.openstreetmap.org/node/12558506968)分开约 90 米。光明顶气象建筑以 [137554297](https://www.openstreetmap.org/way/137554297) 和 [137554298](https://www.openstreetmap.org/way/137554298) 外形示意，非旁边的山庄。半山寺按宗教用地范围辨认，不代表寺内楼体测绘。
- 西海饭店北楼 1320213401 与步道 713332494 的平面投影有约 23.6 米相交段，最深约 1.68 米。无法确定实际是挑檐、底层通廊还是地图误差；未改路，近镜以局部剖开、提示代替臆测。酒店台基、花槽、台阶、树枝和土坡仍可能相交，不用模型判断能否进门。
- 45 个景观或服务识别点、10 处只可观察的小景支持三个观察角度。奇松形态和花岗岩节理均为程序造型；入口、卫生间等用识别牌而非虚构的建筑外观。取景簿和源码内的地标资料表列出各点依据、偏移与局限。
- 建筑最小输入位于源码 tools/legacy-sources/data-osm.xml，仅保留 12 外环和 116 节点；站房、地标另有 station-shapes.osm、landmark-shapes.osm。不随包分发未裁剪编辑者资料。
