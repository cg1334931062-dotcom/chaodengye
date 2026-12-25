# 联机服务

一个 Node 程序，同时发游戏网页和管房间。规则（`js/engine.js`）只在服务器上跑，每名玩家只收到自己能看到的牌和身份。房间都在内存里，重启后没打完的局会丢。

## 本地试

```sh
cd server && npm ci && node index.js
```

打开 <http://127.0.0.1:8080>，首页会多出“和朋友联机”。开两个浏览器窗口就能自己和自己打。

| 环境变量 | 默认 | 作用 |
| --- | --- | --- |
| `PORT` | 8080 | 端口 |
| `HOST` | 127.0.0.1 | 监听地址。对外请放在 Caddy 或 Nginx 后面，由它们提供 https |
| `MAX_ROOMS` | 40 | 最多同时开几个房间 |

## 约定

- 限时：出牌 30 秒，响应 15 秒，选角色 45 秒。连续两次超时转为托管。
- 困难档的电脑每步最多想 0.5 秒，按 10 毫秒一段让出来，不会卡住其他房间。
- 掉线 10 秒后由电脑接手，刷新或重连就能接回来。
- 所有真人都掉线时暂停，5 分钟没人回来就关房间。

## 装到服务器

需要一台有 Caddy 的 Linux 服务器，和一个指向它的域名。用 root 运行：

```sh
curl -fsSL https://raw.githubusercontent.com/cg1334931062-dotcom/chaodengye/online/server/install.sh | bash -s -- 你的域名
```

它把所有东西放在 `/opt/chaodengye`，以低权限用户运行，在 Caddy 配置末尾追加一段。之后每 5 分钟查一次 `online` 分支，没人在玩时自动换成新版，起不来就退回旧版。

```sh
curl -s 127.0.0.1:18080/health           # 几个房间、几个人
journalctl -u chaodengye -n 50           # 运行记录
systemctl start chaodengye-update        # 马上更新
```

卸载：

```sh
systemctl disable --now chaodengye chaodengye-update.timer
rm -rf /opt/chaodengye /etc/systemd/system/chaodengye*; systemctl daemon-reload; userdel chaodengye
```

再把 Caddyfile 里“潮灯夜联机 开始”到“结束”那一段删掉，运行 `systemctl reload caddy`。
