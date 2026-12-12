# 書き出した動画から「1コマだけ崩れたコマ」（タイル状に乱れた画・字幕が一瞬消えた画など）を見つけて、直前の正常なコマに置き換える。
# 使い方: python3 deflicker.py 入力.mp4 出力.mp4   → 標準出力に {"bad":件数,"frames":[...]} を出す。出力は音声そのまま。
# 判定: 直前の正常コマGと大きく違うのに、2コマ以内にGとほぼ同じ画へ戻る＝崩れたコマ。場面転換（戻らない）は正常として受け入れる。
import sys, json, subprocess, numpy as np
src, dst = sys.argv[1], sys.argv[2]
TH = 6.0   # 縮小グレー画の平均差（0-255）
def probe(f):
    o = subprocess.run(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate','-of','csv=p=0',f],capture_output=True,text=True).stdout.strip().split(',')
    return int(o[0]), int(o[1]), o[2]
W, H, R = probe(src)
small = subprocess.run(['ffmpeg','-v','error','-i',src,'-vf','scale=90:160,format=gray','-f','rawvideo','-'],capture_output=True).stdout
S = np.frombuffer(small,np.uint8).reshape(-1,160,90).astype(np.float32)
n = len(S); d = lambda a,b: float(np.abs(S[a]-S[b]).mean())
bad = []; src_of = list(range(n)); g = 0
for i in range(1, n):
    if d(i, g) <= TH: g = i; continue
    ret = [j for j in range(i+1, min(n, i+3)) if d(j, g) <= TH]
    if ret and d(i, ret[0]) > TH:
        bad.append(i); src_of[i] = g
    else:
        g = i
if bad:
    dec = subprocess.Popen(['ffmpeg','-v','error','-i',src,'-f','rawvideo','-pix_fmt','rgb24','-'],stdout=subprocess.PIPE)
    enc = subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',R,'-i','-','-i',src,
                            '-map','0:v','-map','1:a?','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',dst+'.tmp.mp4'],stdin=subprocess.PIPE)
    sz = W*H*3; keep = {}
    need = set(src_of[i] for i in bad)
    for i in range(n):
        fr = dec.stdout.read(sz)
        if len(fr) < sz: break
        if i in need: keep[i] = fr
        enc.stdin.write(keep[src_of[i]] if src_of[i] != i else fr)
    enc.stdin.close(); enc.wait(); dec.wait()
    import os; os.replace(dst+'.tmp.mp4', dst)
elif src != dst:
    import shutil; shutil.copy(src, dst)
print(json.dumps({'bad': len(bad), 'frames': bad[:50]}))
