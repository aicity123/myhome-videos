# 上空から現地へ寄る映像（国土地理院の空中写真タイル）。ピン（現地・周辺施設）も描く
# usage: python3 gen_aer.py conf.json   conf: lat,lon,out,dur,t_zoom,z0,z1,pins:[{name,sub,lat,lon,t,kind}]
import sys, json, math, subprocess, os, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0,'/home/claude/aer'); from tiles import view, ll2px
C=json.load(open(sys.argv[1],encoding='utf-8'))
W,H,FPS=1080,1920,30
Z0,Z1=C.get('z0',11),C.get('z1',16.2); TZ=C.get('t_zoom',2.6); DUR=C['dur']
lat,lon=C['lat'],C['lon']
zs=list(range(int(Z0),int(math.ceil(Z1))+1))
L={z:np.asarray(view('seamlessphoto',lat,lon,z,W,H)).astype(np.float32) for z in zs}
# 少し鮮やかに
for z in L: L[z]=np.clip((L[z]-128)*1.08+128+4,0,255)
f=200; mask1=np.ones((H,W),np.float32); r=np.linspace(0,1,f,dtype=np.float32)
mask1[:f]*=r[:,None]; mask1[-f:]*=r[::-1][:,None]; mask1[:,:f]*=r[None]; mask1[:,-f:]*=r[None,::-1]
FB='/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
def F(s): return ImageFont.truetype(FB,s)
TEAL=(26,36,70); RED=(214,20,40); OR=(232,120,40); WHITE=(255,255,255)
cx0,cy0=ll2px(lat,lon,0)
def pos(plat,plon,zf):
    x,y=ll2px(plat,plon,0); s=2**zf
    return W/2+(x-cx0)*s, H/2+(y-cy0)*s
def ease(t): t=max(0.0,min(1.0,t)); return t*t*(3-2*t)
def eo(t): t=max(0.0,min(1.0,t)); return 1-(1-t)**3
out=C['out']
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','17','-preset','veryfast','-pix_fmt','yuv420p',out+'.tmp.mp4'],stdin=subprocess.PIPE)
N=int(DUR*FPS)
for n in range(N):
    t=n/FPS
    zf=Z0+(Z1-Z0)*ease(t/TZ) + 0.12*max(0,t-TZ)/max(1,DUR-TZ)   # 寄ったあとも少しだけ動かす
    k=min(int(math.floor(zf)),zs[-2]); s=2**(zf-k)
    M=np.float32([[s,0,W/2-s*W/2],[0,s,H/2-s*H/2]])
    base=cv2.warpAffine(L[k],M,(W,H),flags=cv2.INTER_CUBIC)
    s2=s/2; M2=np.float32([[s2,0,W/2-s2*W/2],[0,s2,H/2-s2*H/2]])
    ov=cv2.warpAffine(L[k+1],M2,(W,H),flags=cv2.INTER_AREA); mk=cv2.warpAffine(mask1,M2,(W,H),flags=cv2.INTER_LINEAR)[...,None]
    fr=(base*(1-mk)+ov*mk)
    # ピンが出たら周りを少し暗く
    dim=0.22*eo((t-TZ)/0.5); fr=fr*(1-dim)
    im=Image.fromarray(np.clip(fr,0,255).astype(np.uint8)); d=ImageDraw.Draw(im,'RGBA')
    for pn in C['pins']:
        a=eo((t-pn['t'])/0.35)
        if a<=0: continue
        x,y=pos(pn['lat'],pn['lon'],zf)
        if pn.get('kind')=='site':
            rr=int(30+(1-a)*50)
            d.ellipse([x-rr,y-rr,x+rr,y+rr],outline=RED+(int(255*a),),width=9)
            d.ellipse([x-11,y-11,x+11,y+11],fill=WHITE+(int(255*a),))
            fo=F(46); tw=d.textlength(pn['name'],font=fo)
            d.rounded_rectangle([x-tw/2-26,y-rr-96,x+tw/2+26,y-rr-26],18,fill=RED+(int(240*a),),outline=WHITE+(int(255*a),),width=4)
            d.text((x,y-rr-62),pn['name'],font=fo,fill=WHITE+(int(255*a),),anchor='mm')
        else:
            d.ellipse([x-16,y-16,x+16,y+16],fill=OR+(int(255*a),),outline=WHITE+(int(255*a),),width=5)
            fo=F(36); fo2=F(28); up=pn.get('up',False)
            tw=max(d.textlength(pn['name'],font=fo),d.textlength(pn.get('sub',''),font=fo2))
            lx=min(max(x,130+tw/2),950-tw/2)
            y0=y-150 if up else y+30
            d.rounded_rectangle([lx-tw/2-22,y0,lx+tw/2+22,y0+112],18,fill=(255,255,255,int(238*a)),outline=OR+(int(255*a),),width=4)
            d.text((lx,y0+36),pn['name'],font=fo,fill=TEAL+(int(255*a),),anchor='mm')
            d.text((lx,y0+82),pn.get('sub',''),font=fo2,fill=OR+(int(255*a),),anchor='mm')
            d.line([(x,y+(-16 if up else 16)),(lx,y0+(112 if up else 0))],fill=OR+(int(255*a),),width=4)
    p.stdin.write(np.asarray(im).tobytes())
p.stdin.close(); rc=p.wait()
if rc==0: os.replace(out+'.tmp.mp4',out)
print('rc',rc,N)
