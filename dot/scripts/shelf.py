"""Make the local Chinese gallery, file inventory and checksum list.

Only the allow-list below can enter the download shelf. No publishing or network
access. Paths are relative to the same folder as the index. This script writes
three generated files, never a project asset. Rerun after adding optional parts.
"""
from __future__ import annotations
import argparse, base64, hashlib, html, json, os
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import quote

ROOT=Path(__file__).resolve().parents[1]
RELEASE=json.loads((ROOT/'assets/release.json').read_text('utf-8-sig'))
NAMES={
    **RELEASE['parts'],
    'play':'西湖漫游-高清.html','small':'西湖漫游.html','blend':'西湖漫游.blend',
    'movie':'西湖漫游-高清实录.mp4','early':'西湖漫游.mp4',
    'sky':'雷峰夕照-4K.jpg','pond':'浴鹄湾-4K.jpg','path':'苏堤-4K.jpg','inside':'霁虹桥西廊-4K.jpg',
}
TEXT={
 'windows':('Windows 制作工程','合并了核心、原始地理与素材、高清材质与总装。包含可直接运行的两版网页。'),
 'play':('高清离线漫游','浏览器打开。内置 2K 表面材质，适合带独立显卡的电脑。'),
 'small':('轻量离线漫游','适合先试玩。保留所有景点、七条游线和两处精修模型。'),
 'blend':('单文件 Blender 浏览版','模型、贴图与镜头已打包，解除了外部链接。正式精修请用模块化工程。'),
 'movie':('高清漫游实录','47 秒，1080p，12 段场景，立体声。录自 R2 高清网页。'),
 'early':('初版漫游实录','47 秒，1080p。保留精修件接入前的运行画面，方便对照。'),
 'core':('核心工程','源码、脚本、插件、便携底模、独立精修件、两版网页、2K 网页贴图、文档与环境锁。'),
 'source':('原始地理与素材','浙江 OSM 快照、Copernicus 高程、Sentinel-2 真彩色整景、地理图层、原始素材与配乐。'),
 'studio':('高清材质与总装','搭配核心。高清底模与运镜、55 张 4K EXR 和 4 张 8K HDR。'),
 'win-cache':('Windows 离线构建依赖','可选。118 个 npm 压缩包和 17 个 Python 3.12 x64 wheel。需自备软件本体。'),
 'web4k':('网页 4K 材质包','搭配核心。这套网页贴图可以直接用于构建，适合近看木构、石材和树皮。'),
 'ultra1':('01　木作与瓦','廊柱、木地板和屋瓦。15 张 8K EXR。'),
 'ultra2':('02　石材与铺地','石板和石径。15 张 8K EXR。'),
 'ultra3':('03　墙面与山石','墙面、山石和路面。15 张 8K EXR。'),
 'ultra4':('04　树皮与草地','柳树皮和草地。10 张 8K EXR。'),
 'ultra5':('05　天空','四种环境光。4 张 16K HDR。'),
 'history':('早期底模与版本记录','保留前期快照、原有总装和 Lake01。独立开发 R2 无需安装。'),
 'filmHD':('高清实录的原始帧','1,128 张未叠字的 JPEG 画帧、透明标题、时间表、章节和 WAV。'),
 'film':('初版实录的原始帧','保存第一版录制的 1,128 张 JPEG 和对应的声音、字幕与时间表。'),
 'renders':('4K 影集母版','四个镜头各含 16 位 PNG、32 位线性 EXR、镜头参数与输入记录。'),
 'sky':('雷峰夕照','长桥公园 · 傍晚'), 'pond':('浴鹄湾','霁虹桥 · 南岸'),
 'path':('苏堤','六桥 · 日间'), 'inside':('霁虹桥西廊','廊架 · 午后'),
}
SECTIONS=[
 ('start','先游一圈','双击离线 HTML 或用 Edge、Chrome 打开。WASD 移动，拖动环顾。按 M 找景点，R 选游线，V 换人称，C 拍照。',['play','small','movie','blend']),
 ('studio','Windows 本地制作','第一次制作推荐下载合并包。外接超清素材、网页 4K 材质和离线构建依赖都可按需补充。',['windows','win-cache','web4k']),
 ('parts','分开下载制作工程','若大文件下载不便，可改下这三包，统一解压至同一个父目录。已经下载 Windows 合并包就无需再下这三包。',['core','source','studio']),
 ('ultra','超清母材','五组原始文件独立保存。需要哪个镜头就加装对应的一组，或全部下载留档。云端网页不会加载这些原图。',['ultra1','ultra2','ultra3','ultra4','ultra5']),
 ('archive','后期与版本留档','需要再调色、重新剪辑或比较早期版本时，选取相应文件。',['renders','filmHD','early','film','history']),
]
GALLERY=['pond','path','inside','sky']
INDEX='下载与使用.html'
assert set(NAMES)==set(TEXT)==set(GALLERY+[i for *_,group in SECTIONS for i in group])
def digest(p):
    with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def atomic(p,data):
    with NamedTemporaryFile('wb',dir=p.parent,suffix='.part',delete=False) as f:
        f.write(data.encode('utf-8'))
    os.replace(f.name,p)
def size(count):
    return f'{count/1e9:.2f} GB' if count>=1e9 else f'{count/1e6:.1f} MB'
def uri(file,mime):
    return 'data:'+mime+';base64,'+base64.b64encode(file.read_bytes()).decode('ascii')
def build(folder,cover=None):
    items={}
    for k,name in NAMES.items():
        path=folder/name
        if not path.is_file() or path.is_symlink():continue
        stat=path.stat()
        items[k]={'name':name,'id':k,'title':TEXT[k][0],'description':TEXT[k][1],'bytes':stat.st_size,'sha256':digest(path)}
        if stat.st_mtime_ns!=path.stat().st_mtime_ns:raise ValueError('Changed during indexing '+name)
    if not items:raise FileNotFoundError('Nothing to index')
    def url(k):return quote(items[k]['name'])
    def cta(k,title):
        if k not in items:return ''
        return '<a class="cta" download href="'+url(k)+'">'+title+'<span>↓</span></a>'
    def row(k):
        if k not in items:return ''
        it=items[k]
        action='观看' if it['name'].endswith('.mp4') else '下载'
        attr='' if action=='观看' else ' download'
        extra=f'<a class="save" download href="{url(k)}">另存影片 ↓</a>' if action=='观看' else ''
        return f'''<article id="f-{k}"><div class="name"><h3>{it['title']}</h3><p>{it['description']}</p>
        <details><summary>文件名与校验值</summary><code>{html.escape(it['name'])}　{it['bytes']:,} 字节</code>
        <code>SHA-256　{it['sha256']}</code></details></div>
        <div class="get"><small>{size(it['bytes'])}</small><a class="getlink"{attr} href="{url(k)}">{action} {"↗" if not attr else "↓"}</a>{extra}</div></article>'''
    def gallery():
        visible=[k for k in GALLERY if k in items]
        if not visible:return ''
        photos=''
        for k in visible:
            title,desc=TEXT[k]
            photos+=f'''<figure><a href="{url(k)}"><img loading="lazy" width="3840" height="2160" src="{url(k)}" alt="{title}的三维渲染"></a>
              <figcaption><span>{title}</span><a href="{url(k)}" download>{size(items[k]['bytes'])} ↓</a></figcaption></figure>'''
        return f'''<section id="album"><span class="eyebrow">CYCLES　/　3840 × 2160</span><h2>湖山影集</h2>
        <p class="lead">由工程内的三维场景渲染。点击查看 4K 大图，线性 EXR 和 16 位 PNG 收在影集母版中。</p><div class="gallery">{photos}</div></section>'''
    result=[]
    for n,(tag,title,lead,keys) in enumerate(SECTIONS):
        rows=''.join(row(k) for k in keys)
        if rows:
            result.append(f'<section id="{tag}"><span class="eyebrow">卷　0{n+1}</span><h2>{title}</h2><p class="lead">{lead}</p>{rows}</section>')
        if tag=='studio':
            result.append((ROOT/'scripts/shelf-setup.html').read_text('utf8'))
            result.append(gallery())
    poster=cover or folder/NAMES['sky']
    img=uri(poster,'image/jpeg') if poster.is_file() else ''
    page=(ROOT/'scripts/shelf.html').read_text('utf8')
    values={'body':'\n'.join(result),'font':uri(ROOT/'public/fonts/brush.ttf','font/ttf'),'cover':img,
          'buttons':cta('windows','Windows 工程')+cta('play','高清离线版')}
    for key,val in values.items():page=page.replace('@@'+key+'@@',val)
    atomic(folder/INDEX,page)
    catalog=dict(schema=1,release=RELEASE['version'],checksum='SHA-256',files=list(items.values()))
    atomic(folder/'files.json',json.dumps(catalog,ensure_ascii=False,indent=2)+'\n')
    lines=[it['sha256']+'  '+it['name'] for it in items.values()]
    lines.extend(digest(folder/n)+'  '+n for n in (INDEX,'files.json'))
    atomic(folder/'SHA256SUMS.txt','\n'.join(lines)+'\n')
    print('Checksummed',len(items),'artifacts and 2 indexes.',folder/INDEX)
if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('directory',type=Path,nargs='?',default=ROOT.parent/'delivery')
    cli.add_argument('--cover',type=Path,help='Optional smaller JPEG of the same render, embedded in the index.')
    args=cli.parse_args()
    build(args.directory,args.cover)
