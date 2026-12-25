#!/bin/bash
# 記事に添える音の例 6 本を media/audio/ に書く。records/v0 の 1 秒の音（ちょうど 44 周期）を 4 回つなぎ、両端 20 ms だけ滑らかにする
# 深い面は、同じ尺度でも 1 枚ごとでも grid-01024 と同じ波形なので、書き出しの例は浅い面の 2 本だけにする
set -eu
cd "$(dirname "$0")/.."; O=media/audio; mkdir -p "$O"; i=1
for p in grid-00032:grid-32 grid-00512:grid-512 grid-01024:grid-1024-deep round-on:grid-1024-rounded export-common-shallow:shallow-common-scale export-each-shallow:shallow-per-image-scale; do
  n=$(ffprobe -v error -show_entries stream=duration_ts -of csv=p=0 "records/v0/${p%%:*}.wav"); [ "$n" = 48000 ] || { echo "${p%%:*}.wav が 1 秒でない: $n" >&2; exit 1; }
  ffmpeg -y -loglevel error -stream_loop 3 -i "records/v0/${p%%:*}.wav" -af "afade=t=in:d=0.02,afade=t=out:st=3.98:d=0.02" -c:a pcm_s16le "$O/audio$i-${p##*:}.wav"; i=$((i+1)); done
