#!/bin/sh
# 发布前运行：给图片、样式、脚本和字体的地址加上内容指纹，避免浏览器把旧缓存和新文件混用
cd "$(dirname "$0")"
h() { sha256sum "$1" | cut -c1-8; }
V=$(sha256sum art/*.webp | sed -E 's#^(.{6}).*art/(.*)\.webp$#"\2":"\1"#' | paste -sd, -)
sed -i -E "s#^CD\.VER = .*#CD.VER = {$V};#" js/assets.js
sed -i -E "s#(art/bg\.webp)(\?v=[0-9a-f]+)?#\1?v=$(sha256sum art/bg.webp | cut -c1-6)#g" index.html
for f in font/*.woff2; do sed -i -E "s#(url\([\"']?$f)(\?v=[0-9a-f]+)?#\1?v=$(h $f)#g" style.css; sed -i -E "s#(\"$f)(\?v=[0-9a-f]+)?#\1?v=$(h $f)#g" index.html; done
for f in style.css js/*.js music/*.mp3; do sed -i -E "s#([\"']$f)(\?v=[0-9a-f]+)?#\1?v=$(h $f)#g" index.html; done
