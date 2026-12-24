# 把立绘重画成整张牌的比例（930:1338）。用法：IMG_API=… RK=… python3 draw_tall.py 角色id…  密钥只从环境变量读。想补一句要求（例如改衣服），写在环境变量 NOTE 里。画完每张都要放大看手，坏手一律重画
import os,sys,json,time,base64,io,urllib.request,concurrent.futures as cf
from PIL import Image
import draw as A
P=('Redraw this exact character as a taller vertical illustration in the same anime style: same face, hairstyle, clothing, colors, props, expression and night harbor background. '
 'Pull the camera back so the complete figure fits comfortably: the whole head, hair, hat, both hands and the whole prop are fully inside the picture with clear space above the head and at both sides, body visible down to the thighs. '
 'The face is large and sits between 18 and 42 percent of the height from the top, figure slightly right of center. The scenery and clothing continue naturally all the way down to the bottom edge; nothing important in the lowest third or in the far upper left corner. '
 'Hands anatomically correct: each visible hand has exactly five separate fingers with natural proportions and joints, two arms in total, and a believable grip on anything held. '
 'Full bleed picture, no border, no frame, no text, no letters, no logo, no watermark.')
def one(k):
    f='tall/h-'+k
    if os.path.exists(f+'.jpg'): return k,'已有'
    if os.path.exists(f+'.id'): tid=open(f+'.id').read()
    else:
        b=io.BytesIO();Image.open(f'full/h-{k}.jpg').convert('RGB').save(b,'JPEG',quality=88)
        r=A.req('/v1/images/edits',{'model':A.MODEL,'prompt':P+os.environ.get('NOTE',''),'image':'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode(),'async':True,'n':1,'size':'1024x1472','quality':'medium','output_format':'jpeg','output_compression':92});tid=r.get('task_id')
        if not tid: return k,r
        open(f+'.id','w').write(tid)
    t=time.time()
    while time.time()-t<500:
        time.sleep(5);r=A.req('/v1/tasks/'+tid)
        if r.get('data'):
            try: d=urllib.request.urlopen(urllib.request.Request(r['data'][0]['url'],headers={'User-Agent':'curl/8.5'}),timeout=120).read()
            except Exception as e: return k,'下载失败',str(e)[:100]
            open(f+'.jpg','wb').write(d);return k,'完成',round(time.time()-t)
        if r.get('status') in('failed','expired','canceled'):
            if os.path.exists(f+'.id'): os.rename(f+'.id',f+'.bad')
            return k,json.dumps(r,ensure_ascii=False)[:400]
    return k,'还在画'
if __name__=='__main__':
    with cf.ThreadPoolExecutor(8) as ex:
        for x in cf.as_completed([ex.submit(one,j) for j in sys.argv[1:]]): print(*x.result(),flush=True)
