"""Studio materials reference original EXRs by relative path, never the web JPEGs."""
from pathlib import Path
def master_sources(files,root):
    # Share the source registry with the downloader, without depending on requests in Blender.
    import json
    folder=Path(root)/'masters/studio'
    names=json.loads((Path(root)/'assets/materials.json').read_text(encoding='utf-8'))
    for alias,name in names['textures'].items():
        for suffix,mapname in [('', 'diff'),('_n','nor_gl'),('_rough','rough'),('_ao','ao'),('_disp','disp')]:
            fn=folder/(name+'_'+mapname+'_4k.exr')
            if not fn.is_file():raise FileNotFoundError(fn)
            files[alias+suffix]=str(fn)
    env=folder/(names['skies'][0]+'_8k.hdr')
    if not env.is_file():raise FileNotFoundError(env)
    files['sky_hdr']=str(env)
