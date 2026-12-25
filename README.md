# 潮灯夜

国风身份局卡牌游戏，打开网页就能玩。每局发一个身份，只有掌灯人公开，其他人是敌是友，要看他们帮谁、打谁。

**[▶ 在线试玩](https://cg1334931062-dotcom.github.io/chaodengye/)** · [提一个角色设计](https://github.com/cg1334931062-dotcom/chaodengye/issues/new?template=hero.yml) · [报告问题](https://github.com/cg1334931062-dotcom/chaodengye/issues/new?template=bug.yml) · [共创指南](CONTRIBUTING.md)

![首页](docs/img/home.webp)

## 现在有什么

- 八人局和五人局，其他座位由电脑扮演，电脑和手机浏览器都能玩
- 28 名原创角色，每名都有自己的技能、立绘和来历
- 38 种牌，一副牌堆 167 张
- 一套完整的世界观：地图、十个地方、旧事，都在游戏首页的“世界故事”里

和朋友联机：创建房间，把六位房间号或链接发给朋友，1～8 人都能开，空位由电脑补齐。联机要有一台服务器，GitHub Pages 上的试玩版只有单人，自己架设见[联机服务](server/README.md)。

| 对局 | 全部角色 |
| --- | --- |
| ![对局画面](docs/img/game.webp) | ![全部角色](docs/img/heroes.webp) |

## 怎么算赢

| 身份 | 八人局 | 五人局 | 目标 |
| --- | --- | --- | --- |
| 掌灯人（公开） | 1 | 1 | 除掉所有熄灯客和独行者 |
| 护灯使 | 2 | 1 | 保护掌灯人，胜负与掌灯人相同 |
| 熄灯客 | 4 | 2 | 击倒掌灯人 |
| 独行者 | 1 | 1 | 先除掉其他所有人，最后击倒掌灯人 |

轮到你时，依次是开始、判定、摸牌、出牌、弃牌、结束六个阶段。完整规则和每张牌的说明，在游戏里的“玩法说明”和“全部牌面”。

## 一起做

不会写代码也能参与。

| 你想做的 | 从哪里开始 |
| --- | --- |
| 设计一名角色 | [填角色设计表](https://github.com/cg1334931062-dotcom/chaodengye/issues/new?template=hero.yml)，写清楚技能就行，不用写代码 |
| 报告问题 | [填问题表](https://github.com/cg1334931062-dotcom/chaodengye/issues/new?template=bug.yml)，附上截图和对局记录 |
| 提玩法、界面、故事建议 | [填建议表](https://github.com/cg1334931062-dotcom/chaodengye/issues/new?template=idea.yml) |
| 改代码、把角色写进游戏 | 看[共创指南](CONTRIBUTING.md)，里面有一个可以直接照抄的角色例子 |

## 在本地运行

没有依赖，也不用构建。需要 Python 3 或任何一种静态服务器：

```sh
git clone https://github.com/cg1334931062-dotcom/chaodengye.git
cd chaodengye
python3 -m http.server 8000
```

然后打开 <http://localhost:8000>。直接双击 `index.html` 也能玩，只是浏览器会拦住字体，字形和线上不一样。

改完跑测试（需要 Node.js）：

```sh
node test/rules.js        # 逐条核对规则和技能
node test/sim.js 300 8    # 电脑自己打 300 局八人局，查报错和牌数
(cd server && npm ci) && node test/room.js 40    # 联机：假玩家打 40 局，查看不该看的有没有漏出去
```

## 代码在哪

```mermaid
flowchart LR
  H["js/heroes.js<br>角色和技能"] --> E["js/engine.js<br>规则和电脑的判断"]
  E <--> U["js/ui.js<br>界面"]
  W["js/world.js<br>世界观和来历"] --> U
  A["js/art.js 和 art/<br>图片"] --> U
  S["js/sounds.js、js/audio.js<br>音效和音乐"] --> U
```

| 位置 | 内容 |
| --- | --- |
| `js/engine.js` | 规则、牌、身份，以及电脑怎么打。不碰界面，可以单独在 Node 里跑 |
| `js/heroes.js` | 所有角色和技能，写法见[技能怎么写](docs/技能钩子.md) |
| `js/ui.js`、`style.css` | 界面 |
| `js/net.js` | 联机时谁能看到什么、消息怎么打包，服务器和网页共用 |
| `js/online.js` | 联机的界面：建房、等人、断线重连 |
| `server/` | 联机服务，见[联机服务](server/README.md) |
| `js/world.js` | 世界观、地图和每名角色的来历 |
| `js/art.js`、`js/assets.js`、`art/` | 取图、裁切和图片。`assets.js` 由脚本生成，不要手改 |
| `js/audio.js`、`js/sounds.js` | 播放、混音，以及每种音效的合成配方，没有音频文件 |
| `sw.js` | 把图片、脚本这类文件存在浏览器里，再次打开不用重新下载 |
| `test/` | 规则、自对局、音效、界面、联机房间、联机界面六种测试 |
| `tools/` | 出图、压缩和上线用的脚本，见[新角色接入流程](docs/新角色流程.md) |

## 使用和授权

| 部分 | 许可证 | 别人可以做什么 |
| --- | --- | --- |
| 代码：`js/`（下一行列出的内容除外）、`test/`、`tools/`、`style.css` 等 | [MIT](LICENSE) | 随意使用、修改、商用，保留版权声明即可 |
| 内容：`art/`、`docs/img/`、`js/world.js` 里的文字，以及角色的名字、称号、台词、技能名和说明 | [CC BY-NC-SA 4.0](LICENSE-CONTENT) | 署名后可以转载、改编，不得商用，改编后要用同样的许可证 |
| 字体：`font/` | SIL OFL 1.1 | 见 `font/` 里的协议 |

- 署名写“潮灯夜”，并附上本仓库的链接。想商用内容部分，请先[开一个 issue](https://github.com/cg1334931062-dotcom/chaodengye/issues/new?template=idea.yml) 问一声。
- 立绘、牌面和风景图由图像模型生成。
- 字体裁自[霞鹜文楷](https://github.com/lxgw/LxgwWenKai)和[马善政楷书](https://github.com/googlefonts/mashanzheng)，均按 SIL OFL 1.1 使用。
