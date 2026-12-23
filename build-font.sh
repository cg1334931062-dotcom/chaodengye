#!/bin/sh
# 裁出游戏用到的字。用法：sh build-font.sh LXGWWenKai-Medium.ttf MaShanZheng-Regular.ttf
set -e
T=$(mktemp); cat index.html js/*.js | python3 -c "import sys;print(''.join(sorted(set(sys.stdin.read()))))" > "$T"
mkdir -p font; python3 -m fontTools.subset "$1" --text-file="$T" --flavor=woff2 --output-file=font/deng.woff2
node -e "require('./js/engine.js');require('./js/heroes.js');const H=globalThis.CD.HEROES;console.log(Object.values(H).map(h=>h.fac+h.title+h.n+h.skills.map(s=>s.n).join('')).join(''))" > "$T"
python3 -m fontTools.subset "$2" --text-file="$T" --flavor=woff2 --output-file=font/bi.woff2
