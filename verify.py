from pathlib import Path
import base64,json,struct,gzip,re,zipfile,sys
from PIL import Image
g=Path('HPU.glb').read_bytes()
assert g[:4]==b'glTF' and struct.unpack_from('<I',g,8)[0]==len(g)
j=json.loads(g[20:20+struct.unpack_from('<I',g,12)[0]])
assert all('mesh' in n for n in j['nodes'])
print('GLB',len(j['nodes']),sum(j['accessors'][p['indices']]['count']//3 for m in j['meshes'] for p in m['primitives']))
html=Path('HPU.html').read_text('utf8')
assert gzip.decompress(base64.b64decode(re.search("atob\\('([^']+)'\\)",html).group(1)))==g
assert Path('index.html').read_bytes()==Path('HPU.html').read_bytes()
print('Embedded model verified')
if 'pack' in sys.argv:
 names=['HPU.html','HPU.glb','HPU.blend','campus.py','说明.txt']
 for i in range(1,5):
  f=Path('HPU-'+str(i)+'.png')
  assert f.is_file()
  im=Image.open(f);im.load();print(f,im.size)
  assert im.width>=2048
  names.append(str(f))
 with zipfile.ZipFile('HPU-South.zip','w',zipfile.ZIP_DEFLATED,compresslevel=4) as z:
  for f in names:z.write(f)
 with zipfile.ZipFile('HPU-South.zip') as z:
  assert z.testzip() is None
  print(len(z.namelist()),'files verified')

