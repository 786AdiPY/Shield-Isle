"""Third step: one small binary for the game. 24 bytes a corner."""
import sys,json,struct,numpy as np; sys.path.insert(0,'/home/claude/blend'); import bpy; from PIL import Image; from model import HY,HAIR
bpy.ops.wm.open_mainfile(filepath='/home/claude/blend/menbaked.blend')
with bpy.data.libraries.load('/home/claude/blend/archbaked.blend') as (src,dst): dst.objects=[n for n in src.objects if n[:4] in('arch','ahel','abow','aarr')]
for o in dst.objects: bpy.context.scene.collection.objects.link(o)
with bpy.data.libraries.load('/home/claude/blend/baked.blend') as (src,dst): dst.objects=[n for n in src.objects if n.endswith('_far') and n.split('_')[0] in('helm','sword','shield','face') and n not in('helm_roman_far','sword_0_far','shield_heater_far','face_heater_far')]
for o in dst.objects:
    bpy.context.scene.collection.objects.link(o); b=o.name[:-4]; T=sum(len(p.vertices)-2 for p in o.data.polygons)
    for x,k in(('_mid',.42),('_low',.15)):
        q=o.copy(); q.data=o.data.copy(); q.name=b+x; bpy.context.scene.collection.objects.link(q); m=q.modifiers.new('d','DECIMATE'); m.ratio=max(k,14/T); bpy.context.view_layer.objects.active=q; bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.ops.object.modifier_apply(modifier='d')
    o.name=b+'_near'
# thinning out leaves crooked normals behind: work them out again
for o in list(bpy.data.objects):
    if o.type=='MESH' and not ((o.name.startswith('man') or o.name.startswith('archer')) and o.name.endswith('_near')) and (not o.name.endswith('_near') or o.name[0] in 'ma') and o.name[-5:] in('_near','_mid','_low') or o.type=='MESH' and o.name[-4:] in('_mid','_low'):
        bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        if o.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
        import bmesh; b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.dissolve_degenerate(b,edges=b.edges[:],dist=1e-5); b.to_mesh(o.data); b.free(); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); o.data.set_sharp_from_angle(angle=.9)
# the laurel of Rome, leaf by leaf, in plain gold
from lib import *
import math
s9=open('/home/claude/blend/men.py').read(); exec(s9[s9.index('def leaf9('):s9.index('CUR=.40')]); exec(s9[s9.index('CUR=.40'):s9.index('def scutum(')]); exec([l for l in s9.split('\n') if l.startswith('SHR=.62')][0])
class Leafy(Part):
    def __init__(s,m): super().__init__(); s.m=m
def few(m):
    g=dict(globals()); src=s9[s9.index('def leaf9('):s9.index('CUR=.40')].replace('m=7','m=%d'%m).replace('.0053','.0062').replace('.0066','.0085').replace('x.add(V,F,TRIM,0)','x.add(V,F,TRIM,0,nouv=True,tone=1.05)'); exec(src,g); return g['laurel']
for nm,S,a in(('mlaurel',SHS,(.128,.21,.02)),('mlaurels',SCS,(.165,.215,.0,1.2))):
    for suf,m in(('_near',6),('_mid',4),('_low',3)):
        p=Part(); few(m)(p,S,*a); o=make(nm+suf,p); o.data.uv_layers[0].data.foreach_set('uv',[.01,.99]*len(o.data.loops))
for suf in('_near','_mid','_low'):
    p=Part(); [p.put(tube([(0,s*.625,-.022),(0,s*.001,-.022)],.0028 if suf=='_near' else .004,3),IVORY,0,nouv=True,tone=.8) for s in(-1,1)]; o=make('astring'+suf,p); o.data.uv_layers[0].data.foreach_set('uv',[.03,.99]*len(o.data.loops))
G='/home/claude/game/hero/'; import os; os.makedirs(G,exist_ok=True)
buf=bytearray(); head={}; S=12000 # one metre in the position numbers, so he may be 2.7 tall
for o in bpy.data.objects:
    if o.type!='MESH': continue
    me=o.data; me.calc_loop_triangles(); nl=len(me.loops); vi=np.empty(nl,int); me.loops.foreach_get('vertex_index',vi); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3).copy(); HB=[g.index for g in o.vertex_groups if g.name=='head']; co[:,2]+=.066 if o.name[:4] in('helm','mhel','ahel') else np.array([.026*sum(x.weight for x in v.groups if x.group==HB[0]) for v in me.vertices],np.float32) if HB else 0; no=np.empty(nl*3,np.float32); me.corner_normals.foreach_get('vector',no); no=no.reshape(-1,3); uv=np.empty(nl*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
    if o.name.startswith('face_'): p=co[vi]; uv=np.stack([.5+p[:,0]/.9,.5+p[:,2]/1.2],1)
    rg=np.empty(len(co),np.float32); me.attributes['_REGION'].data.foreach_get('value',rg); co[:,2]-=.04*(((np.round(rg)==HAIR)|('kabuto' in o.name)&(np.hypot(co[:,0],co[:,1]+.012)<.126))&(co[:,2]<HY+.09 if 'kabuto' not in o.name else co[:,2]<1.706+.066)) if o.name[:4] in('helm','mhel','ahel') else 0; co[:,1]-=.05*((np.round(rg)>1.5)&(co[:,1]>.266)&(co[:,2]>.85)) if o.name[:6]=='archer' else 0; tn=np.empty(len(co),np.float32); me.attributes['_TONE'].data.foreach_get('value',tn)
    sk=np.zeros((len(co),4),np.uint8)
    st=np.zeros(len(co),np.float32); a9=me.attributes.get('_STR')
    if a9 and (o.name.startswith('man') or o.name.startswith('archer')): a9.data.foreach_get('value',st)
    if o.vertex_groups:
        for v in me.vertices:
            g=sorted([(x.weight,x.group) for x in v.groups if x.weight>.004],reverse=True)[:2] or [(1,0)]; t=sum(x[0] for x in g); sk[v.index]=[g[0][1],g[1][1] if len(g)>1 else 0,0,round(255*(g[1][0]/t if len(g)>1 else 0))]
    sk[:,2]=np.clip(np.round(st*255),0,255)
    P=np.round(np.stack([co[:,0],co[:,2],-co[:,1]],1)*S).astype(np.int16)[vi]; N=np.clip(np.round(np.stack([no[:,0],no[:,2],-no[:,1]],1)*127),-127,127).astype(np.int8); U=np.clip(np.round(uv*65535),0,65535).astype(np.uint16)
    rec=np.zeros(nl,dtype=[('p','<i2',3),('r','u1'),('t','u1'),('n','i1',3),('x','i1'),('u','<u2',2),('s','u1',4)]); rec['p']=P; rec['r']=np.round(rg[vi]); rec['t']=np.clip(np.round(tn[vi]*128),0,255); rec['n']=N; rec['u']=U; rec['s']=sk[vi]
    uq,inv=np.unique(rec,return_inverse=True); tri=np.empty(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('loops',tri); ix=inv[tri].astype(np.uint16); assert len(uq)<65536
    while len(buf)%4: buf.append(0)
    a=len(buf); buf+=uq.tobytes(); b=len(buf); buf+=ix.tobytes(); head[o.name]=[a,len(uq),b,len(ix)]
import base64; open(G+'men.json','w').write(json.dumps({'about':'Shapes of the soldiers, exported from Blender. list: for each piece the start and number of corners, then of triangle corners. data: 20 bytes a corner, base64.','list':head,'data':base64.b64encode(bytes(buf)).decode()},separators=(',',':')))
for t in 'cd':
    D,O,N=[np.array(Image.open(f'/home/claude/blend/out/{t}{k}.png').convert('RGB')) for k in 'DON']; Image.fromarray(np.stack([D[...,0],O[...,1],O[...,2]],2)).save(G+f'{t}-paint.webp',quality=90,method=6); Image.fromarray(N).save(G+f'{t}-normal.webp',quality=90,method=6)
print({k:(v[1],v[3]//3) for k,v in head.items()}); [print(f,os.path.getsize(G+f)//1024,'KB') for f in os.listdir(G)]
