"""Build the companion download index from existing artifacts only."""
import sys, json, re, argparse
from pathlib import Path
from urllib.parse import quote
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
sys.path.insert(0,str(ROOT/'scripts'))
from extensions import catalog as old
import shelf
from field.release import NAME,PLAYER

def build(folder):
    old.patch()
    shelf.NAMES.update(complete=NAME,park=PLAYER,pre='西湖漫游-完整版.html',poster='苏堤六桥-游览图.png')
    shelf.TEXT.update({
        'complete':('Windows 完整工程　·　Park01','首次制作只需这一包。含全部代码、原始地理数据、可编辑模型、高清素材、离线网页、Windows 依赖缓存和网页 4K 材质。软件本体另装。'),
        'park':('互动漫游　·　Park01','最新离线版。31 个景点、7 条游线，步行在苏堤与浴鹄湾时按 G 查看当地导览。完整工程已含本文件。'),
        'pre':('布景初版','增加了六组布景，保留引入互动导览前的版本。'),
        'poster':('苏堤六桥游览图','4096 像素图。工程内另有 8192 像素母版和绘图脚本。'),
        'windows':('早期 Windows 合并包　·　R2','只用于复现 R2。新的 Windows 完整工程已含对应内容。'),
        'precise':('精修版　·　Stone02','早期的八部件网页。'),
        'guide':('基础制作指南','R2 与 Stone02 的操作说明。新版操作请查看完整工程中的「先读我.txt」。'),
        'renders':('三幅 4K 渲染母版','浴鹄湾、苏堤、雷峰夕照。每幅含 16 位 PNG、32 位线性 EXR、镜头参数及输入记录。')
    })
    shelf.SECTIONS=[
     ('start','先游一圈','用 Edge 或 Chrome 打开互动版。WASD 移动，拖动环顾，M 看地图，R 选游线，G 查周边，C 拍照。',['park','movie']),
     ('studio','Windows 本地制作','将完整包解压至新目录，双击 Windows-布景.cmd。后期需要更高分辨率原图时，再选下方的超清母材。',['complete']),
     ('parts','旧版与独立分包','以下内容已随主包提供，保留这些单独下载供复现、对照和已使用早期工程的用户选用。',['windows','core','source','studio','extra','guide','win-cache','web4k','blend']),
     shelf.SECTIONS[3],
     ('archive','后期与版本留档','按需下载。原始帧、母版、旧版本均独立保存。',['renders','poster','filmHD','early','film','history','pre','precise','play','small'])
    ]
    assert set(shelf.NAMES)==set(shelf.TEXT)==set(shelf.GALLERY+[i for *_,g in shelf.SECTIONS for i in g])
    shelf.build(folder,ROOT/'extensions/guide/leifeng.jpg')
    index=folder/shelf.INDEX
    page=index.read_text('utf8')
    buttons=''.join('<a class="cta" download href="'+quote(file)+'">'+label+'<span>↓</span></a>' for file,label in [(NAME,'Windows 完整工程'),(PLAYER,'离线试玩')])
    page=re.sub('<div class="actions">.*?</div>','<div class="actions">'+buttons+'</div>',page,count=1)
    page=page.replace('href="../?','href="../lake/index.html?').replace('当代西湖　·　R2','当代西湖　·　Park01')
    page=page.replace('.\\西湖工程-Windows.zip','.\\'+NAME)
    page=re.sub('<aside class="setup">.*?</aside>',"""<aside class="setup"><div><span class="eyebrow">本地制作</span><h2>从工作副本开始</h2>
    <p>完整解压到新目录。保留一份原始工程和地理数据，另存自己的手工作品。</p></div><ol>
    <li><strong>检查本机</strong><p>打开 <code>Windows-布景.cmd</code>，按 D 检测工具，W 直接试玩。</p></li>
    <li><strong>开始精修</strong><p>安装 Blender 4.5 LTS 和 Node.js 24 LTS 后，按 A 建独立副本。T 可同时保留运镜。</p></li>
    <li><strong>导出</strong><p>主菜单按 I 装网页依赖。E 进入工作台，S 从母版更新单件，W 导出，R 渲染。</p></li></ol></aside>""",page,flags=re.S)
    page=page.replace('</style>','@media(max-width:580px){.top{letter-spacing:0;font-size:11px}.actions .cta{font-size:12px;padding:9px;gap:5px}}</style>')
    shelf.atomic(index,page)
    listing=json.loads((folder/'files.json').read_text('utf8'))
    listing['release']='Park01'
    shelf.atomic(folder/'files.json',json.dumps(listing,ensure_ascii=False,indent=2)+'\n')
    lines=[i['sha256']+'  '+i['name'] for i in listing['files']]
    lines.extend(shelf.digest(folder/n)+'  '+n for n in (shelf.INDEX,'files.json'))
    shelf.atomic(folder/'SHA256SUMS.txt','\n'.join(lines)+'\n')
    print('PASS release gallery',len(listing['files']),'files')
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('folder',type=Path,nargs='?',default=ROOT.parent/'delivery')
    build(p.parse_args().folder)
