# 潮灯夜

原创单人身份卡牌游戏，在浏览器里和电脑对战。没有依赖，也不需要构建：打开 `index.html` 就能玩。

- `js/engine.js` 规则引擎和电脑的判断；`js/heroes.js` 角色和技能，写法见 `docs/技能钩子.md`
- 加新角色照 `docs/新角色流程.md` 做，工具在 `tools/`（`hero.py` 流程，`draw*.py` 出图，`shrink.py` 压缩）
- `art/` 立绘、牌面和背景，用图像模型生成的原创图（`cards`、`marks` 是手牌和徽记的拼图，由 `tools/shrink.py` 生成，格子清单和图片指纹在 `js/assets.js`）；`js/art.js` 取图和裁切；`js/audio.js` 音乐、播放和混音，`js/sounds.js` 每种音效的合成配方（没有音频文件）；`js/world.js` 世界观和每名角色的来历；`js/ui.js` 界面
- `node test/sim.js 3000 8`：电脑自对局，检查牌数守恒并统计胜率（第二个参数是人数，8 或 5；后面可以接角色 id，让其每局都上场）
- `node tools/fit.js`：重算电脑选将用的表（`js/heroes.js` 里的 `CD.FIT`），加了新角色后跑一次，约一分钟
- `node test/rules.js`：逐条核对规则和技能
- `node test/sound.js`：查每种音效的响度、削波、彼此像不像，再跑 300 局看每个事件都有声音；后面加目录会存成 wav
- `node test/browser.js 15`：用 Playwright 随机点按整局，查界面报错
- 改了文字后运行 `sh build-font.sh LXGWWenKai-Medium.ttf MaShanZheng-Regular.ttf` 重新裁字
- 发布前运行 `sh stamp.sh`，给图片、样式、脚本、字体地址加内容指纹，避免浏览器混用新旧文件
- `sw.js` 把带指纹的文件存在浏览器里，再次打开不用重新下载；网页本身总是先取最新的
- 界面要在 Chrome 和 Safari 两种内核里都看过：svg 一律写明宽高，Safari 不会自动按格子收窄

字体裁自[霞鹜文楷](https://github.com/lxgw/LxgwWenKai)和[马善政楷书](https://github.com/googlefonts/mashanzheng)，均按 SIL OFL 1.1 使用，协议见 `font/`。
