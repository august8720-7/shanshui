import pickle,collections
from pathlib import Path
import shapely as s
def load(name):
    return pickle.load(open(Path(__file__).resolve().parent.parent.parent/'scratch/gis'/f'{name}.pkl','rb'))
def short(row):
    i,t,p=row
    return ("%11d %-18s %6d,%6d %6d %6d %5d %9d"%(i,t.get('name',''),*p.centroid.coords[0],p.bounds[2]-p.bounds[0],p.bounds[3]-p.bounds[1],p.length,p.area))
if __name__=="__main__":
    for name in ('polys','lines','pts'):
        d=load(name)
        m=[r for r in d if abs(r[2].centroid.x)<2600 and abs(r[2].centroid.y)<2650]
        print(name,len(m),collections.Counter(k for i,t,p in m for k in t).most_common(25))
        water=[(i,t,s.Polygon(p) if name=='lines' and p.is_ring else p) for i,t,p in m if t.get('natural')=='water' or 'water' in t]
        for row in sorted(water,key=lambda r:-r[2].area)[:24]:print('  ',short(row))
        for r in m:
            if any(q in r[1].get('name','') for q in '雷峰 断桥 三潭印月 柳浪闻莺 花港观鱼 苏堤春晓 曲院风荷 双峰插云 南屏晚钟 平湖秋月 保俶 湖心亭 小瀛洲 白堤 跨虹桥 映波桥 锁澜桥 望山 桥亭 西泠桥 孤山 双投 迎薰 金带桥 玉带桥 长桥'.split()):print(' *',short(r),r[1].get('building') or r[1].get('highway') or ' '.join(list(r[1].keys())[:6]))
