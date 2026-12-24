# 身份徽记和弹窗配图。用法：RK=… python3 roles.py [名字…]
import sys,concurrent.futures as cf
import draw as A
S=A.JOBS['c-lantern'][1].split('Single object filling',1)[1]
R={'keeper':'a tall ornate golden harbor lantern on a carved wooden post, glowing bright and warm, a red silk ribbon tied around the post',
'guard':'a round jade green and bronze shield with a small glowing red lantern embossed in its center, a green tassel hanging below',
'snuff':'a long-handled brass candle snuffer covering a red paper lantern that has just gone out, one curl of dark smoke rising, dark red ribbon',
'loner':'a violet and silver festival half mask with a crescent moon on the forehead and one black feather, purple ribbon hanging down',
'leave':'a small wooden boat with one red lantern at its bow leaving a wooden pier, a little blue wave under it',
'win':'three glowing red and gold festival lanterns tied together with a big golden silk bow, golden sparks around them',
'zhuque':'a round festival lantern shaped like a small crimson phoenix with spread wings and a long flame-like tail, glowing orange from inside, red tassel',
'xuanwu':'a round festival lantern shaped like a sturdy black turtle with a small dark teal snake coiled on its shell, glowing soft blue from inside, dark blue tassel',
'qinglong':'a round festival lantern shaped like a small coiled jade green dragon with golden horns, glowing green from inside, green tassel',
'baihu':'a round festival lantern shaped like a small white tiger with dark stripes and golden eyes, glowing pale gold from inside, white and gold tassel',
'lose':'a fallen torn red paper lantern lying on its side, gone out, a thin wisp of grey smoke, a few blue water drops'}
A.JOBS.update({'r-'+k:('1024x1024',A.ST+'. '+v[0].upper()+v[1:]+'. Single object filling'+S) for k,v in R.items()})
if __name__=='__main__':
    with cf.ThreadPoolExecutor(7) as ex:
        for x in cf.as_completed([ex.submit(A.one,'r-'+j) for j in (sys.argv[1:] or R)]): print(*[str(y)[:300] for y in x.result()],flush=True)
