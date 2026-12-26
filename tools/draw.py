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
# 人物展览（js/show.js）的场景图：v-角色id 是唱到这个人那句的画面，s-名字 是导歌、间奏、桥段。只画景和物，不画人。开头的字母是主体放在画面哪边（L 左 R 右 C 中），给立绘和文字留位置
V={
'axu':'L|one big red diamond paper kite with long ribbons soaring above narrow alley rooftops, its thin string leading down to a wooden reel on a windowsill, forty small kites far away in the wind',
'ali':"R|a glassblower's bench beside a blazing furnace, one delicate paper-thin glowing glass lantern shade resting on an iron stand, frost flowers on the window behind, sparks",
'guting':'L|an old brass pocket watch hanging open on its chain in front of a round window, dozens of antique wall clocks around it, through the window an empty sea and a distant sail',
'luoqi':'R|a gambling table seen up close, a tall heap of colorful round chips and dice, one ornate golden hairpin stuck upright into the wood among them, warm red lanterns, swirling smoke',
'jiugao':'L|a colossal ancient bronze bell hanging in an open wooden bell tower, a heavy log striker beside it, thick morning mist over the harbor being pushed apart in rings, first pale light on the horizon',
'wenbo':'R|a big clay pot of white rice porridge steaming on a small alley food stall, a stack of simple bowls, a glowing fire below, warm orange light filling the whole narrow street',
'shigong':'L|a cracked stone sea dike with water bursting through the gaps, a gigantic iron ship anchor braced against the crack holding it, towering dark waves behind',
'leidatong':'R|enormous golden and red fireworks exploding above a tall lantern lighthouse and the harbor roofs, reflections on the water',
'baidu':'L|a small empty wooden ferry boat with one very long oar crossing a wide misty river, faint lights on both far shores, moonlight on ripples',
'shenxian':'R|a faceless jointed wooden marionette hanging from glowing thin threads in front of a paper screen, its shadow on the screen forming a pair with a second shadow, candlelight',
'songxiao':"L|a dark bamboo flute with a red tassel lying on the stones of a breakwater in dense fog, visible pale ribbons of sound curling out over the sea, a ship's warm light appearing through the fog",
'jitong':'R|a large open orange oil-paper umbrella standing against heavy slanting rain and splashing waves, its bamboo ribs clearly visible, one rib hiding a small arrowhead that glints',
'yanguan':'L|a huge round bronze shield wedged between two massive half-closed vermilion harbor gates, sea water pouring around it, warm light coming through the gap',
'lugeng':'R|a round copper gong and wooden mallet hanging from a post in an old street at night, a long row of street lanterns lighting up one after another into the distance',
'panshen':'R|deep under dark blue water, a sunken street of old tiled houses, one locked wooden door with an old brass lock, a brass key on a cord drifting in front of it, bubbles and faint light from above',
'jichanggeng':'L|a dark ebony abacus with one bead missing lying on a desk piled with old closed ledgers, a small oil lamp with a very low flame, a high window with night sky',
'tiange':'L|a single glowing straight white chalk line on dark stone ground running through round openings broken in six high grey walls one behind another, toward an open field with light',
'fuzai':'L|an old patched bamboo book box overflowing with rolled paper and brushes standing on the stone steps in front of a tall closed vermilion city gate, one small lantern beside it, falling leaves',
'jichi':'R|a workshop on a volcanic island, exactly 6 dark unlit broken iron lanterns stacked on a wooden shelf in two neat rows of three, and in front of them on the workbench a 7th lantern just beginning to glow bright gold, three tiny copper clockwork robots with round eyes looking at it, sparks, no other lanterns anywhere',
'jiazhen':'R|an old theater backstage, an elegant indigo stage robe on a wooden stand, several plain white and painted half-masks hanging on threads around it, a mirror with candlelight, dark red curtains',
'zhengzhi':'R|a breach in an earthen river dike at night, burlap sandbags piled in the rushing white water, lanterns on poles bending in the wind, golden rice fields below, storm clouds',
'zhaisheng':'R|a homemade glider wing sewn from old sail cloth and bamboo flying high above endless white salt dunes under a huge starry sky, wind streaks, wave patterns on the dunes below',
'ouhe':'R|a big red war drum tied to the deck of a wooden sailing ship climbing an enormous night wave, thick ropes pulled tight, water spray flying, a glowing shock ring around the drum',
'manger':'L|a thick dark brown fur cloak with two small round bear ears on its hood draped over a simple wooden stand beside a snowy cabin doorway, a jar of honey and a small lantern at its foot, moonlit pine forest and a line of paw prints leading away through deep snow',
'denghua':'R|a small old wooden fishing boat with a single sail coming home over a calm dark sea, a soft golden beam of light falling on it from above and drawing a shining path to a small harbor step',
'yindi':'R|a tiny glass bottle filled with glowing golden lamp oil standing on a snowy windowsill, one bright drop falling into it, behind the window a poor cottage with a small stove, falling snow',
'douhan':'R|a wooden sailing ship completely frozen inside clear blue ice near a snowy shore, one warm lantern still glowing in its cabin window, soft aurora in the sky',
'sufu':'L|a narrow wooden plank path through a very foggy mossy mountain forest, a small orange lantern hanging from a bent branch, thin silver sound ripples spreading through the fog in circles'}
S={
'steps':'C|a grand steep old stone staircase of many steps rising out of the sea water straight up to a glowing lantern lighthouse, waves washing over the lowest steps, red lanterns along both sides',
'climb':'C|eight small paper lanterns glowing on a long dark winding staircase of a tower seen from below, each on a different step, going upward toward a brilliant golden light',
'names':'C|hundreds of paper lanterns hanging in rows in a huge dark tower hall, each with a small blank wooden tag below it, lighting up in a wave from the center outward',
'river':'C|countless little lotus lanterns floating down a canal through an old harbor town toward the open sea, seen from low above the water, arched bridge, big moon',
'band':'C|an open-air festival stage by the sea at night with a giant red drum in the middle, a pipa lute, a brass suona horn and a bamboo flute resting beside it, sparks and glowing ribbons swirling around them',
'keep':'C|a peaceful harbor town full of warm lit windows and lanterns seen from the top of a high sea dike, the dark high tide standing right outside the wall',
'home':'C|a small wooden boat leaving the harbor with one bright little flame inside a glass lantern on its bow, heading over a dark sea toward a faraway unlit shore',
'moon':'C|an enormous full moon over a calm silver sea, a tall lantern lighthouse standing completely dark in front of it, flooded tiled rooftops in the foreground',
'heart':'C|an old folded paper contract tied with red cord and closed with a wax seal lying in a half open iron box, blank paper, a single candle, dust in the light',
'eight':'C|seen from directly above: one giant glowing golden lantern in the exact center of a round stone tower terrace, and exactly 8 small lanterns evenly spaced around it like the eight main points of a compass (north, northeast, east, southeast, south, southwest, west, northwest), each one a different shape and color, thin light lines joining each of the 8 to the center, dark sea far below',
'tide':'C|the glowing top of a giant lantern lighthouse at night with a warm steady flame, far below a high tide rising around its rocks and the whole town',
'door':'C|a tall open wooden double door at the foot of a lighthouse tower, warm golden light pouring out onto wet stone steps, one unlit paper lantern waiting on a hook beside the door'}
SIDE={'L':' The main subject sits in the upper middle of the LEFT half of the picture; the right half is quieter scenery.','R':' The main subject sits in the upper middle of the RIGHT half of the picture; the left half is quieter scenery.','C':' The main subject is in the center.'}
for p,m in (('v-',V),('s-',S)):
    for k,v in m.items(): JOBS[p+k]=('1536x1024',ST+'. '+v[2].upper()+v[3:]+'. Wide cinematic illustration of a fictional old Chinese seaside fantasy world at night, no people, no faces, no hands, rich depth, dramatic light.'+SIDE[v[0]]+' The lowest fifth is calm and darker. All architecture is old Chinese with curved tiled roofs, never European. No text, no letters, no writing, no numbers, no logo, no watermark, no border.')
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
