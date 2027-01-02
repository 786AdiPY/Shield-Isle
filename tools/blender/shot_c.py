import sys; sys.path.insert(0,'/home/claude/blend'); import bpy,math
from mathutils import Vector
src=open('/home/claude/blend/shot_a.py').read(); sys.argv=['x','/home/claude/blend/cav.blend']+sys.argv[1:]
a,b=src.split("if kind=='turn'")[0],0
a=a.replace("1/17","1/20").replace(".5/17",".5/20").replace("len(e)<17","len(e)<20").replace("range(17)","range(20)").replace("k/17","k/20").replace("p,c,'#fdf8ee','#2a1c18','#4a2f20','#a8604f',c]","p,c,'#fdf8ee','#2a1c18','#4a2f20','#a8604f',c,'#7d4a2a','#dcb988','#2c231d']").replace("(0,.85),(0,.5),(0,.6)]","(0,.85),(0,.5),(0,.6),(0,.55),(0,.7),(0,.6)]")
exec(a)
names=sys.argv[5].split(',') if len(sys.argv)>5 else ['horse','caprs','knight','hlance']
def pm(x,ry,only=names):
    m=mat(0); R=bpy.data.objects.new('r',None); sc.collection.objects.link(R); R.location=(x,0,0); R.rotation_euler[2]=ry
    for n in only:
        for n in(n,'hi_'+n):
            if n not in bpy.data.objects: continue
            s=bpy.data.objects[n]; o=bpy.data.objects.new(n+'x',s.data.copy()); sc.collection.objects.link(o); o.parent=R; o.data.materials.clear(); o.data.materials.append(m)
            if 'hlance' in n: o.location=(-.42,-.1,1.25); o.rotation_euler=(.12,0,0)
if kind=='turn': [pm((i-2)*2.5,a) for i,a in enumerate([0,-.8,-1.57,-2.4,3.14])]; cam((0,-17,1.9),(0,0,1.2),50); sc.render.resolution_x,sc.render.resolution_y=1800,480
elif kind=='side': pm(0,-1.57); cam((0,-8,1.6),(0,0,1.25),62); sc.render.resolution_x,sc.render.resolution_y=1100,1000
elif kind=='q': pm(-1.4,-.7); pm(1.5,2.4); cam((0,-9,2.0),(0,0,1.25),58); sc.render.resolution_x,sc.render.resolution_y=1700,960
elif kind=='top': pm(-.75,-.6); cam((0,-6,2.4),(-.35,0,2.05),105); sc.render.resolution_x,sc.render.resolution_y=1100,900
elif kind=='head': pm(0,-1.2); cam((0,-6,1.9),(1.0,0,1.72),120); sc.render.resolution_x,sc.render.resolution_y=900,800
sc.render.filepath=OUT; sc.render.image_settings.file_format='PNG'; bpy.ops.render.render(write_still=True)
