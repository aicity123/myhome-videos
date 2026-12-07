import numpy as np, cv2, subprocess
W,H,FPS=1080,1920,24
day=cv2.cvtColor(cv2.imread('day.jpg'),cv2.COLOR_BGR2RGB).astype(np.float32)
nit=cv2.cvtColor(cv2.imread('night.jpg'),cv2.COLOR_BGR2RGB).astype(np.float32)
def ss(x): x=min(1,max(0,x)); return x*x*(3-2*x)
def frame(img,z,cx=0.5,cy=0.52):
    h,w=img.shape[:2]; zw,zh=w/z,h/z
    x0=min(max(cx*w-zw/2,0),w-zw); y0=min(max(cy*h-zh/2,0),h-zh)
    M=np.float32([[W/zw,0,-x0*W/zw],[0,H/zh,-y0*H/zh]])
    return cv2.warpAffine(img,M,(W,H),flags=cv2.INTER_CUBIC)
def enc(name,gen,n):
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-f','lavfi','-i','anullsrc=r=44100:cl=stereo','-shortest','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-c:a','aac',name],stdin=subprocess.PIPE)
    for i in range(n): p.stdin.write(np.clip(gen(i/FPS),0,255).astype(np.uint8).tobytes())
    p.stdin.close(); p.wait()
warm=np.array([255,170,110],np.float32)
def yoru(t):
    # 2026-12-02：0秒目から動かす（手持ち風の小さな揺れ＋最初の2秒で少し寄る）
    z=1.0+0.06*ss(t/2.0)+0.03*t/8
    sh=0.0   # 2026-12-07 土屋さん指定：冒頭の手持ち風の揺れはやめる（ゆっくり寄るだけ）
    cx=0.5+sh*(0.004*np.sin(2*np.pi*0.7*t)+0.002*np.sin(2*np.pi*1.7*t))
    cy=0.52+sh*(0.003*np.sin(2*np.pi*0.9*t+1)+0.002*np.sin(2*np.pi*1.3*t))
    k=ss((t-1.6)/5.0)          # day->night
    w=np.sin(np.pi*k)*0.28      # sunset warmth mid-way
    d=frame(day,z,cx,cy); n=frame(nit,z,cx,cy)
    d=d*(1-w)+ (d*warm/255)*w
    return d*(1-k)+n*k
def kaeru(t):
    z=1.0+0.22*ss(t/8)
    return frame(nit,z,0.5,0.50)
enc('yoru.mp4',yoru,8*FPS); enc('kaeru.mp4',kaeru,8*FPS)
