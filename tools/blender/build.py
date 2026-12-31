import sys,os,json; sys.path.insert(0,'/home/claude/blend'); from helms import *
random.seed(1); bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
arm=bpy.data.armatures.new('Commander'); rig=bpy.data.objects.new('Commander',arm); sc.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT'); par=[-1,0,1,1,3,1,5,0,7,8,0,10,11,4,6]; tails={0:(0,HIP+.13,0),1:(0,HIP+WAIST+NECK,0),2:(0,HY+.17,.01),4:(SHX,.945,0),6:(-SHX,.945,0),13:(SHX,.86,0),14:(-SHX,.86,0),9:(HX,.03,.16),12:(-HX,.03,.16)}
for i,n in enumerate(BONES):
    b=arm.edit_bones.new(n); b.head=B(REST[i]); b.tail=B(tails.get(i) or REST[i+1]); b.parent=arm.edit_bones[par[i]] if par[i]>=0 else None
bpy.ops.object.mode_set(mode='OBJECT')
OB={}
def head_part(p,x,f):
    f(p,x); c=Vector(HEADC)
    for q in(p,x): q.v=[tuple(c+(Vector(v)-c)*HEADS) for v in q.v]
HI={}
def new(n,f,rigged=False):
    p,x=Part(),Part(); f(p,x); OB[n]=make(n,p,rigged)
    if x.v: h=make('hi_'+n,x); HI[n]=h
    return OB[n]
def body(p,x):
    sg=lambda q:(lambda a:q if a>0 else -q); legs(p,x); [bulk(q,0,sg(HX),0,lambda y:1.0+.17*smooth(.86,.62,y)-.03*smooth(.2,.05,y)) for q in(p,x)]; n=len(p.v),len(x.v); arms(p,x); [bulk(q,k,sg(SHX),0,lambda y:1.+.17*smooth(1.42,1.26,y)-.05*smooth(.96,.9,y)) for q,k in zip((p,x),n)]
    skirt(p,x); upper(p,x); belts(p,x); scabbard(p,x); neck_head(p,x); mantle(p,x)
new('body',body,True); new('plate',torso_plate,True); new('scale',torso_scale,True)
for n,f in HELMS.items(): new('helm_'+n,(lambda f:lambda p,x:head_part(p,x,f))(f))
for i,f in enumerate(SWORDS): new('sword_%d'%i,(lambda f:lambda p,x:f(p))(f))
for k in OUT: a,b=Part(),Part(); shield(k,a,b); OB['shield_'+k]=make('shield_'+k,a); OB['face_'+k]=make('face_'+k,b)
for n,o in OB.items(): print(n,len(o.data.vertices),'v',sum(len(p.vertices)-2 for p in o.data.polygons),'tris')
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/blend/commander.blend')
