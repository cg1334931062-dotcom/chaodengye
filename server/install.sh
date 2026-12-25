#!/bin/bash
# 在 Linux 服务器上安装《潮灯夜》联机服务。用 root 运行：bash install.sh 域名
# 会做：把 Node 和游戏装进 /opt/chaodengye；建一个没有登录权限的用户来跑；开机自启；每 5 分钟查一次新版本；
#       在 Caddy 里加一个新域名转给它。已有的 Caddy 配置只在末尾追加，先备份，校验不过就还原。
# 卸载见 server/README.md
set -euo pipefail
main() { # 整个包成函数：用 curl | bash 运行时，等下载完整了才开始执行
HOST=${1:-}; BRANCH=${BRANCH:-online}; PORT=${PORT:-18080}; CF=${CADDYFILE:-/etc/caddy/Caddyfile}
REPO=cg1334931062-dotcom/chaodengye; NODE=v24.24.0; DIR=/opt/chaodengye; ME=chaodengye
say() { echo "== $*"; }; die() { echo "!! $*" >&2; exit 1; }
[[ $HOST =~ ^[a-z0-9.-]+\.[a-z0-9-]+$ ]] || die '用法：bash install.sh 域名'
[ "$(id -u)" = 0 ] || die '要用 root 运行'
for c in curl tar xz sha256sum systemctl runuser; do command -v $c >/dev/null || die "缺少 $c，先装上再运行"; done
case $(uname -m) in x86_64) ARCH=x64;; aarch64) ARCH=arm64;; *) die "不支持 $(uname -m)";; esac
if ! systemctl is-active -q chaodengye && (exec 3<>/dev/tcp/127.0.0.1/$PORT) 2>/dev/null; then die "端口 $PORT 已被别的程序占用，换一个：PORT=18081 bash install.sh $HOST"; fi

say '装 Node'
mkdir -p $DIR/releases; id $ME >/dev/null 2>&1 || useradd -r -M -d $DIR -s "$(command -v nologin || echo /bin/false)" $ME
if [ "$($DIR/node/bin/node -v 2>/dev/null || true)" != $NODE ]; then
  T=$(mktemp -d); F=node-$NODE-linux-$ARCH.tar.xz; curl -fsSL -o "$T/$F" https://nodejs.org/dist/$NODE/$F; curl -fsSL https://nodejs.org/dist/$NODE/SHASUMS256.txt | grep " $F\$" > "$T/sum"; (cd "$T" && sha256sum -c --quiet sum) || die 'Node 下载不完整'
  rm -rf $DIR/node.new; mkdir $DIR/node.new; tar -xJf "$T/$F" -C $DIR/node.new --strip-components 1; rm -rf $DIR/node; mv $DIR/node.new $DIR/node; rm -rf "$T"
fi
$DIR/node/bin/node -v || die '这台系统太旧，跑不了 Node 24'

say '写服务'
printf 'REPO=%s\nBRANCH=%s\nPORT=%s\n' $REPO "$BRANCH" "$PORT" > $DIR/conf
cat > /etc/systemd/system/chaodengye.service <<U
[Unit]
Description=Chaodengye game server
After=network-online.target
Wants=network-online.target
[Service]
User=$ME
Environment=PORT=$PORT HOST=127.0.0.1 NODE_ENV=production
ExecStart=$DIR/node/bin/node $DIR/app/server/index.js
Restart=always
RestartSec=2
MemoryMax=500M
CPUQuota=80%
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
[Install]
WantedBy=multi-user.target
U
cat > /etc/systemd/system/chaodengye-update.service <<U
[Unit]
Description=Update Chaodengye
After=network-online.target
[Service]
Type=oneshot
ExecStart=/bin/bash $DIR/update.sh
U
cat > /etc/systemd/system/chaodengye-update.timer <<U
[Unit]
Description=Check Chaodengye updates
[Timer]
OnBootSec=2min
OnUnitActiveSec=5min
[Install]
WantedBy=timers.target
U
# 更新脚本只在安装时写一次，不随仓库更新：仓库里的代码始终只以低权限用户运行
cat > $DIR/update.sh <<'U'
#!/bin/bash
# 查 GitHub 上有没有新版本。有人在玩就先不换；换上后起不来就退回旧版
set -euo pipefail
D=/opt/chaodengye; . $D/conf; export PATH=$D/node/bin:$PATH; exec 9>$D/lock; flock -n 9 || exit 0
NEW=$(curl -fsS -m 30 -H 'Accept: application/vnd.github.sha' "https://api.github.com/repos/$REPO/commits/$BRANCH"); [[ $NEW =~ ^[0-9a-f]{40}$ ]] || exit 1
OLD=$(readlink $D/app || true); [ "$OLD" = "$D/releases/$NEW" ] && exit 0; [ "$NEW" = "$(cat $D/bad 2>/dev/null || true)" ] && exit 0
busy() { curl -fs -m 5 http://127.0.0.1:$PORT/health | grep -qv '"people":0'; }
if [ -n "$OLD" ] && busy; then echo '有人在玩，下次再更新'; exit 0; fi
R=$D/releases/$NEW; rm -rf "$R"; mkdir "$R"; chown chaodengye: "$R"
curl -fsSL -m 300 "https://codeload.github.com/$REPO/tar.gz/$NEW" | runuser -u chaodengye -- tar -xz -C "$R" --strip-components 1
(cd "$R/server" && runuser -u chaodengye -- env PATH="$PATH" HOME="$R" npm_config_cache="$R/.npm" npm ci --omit=dev --ignore-scripts --no-audit --no-fund); rm -rf "$R/.npm"; chown -R root: "$R"
if [ -n "$OLD" ] && busy; then rm -rf "$R"; echo '有人在玩，下次再更新'; exit 0; fi
use() { ln -sfn "$1" $D/app.new; mv -T $D/app.new $D/app; systemctl restart chaodengye || true; }
use "$R"; for _ in 1 2 3 4 5 6 7 8 9 10; do sleep 1; if curl -fs -m 3 http://127.0.0.1:$PORT/health >/dev/null; then echo "已更新到 $NEW"; for x in $D/releases/*; do [ "$x" = "$R" ] || [ "$x" = "$OLD" ] || rm -rf "$x"; done; exit 0; fi; done
echo "$NEW" > $D/bad; echo '新版本起不来，退回旧版' >&2; [ -n "$OLD" ] && use "$OLD"; exit 1
U
chmod 755 $DIR/update.sh; rm -f $DIR/bad; systemctl daemon-reload; systemctl enable -q chaodengye.service chaodengye-update.timer

say '下载游戏并启动'
bash $DIR/update.sh; systemctl is-active -q chaodengye || systemctl restart chaodengye; systemctl start chaodengye-update.timer
curl -fsS -m 5 http://127.0.0.1:$PORT/health >/dev/null || { journalctl -u chaodengye -n 20 --no-pager; die '服务没起来'; }

say '接到 Caddy'
if [ ! -f "$CF" ] || ! command -v caddy >/dev/null || ! systemctl is-active -q caddy; then
  echo '没找到用系统服务跑的 Caddy，没有改动任何现有配置。游戏已在本机跑起来，只差对外的域名。把下面几行发给 Claude：'
  systemctl list-units --type=service --state=running --no-legend 2>/dev/null | grep -iE 'caddy|nginx|docker|frp|1panel|bt' || true; ps -eo pid,args | grep -iE '[c]addy|[n]ginx' | cut -c1-160 || true; command -v docker >/dev/null && docker ps --format '{{.Names}} {{.Image}} {{.Ports}}' || true; exit 2
fi
if grep -qF "$HOST" "$CF"; then echo "Caddy 里已有 $HOST，没有改动"; else
  B="$CF.before-chaodengye.$(date +%Y%m%d%H%M%S)"; cp -p "$CF" "$B"
  printf '\n# 潮灯夜联机 开始\n%s {\n\tencode gzip\n\treverse_proxy 127.0.0.1:%s\n}\n# 潮灯夜联机 结束\n' "$HOST" "$PORT" >> "$CF"
  if ! caddy validate --config "$CF" --adapter caddyfile >/tmp/chaodengye-caddy.log 2>&1 || ! systemctl reload caddy; then cat "$B" > "$CF"; systemctl reload caddy || true; tail -5 /tmp/chaodengye-caddy.log; die "Caddy 不接受新配置，已还原成原来的。备份在 $B"; fi
  echo "原配置备份在 $B"
fi
say "装好了：https://$HOST （第一次打开要等十几秒办证书）"
}
main "$@" </dev/null
