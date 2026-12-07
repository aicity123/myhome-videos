# -*- coding: utf-8 -*-
"""物件動画のサムネイル v4（2026-12-02〜）：文字を HTML/CSS で描いて Chrome で画像にする（グラデーション文字・三重の縁どり・立体の押し出し）。
conf は thumb3.py と同じ（photo, fx, zoom, py, l1, l2, en, badge, area, price, monthly, pose, side, person_h, out）。
usage: python3 thumb4.py conf.json"""
# 2026-12-03：プロフィールの一覧はTikTok・Instagramとも縦3:4に切られる（上下240pxずつ）。文字・札・価格・人物は y 270〜1650 に収める
import sys, json, os, base64, subprocess, tempfile, io
from PIL import Image
C = json.load(open(sys.argv[1], encoding='utf-8'))
W, H = 1080, 1920
POSES = '/home/claude/bukken6/wipe/'
def b64(img, fmt='JPEG'):
    buf = io.BytesIO(); img.save(buf, fmt, quality=92); return f"data:image/{fmt.lower()};base64," + base64.b64encode(buf.getvalue()).decode()
# 背景：横長の写真を幅に合わせ、上は空・下は地面をのばす（thumb3 と同じ）
ph = Image.open(C['photo']).convert('RGB')
s = W * C.get('zoom', 1.25) / ph.size[0]
p = ph.resize((int(ph.size[0] * s), int(ph.size[1] * s)), Image.LANCZOS)
cx = int((p.size[0] - W) * C.get('fx', 0.5)); p = p.crop((cx, 0, cx + W, p.size[1]))
PY = C.get('py', 640)
# 2026-12-07：上下ののばしを「1行を引きのばす」から「なめらかな空・地面の色」に変更（電線などが白い縦線になるのを防ぐ）
import numpy as _np
from PIL import ImageFilter as _IF
pa = _np.asarray(p).astype(_np.float32)
def _band(rows):      # 帯の平均色を横方向に大きくぼかした1行（細い線は消える）
    r = rows.mean(0, keepdims=True)
    r = _np.asarray(Image.fromarray(_np.clip(_np.repeat(r, 8, 0), 0, 255).astype(_np.uint8)).filter(_IF.GaussianBlur(60))).astype(_np.float32)[:1]
    return r
canvas = _np.zeros((H, W, 3), _np.float32)
top = _band(pa[:min(40, pa.shape[0])])
deep = _np.array([24, 72, 168], _np.float32)            # 上へいくほど深い青
yy = _np.linspace(0, 1, PY)[:, None, None] if PY > 0 else _np.zeros((0, 1, 1))
canvas[:PY] = deep * (1 - yy ** 0.8) + top * (yy ** 0.8)
ph_ = pa.shape[0]; y1 = min(H, PY + ph_)
canvas[PY:y1] = pa[:y1 - PY]
if y1 < H:
    bot = _band(pa[-40:]); canvas[y1:] = bot * 0.92
# つなぎ目を上下80pxでなじませる
F_ = 80
for y0, src in ((PY, 'top'), (y1, 'bot')):
    if 0 < y0 < H and (src == 'top' or y1 < H):
        a = _np.linspace(0, 1, F_)[:, None, None]
        if src == 'top':
            ys = slice(PY, min(H, PY + F_)); n = ys.stop - ys.start
            canvas[ys] = (deep * 0 + top) * (1 - a[:n]) + pa[:n] * a[:n]
        else:
            ys = slice(max(0, y1 - F_), y1); n = ys.stop - ys.start
            canvas[ys] = pa[ph_ - n:] * (1 - a[:n]) + (bot * 0.92) * a[:n]
bg = Image.fromarray(_np.clip(canvas, 0, 255).astype(_np.uint8))
pe = Image.open(POSES + C['pose'] + '.png').convert('RGBA'); pe = pe.crop(pe.getchannel('A').getbbox())
right = C.get('side', 'right') == 'right'
PHt = C.get('person_h', 660)

import importlib.util as _iu
_sp=_iu.spec_from_file_location('t4s','/home/claude/thumb4_sign.py'); _m=_iu.module_from_spec(_sp); _sp.loader.exec_module(_m)
def sign_html(txt, size, top, kind): return _m.sign_svg(txt, size, kind, top)

def fit(txt, maxw, start):   # 1文字の幅をおよそ字の大きさとみなす（英数は半分）
    n = sum(0.62 if ord(ch) < 128 else 1.0 for ch in txt)
    return int(min(start, maxw / max(1, n)))

l1s, l2s = fit(C['l1'], 860, 104), fit(C['l2'], 960, 140)
badge = ''
if C.get('badge'):
    badge = f'''<div class="badge"><div class="b1">{C['badge'][0]}</div><div class="b2">{C['badge'][1]}</div><div class="tail"></div></div>'''
def mon_html(m):   # 2026-12-07 土屋さん指定：月々は価格の横に、見やすい色で
    if not m: return ''
    a,b=(m[:2],m[2:]) if m.startswith('月々') else ('',m)
    return f'<div class="mon"><div class="m1">{a}</div><div class="m2">{b}</div></div>'
price = ''
if C.get('price'):
    side = 'left:40px' if right else 'right:40px'
    price = f'''<div class="area" style="{side}">{C.get('area','')}</div>
<div class="prow" style="{side}"><div class="price"><span class="pn">{C['price']}</span><span class="pu">万円</span></div>{mon_html(C.get('monthly',''))}</div>'''
pl = f"right:{-30}px" if right else f"left:{-30}px"
flip = '' if right or not C.get('mirror') else 'transform:scaleX(-1);'
html = f'''<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{{font-family:Dela;src:url(file:///usr/local/share/fonts/extra/DelaGothicOne-Regular.ttf)}}
*{{margin:0;padding:0;box-sizing:border-box}}
body{{width:{W}px;height:{H}px;overflow:hidden;position:relative;font-family:Dela,'Noto Sans CJK JP',sans-serif}}
.bg{{position:absolute;inset:0;background:url({b64(bg)}) center/cover}}
.veil{{position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.22) 0%,rgba(255,255,255,0) 38%,rgba(0,0,0,0) 72%,rgba(0,0,0,.45) 100%)}}
.sg{{position:absolute;left:0;overflow:visible}}
.l1{{position:absolute;left:0;right:0;color:transparent;paint-order:stroke fill;-webkit-text-stroke-linejoin:round}}
.grad{{background:linear-gradient(180deg,#ffb36b 0%,#ff5a3c 38%,#e0102c 70%,#a80018 100%);-webkit-background-clip:text;background-clip:text;color:transparent}}
.en{{position:absolute;top:{740 if l2s>110 else 730}px;left:0;right:0;text-align:center;font:700 32px 'Noto Sans CJK JP';color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.6)}}
.badge{{position:absolute;top:282px;right:40px;width:236px;height:150px;background:#fff;border:7px solid #1a2446;border-radius:22px;transform:rotate(7deg);box-shadow:0 10px 18px rgba(0,0,0,.3);text-align:center}}
.b1{{font-size:50px;color:#1a2446;margin-top:14px;line-height:1}}.b2{{font-size:52px;color:#d6142a;line-height:1.15}}
.tail{{position:absolute;left:30px;bottom:-34px;width:0;height:0;border-left:16px solid transparent;border-right:24px solid transparent;border-top:34px solid #1a2446}}
.person{{position:absolute;bottom:{H-1650}px;{pl};height:{PHt}px;{flip}filter:drop-shadow(0 0 0 #fff) drop-shadow(6px 0 0 #fff) drop-shadow(-6px 0 0 #fff) drop-shadow(0 6px 0 #fff) drop-shadow(0 -6px 0 #fff) drop-shadow(0 14px 18px rgba(0,0,0,.45))}}
.area{{position:absolute;top:1366px;background:#fff;color:#1a2446;border:5px solid #1a2446;font:900 46px 'Noto Sans CJK JP';padding:4px 28px 8px;border-radius:40px;box-shadow:0 6px 12px rgba(0,0,0,.35)}}
.prow{{position:absolute;top:1450px;display:flex;align-items:stretch;gap:14px}}
.price{{position:relative;padding:4px 26px 12px;border-radius:26px;border:6px solid #fff;background:linear-gradient(180deg,#ff5a46,#c8001e);box-shadow:0 10px 16px rgba(0,0,0,.35);color:#fff}}
.pn{{font-size:92px;line-height:1}}.pu{{font-size:44px;margin-left:4px}}
.mon{{background:#ffe24a;border:6px solid #fff;border-radius:22px;padding:6px 18px;text-align:center;box-shadow:0 10px 16px rgba(0,0,0,.35);color:#1a2446;display:flex;flex-direction:column;justify-content:center;font-family:'Noto Sans CJK JP';font-weight:900}}
.m1{{font-size:30px;line-height:1.1}}.m2{{font-size:46px;line-height:1.1;white-space:nowrap}}
</style></head><body>
<div class="bg"></div><div class="veil"></div>
{sign_html(C['l1'], l1s, 455, 'sub')}
{sign_html(C['l2'], l2s, 590, 'main')}
<div class="en">{C.get('en','')}</div>
{badge}
<img class="person" src="{b64(pe,'PNG')}">
{price}
</body></html>'''
tmp = tempfile.mkdtemp(); hp = os.path.join(tmp, 't.html'); open(hp, 'w').write(html)
out_png = os.path.join(tmp, 'o.png')
subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', f'--window-size={W},{H}', '--force-device-scale-factor=1', f'--screenshot={out_png}', 'file://' + hp], capture_output=True, timeout=120)
Image.open(out_png).convert('RGB').save(C['out'], quality=95)
print('saved', C['out'])
