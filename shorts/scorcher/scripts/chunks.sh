#!/bin/bash
# Renders the short in 128-frame chunks (skips finished ones, so a crash only loses one chunk), then joins + muxes.
cd /home/user/rproj
TOTAL=$(node -e 'const c=require("./audio/cues.json");console.log(Math.round(c.end*30)+8)')
mkdir -p out/chunks
for ((a=0; a<TOTAL; a+=128)); do
  b=$((a+127 < TOTAL-1 ? a+127 : TOTAL-1)); f=out/chunks/$(printf %05d $a).mp4
  for try in 1 2 3; do [ -s $f ] && break; node scripts/render.mjs $f.tmp.mp4 1 $a-$b 3 && mv $f.tmp.mp4 $f; done
  echo "chunk $a-$b $( [ -s $f ] && echo ok || echo FAILED )"
done
ls out/chunks/*.mp4 | grep -v tmp | sed "s/^/file '/;s/$/'/;s|file 'out/chunks/|file '|" > out/chunks/list.txt
ffmpeg -y -v error -f concat -safe 0 -i out/chunks/list.txt -c copy out/video_silent.mp4
ffmpeg -y -v error -i out/video_silent.mp4 -i out/audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 256k -shortest out/final.mp4
echo "ALL DONE $(ffprobe -v error -show_entries format=duration -of csv=p=0 out/final.mp4)"
