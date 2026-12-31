set -e
enc="-c:v libx264 -crf 19 -preset veryfast -pix_fmt yuv420p -r 30 -video_track_timescale 30000 -color_primaries bt709 -color_trc bt709 -colorspace bt709"
day="huesaturation=saturation=-0.32:colors=g+y:strength=1,colorbalance=rs=-.05:bs=.07:rh=.06:bh=-.05,curves=all='0/0 .22/.12 .55/.5 .85/.86 1/.97',vignette=PI/5.2"
eve="colorbalance=rs=-.03:bs=.05:rh=.04:bh=-.03,curves=all='0/0 .22/.16 .55/.6 .85/.92 1/1',vignette=PI/5.4"
end="drawbox=0:0:iw:131:black:fill,drawbox=0:ih-131:iw:131:black:fill"
g(){ ffmpeg -v error -y -i $1.raw.mp4 -vf "$2,$end,$3,format=yuv420p" $enc $1.tmp.mp4 && mv $1.tmp.mp4 $1.cut.mp4; }
g cry  "$day" "fade=t=in:s=3:n=21"
g gate "$day" "fade=t=in:s=0:n=5"
g port "$day" "fade=t=in:s=0:n=5"
g wall "$eve" "fade=t=in:s=0:n=7,fade=t=out:s=41:n=21"
for s in cry gate port wall; do echo "file $s.cut.mp4"; done > list.txt
ffmpeg -v error -y -f concat -i list.txt -i ../cry/score.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart -t 10 Shield-Isles-trailer.tmp.mp4 && mv Shield-Isles-trailer.tmp.mp4 Shield-Isles-trailer.mp4
