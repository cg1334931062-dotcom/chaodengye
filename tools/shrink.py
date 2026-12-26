# 把 DRAW 里的原图压成游戏用的 webp，存到 GAME/art；手牌、徽记各拼成一张大图，清单写进 js/assets.js
from PIL import Image
import glob,json,os,re,subprocess
E=os.environ.get;D=E('DRAW','.');G=E('GAME','.');O=G+'/art';os.makedirs(O,exist_ok=True)
def stale(src,o): return not os.path.exists(o) or os.path.getmtime(o)<=os.path.getmtime(src)
for f in glob.glob(D+'/full/*.jpg'):
    n=os.path.basename(f)[:-4];o=f'{O}/{n}.webp'
    if n[:2] in('c-','r-') or not stale(f,o): continue
    a=Image.open(f).convert('RGB')
    if n[0]=='h' : a=a.resize((360,433),3);q=76
    elif n[:2]=='w-': a=a.resize({'w-map':(1200,900),'w-cut':(1200,750)}.get(n,(960,640)),3);q=74
    elif n[:2] in('v-','s-'): a=a.resize((1200,800),3);q=72
    elif n=='bg': a=a.resize((1920,round(1920*a.height/a.width)),3);q=70
    else: a=a.resize((288,400),3);q=80
    a.save(o,quality=q,method=6)
for f in glob.glob(D+'/tall/*.jpg'):
    n='f'+os.path.basename(f)[1:-4];o=f'{O}/{n}.webp'
    if stale(f,o):
        a=Image.open(f).convert('RGB');a.resize((760,round(760*a.height/a.width)),3).save(o,quality=78,method=6)
js=G+'/js/assets.js';old=json.loads(re.search(r'CD\.SHEETS = (\{.*\});',open(js).read())[1]) if os.path.exists(js) else {}
def sheet(pre,o,cell,cols,q):
    fs=sorted(glob.glob(f'{D}/full/{pre}-*.jpg'))
    if len(fs)<len(old.get(o,{}).get('k',[])) or not fs: return None  # 原图不全就保留现有的拼图
    ks=[os.path.basename(f)[2:-4] for f in fs];rows=-(-len(ks)//cols);S=Image.new('RGB',(cell*cols,cell*rows),'white')
    for i,f in enumerate(fs): S.paste(Image.open(f).convert('RGB').point(lambda v:255 if v>=246 else v).resize((cell,cell),3),(i%cols*cell,i//cols*cell))
    S.save(f'{O}/{o}.webp',quality=q,method=6);return {'cols':cols,'rows':rows,'k':ks}
new={'cards':sheet('c','cards',200,6,80) or old['cards'],'marks':sheet('r','marks',360,4,80) or old['marks']}
open(js,'w').write("/* 自动生成，不要手改：拼图里每格是谁（tools/shrink.py），每张图的内容指纹（stamp.sh） */\n(function (CD) {\nCD.SHEETS = "+json.dumps(new,separators=(',',':'))+";\nCD.VER = {};\n})((typeof window !== 'undefined' ? window : globalThis).CD);\n")
subprocess.run(['sh',G+'/stamp.sh'],check=True)
