# 部分的なちらつきの検査：ブロック(24px)が 1〜3 コマだけ違う絵になって元に戻る箇所を数える。
# 使い方: python3 flicker2.py 動画.mp4  → {"flicker_frames":点滅のあるコマ数,"flicker_blocks":点滅ブロックの延べ数,"total":総コマ数,"worst":[[コマ番号,ブロック数],...]}
# 合格の目安：flicker_frames が総コマ数の 1% 以下。
import sys, json, subprocess, collections
import numpy as np, cv2
src = sys.argv[1]; B, T, K, MAXFRAC = 24, 5.0, 3, 0.30
o = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src], capture_output=True, text=True).stdout.strip().split(',')
W, H = int(o[0]), int(o[1]); bw, bh = W // B, H // B
dec = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], stdout=subprocess.PIPE)
def read():
    b = dec.stdout.read(W * H)
    return None if len(b) < W * H else np.frombuffer(b, np.uint8).reshape(H, W)
bd = lambda a, b: cv2.resize(cv2.absdiff(a, b), (bw, bh), interpolation=cv2.INTER_AREA)
buf = collections.deque()
while len(buf) < K + 1:
    f = read()
    if f is None: break
    buf.append(f)
G = None; n = 0; ff = 0; fb = 0; worst = []
while buf:
    cur = buf.popleft(); f = read()
    if f is not None: buf.append(f)
    bad = False
    if G is not None and buf:
        cand = bd(cur, G) > T
        if cand.any():
            ret = np.zeros_like(cand)
            for nx in buf: ret |= (bd(nx, G) < T * 0.5) & (bd(cur, nx) > T * 0.8)
            m = cand & ret
            if m.any() and float(m.mean()) <= MAXFRAC:
                bad = True; ff += 1; fb += int(m.sum()); worst.append([n, int(m.sum())])
    if not bad: G = cur
    n += 1
worst.sort(key=lambda x: -x[1])
print(json.dumps({'flicker_frames': ff, 'flicker_blocks': fb, 'total': n, 'worst': worst[:12]}))
