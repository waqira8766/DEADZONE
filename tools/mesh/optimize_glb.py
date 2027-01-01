#!/usr/bin/env python3
"""Optimize GLB primitive index order with blood-meshoptimizer's Blood library.

Requires BLOOD_BIN and BLOOD_MESHOPT_ROOT environment variables. The script makes
an isolated temporary Blood workspace, calls optimize_vertex_cache, and rewrites
only the selected primitive's index order in a copied GLB.
"""
import json, os, pathlib, shutil, struct, subprocess, tempfile, sys

src = pathlib.Path(sys.argv[1]); out = pathlib.Path(sys.argv[2]); mesh_index = int(sys.argv[3]) if len(sys.argv) > 3 else 0; prim_index = int(sys.argv[4]) if len(sys.argv) > 4 else 0
raw = src.read_bytes()
if len(raw) < 20: raise SystemExit('truncated GLB header')
magic, version, total = struct.unpack_from('<III', raw)
if (magic, version, total) != (0x46546c67, 2, len(raw)): raise SystemExit('not a valid GLB 2.0')
off = 12; chunks=[]
while off < len(raw):
    if off + 8 > len(raw): raise SystemExit('truncated GLB chunk header')
    n, typ = struct.unpack_from('<II', raw, off); off += 8
    if n % 4 or off + n > len(raw): raise SystemExit('invalid GLB chunk length')
    chunks.append([typ, bytearray(raw[off:off+n])]); off += n
json_chunks=[c for c in chunks if c[0] == 0x4e4f534a]; bin_chunks=[c for c in chunks if c[0] == 0x004e4942]
if len(json_chunks) != 1 or len(bin_chunks) != 1: raise SystemExit('expected one JSON chunk and one BIN chunk')
j = json.loads(json_chunks[0][1].rstrip(b' \t\r\n\0')); bin_chunk=bin_chunks[0][1]
if len(j.get('buffers', [])) != 1 or 'uri' in j['buffers'][0] or j['buffers'][0]['byteLength'] > len(bin_chunk): raise SystemExit('expected one complete embedded GLB buffer')
prim=j['meshes'][mesh_index]['primitives'][prim_index]
index_acc=prim['indices']
uses=sum(1 for m in j.get('meshes',[]) for p in m.get('primitives',[]) if p.get('indices') == index_acc)
if uses != 1: raise SystemExit(f'index accessor is shared by {uses} primitives; refusing to change its order')
if prim.get('mode', 4) != 4: raise SystemExit('only TRIANGLES primitives are supported')
if 'KHR_draco_mesh_compression' in prim.get('extensions', {}) or 'EXT_meshopt_compression' in prim.get('extensions', {}): raise SystemExit('compressed primitive is unsupported')
acc=j['accessors'][prim['indices']]
if 'sparse' in acc or 'bufferView' not in acc: raise SystemExit('sparse/implicit index accessors are unsupported')
view=j['bufferViews'][acc['bufferView']]
if 'EXT_meshopt_compression' in view.get('extensions', {}) or view.get('byteStride',0): raise SystemExit('compressed or strided index accessor is unsupported')
ctype=acc['componentType']; fmt={5123:'H',5125:'I'}.get(ctype)
if fmt is None: raise SystemExit('indices must use uint16 or uint32')
count=acc['count']; start=view.get('byteOffset',0)+acc.get('byteOffset',0)
if count % 3 or start + count*struct.calcsize(fmt) > len(bin_chunk): raise SystemExit('invalid triangle index range')
old=struct.unpack_from('<'+fmt*count,bin_chunk,start)
posacc=j['accessors'][prim['attributes']['POSITION']]
if 'sparse' in posacc or 'bufferView' not in posacc or posacc['componentType'] != 5126 or posacc['type'] != 'VEC3': raise SystemExit('POSITION must be a dense float32 VEC3 accessor')
pv=j['bufferViews'][posacc['bufferView']]
if 'EXT_meshopt_compression' in pv.get('extensions', {}): raise SystemExit('compressed positions are unsupported')
stride=pv.get('byteStride',12); pstart=pv.get('byteOffset',0)+posacc.get('byteOffset',0)
if stride < 12 or pstart+(posacc['count']-1)*stride+12 > len(bin_chunk): raise SystemExit('invalid POSITION range')
if max(old,default=0) >= posacc['count']: raise SystemExit('index references POSITION out of range')
positions=[struct.unpack_from('<fff',bin_chunk,pstart+i*stride) for i in range(posacc['count'])]

def arr(vals,typ): return '['+', '.join(typ(v) for v in vals)+']'
with tempfile.TemporaryDirectory(prefix='dz-meshopt-') as td:
    td=pathlib.Path(td); (td/'optimizer').mkdir(); (td/'math').mkdir(); (td/'app').mkdir()
    root=pathlib.Path(os.environ['BLOOD_MESHOPT_ROOT']); blood=pathlib.Path(os.environ['BLOOD_BIN'])
    (td/'workspace.blood').write_text('Workspace { toolchain: "0.0.26", members: ["optimizer", "math", "app"] }\n')
    shutil.copytree(root/'src', td/'optimizer/src')
    (td/'optimizer/package.blood').write_text('Package { name: "blood_meshoptimizer", src: "src", deps: [Dep { name: "math" }], caps: [] }\n')
    mathroot=pathlib.Path(os.environ['BLOOD_MATH_ROOT'])
    shutil.copytree(mathroot, td/'math', dirs_exist_ok=True)
    (td/'math/package.blood').write_text('Package { name: "math", caps: [] }\n')
    (td/'app/package.blood').write_text('Package { name: "meshbench", deps: [Dep { name: "blood_meshoptimizer" }, Dep { name: "math" }], caps: [.Fs, .Stdio, .Process, .Env, .Clock, .Net, .Scheduler, .Tty, .Random] }\n')
    code='namespace meshbench\npub fn main() needs { std.sys.Host } fails { std.sys.IoError, blood_meshoptimizer.Error } {\n'
    code += 'let points: Vec<math.Vec3> = '+arr(positions,lambda p:'math.Vec3.new('+', '.join(f'{x:.9g}f32' for x in p)+')')+'\n'
    code += 'let indices: Vec<u32> = '+arr(old,lambda x:f'{x}u32')+'\n'
    code += 'let a = blood_meshoptimizer.analyze_vertex_cache(points.len(), indices.view_of())?\n'
    code += 'let order = blood_meshoptimizer.optimize_vertex_cache(points.len(), indices.view_of())?\n'
    code += 'let b = blood_meshoptimizer.analyze_vertex_cache(points.len(), order.view_of())?\n'
    code += 'std.sys.Stdio.write_out("before=${a.per_triangle} after=${b.per_triangle}\\n")?\n'
    code += 'let bytes = std.bytes.Bytes.new()\nfor i in order { bytes.push_u32_le(i) }\nstd.sys.Fs.write("indices.bin", std.bytes.Bytes.into_vec(move bytes))?\n}\n'
    (td/'app/main.blood').write_text(code)
    subprocess.run([str(blood),'build','meshbench','-o',str(td/'run'),'--dev'],cwd=td,check=True)
    subprocess.run([str(td/'run')],cwd=td,check=True)
    new=(td/'indices.bin').read_bytes(); ordered=struct.unpack('<'+'I'*(len(new)//4),new)
    if len(ordered) != count or (fmt == 'H' and max(ordered,default=0) > 65535): raise SystemExit('optimizer output does not fit original index accessor')
    struct.pack_into('<'+fmt*count,bin_chunk,start,*ordered)
# Repack preserving JSON fields and all binary attributes. JSON padding stays valid.
json_chunks[0][1]=bytearray(json.dumps(j,separators=(',',':')).encode()); json_chunks[0][1].extend(b' '*((-len(json_chunks[0][1]))%4))
outbytes=bytearray(struct.pack('<III',0x46546c67,2,0))
for typ,data in chunks:
    outbytes += struct.pack('<II',len(data),typ)+data
struct.pack_into('<I',outbytes,8,len(outbytes)); out.parent.mkdir(parents=True,exist_ok=True); out.write_bytes(outbytes)
print(f'{src.stat().st_size} -> {out.stat().st_size} bytes; index order updated for mesh {mesh_index} primitive {prim_index}')
