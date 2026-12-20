"""Bake the Blender export into spatial tiles and a walkable height grid."""
import base64, gzip, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
root = Path(__file__).resolve().parents[1]
src=root/'game'
cache=root/'workfiles'
cache.mkdir(exist_ok=True)
out=root/'play'
out.mkdir(exist_ok=True)

def bake():
    data=(root/'HPU.glb').read_bytes()
    size=struct.unpack_from('<I',data,12)[0]
    doc=json.loads(data[20:20+size])
    def attr(i):
        a=doc['accessors'][i]
        off=28+size+doc['bufferViews'][a['bufferView']].get('byteOffset',0)+a.get('byteOffset',0)
        return np.frombuffer(data,dtype={5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']],count=a['count']*(3 if a['type']=='VEC3' else 1),offset=off)
    W,H=3400,2250
    # channels: surface, walking elevation, light obstruction
    layers=[Image.new('L',(W,H)) for _ in range(4)]
    paint,level,high,water=[ImageDraw.Draw(x) for x in layers]
    tris=[]; kinds=[]
    for idx,m in enumerate(doc['meshes']):
        if idx in (0,153,155):continue
        for p in m['primitives']:
            k=p['material']
            v=attr(p['attributes']['POSITION']).reshape(-1,3)/1.1+[879,0,592]
            f=v[attr(p['indices']).reshape(-1,3)]
            # Leave clear approaches to the new gate and building entrances.
            # campus.py emits 12 triangles per trunk and 40 per crown.
            if idx>=156 and k>=31:
                trees=f.reshape(-1,12 if k==31 else 40,3,3)
                assert np.ptp(trees,axis=(1,2)).max()<20
                x,_,z=trees.mean(axis=(1,2)).T
                clear=(((x<165)&(abs(z-715)<19)) |
                       ((abs(x-390)<19)&(z>1036)&(z<1090)) |
                       ((abs(x-815)<14)&(z>703)&(z<739)) |
                       ((abs(x-1108)<16)&(z>779)&(z<830)))
                f=trees[~clear].reshape(-1,3,3)
            tris.append(f); kinds.append(np.full(len(f),k,dtype=np.int16))
            if k>=32:continue
            top=f[:,:,1].max(1)
            low=f[:,:,1].min(1)
            # The lowest complete building floor is often an internal bottom face.
            for j in np.where((low<=2.2)&(top>=-.01)&(top-low<.015))[0]:
                y=top[j]
                coords=tuple(map(int,np.rint(f[j][:,[0,2]].flatten()*2)))
                if k==5:water.polygon(coords,255);continue
                if idx==141: high.polygon(coords,3)
                elif 16<=idx<=138:
                    if y>.49: high.polygon(coords,3)
                elif idx>=156:
                    high.polygon(coords,4)
                elif idx>=139 and y>.9:
                    high.polygon(coords,3)
                elif idx==13 and y>1:
                    high.polygon(coords,4)
                elif idx in (12,13) and .32<y<2.2:
                    level.polygon(coords,int(round(y*32)))
                elif idx in (11,12,13,14,15) or 139<=idx<=152:
                    paint.polygon(coords,1)
            if idx in (139,140,141,153,154,155) or k==31:
                for j in np.where((low<.65)&(top>1.2))[0]:
                    coords=tuple(map(int,np.rint(f[j][:,[0,2]].flatten()*2)))
                    high.polygon(coords,4 if k==31 else 3)
    high.ellipse((3024,1034,3168,1278),fill=3)
    surface,elev,wall,lake=map(np.array,layers)
    surface[(lake>0)&(surface==0)&(elev<10)]=2
    surface[wall>0]=wall[wall>0]
    # Preserve entrances through the gate roofs and paths over the water.
    nav=np.stack([surface,elev],axis=2)
    raw=np.concatenate(tris); mat=np.concatenate(kinds)
    ix=raw.mean(1)
    tiles=(ix[:,0]//64+(ix[:,2]//64)*32).astype(int)
    order=np.argsort(tiles,kind='stable')
    raw=raw[order];mat=mat[order]
    packed=np.empty((len(raw),10),dtype='<i2')
    packed[:,:9]=np.rint((raw-[879,0,592])*[32,512,32]).reshape(-1,9)
    packed[:,9]=mat
    palette=[m['pbrMetallicRoughness']['baseColorFactor'][:3] for m in doc['materials']]
    info=json.dumps([palette,np.unique(tiles,return_counts=True)[1].tolist()],separators=(',',':')).encode()
    info+=b' '*(-len(info)%4)
    blob=struct.pack('<I',len(info))+info+nav.tobytes()+packed.tobytes()
    (cache/'campus.bin.gz').write_bytes(gzip.compress(blob,5,mtime=0))
    Image.fromarray(np.array([[163,191,138],[250,241,217],[66,161,191],[79,90,103],[69,136,80]],dtype='uint8')[surface]).resize((1700,1125)).save(cache/'nav.png')
    print(len(raw),len(info),np.bincount(surface.flatten()))
if __name__=='__main__':
    if '--bake' in sys.argv or not (cache/'campus.bin.gz').exists(): bake()
    if (src/'ui.html').exists():
        html=(src/'ui.html').read_text('utf8')
        for key,val in [('LIBRARY',(root/'vendor/three.min.js').read_text('utf8')),('NOTICE',(root/'vendor/LICENSE').read_text('utf8')),('GAME_JS','\n'.join((src/f).read_text('utf8') for f in ['landmarks.js','years.js','main.js'])),('PANELS',(src/'panels.htm').read_text('utf8')),('STORY_CSS',(src/'story.css').read_text('utf8')),('CAMPUS_BIN',base64.b64encode((cache/'campus.bin.gz').read_bytes()).decode())]:
            html=html.replace('%%'+key+'%%',val)
        (out/'index.html').write_text(html,encoding='utf8')
        print('Offline HTML',len(html))
