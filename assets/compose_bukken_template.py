import sys, math, subprocess, os, json
import numpy as np, cv2, soundfile as sf
sys.path.insert(0,'/home/claude/bukken6/wipe'); import wipe
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
B = '/home/claude/bukken6/'
PUB = '/home/claude/studio/tour/public/'
FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
FBo = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def F(sz, black=True): return ImageFont.truetype(FB if black else FBo, sz)
TEAL=(26,36,70); INK=(26,36,44); CREAM=(250,247,240); RED=(214,20,40);   # 2026-12-02：サムネイル（青空・赤・白・紺）に色を合わせた
DELA='/usr/local/share/fonts/extra/DelaGothicOne-Regular.ttf'
def FD(sz): return ImageFont.truetype(DELA, sz)
def sign(d, xy, txt, sz, a=1.0, kind=2):
    """サムネイルと同じ看板文字。kind=2：赤字＋白ふち＋紺の外ふち／kind=1：白字＋赤ふち＋白の外ふち"""
    f=FD(sz); A=int(255*a); x,y=xy
    d.text((x,y+max(3,sz//14)),txt,font=f,fill=(0,0,0,int(110*a)),anchor='mm',stroke_width=max(6,sz//8)+4,stroke_fill=(0,0,0,int(110*a)))
    if kind==2:
        d.text(xy,txt,font=f,fill=(120,10,20,A),anchor='mm',stroke_width=max(6,sz//8)+4,stroke_fill=(120,10,20,A))
        d.text(xy,txt,font=f,fill=(225,30,45,A),anchor='mm',stroke_width=max(6,sz//8),stroke_fill=(255,255,255,A))
    else:
        d.text(xy,txt,font=f,fill=(255,255,255,A),anchor='mm',stroke_width=max(5,sz//10)+5,stroke_fill=(255,255,255,A))
        d.text(xy,txt,font=f,fill=(255,255,255,A),anchor='mm',stroke_width=max(5,sz//10),stroke_fill=(214,20,40,A))
OR=(232,120,40); WHITE=(255,255,255)

# ---------- narration timeline ----------
NA = ['k00','k01','f02','f03','f04','k02','h01','f07','k03','k04','f09','f10']
POSE = [2,1,6,7,5,9,5,1,9,8,5,10]
SUB = ['今回は、\nこちらの物件をご紹介します。','大和市下鶴間の新築一戸建て。\n駐車場は3台です。','価格は、5,399万円。\n月々15万円台です。','今の家賃と、\n比べてみてください。',
       '間取りは4LDK。\n土地は、35坪あります。','リビングは、約16.9帖です。','つきみ野駅まで、\n歩いて20分です。','南向きの角地で、\n日当たり良好です。',
       'ほかにも、庭付き・駐車場2台以上の\n物件をご紹介しています。','見逃さないように、\nぜひフォローしてください。','図面がほしい方は、\n「図面」とコメントしてください。','無理な営業は、しません。']
SCENE_OF = [0,0,1,1,2,2,3,4,4,4,5,5]
PAD_AFTER = {0:0.25, 1:0.35, 2:0.35, 3:2.7, 4:0.45, 5:1.6}   # extra time at scene end
GAP = 0.12
aud = [sf.read(B+f'na/{f}.wav', dtype='float32') for f in NA]
SR = aud[0][1]
t = 0.0; starts=[]; scene_start={}; scene_end={}
for i,(a,sr) in enumerate(aud):
    s = SCENE_OF[i]
    if s not in scene_start: scene_start[s]=t
    starts.append(t); t += len(a)/sr
    last = (i==len(aud)-1) or SCENE_OF[i+1]!=s
    t += PAD_AFTER[s] if last else GAP
    if last: scene_end[s]=t
TOTAL = t; N = int(round(TOTAL*FPS))
durs=[len(a)/sr for a,sr in aud]

def ease(x): x=max(0.0,min(1.0,x)); return 1-(1-x)**3
def easeio(x): x=max(0.0,min(1.0,x)); return x*x*(3-2*x)

def text_c(d, xy, txt, font, fill, anchor='mm', stroke=0, sfill=(0,0,0), spacing=8, align='center'):
    d.multiline_text(xy, txt, font=font, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=sfill, spacing=spacing, align=align)

def pill(d, box, fill, r=None, outline=None, width=0):
    x0,y0,x1,y1=box; r = r if r is not None else (y1-y0)//2
    d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)

# ---------- sources ----------
def load_clip(p):
    cap=cv2.VideoCapture(p); fr=[]
    while True:
        ok,f=cap.read()
        if not ok: break
        fr.append(cv2.cvtColor(cv2.resize(f,(W,H),interpolation=cv2.INTER_CUBIC),cv2.COLOR_BGR2RGB))
    cap.release(); return fr
DOS = load_clip(B+'yoru.mp4'); KEN = load_clip(B+'kaeru.mp4')
photo = Image.open(B+'photo_sky.jpg').convert('RGB')
madori = Image.open(B+'madori.png').convert('RGB')
avatar = Image.open(PUB+'avatar.png').convert('RGB')
logo_w = Image.open(PUB+'logo_white.png').convert('RGBA')
logo_i = Image.open(PUB+'logo_ink.png').convert('RGBA')
photo_bg = photo.resize((W, int(W*photo.size[1]/photo.size[0]))).resize((W,H)).filter(ImageFilter.GaussianBlur(40))
photo_bg = Image.blend(photo_bg, Image.new('RGB',(W,H),INK), 0.45)

def badge(im, d, tt):
    # 販売中 badge (always)
    pill(d,(36,120,330,206),RED+(255,))
    text_c(d,(183,160),'販売中',F(52),WHITE)
    pill(d,(346,134,596,194),(0,0,0,150))
    text_c(d,(471,162),'11月30日時点',F(28,False),WHITE)

def subtitle(d, tt):
    for i,st in enumerate(starts):
        if st-0.02 <= tt < st+durs[i]+0.10:
            a = ease((tt-st)/0.12)
            y = 1600 + int((1-a)*18)
            f = F(52)
            lines = SUB[i].split('\n'); lh=72
            wmax = max(d.textlength(l,font=f) for l in lines); hh = lh*len(lines)
            pill(d,(W/2-wmax/2-32, y-hh/2-16, W/2+wmax/2+32, y+hh/2+16),(26,36,70,int(200*a)),r=24)
            for k,l in enumerate(lines):
                text_c(d,(W/2, y-hh/2+lh/2+k*lh),l,f,(255,255,255,int(255*a)))
            break

def footer(d, lines):
    if not any('人物' in l for l in lines): lines=lines+['※人物のアニメーションは、AIで作成したイメージです。']
    hh = 20+34*len(lines)
    d.rectangle([0,H-hh,W,H],fill=(0,0,0,165))
    for k,l in enumerate(lines): d.text((24,H-hh+10+k*34),l,font=F(23,False),fill=(255,255,255,235))

def paste_fit(base, img, box, radius=28, border=8):
    x0,y0,x1,y1=box; w=x1-x0; h=y1-y0
    im=img.resize((w,h),Image.LANCZOS)
    m=Image.new('L',(w,h),0); ImageDraw.Draw(m).rounded_rectangle([0,0,w,h],radius,fill=255)
    if border:
        bb=Image.new('RGB',(w+2*border,h+2*border),WHITE); mb=Image.new('L',bb.size,0); ImageDraw.Draw(mb).rounded_rectangle([0,0,bb.size[0],bb.size[1]],radius+border,fill=255)
        base.paste(bb,(x0-border,y0-border),mb)
    base.paste(im,(x0,y0),m)

# aerial
AER_N = 270
def aerial(n): return Image.open(B+f'fr/f{n:04d}.jpg').convert('RGB')
PINS=[(579,1323,'現地（下鶴間）',None,TEAL,0.0,'up'),(198,597,'つきみ野駅','徒歩20分',OR,0.3,'up'),(353,679,'北大和小学校','徒歩15分',OR,0.6,'down'),(879,530,'南町田グランベリーパーク駅','徒歩22分',OR,0.9,'up')]

def scene(s, tt, lt, dur):
    """lt: local time in scene, returns PIL RGB"""
    if s==0:
        ct = min(lt*1.06, 7.9); im=Image.fromarray(DOS[min(len(DOS)-1,int(ct*24))]).copy(); d=ImageDraw.Draw(im,'RGBA')
        st=starts[1]-scene_start[0]
        # 2026-12-02：広告っぽい箱・札をやめ、普通の投稿風の白文字＋黒ふちに
        if lt<st:
            a=ease(lt/0.2)
            sign(d,(540,330),'今回ご紹介する物件',64,a,kind=1)
        else:
            a=ease((lt-st)/0.2)
            sign(d,(540,300),'大和市 下鶴間',78,a,kind=2)
            sign(d,(540,395),'新築一戸建て・駐車場3台',46,a,kind=1)
        if lt>=st:
            b=ease((lt-st)/0.22); sc=1.25-0.25*b
            pill(d,(540-170*sc,470-38*sc,540+170*sc,470+38*sc),RED+(int(245*b),),r=int(38*sc),outline=(255,255,255,int(255*b)),width=5)
            text_c(d,(540,466),'新築  販売中',F(int(46*sc)),(255,255,255,int(255*b)))
        subtitle(d,tt)
        footer(d,['※夜の様子と照明、人物のアニメーションは、AIで作成したイメージです。','　実際とは異なります。'])
        return im
    if s==1:
        im=photo_bg.copy(); z=1.0+0.05*(lt/dur)
        pw=1000; ph=int(pw*photo.size[1]/photo.size[0])
        zw,zh=int(photo.size[0]/z),int(photo.size[1]/z); cx,cy=photo.size[0]//2,photo.size[1]//2
        crop=photo.crop((cx-zw//2,cy-zh//2,cx+zw//2,cy+zh//2))
        paste_fit(im,crop,(40,300,40+pw,300+ph)); d=ImageDraw.Draw(im,'RGBA')
        pill(d,(60,318,470,378),(0,0,0,170)); text_c(d,(265,346),'実際の外観写真',F(30,False),WHITE)
        a=ease(lt/0.3); y0=1190+int((1-a)*30)
        pill(d,(40,y0,1040,y0+300),(255,255,255,int(245*a)),r=36)
        pill(d,(70,y0+26,300,y0+88),RED+(int(255*a),)); text_c(d,(185,y0+55),'南角地',F(40),(255,255,255,int(255*a)))
        d.text((330,y0+18),'新築一戸建て・全1棟',font=F(34,False),fill=INK+(int(255*a),))
        d.text((70,y0+128),'5,399',font=FD(96),fill=RED+(int(255*a),)); w1=d.textlength('5,399',font=FD(96))
        d.text((70+w1+10,y0+170),'万円',font=F(60),fill=INK+(int(255*a),)); d.text((70+w1+18,y0+244),'（税込）',font=F(26,False),fill=INK+(int(255*a),))
        st=starts[2]-scene_start[1]+1.9
        b=ease((lt-st)/0.25)
        if b>0:
            pill(d,(610,y0+110,1010,y0+270),TEAL+(int(255*b),),r=30)
            text_c(d,(810,y0+148),'月々',F(40),(255,255,255,int(255*b))); text_c(d,(810,y0+216),'15万円台',F(76),(255,255,255,int(255*b)))
        badge(im,d,tt); subtitle(d,tt)
        footer(d,['※月々の支払いは、5,399万円を金利1％・35年・頭金なし・ボーナス払いなしで','　借りた場合の試算（月152,406円）です。金利や審査の結果により変わります。'])
        return im
    if s==2:
        im=Image.new('RGB',(W,H),CREAM); d=ImageDraw.Draw(im,'RGBA')
        d.rectangle([0,0,W,236],fill=TEAL)
        a=ease(lt/0.3)
        mw=1000; mh=int(mw*madori.size[1]/madori.size[0])
        paste_fit(im,madori,(40,330,40+mw,330+mh),radius=24,border=6); d=ImageDraw.Draw(im,'RGBA')
        pill(d,(40,250,300,318),INK); text_c(d,(170,282),'4LDK',F(38),WHITE)
        y=330+mh+26
        ap=ease((lt-0.1)/0.25)
        pill(d,(40,y,1040,y+72),(255,255,255,int(255*ap)),r=18,outline=TEAL+(int(255*ap),),width=3)
        pill(d,(48,y+8,168,y+64),TEAL+(int(255*ap),),r=14); text_c(d,(108,y+34),'交通',F(32),(255,255,255,int(255*ap)))
        d.text((182,y+13),'東急田園都市線「つきみ野」駅 徒歩20分',font=F(31),fill=INK+(int(255*ap),))
        y+=86
        chips=[('土地','117.88㎡（35.65坪）'),('建物','93.58㎡（28.30坪）'),('LDK','約16.9帖'),('駐車','3台（配置図）'),('完成','2026年9月'),('立地','南角地・日当たり良好')]
        for k,(a1,b1) in enumerate(chips):
            col=k%2; row=k//2; x=40+col*510; yy=y+row*86
            ap=ease((lt-0.15-0.08*k)/0.25)
            pill(d,(x,yy,x+490,yy+72),(255,255,255,int(255*ap)),r=18,outline=TEAL+(int(255*ap),),width=3)
            pill(d,(x+8,yy+8,x+128,yy+64),TEAL+(int(255*ap),),r=14); text_c(d,(x+68,yy+34),a1,F(32),(255,255,255,int(255*ap)))
            d.text((x+142,yy+(12 if len(b1)<12 else 15)),b1,font=F(34 if len(b1)<12 else 30),fill=INK+(int(255*ap),))
        badge(im,d,tt); subtitle(d,tt)
        footer(d,['※間取り図・面積は販売図面によるものです。図面と現況が異なる場合は現況を優先します。'])
        return im
    if s==3:
        zoomT=2.0
        if lt<zoomT: n=int(easeio(lt/zoomT)**0.9*180)
        else: n=min(AER_N-1,180+int((lt-zoomT)*FPS))
        n=max(0,min(AER_N-1,n)); im=aerial(n); d=ImageDraw.Draw(im,'RGBA')
        pill(d,(586,236,826,300),(0,0,0,160)); text_c(d,(706,267),'学区と周辺',F(38),WHITE)
        for (x,y,t1,t2,col,dl,side) in PINS:
            a=ease((lt-zoomT-dl)/0.3)
            if a<=0: continue
            A=int(255*a); r=int(24+(1-a)*46)
            d.ellipse([x-r,y-r,x+r,y+r],outline=col+(A,),width=9); d.ellipse([x-10,y-10,x+10,y+10],fill=(255,255,255,A))
            f2=F(44); f3=F(32,False)
            w1=d.textlength(t1,font=f2); w2=d.textlength(t2,font=f3) if t2 else 0; bw=max(w1,w2)+44; bh=70+(46 if t2 else 0)
            bx=x-bw/2; by=(y-44-bh) if side=='up' else (y+44)
            bx=max(16,min(W-16-bw,bx))
            d.rounded_rectangle([bx,by,bx+bw,by+bh],18,fill=col+(int(240*a),))
            d.text((bx+22,by+6),t1,font=f2,fill=(255,255,255,A))
            if t2: d.text((bx+22,by+62),t2,font=f3,fill=(255,255,255,A))
        a=ease((lt-zoomT-1.1)/0.3)
        if a>0:
            pill(d,(36,226,560,336),(255,255,255,int(238*a)),r=20)
            d.text((56,236),'宿公園 徒歩2分',font=F(30,False),fill=INK+(int(255*a),))
            d.text((56,282),'つきみ野中学校 徒歩23分',font=F(30,False),fill=INK+(int(255*a),))
        badge(im,d,tt); subtitle(d,tt)
        footer(d,['出典：国土地理院（空中写真・衛星画像を加工して作成）／データソース：Landsat8画像','（GSI,TSIC,GEO Grid/AIST）, 海底地形（GEBCO）　※徒歩分数は販売図面の記載によります。'])
        return im
    if s==4:
        ct=min(lt*0.9,7.9); im=Image.fromarray(KEN[min(len(KEN)-1,int(ct*24))]).copy(); d=ImageDraw.Draw(im,'RGBA')
        a=ease(lt/0.25)
        sign(d,(540,360),'南向きの角地',62,a,kind=2); sign(d,(540,445),'日当たり良好',46,a,kind=1)
        st=starts[7]-scene_start[4]+1.25
        if lt>=st:
            b=ease((lt-st)/0.22); sc=1.25-0.25*b; b=b*(1-ease((lt-(starts[8]-scene_start[4]))/0.3))
            pass  # 大きな札は物件を隠すのでやめた（上の看板文字で伝える）
        badge(im,d,tt); subtitle(d,tt)
        footer(d,['※夜の様子と照明、人物のアニメーションは、AIで作成したイメージです。','　実際とは異なります。'])
        return im
    if s==5:
        im=Image.new('RGB',(W,H),TEAL); d=ImageDraw.Draw(im,'RGBA')
        a=ease(lt/0.3)
        lw=420; lh=int(lw*logo_w.size[1]/logo_w.size[0]); im.paste(logo_w.resize((lw,lh)),((W-lw)//2,236),logo_w.resize((lw,lh))); d=ImageDraw.Draw(im,'RGBA')
        y0=330+int((1-a)*30)
        pill(d,(50,y0,1030,y0+470),(255,255,255,int(250*a)),r=44)
        text_c(d,(540,y0+70),'この家の図面がほしい方は',F(50),INK+(int(255*a),))
        pill(d,(170,y0+130,910,y0+300),RED+(int(255*a),),r=40); text_c(d,(540,y0+208),'「図面」',F(120),(255,255,255,int(255*a)))
        text_c(d,(540,y0+362),'とコメントしてください',F(58),INK+(int(255*a),))
        text_c(d,(540,y0+426),'図面と、月々の支払い内訳をお送りします',F(32,False),INK+(int(255*a),))
        # agent card
        b=ease((lt-0.35)/0.3); y1=860
        pill(d,(50,y1,1030,y1+300),(255,255,255,int(250*b)),r=44)
        av=avatar.resize((220,220)); m=Image.new('L',(220,220),0); ImageDraw.Draw(m).ellipse([0,0,220,220],fill=int(255*b)); im.paste(av,(90,y1+40),m); d=ImageDraw.Draw(im,'RGBA')
        d.text((350,y1+52),'TERASS所属のエージェントが対応します',font=F(34,False),fill=INK+(int(255*b),))
        pill(d,(350,y1+124,990,y1+236),TEAL+(int(255*b),)); text_c(d,(670,y1+176),'押し売りはしません',F(58),(255,255,255,int(255*b)))
        # company info
        c=ease((lt-0.6)/0.3)
        info=['株式会社TERASS','東京都渋谷区神宮前六丁目12番20号 J6Front 6階','国土交通大臣(1)第10125号｜取引態様：仲介']
        for k,l in enumerate(info): text_c(d,(540,1232+k*52),l,F(40 if k==0 else 32, k==0),(255,255,255,int(255*c)))
        pill(d,(36,120,330,206),RED+(255,)); text_c(d,(183,160),'販売中',F(52),WHITE)
        subtitle(d,tt)
        footer(d,['※物件概要は投稿文に記載しています。','　映像の一部と人物のアニメーションは、AIで作成したイメージです。'])
        return im


_buf=np.zeros(int(TOTAL*SR)+SR,np.float32)
for (a_,sr_),st_ in zip(aud,starts):
    a_=a_.mean(1) if a_.ndim>1 else a_; i_=int(st_*SR); _buf[i_:i_+len(a_)]+=a_
_sched=[(0.0,2)]+[(st_,p_) for st_,p_ in zip(starts[1:],POSE[1:])]
wipe.init(_buf[:int(TOTAL*SR)],SR,_sched)
def scene_at(tt):
    for s in range(6):
        if tt < scene_end[s] or s==5: return s

if __name__=='__main__':
    mode=sys.argv[1]
    if mode=='info':
        print(json.dumps(dict(total=TOTAL,N=N,starts=starts,scene_start=scene_start,scene_end=scene_end),ensure_ascii=False)); sys.exit()
    if mode=='stills':
        SW=int(sys.argv[2]); ts=[float(x) for x in sys.argv[3:]]
        ims=[]
        for tt in ts:
            s=scene_at(tt); im=scene(s,tt,tt-scene_start[s],scene_end[s]-scene_start[s]).convert('RGB'); wipe.draw(im,tt); ims.append(im.resize((SW,SW*16//9)))
        sh=Image.new('RGB',(SW*len(ims),SW*16//9)); [sh.paste(im,(i*SW,0)) for i,im in enumerate(ims)]; sh.save(B+'stills.jpg',quality=88); sys.exit()
    out=B+'video_silent.mp4'
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p',out+'.tmp.mp4'],stdin=subprocess.PIPE)
    prev_s=None; prev_im=None
    for n in range(N):
        tt=n/FPS; s=scene_at(tt); lt=tt-scene_start[s]
        im=scene(s,tt,lt,scene_end[s]-scene_start[s])
        # quick crossfade at scene change (0.15s)
        if s>0 and lt<0.15:
            ps=s-1; pim=scene(ps,tt,tt-scene_start[ps],scene_end[ps]-scene_start[ps]); im=Image.blend(pim,im,lt/0.15)
        im=im.convert('RGB'); wipe.draw(im,tt)
        p.stdin.write(np.asarray(im).tobytes())
    p.stdin.close(); rc=p.wait()
    if rc==0: os.replace(out+'.tmp.mp4',out)
    # narration track
    buf=np.zeros(int(TOTAL*SR)+SR,np.float32)
    for (a,sr),st in zip(aud,starts):
        if a.ndim>1: a=a.mean(1)
        i=int(st*SR); buf[i:i+len(a)]+=a
    sf.write(B+'narr.wav',buf[:int(TOTAL*SR)],SR)
    print('done',rc,N,TOTAL)
