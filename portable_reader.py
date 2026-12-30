"""Read a modern SKP into the same scene packet as the desktop C API."""
import json
import site
import re
import struct
import sys
import unicodedata
import zipfile
from pathlib import Path

if __name__ == '__main__' and sys.platform == 'linux':
    import resource
    for kind, limit in [(resource.RLIMIT_AS, 1800 << 20), (resource.RLIMIT_CPU, 78),
                        (resource.RLIMIT_FSIZE, 96 << 20)]:
        resource.setrlimit(kind, (limit, limit))

if sys.flags.isolated and sys.platform == 'win32':
    sys.path.append(site.getusersitepackages())

import mapbox_earcut
import numpy as np
import skppy
import skppy.parser.scenes_parser as scenes
import skppy.parser.attributes as attrs

KEYS = set('type level_id level base_z top_z h width height length thickness b d area rc_vol steps riser tread cg_w_phubi cg_h_phubi cnk_w_phubi cnk_h_phubi cnk_nhom'.split())


def references(records, tag):
    # skppy 0.10.0 treats each TLV as a single id, but SketchUp also packs
    # multiple length-prefixed little-endian IDs into the same field.
    out = []
    for value in records.get(tag, []):
        i = 0
        while i < len(value):
            n = value[i]
            i += 1
            if n > 8 or i + n > len(value):
                raise ValueError('scene references')
            out.append(int.from_bytes(value[i:i+n], 'little'))
            i += n
    return out


scenes._scene_reference_ids = references


_typed = attrs._parse_typed_entry
_root = attrs.parse_attribute_dictionary_root


def typed(key, flags, value):
    entry = _typed(key, flags, value)
    # SketchUp stores signed Int32 values as a fixed width field (0x38A7).
    if len(value) == 10 and value[:2] == b'\xa7\x38':
        entry.int_value = int.from_bytes(value[6:], 'little', signed=True)
    return entry


def dictionaries(payload):
    # A record can hold multiple dictionary data sections, e.g. SU_InstanceSet
    # followed by AISu_Cua and AISuBuild. Preserve each, including level sets.
    result = []
    for tag, rec in attrs.iter_records(payload):
        if tag == attrs.TlvTag.ATTR_DICT_RECORD:
            for kind, value in attrs.iter_records(rec):
                if kind == attrs.TlvTag.ATTR_DICT_DATA:
                    result.extend(_root(struct.pack('<HIHI', tag, len(value)+6, kind, len(value))+value))
    return result


attrs._parse_typed_entry = typed
attrs.parse_attribute_dictionary_root = dictionaries


def layout(raw):
    # Model dictionaries may follow ModelProperties in a separate block.
    start = raw.rfind(b'\xb4\x36\x10\x00\x00\x00AISuLayout_Sets2')
    if start < 0:
        return []
    i = raw.find(b'json\xa4\x38', start, start+96)
    if i < 0 or raw[i+10:i+12] != b'\xad\x38':
        raise ValueError('layout')
    length = int.from_bytes(raw[i+12:i+16], 'little')
    if length > 1_000_000:
        raise ValueError('layout')
    data = json.loads(raw[i+16:i+16+length])
    active = next(s for s in data['sets'] if s['id'] == data['current'])
    above = below = float(active.get('base', 0))
    levels = []
    for level in active['levels']:
        h = float(level['height'])
        if level.get('under'):
            below -= h
            z = below
        else:
            z = above
            above += h
        levels.append(dict(id=str(level['id']), name=str(level['name'])[:240], z=z))
    return levels


def bim(dicts):
    info = {}
    for d in dicts:
        if d.name == 'AISu_Lam':
            for a in d.entries:
                if a.key in ('count', 'total_mm') and a.value_type in (0, 1):
                    info['lam_'+a.key] = a.int_value if not a.value_type else a.float_value
        if d.name == 'AISu_Ngoi':
            for a in d.entries:
                if a.key == 'stats_json':
                    try:
                        stats = json.loads(a.string_value)
                        for k in ('buy', 'cut', 'reused'):
                            if type(stats.get(k)) is int:
                                info['tile_'+k] = stats[k]
                    except (ValueError, AttributeError):
                        pass
        if d.name != 'AISuBuild':
            continue
        for a in d.entries:
            if a.key in KEYS | {'stair_type', 'vat_lieu_ten'} and a.value_type in range(4):
                info[a.key] = (a.int_value, a.float_value, a.bool_value, a.string_value)[a.value_type]
            if a.key == 'cg_params_json':
                try:
                    info['preset'] = json.loads(a.string_value).get('preset_id')
                except (ValueError, AttributeError):
                    pass
    return info


def xyz(v):
    return [v.x, v.y, v.z]


def convert(path, index, dest):
    with path.open('rb') as f:
        if f.read(32) != b'\xff\xfe\xff\x0e' + 'SketchUp Model'.encode('utf-16le'):
            raise ValueError('not skp')
    with zipfile.ZipFile(path) as z:
        files = z.infolist()
        if (len(files) > 20000 or sum(f.file_size for f in files) > 400_000_000
                or z.getinfo('model.dat').file_size > 100_000_000
                or any(f.compress_type not in (0, 8) or f.flag_bits & 1 for f in files)):
            raise MemoryError
        levels = layout(z.read('model.dat'))
    m = skppy.load(path)
    names = [s.name or '' for s in m.scenes]
    if index == -2:
        index = next((i for i, name in enumerate(names)
                      if re.fullmatch(r'\s*0?2\W*mo\s+hinh\s+3d\s*',
                                      ''.join(c for c in unicodedata.normalize('NFD', name.lower())
                                              if not unicodedata.combining(c)))), -1)
    if not -1 <= index < len(names):
        raise ValueError('scene')
    scene = m.scenes[index] if index >= 0 else None
    hidden = set(scene.hidden_entity_ids) if scene else set()
    off = set(scene.hidden_layer_ids) if scene else {l.id for l in m.layers if not l.visible}
    layers = {l.id: l.name for l in m.layers}
    defs = {d.id: d for d in m.definitions}
    materials = {a.id: (a.color.r, a.color.g, a.color.b, round(255*a.alpha))
                 for a in m.materials if a.color}
    meta = dict(levels=levels, bim={}, scenes=names, selected=index, parts=[])
    cam = scene.camera if scene else None
    if cam and cam.eye and cam.target and cam.up:
        meta['camera'] = list(map(xyz, (cam.eye, cam.target, cam.up)))
    buf = bytearray()
    cache = {}
    visits = 0

    def visible(item):
        return item.id not in hidden and item.layer_id not in off

    def geometry(e, mat):
        key = (id(e), mat)
        if key in cache:
            return cache[key]
        verts = {v.id: xyz(v.position) for v in e.vertices}
        edges = {a.id: (verts[a.start_vertex_id], verts[a.end_vertex_id]) for a in e.edges}
        faces, lines = {}, []
        for face in e.faces:
            if not visible(face):
                continue
            points, ends = [], []
            for loop in [face.outer_loop, *face.inner_loops]:
                for use in loop.edge_uses:
                    points.append(edges[use.edge_id][int(use.reversed)])
                ends.append(len(points))
            points = np.array(points, dtype=float)
            projection = np.delete(points, np.argmax(np.abs(face.plane[:3])), axis=1)
            ids = mapbox_earcut.triangulate_float64(np.ascontiguousarray(projection),
                                                    np.array(ends, dtype=np.uint32))
            if len(ids):
                color = materials.get(face.front_material_id, mat)
                faces.setdefault(color, []).append(points[ids])
        for a in e.edges:
            if visible(a) and not a.flags & 1:
                lines.extend(edges[a.id])
        result = [(np.concatenate(v), color) for color, v in faces.items()]
        if lines:
            result.append((np.array(lines), None))
        cache[key] = result
        return result

    def walk(e, matrix, mat, depth=0, title='Hình học rời', tag='Layer0', pid=0):
        nonlocal visits
        visits += 1
        if depth > 80 or visits > 200000:
            raise MemoryError
        for verts, color in geometry(e, mat):
            if len(buf)+len(verts)*12 > 88 << 20:
                raise MemoryError
            pos = (verts @ matrix[:3, :3].T + matrix[:3, 3])*0.0254
            if not np.isfinite(pos).all():
                raise ValueError('transform')
            info = meta['bim'].get(pid)
            if info and not info.get('level_id') and not info.get('level'):
                z = round(float(pos[:, 2].min())*1000, 2)
                info['z_mm'] = min(z, info.get('z_mm', z))
            buf.extend(pos.astype('<f4').tobytes())
            meta['parts'].append([title, tag, len(verts), color, pid])
        for children, group in [(e.groups, True), (e.component_instances, False)]:
            for child in children:
                if not visible(child):
                    continue
                d = defs[child.definition_id]
                tr = np.eye(4)
                t = child.transform
                if t:
                    tr[:3, :3] = np.reshape(t[:9], (3, 3)) / t[12]
                    tr[:3, 3] = np.array(t[9:12]) / t[12]
                label, layer, root = title, tag, pid
                if depth == 0:
                    label = child.name or (not group and d.name) or 'Nhóm '+str(visits)
                    layer = layers.get(child.layer_id, 'Layer0')
                    root = str(child.id)
                    x = tr[:3, :3]
                    if np.allclose(x.T @ x, np.eye(3), atol=1e-6):
                        info = bim(e.attribute_dictionaries_by_entity_id.get(child.id, []))
                        if info:
                            meta['bim'][root] = info
                walk(d.entities, matrix @ tr, materials.get(child.material_id, mat),
                     depth+1, label, layer, root)

    walk(m.entities, np.eye(4), (215, 211, 202, 255))
    if not buf:
        sys.exit('EMPTY')
    header = json.dumps(meta, ensure_ascii=False, allow_nan=False, separators=(',', ':')).encode()
    header += b' '*(-len(header) % 4)
    if len(header) > 8 << 20:
        raise MemoryError
    with dest.open('wb') as out:
        out.write(struct.pack('<I', len(header)))
        out.write(header)
        out.write(buf)


if __name__ == '__main__':
    try:
        convert(Path(sys.argv[1]), int(sys.argv[2]), Path(sys.argv[3]))
    except MemoryError:
        sys.exit('LIMIT')
