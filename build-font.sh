#!/bin/sh
# 裁出游戏用到的字。用法：sh build-font.sh LXGWWenKai-Medium.ttf MaShanZheng-Regular.ttf
set -e
T=$(mktemp); S=$(mktemp); cat index.html $(ls js/*.js | grep -vE 'world|sounds|audio|lines|show') | python3 -c "import sys;print(''.join(sorted(set(sys.stdin.read()+'务友建房朋服检歇略码络联邀链'))))" > "$T" # 末尾这几个字是 online 分支界面用的，放在一起裁，两个分支就能共用一份字体
# 故事和声音试听里才用到的字单独一个文件，用到时才下载，不拖慢首页
python3 -c "import sys;r=lambda f:set(open(f,encoding='utf-8').read());print(''.join(sorted((r('js/world.js')|r('js/sounds.js')|r('js/lines.js')|r('js/show.js'))-r(sys.argv[1]))))" "$T" > "$S"
mkdir -p font; python3 -m fontTools.subset "$1" --text-file="$T" --flavor=woff2 --output-file=font/deng.woff2
python3 -m fontTools.subset "$1" --text-file="$S" --flavor=woff2 --output-file=font/shi.woff2
node -e "require('./js/engine.js');require('./js/heroes.js');const S=require('./js/show.js');const H=globalThis.CD.HEROES;console.log([...Object.values(H),globalThis.CD.VEIL,...Object.values(S.GUESTS).map(g=>({...g,skills:[]}))].map(h=>h.fac+h.title+h.n+h.skills.map(s=>s.n).join('')).join('')+'登场明察并蒂枪同上灯楼待加入游戏')" > "$T"
python3 -m fontTools.subset "$2" --text-file="$T" --flavor=woff2 --output-file=font/bi.woff2
