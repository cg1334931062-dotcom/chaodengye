#!/bin/sh
# 发布前运行：给样式、脚本和字体的地址加上内容指纹，避免浏览器把旧缓存和新文件混用
cd "$(dirname "$0")"
h() { sha256sum "$1" | cut -c1-8; }
for f in font/*.woff2; do sed -i -E "s#(url\([\"']?$f)(\?v=[0-9a-f]+)?#\1?v=$(h $f)#g" style.css; done
for f in style.css js/*.js; do sed -i -E "s#([\"']$f)(\?v=[0-9a-f]+)?#\1?v=$(h $f)#g" index.html; done
