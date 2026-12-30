"""Optional public upstream inputs for reprocessing the GIS layers.

The game and DCC scene already include the processed, versioned lake.bin, so
this script isn't part of a regular build. Geofabrik's latest export changes
daily. Never replace an existing source file or claim a later PBF is the old one.
"""
from pathlib import Path
import hashlib
import requests
import sys
root=Path(__file__).resolve().parents[1]
folder=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'scratch/gis'
folder.mkdir(exist_ok=True,parents=True)
dem='Copernicus_DSM_COG_10_N30_00_E120_00_DEM'
sources=[
    ('dem.tif','https://copernicus-dem-30m.s3.amazonaws.com/'+dem+'/'+dem+'.tif',
     '929b54f8bb3a51910e4a6b4ac9f052a607245fd0e43a0846b5501663d18af010'),
    ('zhejiang.osm.pbf','https://download.geofabrik.de/asia/china/zhejiang-latest.osm.pbf',
     '7b6e6957fa61beecff3f473d7c237590dd4b4d15643859ae23fe96dbb98a4f83')
]
for name,url,digest in sources:
    path=folder/name
    if not path.exists():
        temp=path.with_suffix(path.suffix+'.part')
        print('Downloading',url,flush=True)
        with requests.get(url,stream=True,timeout=(24,120)) as response:
            response.raise_for_status()
            with temp.open('wb') as f:
                for chunk in response.iter_content(1024*1024):
                    f.write(chunk)
        if temp.stat().st_size<10000000:
            raise ValueError('Unexpected size '+name)
        temp.rename(path)
    with path.open('rb') as f:
        sha=hashlib.file_digest(f,'sha256').hexdigest()
    print(name,sha)
    if sha!=digest:
        print('Source differs from the project snapshot. Recheck feature IDs and all routes after regeneration.')
