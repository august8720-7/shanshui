import fs from 'node:fs'
const txt=path=>fs.readFileSync(path,'utf8').trim()
const base=`西湖漫游 · 杭州
本作品按真实地理比例建造，属于游览模拟。建筑、桥梁、游路、植被、船只等有艺术加工，不能代替现场导游、地图、航行或测量资料。

地图与测绘资料
© OpenStreetMap contributors. Map data from OpenStreetMap, distributed under the Open Database License (ODbL 1.0).
https://www.openstreetmap.org/copyright
https://opendatacommons.org/licenses/odbl/1-0/
Zhejiang extract from Geofabrik, original OSM data as of 2026-12-11.
https://download.geofabrik.de/asia/china/zhejiang.html
The derived OSM geometry in lake.bin is available under ODbL 1.0. The file is UTF-8 JSON compressed with gzip, included under public/ in the source distribution.
Extract, processing and reconstruction scripts are included. Other source materials retain their own terms.

This work contains modified Copernicus Sentinel data (2026), Sentinel-2 L2A, 2026-11-30, tile S2A_51RTP_20261130_0_L2A.
https://registry.opendata.aws/sentinel-2-l2a-cogs/
This service includes modified Copernicus Digital Elevation Model (DEM) data (2021), original data © DLR e.V. (2010-2014) and © Airbus Defence and Space GmbH (2014-2018) provided under COPERNICUS by the European Union and ESA. All rights reserved.
https://registry.opendata.aws/copernicus-dem/

天空和部分表面纹理
Poly Haven (https://polyhaven.com), CC0 1.0
https://polyhaven.com/license
`
let result=base+[...txt('scripts/materials.mjs').matchAll(/\['([a-z0-9_]+)','[a-z]+',/g)].map(x=>'https://polyhaven.com/a/'+x[1]).join('\n')
for(const lib of ['three','lucide','earcut','fflate','Ma Shan Zheng']){
 const c=lib==='Ma Shan Zheng'?txt('public/fonts/OFL.txt'):txt('node_modules/'+lib+'/LICENSE')
 result+='\n\n'+lib+'\n'+c
}
fs.writeFileSync('public/NOTICE.txt',result+'\n')
