"""Third step for the cavalry: one small binary for the game. 20 bytes a corner."""
import sys,json,struct,numpy as np; sys.path.insert(0,'/home/claude/blend'); import bpy,bmesh; from PIL import Image
bpy.ops.wm.open_mainfile(filepath='/home/claude/blend/cavbaked.blend')
with bpy.data.libraries.load('/home/claude/blend/cav.blend') as (src,dst): dst.objects=['hmark']
m9=dst.objects[0]; bpy.context.scene.collection.objects.link(m9); m9.name='hmark_near'; q=m9.copy(); q.data=m9.data.copy(); q.name='hmark_mid'; bpy.context.scene.collection.objects.link(q); m=q.modifiers.new('d','DECIMATE'); m.ratio=.3; bpy.context.view_layer.objects.active=q; bpy.ops.object.select_all(action='DESELECT'); q.select_set(True); bpy.ops.object.modifier_apply(modifier='d')
for o in list(bpy.data.objects):
    if o.type=='MESH' and o.name[-4:] in('_mid','_low') and o.name[:5]!='hmark':
        bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        if o.data.has_custom_normals: bpy.ops.mesh.customdata_custom_splitnormals_clear()
        b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.dissolve_degenerate(b,edges=b.edges[:],dist=1e-5); b.to_mesh(o.data); b.free(); o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); o.data.set_sharp_from_angle(angle=.9)
for o in list(bpy.data.objects):
    if o.name in('horse','caprs','knight','hlance'): bpy.data.objects.remove(o)
G='/home/claude/game/hero/'; import os; os.makedirs(G,exist_ok=True)
buf=bytearray(); head={}; S=12000 # one metre in the position numbers, so he may be 2.7 tall
for o in bpy.data.objects:
    if o.type!='MESH': continue
    me=o.data; me.calc_loop_triangles(); nl=len(me.loops); vi=np.empty(nl,int); me.loops.foreach_get('vertex_index',vi); co=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',co); co=co.reshape(-1,3).copy(); no=np.empty(nl*3,np.float32); me.corner_normals.foreach_get('vector',no); no=no.reshape(-1,3); uv=np.empty(nl*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
    pass
    rg=np.empty(len(co),np.float32); me.attributes['_REGION'].data.foreach_get('value',rg); tn=np.empty(len(co),np.float32); me.attributes['_TONE'].data.foreach_get('value',tn)
    sk=np.zeros((len(co),4),np.uint8)
    st=np.zeros(len(co),np.float32); a9=me.attributes.get('_STR')
    if a9: a9.data.foreach_get('value',st)
    if o.vertex_groups:
        for v in me.vertices:
            g=sorted([(x.weight,x.group) for x in v.groups if x.weight>.004],reverse=True)[:2] or [(1,0)]; t=sum(x[0] for x in g); sk[v.index]=[g[0][1],g[1][1] if len(g)>1 else 0,0,round(255*(g[1][0]/t if len(g)>1 else 0))]
    sk[:,2]=np.clip(np.round(st*255),0,255)
    P=np.round(np.stack([co[:,0],co[:,2],-co[:,1]],1)*S).astype(np.int16)[vi]; N=np.clip(np.round(np.stack([no[:,0],no[:,2],-no[:,1]],1)*127),-127,127).astype(np.int8); U=np.clip(np.round(uv*65535),0,65535).astype(np.uint16)
    rec=np.zeros(nl,dtype=[('p','<i2',3),('r','u1'),('t','u1'),('n','i1',3),('x','i1'),('u','<u2',2),('s','u1',4)]); rec['p']=P; rec['r']=np.round(rg[vi]); rec['t']=np.clip(np.round(tn[vi]*128),0,255); rec['n']=N; rec['u']=U; rec['s']=sk[vi]
    uq,inv=np.unique(rec,return_inverse=True); tri=np.empty(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('loops',tri); ix=inv[tri].astype(np.uint16); assert len(uq)<65536
    while len(buf)%4: buf.append(0)
    a=len(buf); buf+=uq.tobytes(); b=len(buf); buf+=ix.tobytes(); head[o.name]=[a,len(uq),b,len(ix)]
import base64; open(G+'cav.json','w').write(json.dumps({'about':'Shapes of the horse and its rider, exported from Blender. list: for each piece the start and number of corners, then of triangle corners. data: 20 bytes a corner, base64.','list':head,'data':base64.b64encode(bytes(buf)).decode()},separators=(',',':')))
for t in 'e':
    D,O,N=[np.array(Image.open(f'/home/claude/blend/out/{t}{k}.png').convert('RGB')) for k in 'DON']; Image.fromarray(np.stack([D[...,0],O[...,1],O[...,2]],2)).save(G+f'{t}-paint.webp',quality=86,method=6); Image.fromarray(N).save(G+f'{t}-normal.webp',quality=86,method=6)
print({k:(v[1],v[3]//3) for k,v in head.items()}); [print(f,os.path.getsize(G+f)//1024,'KB') for f in os.listdir(G)]
