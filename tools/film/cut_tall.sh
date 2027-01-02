set -e
enc="-c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -r 30 -video_track_timescale 30000 -color_primaries bt709 -color_trc bt709 -colorspace bt709"
day="huesaturation=saturation=-0.32:colors=g+y:strength=1,colorbalance=rs=-.05:bs=.07:rh=.06:bh=-.05,curves=all='0/0 .22/.12 .55/.5 .85/.86 1/.97',vignette=PI/5.2"
eve="colorbalance=rs=-.03:bs=.05:rh=.04:bh=-.03,curves=all='0/0 .22/.16 .55/.6 .85/.92 1/1',vignette=PI/5.4"
end="null"
g(){ ffmpeg -v error -y -i $1_tall.raw.mp4 -vf "$2,$end,$3,format=yuv420p" $enc $1_tall.tmp.mp4 && mv $1_tall.tmp.mp4 $1_tall.cut.mp4; }
g cry  "$day" "fade=t=in:s=3:n=21"
g gate "$day" "fade=t=in:s=0:n=5"
g port "$day" "fade=t=in:s=0:n=5"
g wall "$eve" "fade=t=in:s=0:n=7,fade=t=out:s=41:n=21"
for s in cry gate port wall; do echo "file ${s}_tall.cut.mp4"; done > list_tall.txt
ffmpeg -v error -y -f concat -i list_tall.txt -i ../cry/score.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -t 10 Sword-Isles-reel.tmp.mp4 && mv Sword-Isles-reel.tmp.mp4 Sword-Isles-reel.mp4
