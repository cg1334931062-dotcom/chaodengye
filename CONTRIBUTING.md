# 共创指南

设计角色、报告问题、提建议，都不用写代码，[选一张表填](https://github.com/cg1334931062-dotcom/chaodengye/issues/new/choose)就行。要改代码，从[改代码的步骤](#改代码的步骤)看起。

## 先看三条约定

1. **内容要原创。** 角色名、立绘、台词和故事不要用现成游戏、动漫、小说里的，也不要上传别人的图。
2. **规则用词要统一。** 花色写 ♠♥♦♣，点数写 A 到 K，颜色写红色、黑色。牌名用游戏里的，例如【突袭】【闪身】【暖汤】，可以在首页的“全部牌面”里查。
3. **投稿用同样的许可证。** 提交代码即同意按 [MIT](LICENSE) 发布，提交角色设计、文字和图片即同意按 [CC BY-NC-SA 4.0](LICENSE-CONTENT) 发布，详见 [README](README.md#使用和授权)。

## 设计一名角色

在[角色设计表](https://github.com/cg1334931062-dotcom/chaodengye/issues/new?template=hero.yml)里写下面这些：

| 要写的 | 说明 |
| --- | --- |
| 名字、称号 | 例如“阿絮，巷口风筝匠” |
| 职业 | 法、刺、战、射、辅、坦选一个 |
| 体力 | 现有角色多为 3 或 4 |
| 技能 | 一般两个。写明什么时候发动、能不能不发动、付出什么、得到什么、多久能用一次 |
| 台词、来历 | 可以先空着 |

技能写得越明确，做出来越不会走样：

| 容易有歧义 | 写清楚以后 |
| --- | --- |
| 受伤时摸牌 | 当你受到伤害后，你可以摸一张牌 |
| 弃一张牌打人 | 出牌阶段限一次，你可以弃置一张红色手牌，对攻击范围内的一名角色造成 1 点伤害 |

设计收下以后，由维护者或愿意写代码的人做进游戏。技能有两种读法时，会在那条 issue 里问你。

## 改代码的步骤

```mermaid
flowchart LR
  A[大改动先开 issue 说一声] --> B[Fork，新建分支] --> C[改代码，补测试] --> D[跑测试] --> E[提 PR] --> F[维护者检查、上线]
```

本地怎么运行见 [README](README.md#在本地运行)。

### 跑测试

| 改了什么 | 要跑的 |
| --- | --- |
| 任何代码 | `node test/rules.js` |
| 规则、技能、电脑打法 | `node test/sim.js 300 8`，后面可以加角色 id，让其每局都上场 |
| 联机，或技能让牌、标记留在角色身上 | 在 `online` 分支上先 `(cd server && npm ci)`，再 `node test/room.js 40` 和 `node test/online.js 3` |
| 音效，或加了新牌、新角色 | `node test/sound.js` |
| 语音、台词，或改了技能的发动说明 | `node test/speech.js` |
| 界面，或加了新角色 | `node test/browser.js 5`，自动随机点完 5 局，查报错和卡住 |

`browser.js` 和 `online.js` 要用浏览器，先装一次 Playwright；其余的只要有 Node.js：

```sh
npm install --no-save playwright
npx playwright install chromium
```

### 提 PR 之前

- 一个 PR 只做一件事。
- 改联机的 PR 提到 `online` 分支，其他的提到 `main`。
- 改了规则或技能，在 `test/rules.js` 里补一条测试。
- 改了界面，附上电脑和手机两种宽度的截图；能的话在 Safari 里也看一眼。
- 不用管字体和文件指纹：`build-font.sh` 和 `stamp.sh` 由维护者上线时跑。新用到的字在那之前可能显示成别的字体，属于正常。

## 动手加一名角色

下面这个例子照抄就能跑。先在 `js/heroes.js` 里加上角色，放在任意一个 `add(...)` 前面：

```js
add('demo', '示例', '试着加的人', '战', '999', 4, '这是一句台词。', [
  {id: 'demoDraw', n: '拾潮', tag: '触发', d: '当你受到伤害后，你可以摸一张牌。',
    async onDamaged(G, p) {
      if (!await G.yes(p, '「拾潮」：摸一张牌？', () => true)) return;   // 问玩家；最后一项是电脑的选择
      await G.skill(p, '拾潮');                                          // 显示发动提示，每次都要写
      G.draw(p, 1);
    }}
]);
```

再在 `js/world.js` 末尾“新角色加在这一行上面”那里加上来历，少了它规则测试通不过：

```js
tale('demo', '港', '未定', '这里写来历，至少十几个字，说清楚这个人想要什么。');
```

然后让电脑带着这名角色打 100 局，看技能有没有发动：

```sh
node test/rules.js
node test/sim.js 100 8 demo
```

想在网页里看到这名角色，需要两张图。还没有立绘时，先借一张占位：

```sh
cp art/h-axu.webp art/h-demo.webp
cp art/f-axu.webp art/f-demo.webp
sh stamp.sh
```

占位图和 `stamp.sh` 改动的 `index.html`、`js/assets.js` 不要提交，正式立绘由维护者来画，好让画风一致。

更多写法：

- 技能能在哪些时机发动、有哪些现成动作：[技能怎么写](docs/技能钩子.md)
- 维护者从牌面到上线的全过程：[新角色接入流程](docs/新角色流程.md)。`tools/hero.py` 要用到不公开的资料，只有维护者能跑，提 PR 用不到它。
