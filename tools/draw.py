# 立绘、牌面、背景、世界风景的提示词和出图。画完每张都要放大看手，坏手一律重画（见 docs/新角色流程.md）。用法：IMG_API=接口地址 RK=密钥 python3 draw.py h-角色id…（不写 = 全部没画的），图存到当前目录的 full/
import os,sys,json,time,urllib.request,concurrent.futures as cf
B=os.environ['IMG_API'];K=os.environ['RK'];MODEL='gpt-image-2.6-sunburst'
ST='Modern anime key visual: crisp clean line art, cel shading with two-tone shadows, vivid saturated colors, glowing lantern rim light, lively expression'
P=(' Vertical portrait, one character only, head and shoulders to waist, face large, clearly visible and unobstructed in the upper half of the picture, figure slightly right of center, calmer area in the lower third and along the left edge.'
   ' Setting: a fictional old Chinese harbor town at night during a lantern festival. Original character design, tasteful fully covered clothing. Hands anatomically correct: each visible hand has exactly five separate fingers with natural proportions and joints, two arms in total, and a believable grip on anything held. No text, no letters, no logo, no watermark, no border, no frame.')
H=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'looks.json'),encoding='utf-8'))
C={
'hit':'a small curved short blade slicing diagonally with one bright red streak of motion','dodge':'a pair of light blue cloth sleeves and a trailing afterimage silhouette of a nimble figure leaping sideways, simplified single figure seen from behind',
'soup':'a red lacquer bowl of hot soup with rising steam','poison':'a cluster of three wild mushrooms with glossy purple caps covered in pale green spots, thin wisps of green vapor curling up from them','salve':'a small open white porcelain jar of green herbal ointment with a roll of clean white cloth bandage and two fresh green leaves beside it','edge':'a small brown clay wine jar with a red paper seal and slices of ginger, a sharp glint on a knife beside it',
'dig':'an open old wooden chest with a glowing scroll and a blue cloth coming out','snatch':'a black gloved hand stealing a gold coin','toss':'a wooden market table being flipped over with fruit flying off',
'duel':'two crossed swords, one red-handled and one blue-handled, with a spark where they meet','blaze':'a round bronze mirror with a bright flame reflected inside it','borrow':'a wooden boat oar handed over with a curved red arrow-like ribbon around it',
'market':'a small market stall with a red striped awning and fruit baskets','lantern':'one glowing red round paper lantern with golden tassel','din':'a big red festival drum with two drumsticks and sound waves','tide':'one huge curling blue ocean wave with white foam',
'cable':'three heavy iron chain links in a row with blue water splash','clear':'a green folding fan blowing away grey mist','fog':'thick curling grey-blue fog wrapping around a small wooden signpost','famine':'an empty grey rice bowl turned on its side with broken chopsticks','storm':'a dark storm cloud with one bright yellow lightning bolt',
'box':'an ornate carved wooden box with six short red arrows with golden tips arranged like a fan sticking out of its open top','twin':'a pair of matching short swords crossed, one with red tassel and one with blue tassel','blade':'a broad blue steel sword cutting through a splash of water','frost':'an ice-blue sword covered with frost crystals','maul':'a heavy stone war hammer with a wooden handle','sabre':'a green-handled long curved sabre with a swirling water ring around it','spear':'a long spear with two blades side by side and a red tassel','axe':'a big steel battle axe with a wooden handle cracking a rock','trident':'a three-pronged steel fishing trident with a red cord','fan':'a fan made of bright red feathers with small flames at the tips','bow':'a long elegant wooden bow with an arrow drawn, blue wave ornament',
'mirror':'a bronze chest armor with a shining round mirror plate in the center','wood':'a tall dark ebony wooden shield with a bronze boss','cape':'an empty traditional straw rain cape hanging on a simple wooden stand, nobody wearing it, no person, no face','robe':'a warm padded red coat with cream lining and gold buttons','bell':'a brass hand bell in a swirl of light grey mist','boots':'a pair of ancient Chinese brown soft leather riding boots with turned-up toes and thin golden trim, plain surface without patterns, no laces, no buckles, blue wind swirls',
}
JOBS={'h-'+k:('1024x1232',ST+'. '+v+P) for k,v in H.items()}
JOBS.update({'c-'+k:('1024x1024',ST+'. '+v[0].upper()+v[1:]+'. Single object filling most of the frame, centered, bold simple readable silhouette with thick dark outline so it stays clear at very small size. Isolated on a completely plain pure white background, no ground shadow, no scenery. Prop illustration for a playing card. No text, no letters, no logo, no watermark, no border.') for k,v in C.items()})
JOBS['bg']=('1920x1088',ST+'. Wide establishing scene, no people: a fictional old Chinese harbor town at night during a lantern festival seen from the water, dark teal night sky, tiled roofs with warm windows on both sides, red lanterns on strings and floating on the calm sea, a big pale moon in the upper right. The upper left third is quiet dark sky with nothing in it, for a title. Deep teal and warm gold palette. No text, no letters, no logo, no watermark.')
JOBS['back']=('1024x1424','Card back design, flat front view filling the entire image edge to edge: deep teal background, one ornate glowing red and gold paper lantern in the exact center, symmetrical gold line pattern of sea waves and clouds around it, thin gold inner border, anime game asset, crisp clean line art. No text, no letters, no characters, no logo.')
# 「世界」界面：一张地图，十个地方各一张风景。画面里不出现人，就没有手的问题
W={'gang':'a crowded harbor night market at the foot of one enormous lighthouse tower whose top glows like a giant paper lantern, red paper lanterns over the stalls, wooden piers, calm dry waterfront, warm gold light',
'wan':'a half-drowned fishing town: only tiled roofs and upper floors stand above dark grey-blue water, small wooden boats moored to the roof ridges, plank bridges between roofs, a few dim windows, faint sunken streets visible under the surface, patched cloth drying',
'cheng':'a stern official city built on top of a tall sea cliff, blue-grey stone walls, white buildings with vermilion gates and long straight stairs, neat rows of windows, the sea far below, a tiny golden beacon light on the horizon',
'yan':'terraced golden rice paddies lying lower than a high river held back by a row of old timber and stone sluice gates, water brimming at the top of the gates, straw ropes, muddy dikes, green grass, storm clouds with moonlight',
'yu':'a smoking volcanic black island full of foundries and shipyards, tall brick chimneys, molten copper-orange glow, white steam, a half-built iron-ribbed ship on a slipway, sparks',
'chuan':'a floating city made of hundreds of wooden sailing ships roped together on the open night sea, cream canvas sails, navy blue hulls, red and yellow signal flags, rope bridges and lanterns between decks',
'yuan':'a vast white salt desert that used to be a seabed under a huge starry night sky, cracked hexagonal salt crust, an old stranded wooden ship half buried in salt in the distance, wooden carts with faded red cloth, sandy gold light',
'ling':'a mossy mountain forest wrapped in thick grey fog at night, huge old trees with hanging vines, glowing orange-red mushrooms, a narrow wooden plank path with a small lantern disappearing into the mist',
'dong':'a frozen northern harbor in deep blue winter night, ships locked in ice, big iron cauldrons of yellow fish oil boiling over fires on the snowy shore, wooden barrels, warm yellow glow against ice blue, faint aurora',
'zhong':'the bottom of the deep sea: eight huge ancient bronze and paper lanterns without fire lying in a rough circle on the sand, seaweed and coral on them, faint pale cyan ghostly glow inside each empty lantern, shafts of dim light from far above'}
WP='. Wide landscape illustration of a fictional old Chinese seaside fantasy world, night, no people, no animals, rich depth, clear focal point near the center, the lowest fifth is calm and darker. No text, no letters, no logo, no watermark, no border.'
JOBS.update({'w-'+k:('1536x1024',ST+'. '+v[0].upper()+v[1:]+WP) for k,v in W.items()})
JOBS['w-map']=('1536x1152',ST+'. Illustrated fantasy sea map seen from high above at an angle, deep teal night sea with soft wave lines, nine separate small landmasses arranged in a loose three by three grid with wide open water between them, each one compact and clearly different. '
 'Center: a harbor island with one very tall pagoda-like stone lighthouse whose top is a giant glowing golden paper lantern, dark curved tiled roofs and tiny red lanterns below it, a big soft circle of golden light on the sea around it. Top left: a foggy moss-green mountain forest island. Top center: an ice-blue frozen snowy harbor. Top right: a walled city with vermilion gates, white walls and dark curved tiled roofs on a high cliff. '
 'Middle left: golden terraced rice fields with a timber sluice gate. Middle right: a pale white salt desert island. Bottom left: tiled rooftops sticking out of flooded grey-blue water. Bottom center: a cluster of many wooden sailing ships tied together, no land. Bottom right: a black volcanic island with smoking foundry chimneys and orange glow. '
 'In the water between the center island and the ships: eight faint pale cyan lights shining from deep under the sea. All architecture is old Chinese with curved tiled roofs, never European. It is night: dark indigo and teal, moonlit edges, warm window lights. No people, no text, no letters, no labels, no compass, no logo, no watermark, no border, no frame.')
# 「来龙去脉」里的剖面图：灯把潮水推开，水漫过两边低处的村镇。标注由页面叠上去，图里不写字
JOBS['w-cut']=('1536x960',ST+'. Split-level cutaway view of the sea at night, the lower half of the picture is seen through clear teal water like an aquarium. '
 'Center: a harbor town standing completely dry on a high steep rock island, with one tall old Chinese pagoda-like stone lighthouse in the exact middle whose top is a giant glowing golden paper lantern, dark curved tiled roofs and warm windows around its foot. A wide dome of golden light surrounds the whole island, and the sea bends away from this light: on the left and on the right two big sweeping currents of tide with white foam curl outward and down, away from the golden dome. '
 'Far left and far right: the pushed-away water has piled up higher and has drowned two low villages; their old Chinese wooden houses with curved tiled roofs stand deep under the water on the sea floor, dark blue-green and dim, only one or two roof ridges break the surface. Strong contrast between the warm golden dry center and the cold deep drowned sides. Symmetrical composition, simple and readable at small size. All architecture is old Chinese with curved tiled roofs, never European. No people, no animals, no text, no letters, no labels, no arrows, no logo, no watermark, no border, no frame.')
def req(path,body=None):
    r=urllib.request.Request(B+path,data=json.dumps(body).encode() if body else None,headers={'Authorization':'Bearer '+K,'Content-Type':'application/json','User-Agent':'curl/8.5'})
    try: return json.load(urllib.request.urlopen(r,timeout=200))
    except urllib.error.HTTPError as e: return {'http':e.code,'body':e.read().decode()[:300]}
    except Exception as e: return {'net':str(e)[:200]}
def one(a):
    size,d=JOBS[a];f='full/'+a
    if os.path.exists(f+'.jpg'): return a,'已有'
    if os.path.exists(f+'.id'): tid=open(f+'.id').read()
    else:
        r=req('/v1/images/generations',{'model':MODEL,'prompt':d,'async':True,'n':1,'size':size,'quality':'medium','output_format':'jpeg','output_compression':92});tid=r.get('task_id')
        if not tid: return a,r
        open(f+'.id','w').write(tid)
    t=time.time()
    while time.time()-t<500:
        time.sleep(5);r=req('/v1/tasks/'+tid)
        if r.get('data'):
            try: b=urllib.request.urlopen(urllib.request.Request(r['data'][0]['url'],headers={'User-Agent':'curl/8.5'}),timeout=120).read()
            except Exception as e: return a,'下载失败',str(e)[:100]
            open(f+'.jpg','wb').write(b);return a,'完成',round(time.time()-t)
        if r.get('status') in('failed','expired','canceled'):
            os.rename(f+'.id',f+'.bad');return a,json.dumps(r,ensure_ascii=False)[:300]
    return a,'还在画'
if __name__=='__main__':
    with cf.ThreadPoolExecutor(6) as ex:
        for x in cf.as_completed([ex.submit(one,j) for j in (sys.argv[1:] or JOBS)]): print(*x.result(),flush=True)
