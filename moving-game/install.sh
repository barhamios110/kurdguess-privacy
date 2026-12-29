#!/usr/bin/env bash
# Installs Wara Wara and its multiplayer on a Linux server with systemd. Run it as root. Run it again to update.
# It uses its own folder, its own user and a free port, and touches nothing else. See README.md.
set -euo pipefail
NAME=wara-wara DIR=/opt/wara-wara UNIT=/etc/systemd/system/wara-wara.service HERE=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
say() { printf '\n  %s\n' "$*"; }; stop() { say "Stopped: $*"; exit 1; }
[ "$(id -u)" = 0 ] || stop "run this as root."
command -v systemctl >/dev/null || stop "this server has no systemd."
[ -f "$HERE/server.js" ] && [ -f "$HERE/public/index.html" ] || stop "the game files are not next to this script."
if [ -e "$UNIT" ] && ! grep -q '^# made by wara-wara install.sh' "$UNIT"; then stop "$UNIT belongs to something else."; fi
if [ -e "$DIR" ] && [ ! -f "$DIR/.wara-wara" ]; then stop "$DIR already exists and is not this game."; fi

mkdir -p "$DIR"; touch "$DIR/.wara-wara"
# Node.js 20 or newer. If the server has none, a private copy goes into the game's own folder.
good() { [ -x "$1" ] && [ "$("$1" -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)" -ge 20 ]; }
NODE=""; for n in "$DIR/node/bin/node" /usr/bin/node /usr/local/bin/node; do if good "$n"; then NODE=$n; break; fi; done
if [ -z "$NODE" ]; then
  case "$(uname -m)" in x86_64) A=x64;; aarch64|arm64) A=arm64;; *) stop "no Node.js for $(uname -m).";; esac
  say "Getting Node.js…"; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; U=https://nodejs.org/dist/latest-v22.x
  curl -fsSL "$U/SHASUMS256.txt" -o "$T/sums"; F=$(grep -oE "node-v[0-9.]+-linux-$A\.tar\.gz" "$T/sums" | head -1); [ -n "$F" ] || stop "could not find Node.js."
  curl -fsSL "$U/$F" -o "$T/$F"; (cd "$T" && grep " $F\$" sums | sha256sum -c --quiet -) || stop "the Node.js download is damaged."
  mkdir -p "$DIR/node"; tar xzf "$T/$F" -C "$DIR/node" --strip-components=1; NODE="$DIR/node/bin/node"; good "$NODE" || stop "Node.js does not start on this server."
fi

id "$NAME" >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin "$NAME"
# Keep the port of an earlier install, or take the first free one.
PORT=$(sed -n 's/^Environment=PORT=//p' "$UNIT" 2>/dev/null || true)
if [ -z "$PORT" ]; then for p in $(seq 3100 3199); do if ! ss -ltnH "sport = :$p" | grep -q .; then PORT=$p; break; fi; done; fi
[ -n "$PORT" ] || stop "no free port between 3100 and 3199."

rm -rf "$DIR/app.new"; mkdir "$DIR/app.new"; cp -r "$HERE/public" "$HERE/server.js" "$HERE/package.json" "$DIR/app.new/"; chmod -R a+rX "$DIR"
rm -rf "$DIR/app.old"; if [ -d "$DIR/app" ]; then mv "$DIR/app" "$DIR/app.old"; fi; mv "$DIR/app.new" "$DIR/app"
cat > "$UNIT" <<EOF
# made by wara-wara install.sh
[Unit]
Description=Wara Wara game and multiplayer
After=network.target
[Service]
User=$NAME
WorkingDirectory=$DIR/app
Environment=NODE_ENV=production
Environment=HOST=127.0.0.1
Environment=PORT=$PORT
ExecStart=$NODE $DIR/app/server.js
Restart=always
RestartSec=2
MemoryMax=400M
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
PrivateDevices=yes
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload; systemctl enable "$NAME" >/dev/null 2>&1; systemctl restart "$NAME"
for _ in $(seq 20); do if curl -fsS "http://127.0.0.1:$PORT/health" 2>/dev/null | grep -q wara-wara; then
  say "Wara Wara is running."; say "Reverse Proxy URL:  http://127.0.0.1:$PORT"; echo; exit 0; fi; sleep .5; done
journalctl -u "$NAME" -n 20 --no-pager || true; stop "the game did not start. The lines above say why."
