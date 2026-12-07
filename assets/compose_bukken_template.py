# 物件動画の型（2026-12-07 確定・この水準を続ける）：
#  ・冒頭（s==0）は12/2以降の形のまま（「今回はこちらの物件を…」＋地名の看板文字＋販売中の札）
#  ・外観は Creative Claw（nano-banana-2, 2K, 9:16）で写真の上下だけを広げた高画質版を使う（建物は変えない）。ぼかしの帯は使わない
#  ・夜は同じ画像から AI で夕景を作る（窓の灯り・玄関灯）。mkclips.py は 1080x1920 で書き出す
#  ・配色は亀井野（12/1）の明るい緑 TEAL=(0,144,135)。字幕の箱は黒の半透明（冒頭だけ紺）
#  ・上空から現地へ寄る場面（aer/gen_aer.py、国土地理院タイル）を必ず入れる
#  ・止まっている時間を作らない（PAD を短く、間取りはゆっくり寄る）
#  ・2026-12-07 追加（土屋さん指定）：場面1は Flow の「家の周りを歩く映像」(walk.mp4) を全面に、場面3は Flow の「上空へ上がる映像」(rise.mp4) → 地理院の空中写真へつなぐ
#  ・2026-12-07 追加（土屋さん指定）：全文字幕はやめ、ポイントの文言だけをワイプの横の吹き出し（BUB）で出す
import sys, math, subprocess, os, json
import numpy as np, cv2, soundfile as sf
sys.path.insert(0,'/home/claude/bukken6/wipe'); import wipe
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
B = '/home/claude/bukken9/'
PUB = '/home/claude/studio/tour/public/'
FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
FBo = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def F(sz, black=True): return ImageFont.truetype(FB if black else FBo, sz)
TEAL=(0,144,135); INK=(26,36,44); CREAM=(250,247,240); RED=(214,48,49); RED0=(214,20,40); NAVY=(26,36,70)   # 2026-12-07：亀井野（12/1）の明るい配色に戻す（冒頭は紺・赤のまま）
DELA='/usr/local/share/fonts/extra/DelaGothicOne-Regular.ttf'
def FD(sz): return ImageFont.truetype(DELA, sz)
sys.path.insert(0,'/home/claude/tools'); from sign_png import sign_png
_SG={}
def sign(d, xy, txt, sz, a=1.0, kind=2):
    """サムネイルと同じ看板文字（SVG を Chrome で描いた PNG を貼る）。kind=2：赤グラデ／kind=1：白＋赤ふち"""
    k=(txt,sz,kind)
    if k not in _SG: _SG[k]=sign_png(txt, int(sz*1.0), 'main' if kind==2 else 'sub')
    g=_SG[k]
    if a<1: g=g.copy(); g.putalpha(g.getchannel('A').point(lambda v:int(v*a)))
    im=d._image; x,y=xy
    im.paste(g,(int(x-g.size[0]/2),int(y-g.size[1]/2)),g)
OR=(232,120,40); WHITE=(255,255,255)
# 2026-12-03 TikTokの安全な範囲（1080x1920）：上は検索バーの下 y>=262、下は投稿文の上 y<=1600、
# 左右は縦長スマホで約100pxずつ切れる→ x 100〜980。右のボタン列（y 900〜1700）は x<=880
SL, SR_, SRB, ST, SB = 100, 980, 880, 262, 1600
SUB_Y = 1360

# ---------- narration timeline ----------
NA = ['k00','n01','n02','f03','n04','n05','n06','n07','n08','k03','k04','f09','f10']
POSE = [2,1,6,7,5,9,5,1,6,9,8,5,10]
SUB = ['今回は、\nこちらの物件をご紹介します。','平塚市上平塚の新築一戸建てです。\n車は、2〜3台とめられます。','価格は、3,780万円。\n月々10万円台です。','今の家賃と、\n比べてみてください。',
       '間取りは4LDK。\n土地は、42坪あります。','リビングは、約17.75帖です。','JR平塚駅からバスで11分。\nバス停から歩いて4分です。','平塚市民病院まで、\n歩いて約6分です。','耐震等級3。\n地震に強い新築です。',
       'ほかにも、庭付き・駐車場2台以上の\n物件をご紹介しています。','見逃さないように、\nぜひフォローしてください。','図面がほしい方は、\n「図面」とコメントしてください。','無理な営業は、しません。']
SCENE_OF = [0,0,1,1,2,2,3,3,4,4,4,5,5]   # 2026-12-07：駅（交通）の文も上空の場面へ
PAD_AFTER = {0:0.25, 1:0.3, 2:0.3, 3:0.6, 4:0.3, 5:1.2}   # extra time at scene end
GAP = 0.08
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
DOS = None; KEN = None   # 下で _Clip に置き換え
photo = Image.open(B+'photo_card.jpg').convert('RGB'); day2 = Image.open(B+'day2.jpg').convert('RGB')
madori = Image.open(B+'madori.png').convert('RGB')
avatar = Image.open(PUB+'avatar.png').convert('RGB')
logo_w = Image.open(PUB+'logo_white.png').convert('RGBA')
logo_i = Image.open(PUB+'logo_ink.png').convert('RGBA')
photo_bg = photo.resize((W, int(W*photo.size[1]/photo.size[0]))).resize((W,H)).filter(ImageFilter.GaussianBlur(40))
photo_bg = Image.blend(photo_bg, Image.new('RGB',(W,H),INK), 0.45)

def badge(im, d, tt):
    # 販売中 badge (always)
    pill(d,(SL,ST,SL+210,ST+68),RED+(255,))
    text_c(d,(SL+105,ST+33),'販売中',F(44),WHITE)
    pill(d,(SL+222,ST+10,SL+432,ST+58),(0,0,0,150))
    text_c(d,(SL+327,ST+33),'12月7日時点',F(26,False),WHITE)

# 2026-12-07 土屋さん指定：ナレーション全文の字幕はやめ、ポイントの文言だけをワイプの横に吹き出しで出す（物件を隠さない）
BUB = [None,'車2〜3台OK','月々10万円台','家賃と比べてみて','4LDK・土地42坪','LDK 約17.75帖','平塚駅 バス11分＋徒歩4分','市民病院 徒歩約6分','耐震等級3','庭付き・駐車2台以上も紹介中','フォローで見逃さない',None,None]
def subtitle(d, tt):
    for i,st in enumerate(starts):
        if st-0.02 <= tt < st+durs[i]+0.25 and BUB[i]:
            a = ease((tt-st)/0.16); txt=BUB[i]
            fs=40
            while fs>26 and d.textlength(txt,font=F(fs)) > 560: fs-=2
            f=F(fs); tw=d.textlength(txt,font=f); hh=fs+40
            xr=744; cy=372; sc=0.85+0.15*a; w=(tw+56)*sc; h=hh*sc
            x0=xr-w; al=int(255*a)
            d.polygon([(xr-6,cy-14),(xr+26,cy+2),(xr-6,cy+16)],fill=(255,255,255,al),outline=NAVY+(al,))
            pill(d,(x0,cy-h/2,xr,cy+h/2),(255,255,255,al),r=int(h/2),outline=NAVY+(al,),width=4)
            d.polygon([(xr-8,cy-10),(xr+18,cy+2),(xr-8,cy+12)],fill=(255,255,255,al))
            text_c(d,(x0+w/2,cy-2),txt,F(int(fs*sc)),NAVY+(al,))
            break

def footer(d, lines):
    if not any('人物' in l for l in lines): lines=lines+['※人物のアニメーションは、AIで作成したイメージです。']
    f=F(21,False); mw=SRB-SL-24; out=[]
    auto='※人物のアニメーションは、AIで作成したイメージです。'
    body=[x for x in lines if x!=auto]; lines=[''.join(x.replace('　','') for x in body)]+([auto] if auto in lines else [])
    for l in lines:                      # 安全な幅で折り返す（元の改行は無視してつなげる）
        cur=''
        for ch in l.replace('　',''):
            if d.textlength(cur+ch,font=f)>mw: out.append(cur); cur='　'+ch
            else: cur+=ch
        if cur: out.append(cur)
    hh = 16+29*len(out)
    pill(d,(SL,SB-hh,SRB,SB),(0,0,0,150),r=12)
    for k,l in enumerate(out): d.text((SL+12,SB-hh+8+k*29),l,font=f,fill=(255,255,255,235))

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
PINS=[(713,797,'現地（高倉）',None,TEAL,0.0,'up'),(223,998,'長後駅','徒歩10分',OR,0.3,'down'),(483,701,'長後小学校','徒歩9分',OR,0.6,'up'),(772,1286,'高倉中学校','徒歩10分',OR,0.9,'down')]

class _Clip:
    def __init__(self,p): self.p=p; self.cap=None; self.i=-1; self.last=None
    def get(self,n):
        if self.cap is None or n<self.i: self.cap=cv2.VideoCapture(self.p); self.i=-1
        while self.i<n:
            ok,f=self.cap.read()
            if not ok: break
            self.i+=1; self.last=f
        f=self.last
        if f.shape[1]!=W: f=cv2.resize(f,(W,H),interpolation=cv2.INTER_LANCZOS4)
        return Image.fromarray(cv2.cvtColor(f,cv2.COLOR_BGR2RGB))
AER=_Clip(B+'aer.mp4'); YORU=_Clip(B+'yoru.mp4'); KAERU=_Clip(B+'kaeru.mp4'); WALK=_Clip(B+'walk.mp4'); RISE=_Clip(B+'rise.mp4')
def scene(s, tt, lt, dur):
    """lt: local time in scene, returns PIL RGB"""
    if s==0:
        ct = min(lt*1.06, 7.9); im=YORU.get(min(191,int(ct*24))).copy(); d=ImageDraw.Draw(im,'RGBA')
        st=starts[1]-scene_start[0]
        # 2026-12-02：広告っぽい箱・札をやめ、普通の投稿風の白文字＋黒ふちに
        if lt<st:
            a=ease(lt/0.2)
            sign(d,(500,560),'今回ご紹介する物件',60,a,kind=1)
        else:
            a=ease((lt-st)/0.2)
            sign(d,(500,545),'平塚市 上平塚',74,a,kind=2)
            sign(d,(500,635),'新築一戸建て・駐車2〜3台',44,a,kind=1)
        if lt>=st:
            b=ease((lt-st)/0.22); sc=1.25-0.25*b
            pill(d,(500-160*sc,725-36*sc,500+160*sc,725+36*sc),RED0+(int(245*b),),r=int(36*sc),outline=(255,255,255,int(255*b)),width=5)
            text_c(d,(500,721),'新築  販売中',F(int(44*sc)),(255,255,255,int(255*b)))
        subtitle(d,tt)
        footer(d,['※夜の様子と照明、人物のアニメーションはAIで作成したイメージです。','　空は差し替えています。他社の旗はぼかしています。実際とは異なります。'])
        return im
    if s==1:
        # 2026-12-07 土屋さん指定：家の周りを歩いているような映像（Flow で写真から生成）を全面に。価格の札は空の位置
        im=WALK.get(min(189,int(lt*24))).copy(); d=ImageDraw.Draw(im,'RGBA')
        a=ease(lt/0.3); y0=ST+200-int((1-a)*30)
        pill(d,(SL,y0,SRB,y0+250),(255,255,255,int(245*a)),r=32)
        pill(d,(SL+24,y0+22,SL+240,y0+78),RED+(int(255*a),)); text_c(d,(SL+132,y0+49),'耐震等級3',F(26),(255,255,255,int(255*a)))
        d.text((SL+260,y0+20),'新築一戸建て・全3棟の2号棟',font=F(30,False),fill=INK+(int(255*a),))
        d.text((SL+24,y0+104),'3,780',font=FD(84),fill=RED+(int(255*a),)); w1=d.textlength('3,780',font=FD(84))
        d.text((SL+24+w1+8,y0+142),'万円',font=F(50),fill=INK+(int(255*a),)); d.text((SL+24+w1+12,y0+204),'（税込）',font=F(22,False),fill=INK+(int(255*a),))
        st=starts[2]-scene_start[1]+1.9
        b=ease((lt-st)/0.25)
        if b>0:
            pill(d,(SRB-300,y0+96,SRB-20,y0+232),TEAL+(int(255*b),),r=28)
            text_c(d,(SRB-160,y0+128),'月々',F(34),(255,255,255,int(255*b))); text_c(d,(SRB-160,y0+188),'10万円台',F(60),(255,255,255,int(255*b)))
        badge(im,d,tt); subtitle(d,tt)
        footer(d,['※月々の支払いは、3,780万円を金利1％・35年・頭金なし・ボーナス払いなしで','　借りた場合の試算（月106,800円）です。金利や審査の結果により変わります。','※外観の映像は、写真をもとにAIで動きをつけたイメージです。'])
        return im
    if s==2:
        im=Image.new('RGB',(W,H),CREAM); d=ImageDraw.Draw(im,'RGBA')
        d.rectangle([0,0,W,236],fill=TEAL)
        a=ease(lt/0.3)
        MY0=ST+251; mw0=SRB-SL-12; zk=1.0+0.07*ease(lt/max(1,dur)); mw=int(mw0*zk); mh=int(mw*madori.size[1]/madori.size[0])
        mx0=SL+6-(mw-mw0)//2; paste_fit(im,madori,(mx0,MY0,mx0+mw,MY0+mh),radius=24,border=6); mh=int(mw0*madori.size[1]/madori.size[0]); d=ImageDraw.Draw(im,'RGBA')
        pill(d,(SL,ST+185,SL+600,ST+241),INK); text_c(d,(SL+300,ST+213),'4LDK・LDK約17.75帖',F(32),WHITE)
        y=MY0+mh+24
        ap=ease((lt-0.1)/0.25)
        pill(d,(SL,y,SRB,y+72),(255,255,255,int(255*ap)),r=18,outline=TEAL+(int(255*ap),),width=3)
        pill(d,(SL+8,y+8,SL+108,y+64),TEAL+(int(255*ap),),r=14); text_c(d,(SL+58,y+34),'交通',F(28),(255,255,255,int(255*ap)))
        d.text((SL+120,y+15),'JR「平塚」駅 バス11分・停歩4分',font=F(29),fill=INK+(int(255*ap),))
        y+=86
        chips=[('土地','141.04㎡（42.66坪）'),('LDK','約17.75帖'),('建物','99.63㎡（30.13坪）'),('駐車','2〜3台（車種による）'),('収納','全室収納付き'),('引渡','相談')]
        CW=[(SL,SL+420),(SL+432,SRB)]
        for k,(a1,b1) in enumerate(chips):
            col=k%2; row=k//2; x0,x1=CW[col]; yy=y+row*86
            ap=ease((lt-0.15-0.08*k)/0.25)
            pill(d,(x0,yy,x1,yy+72),(255,255,255,int(255*ap)),r=18,outline=TEAL+(int(255*ap),),width=3)
            pill(d,(x0+8,yy+8,x0+98,yy+64),TEAL+(int(255*ap),),r=14); text_c(d,(x0+53,yy+34),a1,F(26),(255,255,255,int(255*ap)))
            fs=30
            while fs>20 and d.textlength(b1,font=F(fs))>x1-x0-120: fs-=1
            d.text((x0+108,yy+36),b1,font=F(fs),fill=INK+(int(255*ap),),anchor='lm')
        badge(im,d,tt); subtitle(d,tt)
        footer(d,['※間取り図・面積は販売図面によるものです。図面と現況が異なる場合は現況を優先します。'])
        return im
    if s==3:
        # 2026-12-07：上空から現地へ寄る場面を復活（国土地理院の空中写真）。ピンは aer.mp4 に描き込み済み
        # 2026-12-07 土屋さん指定：家の前から上空へ上がる映像（Flow）→ 実際の空中写真へつなぐ
        RT=1.9
        at=max(0.0,lt-(RT-0.5)); im=AER.get(int(at*FPS))
        if lt<RT:
            r=RISE.get(min(84,int(lt*1.85*24))); k=ease((lt-(RT-0.45))/0.45) if lt>RT-0.45 else 0.0
            im=Image.blend(r,im,k) if k>0 else r.copy()
        d=ImageDraw.Draw(im,'RGBA')
        badge(im,d,tt); subtitle(d,tt)
        footer(d,['出典：国土地理院（空中写真を加工して作成）　※冒頭の上昇する映像はAIで作成したイメージです。現地の位置は販売図面の案内図から割り出したものです。徒歩分数は販売図面の記載によります。'])
        return im
    if s==4:
        ct=min(lt*0.75,7.9); im=KAERU.get(min(191,int(ct*24))).copy(); d=ImageDraw.Draw(im,'RGBA')
        a=ease(lt/0.25)
        sign(d,(500,560),'耐震等級3',60,a,kind=2); sign(d,(500,650),'断熱等級5・全室収納付き',40,a,kind=1)
        st=starts[8]-scene_start[4]+1.25
        if lt>=st:
            b=ease((lt-st)/0.22); sc=1.25-0.25*b; b=b*(1-ease((lt-(starts[9]-scene_start[4]))/0.3))
            pass  # 大きな札は物件を隠すのでやめた（上の看板文字で伝える）
        badge(im,d,tt); subtitle(d,tt)
        footer(d,['※夜の様子と照明、人物のアニメーションはAIで作成したイメージです。','　空は差し替えています。他社の旗はぼかしています。実際とは異なります。'])
        return im
    if s==5:
        im=Image.new('RGB',(W,H),TEAL); d=ImageDraw.Draw(im,'RGBA')
        a=ease(lt/0.3)
        CXs=(SL+SRB)//2
        lw=340; lh=int(lw*logo_w.size[1]/logo_w.size[0]); im.paste(logo_w.resize((lw,lh)),(CXs-lw//2,ST+92),logo_w.resize((lw,lh))); d=ImageDraw.Draw(im,'RGBA')
        y0=ST+92+lh+26+int((1-a)*30)
        pill(d,(SL,y0,SRB,y0+430),(255,255,255,int(250*a)),r=40)
        text_c(d,(CXs,y0+64),'この家の図面がほしい方は',F(44),INK+(int(255*a),))
        pill(d,(CXs-280,y0+118,CXs+280,y0+272),RED+(int(255*a),),r=36); text_c(d,(CXs,y0+190),'「図面」',F(108),(255,255,255,int(255*a)))
        text_c(d,(CXs,y0+330),'とコメントしてください',F(50),INK+(int(255*a),))
        text_c(d,(CXs,y0+390),'図面と、月々の支払い内訳をお送りします',F(28,False),INK+(int(255*a),))
        # agent card
        b=ease((lt-0.35)/0.3); y1=y0+446
        pill(d,(SL,y1,SRB,y1+250),(255,255,255,int(250*b)),r=40)
        av=avatar.resize((180,180)); m=Image.new('L',(180,180),0); ImageDraw.Draw(m).ellipse([0,0,180,180],fill=int(255*b)); im.paste(av,(SL+24,y1+35),m); d=ImageDraw.Draw(im,'RGBA')
        d.text((SL+224,y1+44),'TERASS所属のエージェントが対応します',font=F(25,False),fill=INK+(int(255*b),))
        pill(d,(SL+224,y1+110,SRB-24,y1+206),TEAL+(int(255*b),)); text_c(d,(SL+224+(SRB-24-SL-224)//2,y1+156),'押し売りはしません',F(46),(255,255,255,int(255*b)))
        # company info
        c=ease((lt-0.6)/0.3)
        info=['株式会社TERASS','東京都渋谷区神宮前六丁目12番20号 J6Front 6階','国土交通大臣(1)第10125号｜取引態様：仲介']
        for k,l in enumerate(info): text_c(d,(CXs,y1+282+k*40),l,F(34 if k==0 else 26, k==0),(255,255,255,int(255*c)))
        badge(im,d,tt)
        subtitle(d,tt)
        footer(d,['※物件概要は投稿文に記載しています。夜の様子と照明、人物のアニメーションはAIで作成したイメージです。'])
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
