# 把 DRAW 里的原图压成游戏用的 webp，存到 GAME/art
from PIL import Image
import glob,os
E=os.environ.get;D=E('DRAW','.');O=E('GAME','.')+'/art';os.makedirs(O,exist_ok=True)
for f in glob.glob(D+'/full/*.jpg'):
    n=os.path.basename(f)[:-4];o=f'{O}/{n}.webp'
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): continue
    a=Image.open(f).convert('RGB')
    if n[0]=='h' : a=a.resize((720,866),3);q=80
    elif n[:2] in('c-','r-'): a=a.point(lambda v:255 if v>=246 else v).resize((256,256) if n[0]=='c' else (420,420),3);q=82
    elif n=='bg': q=78
    else: a=a.resize((288,400),3);q=80
    a.save(o,quality=q,method=6)
for f in glob.glob(D+'/tall/*.jpg'):
    n='f'+os.path.basename(f)[1:-4];o=f'{O}/{n}.webp'
    if os.path.exists(o) and os.path.getmtime(o)>os.path.getmtime(f): continue
    a=Image.open(f).convert('RGB');a.resize((760,round(760*a.height/a.width)),3).save(o,quality=80,method=6)
