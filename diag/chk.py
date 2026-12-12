import cv2, numpy as np, sys
cap=cv2.VideoCapture(sys.argv[1]); m=[]; p=[]
while True:
    ok,im=cap.read()
    if not ok: break
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY)
    m.append(float(g[1166:1190,10:90].mean())); p.append(float(g[1262:1272,90:130].mean()))
m=np.array(m); md=np.median(m); bad=int((m<md*0.7).sum())
print('frames',len(m),'horizon median',round(md,1),'dropouts',bad,'min',round(m.min(),1),'| progress-bar min/median',round(min(p),1),round(float(np.median(p)),1))
print(' '.join(str(int(x)) for x in m[:90]))
