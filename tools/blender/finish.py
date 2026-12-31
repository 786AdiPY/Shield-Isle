"""Second step: fewer triangles, flat coordinates, baked maps, a small version for far away, and one file for the game."""
import sys,os,json,math; sys.path.insert(0,'/home/claude/blend'); import bpy,bmesh,numpy as np
from lib import METAL,TRIM,CLOTH,CLOTH2,IVORY,FUR,LEATHER,LEATHER2,SOLE,SKIN,PANTS,GEM,HAIR,PLUME
import hairs
HV0,HV1=.864,.97 # the strip of the sheet that holds the painted locks
SIZE=dict(a=int(os.environ.get('SZA','1536')),b=int(os.environ.get('SZB','1536')))
SZ=int(os.environ.get('SZ','1024')); SAMP=int(os.environ.get('SAMP','24')); OUT='/home/claude/blend/out'; os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath='/home/claude/blend/commander.blend'); sc=bpy.context.scene; C=bpy.data.objects
def only(l,act=None):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in l]; bpy.context.view_layer.objects.active=act or l[0]
def tris(o): return sum(len(p.vertices)-2 for p in o.data.polygons)
A=['body','plate','scale']; BB=[o.name for o in C if not o.name.startswith('hi_') and o.type=='MESH' and o.name.split('_')[0] in('helm','sword','shield')]; FACE=[o.name for o in C if o.name.startswith('face_')]
TARGET=dict(body=15000,plate=2300,scale=3000,helm=4200,sword=900,shield=1500,face=300)
for n in A+BB+FACE: # keep the loose locks and bristles as they are, thin out the rest
    o=C[n]; nv=np.array(o['noUV'],bool); vs=set(); 
    for p,k in zip(o.data.polygons,nv):
        if k: vs.update(p.vertices)
    g=o.vertex_groups.new(name='thin'); g.add([i for i in range(len(o.data.vertices)) if i not in vs],1,'ADD'); a=o.data.attributes.new('_NOUV','FLOAT','POINT'); a.data.foreach_set('value',[1. if i in vs else 0. for i in range(len(o.data.vertices))])
    o.vertex_groups.remove(o.vertex_groups['thin']); print(n,tris(o),'tris',flush=True)
PATCH={}  # two plain corners of the picture: polished metal, matt
def unwrap(names,SZ): # every shape already lies flat, in metres. Fit all the pieces on one sheet, as large as they will go
    obs=[C[n] for n in names]; IS=[]
    for o in obs:
        me=o.data; uv=me.uv_layers[0].data; nv=[a.value for a in me.attributes['_NOUV'].data]; rg=[a.value for a in me.attributes['_REGION'].data]; hr=[a.value for a in me.attributes['_HAIR'].data]; par={}
        def find(a):
            while par[a]!=a: par[a]=par[par[a]]; a=par[a]
            return a
        fk=[]
        for p in me.polygons:
            if all(nv[i]>.5 for i in p.vertices):
                r=round(rg[p.vertices[0]])
                if hr[p.vertices[0]]>.5:
                    for li in p.loop_indices: a9,b9=uv[li].uv; uv[li].uv=(a9/4,HV0+(HV1-HV0)*b9)
                    continue
                for li in p.loop_indices: uv[li].uv=((.01 if r in(METAL,TRIM,GEM) else .03),.99)
                continue
            ks=[(me.loops[li].vertex_index,round(uv[li].uv[0],4),round(uv[li].uv[1],4)) for li in p.loop_indices]
            for k in ks: par.setdefault(k,k)
            for k in ks[1:]: par[find(k)]=find(ks[0])
            fk.append((p,ks[0],round(rg[p.vertices[0]])))
        G={}
        for p,k,r in fk: G.setdefault(find(k),[[],r])[0].append(p)
        for ps,r in G.values():
            li=[l for p in ps for l in p.loop_indices]; q=np.array([uv[l].uv[:] for l in li]); a,b=q.min(0),q.max(0); w,h=b-a; k=1.7 if r==SKIN else .75 if r in(PANTS,SOLE,HAIR) else 1.; IS.append([o,li,q-a,w*k,h*k,k])
    for s in IS:
        s.append(s[4]<s[3]); 
        if s[6]: s[3],s[4]=s[4],s[3]    # stand them up
    IS.sort(key=lambda s:-s[4]); mg=4/SZ
    def lay(k,put=False):
        x=y=mg; hh=0
        for s in IS:
            w,h=max(s[3]*k,2/SZ),max(s[4]*k,2/SZ)
            if w+2*mg>1: return False
            if x+w+mg>1: x=mg; y+=hh+mg; hh=0
            if y+h>HV0-.006: return False
            if put: s.append((x,y))
            x+=w+mg; hh=max(hh,h)
        return True
    a,b=.01,4.
    for _ in range(40): m=(a+b)/2; a,b=(m,b) if lay(m) else (a,m)
    lay(a,True); print(len(IS),'pieces,',round(a*SZ),'pixels a metre',flush=True)
    for o,li,q,w,h,k,rot,(x,y) in IS:
        uv=o.data.uv_layers[0].data; q=q*k*a
        for l,(u,v) in zip(li,q): uv[l].uv=(x+v,y+u) if rot else (x+u,y+v)
unwrap(A,SIZE['a']); unwrap(BB,SIZE['b']); print('unwrapped',flush=True)
# ---------- the material that is baked
def material():
    m=bpy.data.materials.new('bake'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; N.clear()
    def n(t,**k): x=N.new('ShaderNode'+t); [setattr(x,a,b) for a,b in k.items()]; return x
    def math_(op,a,b=None,c=None):
        x=n('Math',operation=op); 
        for i,v in enumerate((a,b,c)):
            if v is None: continue
            if isinstance(v,(int,float)): x.inputs[i].default_value=v
            else: L.new(v,x.inputs[i])
        return x.outputs[0]
    at=n('Attribute',attribute_name='_REGION').outputs['Fac']; tc=n('TexCoord').outputs['Object']; is_=lambda *r:__import__('functools').reduce(lambda a,b:math_('ADD',a,b),[math_('COMPARE',at,float(q),.4) for q in r])
    met,trim,lea,clo,sk=is_(METAL),is_(TRIM),is_(LEATHER,LEATHER2,SOLE),is_(CLOTH,CLOTH2,IVORY,PANTS),is_(SKIN); metal=math_('ADD',met,trim)
    hi=n('Attribute',attribute_name='_HI').outputs['Fac']; gold=math_('MULTIPLY',hi,trim); pan=is_(PANTS)
    def noise(s,d=3,r=.55,dist=0.): x=n('TexNoise'); L.new(tc,x.inputs['Vector']); x.inputs['Scale'].default_value=s; x.inputs['Detail'].default_value=d; x.inputs['Roughness'].default_value=r; x.inputs['Distortion'].default_value=dist; return x.outputs['Fac'] if 'Fac' in x.outputs else x.outputs[0]
    def wave2(M): # padded cloth: stitched in upright channels, crossed at a slant
        o=[]
        for r in((0,0,.785),(0,0,-.785)): mp=n('Mapping'); mp.inputs['Rotation'].default_value=(0,.75 if r[2]>0 else -.75,0); L.new(tc,mp.inputs[0]); x=n('TexWave',bands_direction='X',wave_profile='SIN'); L.new(mp.outputs[0],x.inputs['Vector']); x.inputs['Scale'].default_value=7.5; o.append(x.outputs['Fac'])
        return M('MULTIPLY',M('MINIMUM',M('MULTIPLY',o[0],2.5),1.0),M('MINIMUM',M('MULTIPLY',o[1],2.5),1.0))
    def voro(s,f='F1'): x=n('TexVoronoi',feature=f); L.new(tc,x.inputs['Vector']); x.inputs['Scale'].default_value=s; return x.outputs['Distance']
    def wave(s,ax): x=n('TexWave',bands_direction=ax); L.new(tc,x.inputs['Vector']); x.inputs['Scale'].default_value=s; x.inputs['Distortion'].default_value=.6; return x.outputs['Fac']
    stretch=n('Mapping'); L.new(tc,stretch.inputs[0]); stretch.inputs['Scale'].default_value=(30,30,260); stretch.inputs['Rotation'].default_value=(.5,.3,.8); sc1=n('TexNoise'); L.new(stretch.outputs[0],sc1.inputs['Vector']); sc1.inputs['Scale'].default_value=1; scratch=math_('POWER',math_('SUBTRACT',1.0,math_('MULTIPLY',math_('ABSOLUTE',math_('SUBTRACT',sc1.outputs[0],.5)),14.0)),3.0); scratch=math_('MAXIMUM',scratch,0.0)
    bev=n('Bevel',samples=8); bev.inputs[0].default_value=.0045; geo=n('NewGeometry'); dot=n('VectorMath',operation='DOT_PRODUCT'); L.new(bev.outputs[0],dot.inputs[0]); L.new(geo.outputs['Normal'],dot.inputs[1]); edge=math_('MINIMUM',math_('MULTIPLY',math_('SUBTRACT',1.0,dot.outputs['Value']),7.0),1.0)
    ao=n('AmbientOcclusion',samples=8); ao.inputs['Distance'].default_value=.1; aov=math_('POWER',ao.outputs['AO'],.75); mott=noise(9,4); fine=noise(70,3)
    # detail: shade, grime in the hollows, bright worn edges. 0.75 is "as painted"
    wear=math_('MULTIPLY',edge,math_('ADD',math_('MULTIPLY',metal,.26),math_('MULTIPLY',lea,.2))); var=math_('ADD',math_('MULTIPLY',math_('SUBTRACT',mott,.5),math_('ADD',math_('ADD',.16,math_('MULTIPLY',met,.3)),math_('MULTIPLY',lea,.34))),math_('MULTIPLY',math_('SUBTRACT',fine,.5),math_('ADD',.06,math_('MULTIPLY',clo,.2))))
    d=math_('MULTIPLY',math_('ADD',.72,math_('ADD',var,math_('SUBTRACT',wear,math_('MULTIPLY',scratch,math_('MULTIPLY',met,.1))))),math_('ADD',.36,math_('MULTIPLY',aov,.64)))
    rough=math_('ADD',math_('ADD',math_('MULTIPLY',met,.33),math_('MULTIPLY',trim,.27)),math_('ADD',math_('MULTIPLY',lea,.58),math_('ADD',math_('MULTIPLY',clo,.9),math_('MULTIPLY',sk,.55)))); rough=math_('ADD',rough,math_('MULTIPLY',math_('SUBTRACT',1.0,math_('ADD',math_('ADD',metal,lea),math_('ADD',clo,sk))),.8)); rough=math_('ADD',rough,math_('MULTIPLY',math_('SUBTRACT',mott,.45),.42)); rough=math_('SUBTRACT',rough,math_('MULTIPLY',wear,.3)); rough=math_('ADD',rough,math_('MULTIPLY',scratch,math_('MULTIPLY',met,.18)))
    quilt=math_('POWER',math_('MULTIPLY',wave2(math_),1.0),.5); h=math_('ADD',math_('MULTIPLY',pan,math_('MULTIPLY',quilt,2.2)),0.0); h=math_('ADD',h,0.0); h0=h; h=math_('ADD',math_('MULTIPLY',metal,math_('SUBTRACT',math_('MULTIPLY',voro(46,'SMOOTH_F1'),.35),math_('MULTIPLY',scratch,.25))),math_('ADD',math_('MULTIPLY',lea,math_('ADD',math_('MULTIPLY',voro(150),.55),math_('MULTIPLY',mott,.8))),math_('ADD',math_('MULTIPLY',clo,math_('MULTIPLY',math_('ADD',wave(95,'Z'),wave(95,'X')),.35)),math_('MULTIPLY',sk,math_('MULTIPLY',fine,.25)))))
    h=math_('ADD',h,h0); bm=n('Bump'); bm.inputs['Strength'].default_value=.55; bm.inputs['Distance'].default_value=.0022; L.new(h,bm.inputs['Height']); L.new(bev.outputs[0],bm.inputs['Normal']); pr=n('BsdfPrincipled'); L.new(bm.outputs[0],pr.inputs['Normal']); em=n('Emission'); out=n('OutputMaterial'); img=n('TexImage'); N.active=img
    cb=n('CombineColor'); cb.inputs[0].default_value=1; L.new(rough,cb.inputs[1]); L.new(math_('MULTIPLY',metal,math_('ADD',.5,math_('MULTIPLY',gold,.5))),cb.inputs[2]); cd=n('CombineColor'); [L.new(d,cd.inputs[i]) for i in range(3)]
    def use(k,im):
        img.image=im; N.active=img
        if k=='N': L.new(pr.outputs[0],out.inputs[0])
        else: L.new((cd if k=='D' else cb).outputs[0],em.inputs[0]); L.new(em.outputs[0],out.inputs[0])
    return m,use
m,use=material(); sc.render.engine='CYCLES'; sc.cycles.device='CPU'; sc.cycles.use_denoising=False; sc.render.bake.margin=5; sc.render.bake.use_clear=False
for o in C:
    if o.type=='MESH': o.data.materials.clear(); o.data.materials.append(m)
for n in A+BB: # the baked sheet comes from a copy without the loose hair, which would only leave black specks
    q=C[n].copy(); q.data=C[n].data.copy(); q.name='bake_'+n; sc.collection.objects.link(q); b=bmesh.new(); b.from_mesh(q.data); L=b.verts.layers.float['_NOUV']; bmesh.ops.delete(b,geom=[v for v in b.verts if v[L]>.5],context='VERTS'); b.to_mesh(q.data); b.free()
for n in A+BB: # what the detail is taken from: the piece itself, and its engraving laid over it
    q=C['bake_'+n].copy(); q.data=C['bake_'+n].data.copy(); q.name='src_'+n; sc.collection.objects.link(q)
    if 'hi_'+n in C: C['hi_'+n].data.attributes.new('_HI','FLOAT','POINT').data.foreach_set('value',[1.]*len(C['hi_'+n].data.vertices))
sc.render.bake.use_selected_to_active=True; sc.render.bake.cage_extrusion=.0125; sc.render.bake.max_ray_distance=.03
for tag,names in(('a',A),('b',BB)):
    SZ=SIZE[tag]
    for k in 'NDO':
        im=bpy.data.images.new(f'{tag}{k}',SZ,SZ,alpha=False,float_buffer=False); im.colorspace_settings.name='Non-Color'; px=np.zeros((SZ,SZ,4),np.float32); px[:]=(.5,.5,1,1) if k=='N' else (.6,.6,.6,1) if k=='D' else (1,.6,0,1); im.pixels.foreach_set(px.ravel()); use(k,im); sc.cycles.samples=SAMP if k!='N' else 16
        for n in names:
            for o in C:
                if o.type=='MESH': o.hide_render=o.name not in('bake_'+n,'src_'+n,'hi_'+n) and not(n in('plate','scale') and o.name=='bake_body') and not(n=='body' and o.name=='bake_plate')
            l9=[C[x] for x in('src_'+n,'hi_'+n,'bake_'+n) if x in C]; only(l9,C['bake_'+n]); bpy.ops.object.bake(type='NORMAL' if k=='N' else 'EMIT',margin=5,use_clear=False)
        im.pixels.foreach_get(ravel:=np.empty(SZ*SZ*4,np.float32)); q=ravel.reshape(SZ,SZ,4); y0=int(SZ*.98); a,b=int(SZ*.02),int(SZ*.05)
        if k=='N': pass
        elif k=='D': miss=q[...,0]<.02
        else: miss=q[...,0]<.5
        if k!='N':
            from scipy import ndimage as nd; ix=nd.distance_transform_edt(miss,return_distances=False,return_indices=True); q[:]=q[ix[0],ix[1]]; print(k,'filled',int(miss.sum()))
        if k=='D': q[y0:,:b]=(.74,.74,.74,1)
        if k=='O': q[y0:,:a]=(1,.3,.5,1); q[y0:,a:b]=(1,.88,0,1)
        if k=='N': q[y0:,:b]=(.5,.5,1,1)
        y1,y2=int(HV0*SZ),int(HV1*SZ); S9,C9,H9=hairs.strip(SZ,y2-y1)
        if k=='D': q[y1:y2,:,:3]=S9[...,None]
        if k=='O': q[y1:y2]=np.stack([C9,.88*C9,C9*0,C9*0+1],-1)
        if k=='N': q[y1:y2,:,:3]=hairs.normal(H9)
        im.pixels.foreach_set(q.ravel()); im.filepath_raw=f'{OUT}/{tag}{k}.png'; im.file_format='PNG'; im.save(); print('baked',tag,k,flush=True)
for o in list(C):
    if o.type=='MESH' and o.name.split('_')[0] in('bake','src','hi'): bpy.data.objects.remove(o)
# ---------- far away: about a quarter of the triangles
FARR=dict(body=5200,plate=520,scale=520,helm=1000,sword=160,shield=420,face=80)
for n in A+BB+FACE:
    o=C[n]; q=o.copy(); q.data=o.data.copy(); q.name=n+'_far'; sc.collection.objects.link(q)
    if n=='body' or n.startswith('helm'): # two locks of fur in three go
        b=bmesh.new(); b.from_mesh(q.data); L=b.verts.layers.float['_NOUV']; seen=set(); k=0; kill=[]
        for v in b.verts:
            if v in seen or v[L]<.5: continue
            st=[v]; isl=[]; seen.add(v)
            while st: x=st.pop(); isl.append(x); [ (seen.add(y),st.append(y)) for e in x.link_edges for y in[e.other_vert(x)] if y not in seen]
            k+=1
            if k%3: kill+=isl
            else:
                c=sum((x.co for x in isl),__import__('mathutils').Vector())/len(isl)
                for x in isl: x.co=c+(x.co-c)*1.35
        bmesh.ops.delete(b,geom=kill,context='VERTS'); b.to_mesh(q.data); b.free()
    T=tris(q); g=FARR[n.split('_')[0]]
    if T>g: m9=q.modifiers.new('d','DECIMATE'); m9.ratio=g/T; bpy.context.view_layer.objects.active=q; bpy.ops.object.modifier_apply(modifier='d')
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/blend/baked.blend')
