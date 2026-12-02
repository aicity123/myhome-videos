import numpy as np, soundfile as sf, math
from PIL import Image, ImageDraw, ImageFilter
WD='/home/claude/bukken6/wipe/'
T=600; FPS=30
CX,CY,D=945,170,236          # wipe center / diameter on 1080x1920
SS=2                          # supersample
MX,MY=T/2,0.36*T+0.245*0.29*T
# pose assets
P={}
mask=Image.new('L',(T,T),0); ImageDraw.Draw(mask).ellipse([MX-44,MY-27,MX+44,MY+27],fill=255); mask=mask.filter(ImageFilter.GaussianBlur(9))
for p in range(1,11):
    a=Image.open(WD+f't{p}A.png').convert('RGBA'); b=Image.open(WD+f't{p}B.png').convert('RGBA')
    P[p]=(a,b)
def face(p,m):
    a,b=P[p]
    if m<=0.02: return a
    mm=mask.point(lambda v:int(v*m))
    return Image.composite(b,a,mm)
# crop window in tile coords (circle region)
R0=0.40*T; C0=(T/2,0.47*T)
# narration envelope
au,sr=sf.read('/home/claude/bukken6/narr.wav',dtype='float32')
if au.ndim>1: au=au.mean(1)
win=int(sr*0.04); hop=sr/FPS
nfr=int(len(au)/hop)+2
env=np.zeros(nfr)
for i in range(nfr):
    c=int(i*hop); seg=au[max(0,c-win//2):c+win//2]
    env[i]=np.sqrt((seg**2).mean()) if len(seg) else 0
ref=np.percentile(env[env>1e-4],90) if (env>1e-4).any() else 1
env=np.clip(env/ref,0,1.5)
# mouth: open when loud, with flap (alternate) for long vowels
mouth=np.zeros(nfr); st=0; hold=0
for i in range(nfr):
    on=env[i]>0.18
    if on:
        hold+=1
        target=1.0 if (hold%5)<3 else 0.35   # flap
        target*=min(1,env[i]/0.6+0.3)
    else: hold=0; target=0
    st=st+(target-st)*0.75; mouth[i]=st
senv=np.convolve(env,np.ones(9)/9,'same')
# pose schedule  (time, pose)
SCHED=[(0.0,2),(1.25,3),(2.57,1),(7.11,6),(11.39,5),(13.85,4),(17.49,9),(20.2,4),(22.8,5),(25.66,8),(28.12,1),(30.63,3),(33.40,10)]
XF=0.18
def pose_at(t):
    cur=SCHED[0]; prev=None
    for i,(s,p) in enumerate(SCHED):
        if t>=s: prev=SCHED[i-1] if i>0 else None; cur=(s,p)
    return cur,prev
bgc=None
def _bg(Dp):
    g=Image.new('RGBA',(Dp,Dp)); d=ImageDraw.Draw(g)
    for y in range(Dp):
        k=y/Dp; c=(int(236+16*k),int(246+6*k),int(244+8*k),255); d.line([(0,y),(Dp,y)],fill=c)
    return g
def draw(im,t):
    global bgc
    n=int(round(t*FPS)); n=min(n,nfr-1)
    (s,p),prev=pose_at(t)
    m=mouth[n]
    tile=face(p,m)
    if prev is not None and t-s<XF:
        k=(t-s)/XF; k=k*k*(3-2*k)
        tile=Image.blend(face(prev[1],m),tile,k)
    # head motion: gentle sway + nod with voice
    ang=1.3*math.sin(2*math.pi*0.33*t)+1.2*senv[n]*math.sin(2*math.pi*1.1*t)
    dy=-3*math.sin(2*math.pi*0.45*t)+6*senv[n]
    sc=1.0+0.012*math.sin(2*math.pi*0.45*t+1)
    Dp=D*SS
    if bgc is None: bgc=_bg(Dp)
    # crop/scale tile to circle
    f=Dp/(2*R0)*sc
    t2=tile.rotate(ang,resample=Image.BICUBIC,center=(MX,MY+80))
    w=int(T*f); t2=t2.resize((w,w),Image.BILINEAR)
    ox=int(Dp/2-C0[0]*f); oy=int(Dp/2-C0[1]*f+dy*SS)
    card=bgc.copy(); card.alpha_composite(t2,(ox,oy)) if ox>=0 and oy>=0 else card.paste(t2,(ox,oy),t2)
    cm=Image.new('L',(Dp,Dp),0); ImageDraw.Draw(cm).ellipse([0,0,Dp-1,Dp-1],fill=255)
    card.putalpha(cm)
    # entrance (pop-in 0..0.35s)
    a=min(1,t/0.35); e=1-(1-a)**3; esc=0.7+0.3*e+0.06*math.sin(math.pi*a)*(1-a)
    ring=10*SS; Dr=Dp+2*ring
    out=Image.new('RGBA',(Dr+40*SS,Dr+40*SS),(0,0,0,0))
    sh=Image.new('L',out.size,0); ImageDraw.Draw(sh).ellipse([20*SS,26*SS,20*SS+Dr,26*SS+Dr],fill=110); sh=sh.filter(ImageFilter.GaussianBlur(9*SS))
    out.putalpha(sh); out=Image.composite(Image.new('RGBA',out.size,(0,0,0,255)),Image.new('RGBA',out.size,(0,0,0,0)),sh)
    d=ImageDraw.Draw(out)
    d.ellipse([20*SS,20*SS,20*SS+Dr,20*SS+Dr],fill=(255,255,255,255))
    d.ellipse([20*SS+4*SS,20*SS+4*SS,20*SS+Dr-4*SS,20*SS+Dr-4*SS],fill=(0,144,135,255))
    out.alpha_composite(card,(20*SS+ring,20*SS+ring))
    fs=int(out.size[0]/SS*esc)
    out=out.resize((fs,fs),Image.LANCZOS)
    if a<1: out.putalpha(out.getchannel('A').point(lambda v:int(v*e)))
    im.paste(out,(int(CX-fs/2),int(CY-fs/2)),out) if im.mode!='RGBA' else im.alpha_composite(out,(int(CX-fs/2),int(CY-fs/2)))
    return im
