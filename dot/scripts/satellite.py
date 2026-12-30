"""Prepare a Sentinel-2 RGB ground material registered to the scene's local metre grid.
Only request the small COG window intersecting the model. Projecting by the same
affine used in extract.py keeps the vector shoreline aligned with the colour data.
"""
from pathlib import Path
from coordinates import lonlat,EAST_SCALE,NORTH_SCALE
import sys
import rasterio as rio
import numpy as np
from rasterio.windows import Window
from rasterio.warp import reproject, Resampling
from affine import Affine

root=Path(__file__).resolve().parent.parent
data=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent/'scratch/gis'
data.mkdir(parents=True,exist_ok=True)
tile='S2A_51RTP_20261130_0_L2A'
url='https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/51/R/TP/2026/11/'+tile+'/TCI.tif'
local=data/(tile+'.tif')
if not local.exists():
    with rio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR',CPL_VSIL_CURL_ALLOWED_EXTENSIONS='.tif',GDAL_HTTP_TIMEOUT='45',GDAL_HTTP_MAX_RETRY='2',GDAL_HTTP_MULTIRANGE='SERIAL',CPL_VSIL_CURL_USE_HEAD='NO'):
        with rio.open(url) as t:
            win=Window(1400,4100,2300,2300)
            with rio.open(local,'w',driver='GTiff',height=win.height,width=win.width,count=3,dtype='uint8',crs=t.crs,transform=t.window_transform(win),compress='DEFLATE')as ds:
                ds.write(t.read(window=win))
N=1536
step=10
radius=N*step/2
transform=Affine.translation(*lonlat(-radius,radius)[:2])*Affine.scale(step/EAST_SCALE,-step/NORTH_SCALE)
rgb=np.zeros((3,N,N),dtype='uint8')
with rio.open(local) as t:
    reproject(t.read(),rgb,src_transform=t.transform,src_crs=t.crs,dst_crs='EPSG:4326',dst_transform=transform,resampling=Resampling.bilinear)
assert np.count_nonzero(rgb.max(axis=0)==0)<N*N*.001
out=root/'public/materials/catchment.jpg'
out.parent.mkdir(exist_ok=True,parents=True)
with rio.open(out,'w',driver='JPEG',height=N,width=N,count=3,dtype='uint8',quality=92,photometric='YCBCR') as ds:ds.write(rgb)
print(tile,out,out.stat().st_size)
