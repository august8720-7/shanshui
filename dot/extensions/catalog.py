"""Index local deliverables. Never upload or modify any source archive.
Uses the R2 gallery templates with supplemental launch instructions and links.
"""
from pathlib import Path
from urllib.parse import quote
import argparse,sys,json,re
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import shelf
EXTRA='西湖工程-精修增量.zip'
PRECISE='西湖漫游-精修.html'
GUIDE='西湖制作指南.html'
def patch():
    shelf.NAMES.update(extra=EXTRA,precise=PRECISE,guide=GUIDE)
    shelf.TEXT.update({
       'extra':('精修增量　·　Stone02','搭配 Windows 工程。含霁虹桥、御碑亭、苏堤六桥的独立母版与近远景，附桌面工作台、配准示例、精修版网页和制作指南。'),
       'precise':('精修版离线漫游','推荐。浏览器直接打开，内置 2K 材质和八处独立精修模型。一步走近桥栏和水侧题名。'),
       'guide':('离线制作指南','七章图文手册，可搜索、复制命令和打印。含本机软件检查、建模、底模升级、渲染、回接及备份。'),
       'play':('R2 高清离线漫游','保留原版工程的两处精修模型与 2K 材质，便于对照。'),
       'windows':('Windows 制作工程　·　R2','包含核心、原始地理与素材、高清材质与总装。请一同下载下方的精修增量包。'),
       'renders':('4K 影集母版','每个镜头各含 16 位 PNG、32 位线性 EXR、镜头参数与输入记录。')
    })
    shelf.SECTIONS[0][-1][:]=['precise','movie','small','play','blend']
    shelf.SECTIONS[1]=('studio','Windows 本地制作','推荐下载「Windows 制作工程」与「精修增量」，解压到同一个空的父目录。制作指南已放进精修增量包，也可单独下载。',['windows','extra','guide','win-cache','web4k'])
    assert set(shelf.NAMES)==set(shelf.TEXT)==set(shelf.GALLERY+[i for *_,group in shelf.SECTIONS for i in group])
def build(folder,poster):
    patch()
    shelf.build(folder,poster)
    listing=json.loads((folder/'files.json').read_text('utf8'))
    available={q['name'] for q in listing['files']}
    page=(folder/shelf.INDEX).read_text('utf8')
    if EXTRA in available and PRECISE in available:
        def action(f,t):
            return '<a class="cta" download href="'+quote(f)+'">'+t+'<span>↓</span></a>'
        buttons=action(PRECISE,'精修试玩')
        if shelf.NAMES['windows'] in available:buttons+=action(shelf.NAMES['windows'],'Windows 工程')
        buttons+=action(EXTRA,'精修增量')
        page=re.sub('<div class="actions">.*?</div>','<div class="actions">'+buttons+'</div>',page,count=1)
        page=page.replace('href="../?','href="../studio/index.html?')
        page=page.replace('当代西湖　·　R2','当代西湖　·　精修版')
        page=page.replace('查看电脑上检测到的工具。按 W 玩高清版，按 2 看高清总装，按 T 看十段运镜。脚本不会自动安装软件。',
           '检查电脑上的软件和显存。再打开 <code>Windows-精修.cmd</code>，按 W 试玩八处精修版，按 H 查阅制作指南。')
        page=page.replace('用 Blender 4.5 LTS，按启动菜单的 3 打开霁虹桥，4 打开苏堤御碑亭。建立工作副本后再修改，自动底模保持独立。',
           '使用 Blender 4.5 LTS 和 Node.js 24 LTS。精修菜单按 A 新建全套副本，按 T 同时接续十个镜头，以后按 E 继续编辑。')
        page=page.replace('安装 Node.js 24 LTS，在工程 <code>README.md</code> 中找到第一处修改示例。可从独立资产导出两级 GLB，切换或回退。地理重建另用 Python 3.12。',
           '准备好工程依赖，保存部件。工作台按 S 可在新副本中从母版更新网页网格，按 W 独立导出预览。切换和回退见制作指南。')
        page=page.replace('</style>', '''@media(max-width:580px){
         .top{letter-spacing:.04em;font-size:11.5px}.top a{padding:5px 9px}
         .actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}
         .actions .cta:first-child{grid-column:1/-1}
         .actions .cta{padding:10px 6px;gap:7px;font-size:13px}
         .intro{padding:86px 0 26px}
        }</style>''',1)
        shelf.atomic(folder/shelf.INDEX,page)
        listing['release']='R2 + Stone02'
        shelf.atomic(folder/'files.json',json.dumps(listing,ensure_ascii=False,indent=2)+'\n')
        lines=[i['sha256']+'  '+i['name'] for i in listing['files']]
        lines.extend(shelf.digest(folder/n)+'  '+n for n in (shelf.INDEX,'files.json'))
        shelf.atomic(folder/'SHA256SUMS.txt','\n'.join(lines)+'\n')
    print('PASS catalog',len(listing['files']),'files')
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path,nargs='?',default=ROOT.parent/'delivery')
    parser.add_argument('--cover',type=Path,default=ROOT/'extensions/guide/leifeng.jpg')
    opt=parser.parse_args()
    build(opt.folder,opt.cover)
