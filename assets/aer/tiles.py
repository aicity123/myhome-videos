import math, os, io, sys, concurrent.futures as cf, urllib.request
from PIL import Image
CACHE='/tmp/tiles'; os.makedirs(CACHE,exist_ok=True)
def ll2px(lat,lon,z):
    n=256*2**z; x=(lon+180)/360*n; s=math.sin(math.radians(lat)); y=(0.5-math.log((1+s)/(1-s))/(4*math.pi))*n; return x,y
def px2ll(x,y,z):
    n=256*2**z; lon=x/n*360-180; lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*y/n)))); return lat,lon
def tile(layer,z,x,y):
    ext='jpg' if layer=='seamlessphoto' else 'png'
    p=f'{CACHE}/{layer}_{z}_{x}_{y}.{ext}'
    if not os.path.exists(p):
        u=f'https://cyberjapandata.gsi.go.jp/xyz/{layer}/{z}/{x}/{y}.{ext}'
        for _ in range(3):
            try: open(p,'wb').write(urllib.request.urlopen(u,timeout=20).read()); break
            except Exception as e: err=e
        else: return Image.new('RGB',(256,256),(128,128,128))
    return Image.open(p).convert('RGB')
def view(layer,lat,lon,z,W,H):
    cx,cy=ll2px(lat,lon,z); x0,y0=cx-W/2,cy-H/2
    tx0,ty0=int(x0//256),int(y0//256); tx1,ty1=int((x0+W)//256),int((y0+H)//256)
    big=Image.new('RGB',((tx1-tx0+1)*256,(ty1-ty0+1)*256))
    jobs={(tx,ty):None for tx in range(tx0,tx1+1) for ty in range(ty0,ty1+1)}
    with cf.ThreadPoolExecutor(12) as ex:
        res=dict(zip(jobs,ex.map(lambda k:tile(layer,z,*k),jobs)))
    for (tx,ty),im in res.items(): big.paste(im,((tx-tx0)*256,(ty-ty0)*256))
    ox,oy=int(x0-tx0*256),int(y0-ty0*256)
    return big.crop((ox,oy,ox+W,oy+H))
