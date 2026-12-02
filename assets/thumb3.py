# -*- coding: utf-8 -*-
"""物件動画のサムネイル v3（2026-12-02〜）：外観写真を全面に、太い題字2行＋英字の小見出し＋間取りの札＋本人（毎回ちがうポーズ）。
プロフィールの3列グリッドでは中央の3:4（y 240〜1680）だけが見えるので、題字・人物・価格はその中に収める。
usage: python3 thumb3.py conf.json
conf: photo, fx, zoom, py, l1, l2, en, badge:[上,下], area, price, monthly, pose（例 "8B"）, side（"right"/"left"）, person_h, out
決まり（2026-12-02 土屋さん指定）：
- 参考はハウスメーカーの看板サムネ（外観全面＋太い題字2行＋英字の小見出し＋間取りの吹き出し）。
- 本人を毎回入れる。ポーズは毎回変え、物件の売りに合わせる（直前2本と同じポーズは使わない。ledger/bukken_posted.json の thumb_pose に記録）：
  車・駐車場・南向きなど「良い」→8 グッド／広いLDK・床暖房など「驚き」→6／価格・月々→5 ポイント／家の紹介→3 手を差し出す（家側に向ける）／
  間取り・収納→9 説明／駅近・立地→2 手を振る／迷う人向け→7 考える。口を開けたB版を基本にする。
- 題字は図面にある特長だけ（l1=特長、l2=〜の新築 など）。マイナス要素は入れない。
- 投稿文のAI注記に「サムネイルの人物」を入れる。本人画像は GitHub assets/wipe/orig/1A〜10B.png（POSES のフォルダに置く）。"""
import sys, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance, ImageChops
C = json.load(open(sys.argv[1], encoding='utf-8'))
W, H = 1080, 1920
DELA = '/usr/local/share/fonts/extra/DelaGothicOne-Regular.ttf'
FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc'
FBo = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def font(p, s):
    try: return ImageFont.truetype(p, s)
    except Exception: return ImageFont.truetype(FB, s)
POSES = '/home/claude/bukken6/wipe/'   # 1A.png〜10B.png（背景透過の本人画像）

# ── 写真を全面に
ph = Image.open(C['photo']).convert('RGB'); ph = ImageEnhance.Color(ph).enhance(1.12); ph = ImageEnhance.Contrast(ph).enhance(1.06)
# 横長の写真は幅に合わせて置き、上は空、下は地面をのばして埋める（家全体を見せる）
s = W * C.get('zoom', 1.25) / ph.size[0]
p = ph.resize((int(ph.size[0] * s), int(ph.size[1] * s)), Image.LANCZOS)
cx = int((p.size[0] - W) * C.get('fx', 0.5)); p = p.crop((cx, 0, cx + W, p.size[1]))
PY = C.get('py', 640)
im = Image.new('RGB', (W, H))
im.paste(p.crop((0, 0, W, 2)).resize((W, PY + 2)), (0, 0))
im.paste(p, (0, PY))
if PY + p.size[1] < H: im.paste(p.crop((0, p.size[1] - 2, W, p.size[1])).resize((W, H - PY - p.size[1] + 2)), (0, PY + p.size[1] - 2))
im = im.convert('RGBA')
# 上を少しだけ明るく（題字を読みやすく）、下は少し暗く
ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
for y in range(H):
    if y < 760: d.line([(0, y), (W, y)], fill=(255, 255, 255, int(60 * (1 - y / 760))))
    if y > 1400: d.line([(0, y), (W, y)], fill=(0, 0, 0, int(110 * ((y - 1400) / 520) ** 1.4)))
im = Image.alpha_composite(im, ov)

def text_layer(txt, f, xy, fill, stroke, stroke_col, anchor='mm', shadow=(0, 10, 14, 150), outer=None):
    """題字：外側の濃い縁 → 白い縁 → 文字（参考の太い看板文字）"""
    L = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    if shadow:
        m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).text((xy[0] + shadow[0], xy[1] + shadow[1]), txt, font=f, fill=255, anchor=anchor, stroke_width=stroke + (outer[0] if outer else 0), stroke_fill=255)
        m = m.filter(ImageFilter.GaussianBlur(shadow[2])).point(lambda v: int(v * shadow[3] / 255))
        L.paste((0, 0, 0, 255), (0, 0), m)
    dd = ImageDraw.Draw(L)
    if outer: dd.text(xy, txt, font=f, fill=outer[1], anchor=anchor, stroke_width=stroke + outer[0], stroke_fill=outer[1])
    dd.text(xy, txt, font=f, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=stroke_col)
    return L

def grad_fill_text(txt, f, xy, top, bot, stroke, anchor='mm'):
    m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).text(xy, txt, font=f, fill=255, anchor=anchor)
    bb = m.getbbox(); g = Image.new('RGBA', (W, H), top + (255,)); gd = ImageDraw.Draw(g)
    for y in range(bb[1], bb[3]):
        u = (y - bb[1]) / max(1, bb[3] - bb[1]); gd.line([(0, y), (W, y)], fill=tuple(int(top[i] + (bot[i] - top[i]) * u) for i in range(3)) + (255,))
    L = Image.new('RGBA', (W, H), (0, 0, 0, 0)); L.paste(g, (0, 0), m); return L

def fit_font(path, txt, maxw, start):
    sz = start
    while sz > 40:
        f = font(path, sz)
        if ImageDraw.Draw(Image.new('L', (1, 1))).textlength(txt, font=f) <= maxw: return f
        sz -= 4
    return font(path, sz)

# ── 題字（2行）
RED_T, RED_B = (255, 92, 70), (214, 20, 40)
f1 = fit_font(DELA, C['l1'], 900, 112); f2 = fit_font(DELA, C['l2'], 980, 150)
y1, y2 = 460, 615
im = Image.alpha_composite(im, text_layer(C['l1'], f1, (W // 2, y1), (255, 255, 255), 14, (214, 20, 40), outer=(10, (255, 255, 255)), shadow=(0, 10, 12, 140)))
L2 = text_layer(C['l2'], f2, (W // 2, y2), (255, 255, 255), 22, (255, 255, 255), shadow=(0, 14, 16, 170), outer=(6, (120, 10, 20)))
im = Image.alpha_composite(im, L2); im = Image.alpha_composite(im, grad_fill_text(C['l2'], f2, (W // 2, y2), RED_T, RED_B, 0))
if C.get('en'):
    fe = fit_font(FBo, C['en'], 900, 34)
    im = Image.alpha_composite(im, text_layer(C['en'], fe, (W // 2, y2 + 112), (255, 255, 255), 0, (0, 0, 0), shadow=(0, 3, 4, 200)))

# ── 間取りの札（白い吹き出し・少し傾ける）
if C.get('badge'):
    b = Image.new('RGBA', (300, 210), (0, 0, 0, 0)); bd = ImageDraw.Draw(b)
    bd.rounded_rectangle((8, 8, 292, 170), 26, fill=(255, 255, 255, 255), outline=(26, 36, 70, 255), width=8)
    bd.polygon([(60, 164), (40, 206), (110, 166)], fill=(26, 36, 70, 255)); bd.polygon([(66, 160), (50, 194), (102, 162)], fill=(255, 255, 255, 255))
    bd.text((150, 62), C['badge'][0], font=fit_font(DELA, C['badge'][0], 250, 64), fill=(26, 36, 70), anchor='mm')
    bd.text((150, 128), C['badge'][1], font=fit_font(DELA, C['badge'][1], 250, 58), fill=(214, 20, 40), anchor='mm')
    b = b.rotate(7, resample=Image.BICUBIC, expand=True)
    sh = Image.new('RGBA', b.size, (0, 0, 0, 0)); sh.paste((0, 0, 0, 120), (0, 0), b.getchannel('A').filter(ImageFilter.GaussianBlur(8)))
    b = b.resize((int(b.size[0] * 0.8), int(b.size[1] * 0.8)), Image.LANCZOS); sh = sh.resize(b.size)
    bx, by = (W - b.size[0] - 24, 232)
    im.alpha_composite(sh, (bx + 4, by + 10)); im.alpha_composite(b, (bx, by))

# ── 本人（白い縁どりのシール風）
pe = Image.open(POSES + C['pose'] + '.png').convert('RGBA'); pe = pe.crop(pe.getchannel('A').getbbox())
PHt = C.get('person_h', 640); pe = pe.resize((int(pe.size[0] * PHt / pe.size[1]), PHt), Image.LANCZOS)
if C.get('side', 'right') == 'left' and C.get('mirror'): pe = pe.transpose(Image.FLIP_LEFT_RIGHT)
a = pe.getchannel('A'); pad = 30
big = Image.new('L', (pe.size[0] + pad * 2, pe.size[1] + pad), 0); big.paste(a, (pad, pad))
edge = big.filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(1.5))
stk = Image.new('RGBA', big.size, (0, 0, 0, 0)); stk.paste((255, 255, 255, 255), (0, 0), edge)
shd = Image.new('RGBA', big.size, (0, 0, 0, 0)); shd.paste((0, 0, 0, 150), (0, 0), edge.filter(ImageFilter.GaussianBlur(14)))
stk.alpha_composite(pe, (pad, pad))
px = W - big.size[0] + 40 if C.get('side', 'right') == 'right' else -40
py = 1690 - big.size[1]
im.alpha_composite(shd, (px + 8, py + 14)); im.alpha_composite(stk, (px, py))

# ── 場所と価格（グリッドで見える範囲の下側）
loc = C.get('area', '')
if loc:
    fl = fit_font(FB, loc, 560, 46)
    lx = 40 if C.get('side', 'right') == 'right' else W - 40
    anc = 'lm' if C.get('side', 'right') == 'right' else 'rm'
    tw = ImageDraw.Draw(im).textlength(loc, font=fl)
    x0 = lx if anc == 'lm' else lx - tw - 44
    pill = Image.new('RGBA', (W, H), (0, 0, 0, 0)); pd = ImageDraw.Draw(pill)
    pd.rounded_rectangle((x0, 1440, x0 + tw + 44, 1514), 37, fill=(26, 36, 70, 235))
    pd.text((x0 + 22, 1477), loc, font=fl, fill=(255, 255, 255), anchor='lm'); im = Image.alpha_composite(im, pill)
if C.get('price'):
    fp = font(DELA, 92); fu = font(DELA, 46)
    txt = C['price']; tw = ImageDraw.Draw(im).textlength(txt, font=fp) + ImageDraw.Draw(im).textlength('万円', font=fu)
    x0 = 40 if C.get('side', 'right') == 'right' else W - 40 - tw - 50
    pl = Image.new('RGBA', (W, H), (0, 0, 0, 0)); pd = ImageDraw.Draw(pl)
    pd.rounded_rectangle((x0, 1530, x0 + tw + 50, 1650), 28, fill=(214, 20, 40, 245), outline=(255, 255, 255, 255), width=6)
    pd.text((x0 + 25, 1592), txt, font=fp, fill=(255, 255, 255), anchor='lm')
    pd.text((x0 + 25 + ImageDraw.Draw(im).textlength(txt, font=fp) + 4, 1612), '万円', font=fu, fill=(255, 255, 255), anchor='lm')
    im = Image.alpha_composite(im, pl)
    if C.get('monthly'):
        fm = font(FB, 40)
        im = Image.alpha_composite(im, text_layer(C['monthly'], fm, (x0 + 6, 1690), (255, 255, 255), 6, (26, 36, 70), anchor='lm', shadow=(0, 3, 4, 160)))

im.convert('RGB').save(C['out'], quality=95)
print('saved', C['out'])
