"""Package only the R2-compatible Stone02 files, never a user's later revisions.

    py -3.12 extensions/release.py --out D:/Releases
The original Windows ZIP may be supplied for an exact collision check.
A fresh export is reproducible from a distribution that contains play/WestLake-Craft.html.
"""
from __future__ import annotations
import argparse, re, sys, zipfile, json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import package as pkg
NAME='西湖工程-精修增量.zip'
TAGS=('Letter01','Stone02')
def content(player):
    files={}
    def include(key):
        pkg.add(files,ROOT/key)
    include('extensions')
    include('Windows-精修.cmd')
    for tag in TAGS:
        for name in ('Studio','Tour'):
            include(f'authoring/scenes/{name}-{tag}.blend')
        include('authoring/websets/'+tag)
        include('authoring/locks/'+tag+'.json')
    include('authoring/survey/DemoYadi01')
    include('authoring/assets/su-yadi/SurveyDemo01.blend')
    include('authoring/versions/su-yadi-SurveyDemo01.survey.json')
    ids=json.loads((ROOT/'extensions/stone.json').read_text('utf8'))['assets']
    if len(ids)!=8:raise ValueError('Expected 8 new revisions')
    for id in ids:
        prep=id not in ('su-stele','yuhu-jihong')
        versions=('StoneSeed01','Ink01','Letter01','Stone02') if prep else ('WebSplit01','Stone02')
        for variant in versions:include(f'authoring/assets/{id}/{variant}.blend')
        for suffix in (('Letter01' if prep else 'WebSplit01')+'.web.json','Stone02.stone.json','Stone02.stone.json.check.json'):
            include(f'authoring/versions/{id}-{suffix}')
    if player.stat().st_size<65_000_000:raise ValueError('Expected 2K offline edition')
    pkg.add(files,player,'play/WestLake-Craft.html')
    return files

def check_menu(files):
    cmd=files['Windows-精修.cmd'].read_bytes()
    if b'\n' in cmd.replace(b'\r\n',b''):raise ValueError('Use CRLF')
    cmd=cmd.decode('utf-8')
    labels={s.lower() for s in re.findall(r'^:(\w+)',cmd,re.M)}
    if set(re.findall(r'\bgoto (\w+)',cmd,re.I))-labels:raise ValueError('Command label')
    choice=re.search(r'choice.exe /C (\w+) ',cmd)[1]
    steps=re.findall(r'if errorlevel (\d+) goto (\w+)',cmd[cmd.index('choice.exe'):cmd.index(':play\r\n')])
    if len(set(choice))!=len(choice) or [int(k) for k,n in steps]!=list(range(len(choice),0,-1)):raise ValueError('Command order')
    if dict(zip(choice,[v for k,v in reversed(steps)]))!=dict(zip('ATOVYS123456DPHWEQ',
        ['copy','copytour','studio','tour','gallery','stele','k1','k2','k3','k4','k5','k6','demo','panel','help','play','desk','quit'])):
        raise ValueError('Command targets')
    print('PASS menu layout, targets and CRLF')

def independent(files,bundle):
    paths={pkg.PREFIX+p for p in files}|{pkg.PREFIX+'checks/craft.sha256'}
    if bundle:
        with zipfile.ZipFile(bundle) as z:existing=set(z.namelist())
    else:
        existing={pkg.PREFIX+n for n in pkg.content('windows',None)}
        existing.discard(pkg.PREFIX+'play/WestLake-Craft.html')
    fold=lambda a:{p.casefold() for p in a}
    duplicates=fold(paths)&fold(existing)
    if duplicates:raise ValueError('Must not replace any R2 path '+repr(duplicates))
    print('PASS no Windows core paths replaced',len(existing))
    return paths

def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--out',type=Path,default=ROOT.parent/'delivery')
    cli.add_argument('--baseline',type=Path)
    cli.add_argument('--player',type=Path,default=ROOT/'play/WestLake-Craft.html')
    cli.add_argument('--check',action='store_true')
    args=cli.parse_args()
    out=args.out/NAME
    files=content(args.player)
    check_menu(files)
    expected=independent(files,args.baseline)
    if args.check:pkg.verify_archive(out)
    else:pkg.write_archive(out,files,'craft')
    with zipfile.ZipFile(out) as z:
        if set(z.namelist())!=expected:raise ValueError('Unexpected file inventory')
    print('PASS',len(files),'supplement files',out.stat().st_size)
if __name__=='__main__':main()
