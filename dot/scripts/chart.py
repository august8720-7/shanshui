"""Engineering plan view used to check alignments and path connectivity."""
from inspect_geo import *
from PIL import Image,ImageDraw, ImageFont
import sys,math
font=ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',13,index=2)
def chart(x,z,width,n=1040,step=None,name='map'):
    if not step:
        step=next(i for i in (2,5,10,20,25,50,100,200,250,500,1000) if i>=width/20)
    x0,z0=x-width/2,z-width/2
    m=n/width; vv=s.box(x0,z0,x0+width,z0+width)
    def coords(p):return [(round((a-x0)*m),round((b-z0)*m)) for a,b in p.coords]
    def drawpoly(p,col):
        if p.geom_type=='Polygon':
            d.polygon(coords(p.exterior),fill=col)
            for r in p.interiors:d.polygon(coords(r),fill='#dfefca')
    im=Image.new('RGB',(n,n),'#dfefca');d=ImageDraw.Draw(im,'RGBA')
    pol,lin,pts=[[r for r in load(k) if vv.intersects(r[2])] for k in ('polys','lines','pts')]
    for i,t,p in pol+lin:
        if t.get('natural')=='water' or 'water' in t and not t.get('water')=='no':
            drawpoly(s.Polygon(p) if p.geom_type=='LineString' and p.is_ring else p,'#8ccadd')
    for i,t,p in lin:
        if 'building' in t: d.polygon(coords(p),fill='#ab8b75',outline='#726a62')
        if 'highway' in t and 'tunnel' not in t: 
            a=t['highway']
            w=9 if t.get('name') in ['白堤','苏堤'] else 2 if a in ('path','steps','footway','cycleway') else 6
            d.line(coords(p),fill=('#d06b3d' if t.get('bridge') else '#f5f0ed' if w<6 else '#76756b'),width=min(30,max(1,round(w*m))))
        if 'pier'==t.get('man_made'): d.line(coords(p),fill='brown',width=2)
    for a in range(math.ceil(x0/step)*step,math.ceil((x0+width)/step)*step,step):
        ax=round((a-x0)*m);d.line((ax,0,ax,n),fill=(0,0,50,48),width=1)
        d.text((ax,0),str(a),font=font,fill='black',anchor='mt')
    for a in range(math.ceil(z0/step)*step,math.ceil((z0+width)/step)*step,step):
        ax=round((a-z0)*m);d.line((0,ax,n,ax),fill=(0,0,50,48),width=1)
        d.text((0,ax),str(a),font=font,fill='black',anchor='lm')
    for i,t,p in lin+pts:
        if 'name' not in t or 'highway' in t and 'bridge' not in t or any(k in t for k in ('bus','shop','amenity')):continue
        if width>1700 and (not any(k in t for k in ('tourism','bridge','natural','historic'))) or width>3800 and not any(k in t.get('name','') for k in '塔 桥 堤 岛 湖 码头 亭 山 寺 三潭 花港 孤 曲 柳 阮 苏'.split()):continue
        a,b=coords(p.centroid)[0];d.ellipse((a-2,b-2,a+2,b+2),fill='red');d.text((a+3,b),t['name'],fill='#83251a',font=font,anchor='lm')
    im.save('../scratch/'+name+'.png')
if __name__=='__main__':chart(*list(map(int,sys.argv[1:])))
