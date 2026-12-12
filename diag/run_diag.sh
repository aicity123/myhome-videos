#!/bin/bash
# 金のなるきの「細い線がコマによって消える」原因の切り分け。まっさらな環境で実行し、描き出し設定ごとの欠け数を results/diag_kane_flicker.json に書く。
set -x
RAW=https://raw.githubusercontent.com/aicity123/myhome-videos/media/diag
mkdir -p /home/claude/studio/tour/src /home/claude/studio/tour/public /home/claude/diagrun && cd /home/claude/diagrun
for f in kane.jsx kane.json kane_narr.wav chk.py flicker2.py deflicker_old.py emoji.tgz; do curl -sfL -o $f $RAW/$f || echo "MISSING $f"; done
cd /home/claude/studio/tour
[ -f package.json ] || echo '{"name":"tour","private":true,"type":"module"}' > package.json
R=4.0.543
npm i -s --no-audit --no-fund remotion@$R @remotion/cli@$R @remotion/bundler@$R @remotion/renderer@$R @remotion/media@$R @remotion/noise@$R @remotion/rough-notation@$R react@19 react-dom@19 lucide-react@1.74.0
cp /home/claude/diagrun/kane.jsx /home/claude/diagrun/kane.json src/; cp /home/claude/diagrun/kane_narr.wav public/; tar xzf /home/claude/diagrun/emoji.tgz -C public
pip install --break-system-packages -q numpy opencv-python-headless 2>/dev/null
OUT=/home/claude/diagrun/result.txt; : > $OUT
{ echo "chrome: $(google-chrome --version 2>&1)"; echo "which: $(which google-chrome)"; echo "nproc: $(nproc)"; free -m | head -2; fc-list | grep -ci "Noto Serif CJK"; } >> $OUT
CH="--browser-executable=/usr/bin/google-chrome --chrome-mode=chrome-for-testing --log=error"
t() { name="$1"; shift; rm -f /tmp/d.mp4
  timeout 900 npx remotion render src/kane.jsx Zukai /tmp/d.mp4 --frames=0-299 --crf=18 $CH "$@" > /tmp/d.log 2>&1; rc=$?
  { echo "== $name | args: $* | rc=$rc"; [ -f /tmp/d.mp4 ] && { python3 /home/claude/diagrun/chk.py /tmp/d.mp4 | head -1; python3 /home/claude/diagrun/deflicker_old.py /tmp/d.mp4 /tmp/d2.mp4; python3 /home/claude/diagrun/flicker2.py /tmp/d.mp4 | cut -c1-90; } || tail -3 /tmp/d.log; } >> $OUT 2>&1; rm -f /tmp/d2.mp4; }
t "A 今の設定 concurrency=2" --concurrency=2
t "B concurrency=1" --concurrency=1
t "C gl=swiftshader c2" --concurrency=2 --gl=swiftshader
t "D gl=swangle c2" --concurrency=2 --gl=swangle
t "E gl=angle c2" --concurrency=2 --gl=angle
t "F gl=angle-egl c2" --concurrency=2 --gl=angle-egl
t "G jpeg-quality100 image-format=png c2" --concurrency=2 --image-format=png
t "H headless-shell mode c2 (chrome-mode指定なし)" --concurrency=2 --chrome-mode=headless-shell
cat $OUT
