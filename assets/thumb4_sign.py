# -*- coding: utf-8 -*-
def sign_svg(txt, size, kind, top=0):
    """SVG の文字で描く（縁の角を丸くできる）。kind 'main'：赤のグラデーション＋白ふち＋紺の外ふち＋立体の押し出し／'sub'：白＋赤ふち＋白の外ふち"""
    h = int(size * 1.6); y = int(size * 1.05)
    t = lambda extra: f'<text x="540" y="{y}" text-anchor="middle" font-family="Dela" font-size="{size}" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke fill" {extra}>{txt}</text>'
    if kind == 'main':
        ext = ''.join(f'<g transform="translate({i*1.2:.1f},{i*1.6:.1f})">' + t(f'fill="#2a0610" stroke="#2a0610" stroke-width="{size*0.40:.0f}"') + '</g>' for i in range(1, 10))
        body = (f'<defs><linearGradient id="g{top}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc07a"/><stop offset=".35" stop-color="#ff5a3c"/><stop offset=".7" stop-color="#e0102c"/><stop offset="1" stop-color="#a40016"/></linearGradient>'
                f'<filter id="s{top}" x="-10%" y="-30%" width="120%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="10" flood-opacity=".45"/></filter></defs>'
                f'<g filter="url(#s{top})">{ext}' + t(f'fill="#1a2446" stroke="#1a2446" stroke-width="{size*0.40:.0f}"') + '</g>'
                + t(f'fill="#fff" stroke="#fff" stroke-width="{size*0.24:.0f}"') + t(f'fill="url(#g{top})"')
                + f'<text x="540" y="{y}" text-anchor="middle" font-family="Dela" font-size="{size}" fill="url(#hl{top})" opacity=".0">{txt}</text>')
    else:
        body = (f'<defs><filter id="s{top}" x="-10%" y="-30%" width="120%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="8" flood-opacity=".35"/></filter></defs>'
                f'<g filter="url(#s{top})">' + t(f'fill="#fff" stroke="#fff" stroke-width="{size*0.36:.0f}"') + '</g>'
                + t(f'fill="#fff" stroke="#d6142a" stroke-width="{size*0.18:.0f}"') + t('fill="#fff"'))
    return f'<svg class="sg" style="top:{top - int(size*0.2)}px" width="1080" height="{h}" viewBox="0 0 1080 {h}">{body}</svg>'

