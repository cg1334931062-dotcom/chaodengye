#!/bin/sh
# 从霞鹜文楷裁出游戏用到的字。用法：sh build-font.sh LXGWWenKai-Medium.ttf
cat index.html js/*.js | python3 -c "import sys;print(''.join(sorted(set(sys.stdin.read()))))" > /tmp/chars.txt
mkdir -p font && python3 -m fontTools.subset "$1" --text-file=/tmp/chars.txt --flavor=woff2 --output-file=font/deng.woff2
