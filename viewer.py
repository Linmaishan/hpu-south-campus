from pathlib import Path
import gzip,base64,json,struct
folder=Path("vendor")
g=Path("HPU.glb").read_bytes()
j=json.loads(g[20:20+struct.unpack_from('<I',g,12)[0]])
assert len(j["nodes"])==len(j["meshes"]) and all(set(n)<=set(['name','mesh']) for n in j["nodes"])
assert all("byteStride" not in view for view in j["bufferViews"])
assert not any("背景" in n["name"] for n in j["nodes"])
print(len(j["meshes"]))
template=Path("template.htm").read_text(encoding='utf8')
for k,v in [('THREE_LIB',(folder/'three.min.js').read_text('utf8')),('ORBIT_LIB',(folder/'orbit-controls.js').read_text('utf8')),('LICENCE_TEXT',(folder/'LICENSE').read_text('utf8')),('GLB_DATA',base64.b64encode(gzip.compress(g,4)).decode())]:
 template=template.replace(k,v)
Path('HPU.html').write_text(template,encoding='utf8')
Path('index.html').write_bytes(Path('HPU.html').read_bytes())
