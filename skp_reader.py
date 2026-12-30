"""Read-only SketchUp C API adapter. Run in an isolated process per import."""
import ctypes as C
import sys, os, json, struct, functools
from pathlib import Path
import site
if sys.flags.isolated:
    sys.path.append(site.getusersitepackages())
import numpy as np

Ref, N, addr = C.c_void_p, C.c_size_t, C.byref
Point = C.c_double * 3
LIMIT = 10_000_000  # total vertices including all copies
dlls = sorted(Path(os.environ["ProgramFiles"],"SketchUp").glob("SketchUp 20*/SketchUp/SketchUpAPI.dll"),reverse=True)
if not dlls: sys.exit("NO_SDK")
dll_dir = os.add_dll_directory(str(dlls[0].parent))
su = C.CDLL(str(dlls[0]))
def check(rc):
    if rc: raise ValueError("SketchUp API %s" % rc)

def ref(fn, obj):
    out = Ref()
    check(fn(obj, addr(out)))
    return out

def items(obj, kind, owner='SUEntities'):
    extra = (False,) if kind=='Edges' else ()
    n = N()
    check(getattr(su,owner+'GetNum'+kind)(obj,*extra,addr(n)))
    if not n.value: return
    if n.value>LIMIT: raise MemoryError
    buf = (Ref*n.value)()
    check(getattr(su,owner+'Get'+kind)(obj,*extra,n,buf,addr(n)))
    for i in range(n.value): yield Ref(buf[i])

def name(fn,obj,limit=240):
    s=Ref()
    check(su.SUStringCreate(addr(s)))
    try:
        if fn(obj,addr(s)): return ''
        n=N()
        check(su.SUStringGetUTF8Length(s,addr(n)))
        buf=C.create_string_buffer(n.value+1)
        check(su.SUStringGetUTF8(s,N(len(buf)),buf,addr(n)))
        return buf.value.decode('utf8','replace')[:limit]
    finally: su.SUStringRelease(addr(s))

def flag(fn,obj):
    b=C.c_bool()
    return not fn(obj,addr(b)) and b.value

@functools.lru_cache(None)
def layer_info(key):
    layer=Ref(key)
    return name(su.SULayerGetName,layer),flag(su.SULayerGetVisibility,layer)

def layer(e):
    l=Ref()
    if su.SUDrawingElementGetLayer(e,addr(l)): return ('',True)
    return layer_info(l.value)

def visible(e):
    return not flag(su.SUDrawingElementGetHidden,e) and layer(e)[1]

@functools.lru_cache(None)
def color(key):
    rgba=(C.c_ubyte*4)()
    return bytes(rgba) if not su.SUMaterialGetColor(Ref(key),addr(rgba)) else bytes((207,204,196,255))

def paint(obj,fallback,face=False):
    mat=Ref()
    fn=su.SUFaceGetFrontMaterial if face else su.SUDrawingElementGetMaterial
    if not fn(obj,addr(mat)) and mat.value: return color(mat.value)
    return fallback

def point(vertex):
    xyz=Point()
    check(su.SUVertexGetPosition(vertex,addr(xyz)))
    return tuple(xyz)

def triangles(face):
    helper=Ref()
    if su.SUMeshHelperCreate(addr(helper),face): return None
    try:
        nv,nt,out=N(),N(),N()
        check(su.SUMeshHelperGetNumVertices(helper,addr(nv)))
        check(su.SUMeshHelperGetNumTriangles(helper,addr(nt)))
        if not nt.value: return None
        if max(nv.value,nt.value*3)>LIMIT: raise MemoryError
        verts=(Point*nv.value)()
        ids=(N*(nt.value*3))()
        check(su.SUMeshHelperGetVertices(helper,nv,verts,addr(out)))
        check(su.SUMeshHelperGetVertexIndices(helper,N(len(ids)),ids,addr(out)))
        return np.ctypeslib.as_array(verts)[np.ctypeslib.as_array(ids)]
    finally: su.SUMeshHelperRelease(addr(helper))

def value(d,key,limit=240):
    v=Ref()
    check(su.SUTypedValueCreate(addr(v)))
    try:
        if su.SUAttributeDictionaryGetValue(d,key.encode(),addr(v)): return None
        typ=C.c_int()
        check(su.SUTypedValueGetType(v,addr(typ)))
        for f,t in [(su.SUTypedValueGetDouble,C.c_double),(su.SUTypedValueGetInt32,C.c_int)]:
            num=t()
            if not f(v,addr(num)): return num.value
        return name(su.SUTypedValueGetString,v,limit)
    finally: su.SUTypedValueRelease(addr(v))

def bim(obj):
    result={}
    for d in items(obj,'AttributeDictionaries','SUEntity'):
        group=name(su.SUAttributeDictionaryGetName,d)
        if group=='AISu_Lam':
            for k in ('count','total_mm'):
                v=value(d,k)
                if isinstance(v,(int,float)):result['lam_'+k]=v
        if group=='AISu_Ngoi':
            try:
                stats=json.loads(value(d,'stats_json',1_000_000))
                for k in ('buy','cut','reused'):
                    if type(stats.get(k)) is int:result['tile_'+k]=stats[k]
            except (ValueError,TypeError,AttributeError):pass
        if group!='AISuBuild':continue
        for k in 'type level_id level base_z top_z h width height length thickness b d area rc_vol steps riser tread cg_w_phubi cg_h_phubi cnk_w_phubi cnk_h_phubi cnk_nhom stair_type vat_lieu_ten'.split():
            v=value(d,k)
            if v is not None: result[k]=v
        params=value(d,'cg_params_json')
        if params:
            try:result['preset']=json.loads(params).get('preset_id')
            except (ValueError,AttributeError):pass
    return result

def layout(model):
    if not hasattr(su,'SUModelGetNumAttributeDictionaries'): return []
    for d in items(model,'AttributeDictionaries','SUModel'):
        if name(su.SUAttributeDictionaryGetName,d)!='AISuLayout_Sets2': continue
        try:
            data=json.loads(value(d,'json',1_000_000))
            active=next(s for s in data['sets'] if s['id']==data['current'])
            above=below=float(active.get('base',0))
            result=[]
            for level in active['levels']:
                height=float(level['height'])
                if level.get('under'):
                    below-=height
                    z=below
                else:
                    z=above
                    above+=height
                if np.isfinite(z):
                    result.append(dict(id=str(level['id']),name=str(level['name'])[:240],z=z))
            return result
        except (TypeError,ValueError,AttributeError,KeyError,StopIteration,RecursionError):
            return []
    return []

def read(model,scene,dest):
    scenes=list(items(model,'Scenes','SUModel'))
    if scene>=0:
        if scene>=len(scenes): raise ValueError("scene")
        check(su.SUSceneActivate(scenes[scene]))
    meta={'levels':layout(model),'bim':{},'scenes':[name(su.SUSceneGetName,s) for s in scenes],'parts':[]}
    camera=ref(su.SUModelGetCamera,model)
    eye,target,up=Point(),Point(),Point()
    if not su.SUCameraGetOrientation(camera,addr(eye),addr(target),addr(up)):
        meta['camera']=[list(eye),list(target),list(up)]
    buf=bytearray()
    # Keep local coordinates until the per-instance transform is applied.
    cache={}
    visits=total=0
    def geometry(ents,mat):
        nonlocal total
        key=(ents.value,mat)
        if key in cache: return cache[key]
        faces,edges={},[]
        for f in items(ents,'Faces'):
            if not visible(f): continue
            tri=triangles(f)
            if tri is not None:
                total+=len(tri)
                if total>LIMIT: raise MemoryError
                faces.setdefault(paint(f,mat,True),[]).append(tri)
        for e in items(ents,'Edges'):
            if not visible(e) or flag(su.SUEdgeGetSoft,e): continue
            edges.extend([point(ref(su.SUEdgeGetStartVertex,e)),point(ref(su.SUEdgeGetEndVertex,e))])
            total+=2
            if total>LIMIT: raise MemoryError
        data=[(np.concatenate(v),k) for k,v in faces.items()]
        if edges: data.append((np.array(edges),None))
        cache[key]=data
        return data

    def walk(ents,transform,mat,depth,title,tag,rootid=0):
        nonlocal visits
        visits+=1
        if depth>80 or visits>200000: raise MemoryError
        for verts,rgba in geometry(ents,mat):
            if len(buf)+len(verts)*12>LIMIT*12: raise MemoryError
            pos=(verts @ transform[:3,:3].T + transform[:3,3])*0.0254
            if not np.isfinite(pos).all(): continue
            info=meta['bim'].get(rootid)
            if info and len(pos) and not info.get('level_id') and not info.get('level'):
                z=round(float(pos[:,2].min())*1000,2)
                info['z_mm']=min(z,info.get('z_mm',z))
            buf.extend(pos.astype('<f4').tobytes())
            meta['parts'].append([title,tag,len(verts),list(rgba) if rgba else None,rootid])
        for kind,pre in [('Groups','SUGroup'),('Instances','SUComponentInstance')]:
            for child in items(ents,kind):
                if not visible(child): continue
                matrix=(C.c_double*16)()
                check(getattr(su,pre+'GetTransform')(child,addr(matrix)))
                tr=np.ctypeslib.as_array(matrix).reshape(4,4).T
                if abs(tr[3,3])<1.e-12: continue
                if kind=='Groups':
                    inner=ref(su.SUGroupGetEntities,child)
                else:
                    definition=ref(su.SUComponentInstanceGetDefinition,child)
                    inner=ref(su.SUComponentDefinitionGetEntities,definition)
                label=title
                if depth==0:
                    label=name(getattr(su,pre+'GetName'),child)
                    if not label and kind=='Instances': label=name(su.SUComponentDefinitionGetName,definition)
                    label=label or ('Nhóm ' if kind=='Groups' else 'Thành phần ')+str(visits)
                ident=rootid
                if depth==0:
                    pid=C.c_int64()
                    ident='r'+str(visits) if su.SUEntityGetPersistentID(child,addr(pid)) or not pid.value else str(pid.value)
                    x=tr[:3,:3]/tr[3,3]
                    if np.allclose(x.T@x,np.eye(3),atol=1e-6):
                        info=bim(child)
                        if info:meta['bim'][ident]=info
                walk(inner,transform @ (tr/tr[3,3]),paint(child,mat),depth+1,label,tag if depth else layer(child)[0],ident)

    walk(ref(su.SUModelGetEntities,model),np.eye(4),bytes([215,211,202,255]),0,'Hình học rời','Layer0')
    if not buf: sys.exit('EMPTY')
    header=json.dumps(meta,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    with open(dest,'wb') as out:
        out.write(struct.pack('<I',len(header)))
        out.write(header)
        out.write(buf)

if __name__=='__main__':
    su.SUInitialize()
    m=Ref()
    try:
        check(su.SUModelCreateFromFile(addr(m),os.path.abspath(sys.argv[1]).encode('utf8')))
        read(m,int(sys.argv[3]),sys.argv[2])
    except MemoryError: sys.exit('TOO_BIG')
    finally:
        if m.value: su.SUModelRelease(addr(m))
        su.SUTerminate()
