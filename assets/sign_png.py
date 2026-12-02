# -*- coding: utf-8 -*-
"""看板文字（サムネイルと同じ SVG の描き方）を背景透過の PNG にする。動画の見出しに使う。
sign_png(txt, size, kind) -> PIL RGBA（文字の外接に切り詰め済み）。kind 'main'（赤グラデ）/'sub'（白＋赤ふち）。結果はキャッシュする。"""
import os, subprocess, tempfile, hashlib, sys
from PIL import Image
sys.path.insert(0, '/home/claude')
CACHE = '/home/claude/tools/sign_cache/'; os.makedirs(CACHE, exist_ok=True)
def sign_png(txt, size, kind='main'):
    key = hashlib.sha1(f'{txt}|{size}|{kind}|v1'.encode()).hexdigest()[:16]; fp = CACHE + key + '.png'
    if not os.path.exists(fp):
        import importlib.util
        spec = importlib.util.spec_from_file_location('t4', '/home/claude/thumb4_sign.py'); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
        svg = m.sign_svg(txt, size, kind)
        h = int(size * 1.9)
        html = f'''<!doctype html><html><head><meta charset="utf-8"><style>@font-face{{font-family:Dela;src:url(file:///usr/local/share/fonts/extra/DelaGothicOne-Regular.ttf)}}html,body{{margin:0;background:transparent}}svg{{position:absolute;left:0;top:{int(size*0.15)}px;overflow:visible}}</style></head><body>{svg}</body></html>'''
        tmp = tempfile.mkdtemp(); hp = os.path.join(tmp, 's.html'); open(hp, 'w').write(html); op = os.path.join(tmp, 's.png')
        subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--default-background-color=00000000', f'--window-size=1080,{h}', f'--screenshot={op}', 'file://' + hp], capture_output=True, timeout=120)
        im = Image.open(op).convert('RGBA'); im = im.crop(im.getchannel('A').getbbox()); im.save(fp)
    return Image.open(fp).convert('RGBA')
