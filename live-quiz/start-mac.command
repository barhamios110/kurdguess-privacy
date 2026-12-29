#!/bin/bash
cd "$(dirname "$0")" || exit
if ! command -v node >/dev/null; then
  echo "Node.js is not installed. Install it from https://nodejs.org and open this file again."
  open https://nodejs.org; exit
fi
[ -d node_modules ] || npm install
(sleep 2; open http://localhost:3000) &
echo "Keep this window open while you play. Close it to stop the game."
node server.js
