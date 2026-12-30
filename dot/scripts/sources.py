"""Fetch CC0 material inputs. See CREDITS.md and https://polyhaven.com/license."""
from pathlib import Path
import requests, concurrent.futures,hashlib
root=Path(__file__).resolve().parent.parent
art=root.parent/'scratch/art'
art.mkdir(exist_ok=True,parents=True)
def get(name):
    try:
        r=requests.get('https://api.polyhaven.com/files/'+name, timeout=25);r.raise_for_status()
        files=r.json()
        items=[files['hdri']['2k']['hdr']] if 'hdri' in files else [files['Diffuse']['1k']['jpg']]
        for item in items:
            out=art/item['url'].split('/')[-1]
            if not out.exists():
                f=requests.get(item['url'],timeout=110)
                f.raise_for_status()
                assert hashlib.md5(f.content).hexdigest()==item['md5']
                out.write_bytes(f.content)
            print(out.name,out.stat().st_size,flush=True)
    except Exception as e: print(name,e,flush=True)
if __name__=='__main__':
    tasks='kloofendal_38d_partly_cloudy_puresky industrial_sunset_02_puresky qwantani_late_afternoon_puresky qwantani_moonrise_puresky bark_willow chinese_hackberry_bark stone_pavers leafy_grass grass_path_2 rock_moss_set_01 rectangular_paving grey_stone_path rock_pitted_mossy grey_roof_tiles_02 asphalt_03 concrete_tiles_02 cobblestone_floor_06 wood_floor_deck rough_wood stone_wall_03 rock_wall_08'.split()
    with concurrent.futures.ThreadPoolExecutor(5) as pool:list(pool.map(get,tasks))
