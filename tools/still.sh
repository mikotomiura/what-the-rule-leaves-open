#!/bin/bash
# 静止絵「深淵」を 4800x3200 で書き出す。使い方: tools/still.sh <押し込める 0〜1> <出力.png>
# Chrome を画面なしで動かす（macOS）。普段使いの設定には触らない
set -eu
[ $# = 2 ] || { sed -n 2p "$0"; exit 1; }
ROOT=$(cd "$(dirname "$0")/.." && pwd); D=$(mktemp -d); trap 'rm -rf "$D"' EXIT
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$D" --use-angle=metal --hide-scrollbars --no-first-run \
  --window-size=1200,800 --force-device-scale-factor=4 --virtual-time-budget=6000 --screenshot="$2" "file://$ROOT/workbench.html?lang=ja#scene=ring&press=$1&still=1" 2>/dev/null
sips -g pixelWidth -g pixelHeight "$2" | tail -2
