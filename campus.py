import bpy, math, random, sys, os
from math import cos,sin,radians,pi,hypot
from mathutils import Vector
import shapely as sh
from shapely.geometry import Polygon, Point, LineString
from collections import defaultdict
from pathlib import Path
random.seed(1909)
rand=random.uniform
pick=random.choice
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
S.unit_settings.system='METRIC'
scl=1.1
def vec(x,y,z):return ((x-879)*scl,(592-y)*scl,z*scl)
def lin(h):return tuple((int(h[k:k+2],16)/255)**2.2 for k in (0,2,4))+(1,)
materials={}
def mat(name,h,rough=.8):
 m=bpy.data.materials.new(name)
 m.use_nodes=True
 b=m.node_tree.nodes.get("Principled BSDF")
 m.diffuse_color=b.inputs['Base Color'].default_value=lin(h)
 b.inputs['Roughness'].default_value=rough
 b.inputs['Specular IOR Level'].default_value=.28
 materials[name]=m
for e in """草坪 a2b975 林地 829f62 岛地 b8c785 草坪浅 aac17a
砂岩 eedfc6 白檐 f6f1e5 清水砖 b9654a 赤陶 a34f39 棕砖 96513e 杏墙 e1b88c
灰瓦 677681 屋顶 bdbbb0 金属 919da2 红瓦 c15e43 遮阳 dba763
道路 a7aaa2 公路 81888a 散步道 e3d8bc 石材 d6c9b2 灰石 9d9989 广场 e7dfcd
跑道 c16450 内场 63945a 蓝场 51899b 青场 408b80 树干 7e6648
松柏 386747 香樟 50804b 法桐 729643 银杏 d6b14c 柳树 8aaa4f 枫树 bc6936
底板 e5dfca 背景 e9e7de 水纹 81c1b7""".splitlines():
 a=e.split()
 for k,v in zip(a[::2],a[1::2]):mat(k,v)
mat('玻璃','395767',.27);mat('蓝玻','65929b',.26);mat('湖水','50a4a0',.32)
groups={}
def section(n):
 global col
 if n not in groups:
  col=groups[n]=bpy.data.collections.new(n);S.collection.children.link(col)
 col=groups[n]
V=[];F=[];M=[]
def mesh(verts,faces,m):
 i=len(V);V.extend(vec(*v) for v in verts)
 for face in faces:F.append(tuple(i+a for a in face));M.append(m)
def done(name):
 if not V:return
 me=bpy.data.meshes.new(name);me.from_pydata(V,[],F)
 keys=list(dict.fromkeys(M))
 for k in keys:me.materials.append(materials[k])
 me.polygons.foreach_set('material_index',[keys.index(m) for m in M])
 me.update()
 obj=bpy.data.objects.new(name,me);col.objects.link(obj)
 V.clear();F.clear();M.clear()
 return obj
def local(x,y,dx,dy,a):
 c=cos(radians(a));s=sin(radians(a))
 return x+dx*c-dy*s,y+dx*s+dy*c
def rect(x,y,w,d,a=0):return [local(x,y,u*w/2,v*d/2,a) for u,v in [(-1,-1),(-1,1),(1,1),(1,-1)]]
def extr(p,z,h,m):
 n=len(p)
 if h<=0:mesh([(x,y,z) for x,y in p],[range(n)],m);return
 mesh([(x,y,t) for t in [z,z+h] for x,y in p],[range(n-1,-1,-1),range(n,2*n)]+[(i,(i+1)%n,n+(i+1)%n,i+n) for i in range(n)],m)
def box(x,y,w,d,z,h,m,a=0):extr(rect(x,y,w,d,a),z,h,m)
def arc(x,y,r,ry=None,b=0,e=360,n=64):
 return [(x+r*cos(radians(b+(e-b)*i/n)),y+(ry or r)*sin(radians(b+(e-b)*i/n))) for i in range(n+1)]
def disc(x,y,r,z,m,h=0,ry=None,n=64):extr(arc(x,y,r,ry,n=n)[:-1][::-1],z,h,m)
def seg(p,q,w,z,m,h=0):
 x,y=p;u,v=q
 box((x+u)/2,(y+v)/2,hypot(u-x,v-y)+min(w*.13,.25),w,z,h,m,math.degrees(math.atan2(v-y,u-x)))
def stroke(p,w,z,m,h=0):
 for u,v in zip(p,p[1:]):seg(u,v,w,z,m,h)
def shape(g,z,m):
 if g.is_empty:return
 if g.geom_type!='Polygon':
  for a in g.geoms:shape(a,z,m)
  return
 if not g.interiors:extr(list(sh.orient_polygons(g,exterior_cw=True).exterior.coords)[:-1],z,0,m)
 else:
  for t in sh.constrained_delaunay_triangles(g).geoms:shape(t,z,m)
def curve(p,closed=False,k=3):
 for _ in range(k):
  q=[] if closed else p[:1]
  for (x,y),(xx,yy) in zip(p,p[1:]+(p[:1] if closed else [])):q.extend([(.75*x+.25*xx,.75*y+.25*yy),(.25*x+.75*xx,.25*y+.75*yy)])
  p=q if closed else q+p[-1:]
 return p
avoid=[];avenues=[];ways=defaultdict(list)
def block(x,y,w,d,a=0):avoid.append(Polygon(rect(x,y,w,d,a)))
def road(p,w=7,tree=False,kind='道路'):
 l=LineString(p)
 ways[kind].append(l.buffer(w/2,quad_segs=4))
 if tree:avenues.append((l,w))
def lake(p,name):
 g=Polygon(curve(p,True)).buffer(0)
 shape(g.buffer(4),.071,'散步道');shape(g.buffer(1.6),.081,'灰石');shape(g,.095,'湖水')
 avoid.append(g.buffer(4))
 done(name)
section('01  地貌与水系')
box(879,592,1584,1060,-15,14.5,'底板')
o=done('沙盘 · 基座')
be=o.modifiers.new('磨边','BEVEL');be.width=5;be.segments=4
box(879,592,1576,1052,-.5,.4,'公路')
box(879,592,1484,996,-.1,.1,'草坪')
for x,y,w,d in [(879,191,1483,194),(416,364,530,64),(185,793,77,534),(715,1024,195,77),(1212,900,57,337),(1594,929,43,263),(995,875,64,79),(858,786,128,98),(358,816,80,174),(521,432,130,54),(278,451,105,86)]:
 box(x,y,w,d,.013,0,'林地')
for x in [114,1644]:
 for y in range(82,1110,15):box(x,y,.65,8,-.07,0,'白檐')
for y in [80,1104]:
 for x in range(121,1647,15):box(x,y,8,.65,-.07,0,'白檐')
done('校界与城市道路')
river=LineString(curve([(137,306),(391,334),(555,317),(697,278),(937,310),(1184,257),(1306,234),(1429,96)])).buffer(22,cap_style='flat').intersection(sh.box(137,94,1620,1090))
shape(river,.09,'湖水');avoid.append(river)
road(curve([(138,335),(398,358),(555,343),(694,306),(943,338),(1198,283),(1320,257),(1463,94)]),10,True)
done('新河')
for x,y in [(951,271),(1173,230)]:
 road([(x,95),(x,y)],8)
road(curve([(140,271),(476,299),(641,234),(914,279),(1111,226),(1272,188),(1382,95)]),3,False,'散步道')
for x,y in [(221,181),(373,228),(539,154),(722,192),(894,163),(1057,180),(1250,128)]:
 disc(x,y,71,.02,'草坪浅',ry=34)
done('新河北岸 · 绿地示意')
lake([(418,706),(444,675),(509,623),(587,599),(668,612),(737,653),(779,708),(756,710),(704,650),(639,626),(561,621),(488,654),(443,708)],'馨月湖 · 北弧')
lake([(743,726),(778,723),(802,780),(788,849),(773,880),(735,850),(753,811),(755,767)],'馨月湖 · 东湾')
lake([(643,900),(710,876),(728,856),(767,897),(731,937),(687,969),(641,983)],'馨月湖 · 南湾')
lake([(323,784),(341,734),(381,746),(373,791),(345,806)],'荷花湖 · 北')
lake([(326,847),(365,816),(380,889),(363,898),(319,891)],'荷花湖 · 南')
disc(344,871,7,.13,'岛地',ry=10)
lake([(1045,408),(1134,410),(1211,378),(1296,397),(1376,482),(1365,574),(1270,651),(1256,714),(1216,714),(1266,624),(1349,557),(1344,472),(1271,402),(1219,397),(1142,432),(1077,442)],'清涟湖')
lake([(1380,932),(1420,928),(1429,947),(1385,943)],'水塘')

section('02  道路与广场')
road([(151,715),(1581,715)],17,True)
road([(594,1065),(594,814)],43,True)
road([(202,399),(550,399),(711,375),(786,375),(826,401),(1043,401),(1150,401),(1209,378),(1301,388),(1301,298),(1607,298)],8,True)
for x,y,y2 in [(204,399,715),(218,715,903),(336,402,704),(468,402,652),(595,400,603),(725,441,635),(818,399,640),(923,402,648),(1040,401,1069),(1181,519,1069),(1366,718,1027),(1476,712,1009),(1606,151,1060),(833,844,1024),(903,837,1024),(397,715,1042),(310,715,908),(485,902,1051),(1255,815,870)]:
 road([(x,y),(x,y2)],6 if x not in (1040,1181) else 10,True)
for y,x,x2 in [(440,596,1040),(470,471,1040),(498,336,926),(521,148,926),(565,223,817),(591,222,466),(620,221,463),(646,222,459),(530,925,1181),(572,927,1181),(607,927,1181),(640,923,1181),(675,921,1039),(783,925,1180),(838,789,1039),(904,220,568),(987,316,580),(1051,290,579),(817,1254,1475),(871,1254,1475),(973,1238,1474),(1070,835,1606),(365,1305,1517),(466,1155,1327),(508,1217,1342),(546,1184,1343),(580,1183,1302),(614,1183,1284)]:
 road([(x,y),(x2,y)],5, y in (521,565,904,987,1070,640,783,817,871,530,838))
for p in [[(920,837),(920,651),(895,620)],[(397,904),(485,837),(523,837),(562,807)],[(436,711),(513,785),(400,898)],[(675,780),(784,890),(831,939)],[(601,911),(688,830),(742,797)],[(1218,716),(1255,796),(1255,847),(1237,900),(1237,1068)],[(1183,900),(1238,900)],[(1419,717),(1436,658)],[(1297,390),(1388,461),(1388,501)],[(1158,378),(1158,527)],[(1249,417),(1249,475)],[(1515,298),(1515,490)],[(1301,332),(1301,415)],[(308,905),(356,971),(318,998),(318,1050)],[(824,400),(802,347)],[(1433,297),(1433,213)],[(1564,146),(1564,292)],[(1377,506),(1394,479)]]:
 road(p,6)
road(curve([(433,714),(421,671),(564,570),(690,595),(766,659),(781,716)]),4)
road(curve([(611,1044),(680,1044),(722,1070),(851,1067)]),8,True)
road(curve([(1210,710),(1254,615),(1351,554),(1342,479),(1310,418),(1276,408)]),4)
for x,y in [(397,904),(921,665),(921,641),(772,887)]:
 disc(x,y,17,.165,'道路');disc(x,y,10,.174,'岛地')
done('路口环岛')
for i,(x,y,r) in enumerate([(594,716,1),(1109,1032,.41),(353,813,.42),(762,1008,.32)]):
 disc(x,y,50*r,.19,'广场')
 for rr,w in [(42,1.2),(32,1),(22,1.8),(12,1)]:
  stroke(arc(x,y,rr*r),w*r,.198,'灰石')
 for a in range(0,360,15):
  seg(local(x,y,11*r,0,a),local(x,y,50*r,0,a),.47*r,.201,'灰石')
 disc(x,y,8*r,.208,'石材',.32)
 avoid.append(Point(x,y).buffer(51*r))
 if i==0:
  disc(x,y,105,.16,'广场',ry=106)
  for a in range(0,360,30):
   stroke(arc(x,y,36,None,a+3,a+27,12),6,.242,'草坪',.28)
   stroke(arc(x,y,48,None,a+2,a+28,12),2,.232,'石材',.36)
  for a in range(0,360,45):
   seg(local(x,y,49,0,a),local(x,y,98,0,a),3,.18,'石材')
  for j in range(4):disc(x,y,6-j,.53+.28*j,'灰石',.28)
  for j in range(3):disc(x+1.6*j-1.6,y,.18,1.4,'白檐',10-j*.6,n=8)
  box(x,y-58,14,17,.22,.4,'石材')
  for j in range(10):box(x,y-48-j,20,1.1,.22,.18*(j+1),'砂岩')
done('世纪广场 · 同心铺装及文化园节点')
for x,y,w,d in [(1165,351,212,93),(1489,574,224,160),(590,1032,95,42),(1580,715,60,48),(183,715,76,27),(386,1020,144,57),(1040,693,55,26),(1460,1044,155,47),(450,719,60,30)]:
 box(x,y,w,d,.118,0,'石材');block(x,y,w,d)
box(594,910,28,125,.2,.4,'林地')
for x in [584,604]:box(x,1003,3,26,.21,.5,'草坪')
for y in [759,790,835,893,949,982]:
 for x in [578,610]:
  for j in range(5):box(x,y+j*1.6,8,.64,.23,0,'白檐')
for x in [272,384,807,1003,1110,1199,1398,1490]:
 for j in range(9):box(x,708+j*1.8,5,.77,.23,0,'白檐')
for x,y,rx,ry in [(1111,955,51,87),(1111,955,36,55),(257,1005,44,57),(700,1001,56,26)]:
 road(arc(x,y,rx,ry),2.4,False,'散步道')
for p in [[(1110,1032),(1070,960),(1145,928),(1108,835)],[(1040,1000),(1179,895)],[(1041,883),(1179,1028)],[(303,921),(407,977)],[(827,964),(707,1038),(642,969)],[(235,721),(362,812),(315,892)]]:
 road(curve(p),2.4,False,'散步道')
for x,y,a in [(540,619,-18),(653,619,18),(723,655,41),(1345,454,63),(1161,408,-2),(743,863,-46)]:
 for dx in [-3,3]:
  p=local(x,y,dx,0,a)
  box(*p,.5,35,.66,.68,'白檐',a)
 box(x,y,6,35,.25,.44,'砂岩',a)
for y in range(853,972,12):
 for x in [583,605]:
  disc(x,y,2.7,.65,'林地',1.15,n=10)
for y in [871,911,951]:
 disc(594,y,6,.632,'林地',.52)
 disc(594,y,4,1.16,'遮阳',.32)
for x in [497,531,654,688]:
 for j in range(3):box(x+3*j,720,1.5,9,.22,.75,'林地')
for x in [566,622]:
 for y in range(839,1040,19):
  box(x,y,.35,.35,.2,6.3,'灰瓦')
  box(x,y,2,.45,6.5,.35,'白檐')
for x,y in [(679,843)]:
 disc(x,y,9,.4,'清水砖',7.5)
 disc(x,y,9.5,7.9,'红瓦',.55)
for p in [[(649,976),(680,968),(725,944),(760,901)],[(736,847),(756,806),(756,758)],[(449,694),(497,641),(580,618),(671,630),(744,694)]]:
 stroke(curve(p),.88,.18,'白檐',.95)
done('过街线 · 步行桥 · 门前铺地')
for i,(k,l) in enumerate(ways.items()):
 g=sh.union_all(l)
 shape(g.buffer(1.5),.109+i*.003,'石材');shape(g,.135+i*.003,k)
 avoid.append(g.buffer(1.3));done(k)
section('03  中心教学组团')
def roof(x,y,w,d,z,a=0,m='红瓦'):
 v=[(*p,z) for p in rect(x,y,w,d,a)]+[(*local(x,y,t,0,a),z+min(4,d*.22)) for t in (-w*.32,w*.32)]
 mesh(v,[(0,1,4),(1,2,5,4),(2,3,5),(3,0,4,5)],m)
levels=iter(range(2000))
def house(x,y,w,d,n=5,a=0,kind='院',wall=None):
 if d>w and kind!='馆':w,d,a=d,w,a+90
 block(x,y,w+3,d+3,a)
 res=kind in ('宿','宅')
 H=2.85 if res else 3.48
 h=n*H+.55+(.123*(next(levels)%9))
 wall=wall or {'宿':'砂岩','宅':'杏墙','院':'清水砖','餐':'杏墙','馆':'砂岩','工':'砂岩','教':'砂岩','研':'清水砖'}[kind]
 def B(u,v,W,D,z,t,m):box(*local(x,y,u,v,a),W,D,z,t,m,a)
 B(0,0,w+2,d+2,.17,.48,'石材')
 B(0,0,w,d,.58,h-.58,wall)
 B(0,0,w+.85,d+.85,h,.53,'白檐')
 B(0,0,w-1,d-1,h+.52,.12,'屋顶')
 if kind=='宅':roof(x,y,w+.5,d+.5,h+.55,a,'灰瓦' if y<500 else '红瓦')
 elif w>28:
  for u in (-w*.32,w*.32):
   B(u,0,6,4,h+.6,1.7,wall);B(u,0,6.7,4.7,h+2.3,.3,'白檐')
  if not res:B(0,-d*.18,w*.29,3,h+.6,.75,'金属')
 for side in [-1,1]:
  Y=side*(d/2+.07)
  bays=max(2,int(w/(4.6 if res else 5.1)))
  step=(w-2)/bays
  for j in range(n):
   z=1.46+j*H
   B(0,Y,w-2,.21,z,H*.55,'玻璃' if j%3 else '蓝玻')
   if not res:B(0,Y,w-.85,.56,z-.26,.27,'白檐')
   if kind!='宅':B((w/2+.05)*side,0,.18,d*.6,z,H*.54,'玻璃')
  for j in range(1,bays):
   B((j-bays/2)*step,Y,step*(.35 if res else .25),.38,.73,h-.8,wall)
  if w>24:
   for u in ([0] if w<63 else [-w*.237,w*.237]):
    B(u,Y,4.5,.97,.67,h-.12,'清水砖' if wall=='砂岩' else '砂岩')
    B(u,Y+side*.55,2.67,.28,1,h-1.72,'玻璃')
    for j in range(1,n):B(u,Y+side*.61,3,.34,j*H+.55,.48,'白檐')
    if kind=='宿':
     mesh([(*local(x,y,u+t,Y+side*.68,a),Z) for t,Z in [(-2.4,h),(2.4,h),(0,h+2.25)]],[(0,1,2) if side>0 else (0,2,1)],'清水砖')
   B(0,Y+side*.8,7,2.7,3.32,.38,'白檐')
   B(0,Y,5,.46,.65,2.7,'玻璃')
def bld(name,*parts):
 for part in parts:house(*part)
 done(name)
house(595,636,74,15,6,0,'教');house(595,655,85,14,6,0,'教')
for x in [570,620]:house(x,645,12,15,6)
box(595,655,25,17,.6,23,'玻璃')
for x in range(583,609,4):box(x,664,1.15,2,1,23.3,'白檐')
box(595,655,30,21,23.55,1.2,'白檐')
box(595,655,21,14,24.75,1.5,'蓝玻')
box(595,665,28,4,6.1,.55,'白檐')
done('第一图书馆')
for sign,name in [(1,'一号实验楼'),(-1,'二号实验楼')]:
 bld(name,(595+sign*78,661,48,16,5,0,'教'),(595+sign*64,684,17,46,5,0,'教'),(595+sign*91,689,61,20,5,0,'教'))
for sign,name in [(1,'一号教学楼'),(-1,'二号教学楼')]:
 a=-42*sign
 house(595+sign*54,767,90,20,5,a,'教')
 for q in (-36,36):house(*local(595+sign*54,767,q,0,a),15,24,5,a,'院')
 done(name)
bld('明德楼',(814,692,54,15,6),(787,678,40,16,6,47),(833,674,16,37,6))
for x,y,a,t in [(738,790,-74,'湖畔楼'),(674,868,-30,'力行楼')]:
 house(x,y,67 if x<700 else 43,16,2,a)
 roof(x,y,70 if x<700 else 46,18,8.2,a)
 done(t)


section('04  学院与科研楼')
def court(name,x,y,w,d,n=5,opening='',m='清水砖',t=15):
 for k,u,v,W,D in [('北',x,y-(d-t)/2,w,t),('南',x,y+(d-t)/2,w,t),('东',x+(w-t)/2,y,t,d-2*t+.1),('西',x-(w-t)/2,y,t,d-2*t+.1)]:
  if k!=opening:house(u,v,W,D,n,0,'院',m)
 done(name)
court('测绘学院',258,765,51,60,5,'西',t=12)
court('土木学院',260,855,54,72,6,t=16)
court('资源学院',436,758,52,44,5,'东',t=12)
court('能源学院',440,829,62,61,5,'东',t=13)
bld('机械学院',(468,889,85,16),(465,868,16,29),(491,855,51,16))
court('实验楼 · 机械东',546,871,36,50,4,'西',t=10)
court('安全学院',438,942,61,52,5,'西',t=14)
court('电气学院',533,942,61,52,5,'东',t=14)
bld('工程训练楼',(514,826,42,12,3))
house(390,1025,95,20,10,0,'研')
for x in [339,440]:house(x,1024,24,34,6,0,'院','砂岩')
box(390,1025,98,21,35.9,3.5,'玻璃');box(390,1025,103,25,39.4,1.8,'白檐')
for x in range(346,436,8):box(x,1036,1.6,1.8,1,34.6,'清水砖')
done('国家重点实验室大楼')
bld('三号教学楼',(1109,764,124,24,6))
for x,n in [(1312,'经济管理学院'),(1422,'数学与信息科学学院')]:
 bld(n,(x,782,16,40),(x-24,768,45,20,15),(x+24,768,45,20,-15),(x,799,46,11,4))
bld('文科楼',(1308,844,84,17,6),(1276,856,19,15),(1347,847,12,26))
bld('计算机学院',(1419,843,83,20,6),(1454,854,17,18))
court('综合实验楼 · 物理与化工',1311,925,79,83,6,t=17)
bld('利莫瑞克国际学院',(1422,921,73,18))
for y in (962,992):bld('学生宿舍',(1405,y,54,17,6,0,'宿'))
bld('附属小学',(1484,980,84,15,4),(1451,1009,17,49,4),(1518,1009,17,49,4))
bld('幼儿园',(1348,1027,51,15,3,0,'院','杏墙'),(1402,1031,52,34,3,0,'院','杏墙'))
section('05  家属区与公寓')
for x,ys,w in [(279,[660,630,601,572,542,509],100),(401,[660,631,602,573,543,514,491,457],106),(533,[542,511,482],104),(661,[543,513,482,454,423],99),(772,[542,513,483,454],80),(855,[649,621,596,571,547,511],64)]:
 for y in ys:bld('教工住宅',(x,y,w-(16 if y>620 and x==401 else 0),12,6,0,'宅'))
for x,y,w,a in [(495,602,32,0),(520,576,81,-9),(676,575,88,8),(703,602,34,0),(769,623,81,-6),(771,582,77,0),(743,405,48,0),(791,399,30,0),(888,511,45,0)]:
 bld('教工住宅',(x,y,w,12,5,a,'宅'))
for title,x,w,ys in [('松园',871,90,[486,453,422]),('松园',981,99,[488,453,422]),('松园',991,75,[693,657,623]),('梅园',982,90,[831,798]),('竹园',1076,54,[623,587,553]),('竹园',1144,54,[623,587,553]),('竹园',1095,94,[510]),('竹园',1198,81,[451]),('兰园',1279,108,[530,495]),('兰园',1257,125,[565]),('兰园',1240,93,[601]),('兰园',1219,53,[635]),('兰园',1278,49,[462]),('27号公寓',1096,91,[451])]:
 for y in ys:
  if x==981 and y==488:continue
  bld(title,(x,y,w,16,6,0,'宿'))
bld('文苑',(1097,476,90,15,6,0,'宅'))
for title,x,y,w,d in [('学海餐厅',980,495,100,40),('学子餐厅',1184,489,54,38),('学生餐厅',1120,676,70,43),('学府餐厅',980,754,54,36),('学苑餐厅',870,682,39,35),('大学生活动中心',930,602,38,45),('培训服务中心',996,552,71,17),('创新创业学院',999,590,61,18),('生活服务',910,551,24,27),('洗浴中心',881,649,36,17),('西北生活区',173,477,28,24)]:
 bld(title,(x,y,w,d,3,0,'餐'))
section('06  新河沿岸')
for x,y,w,d,n in [(1107,348,37,26,2),(1219,342,48,44,3)]:
 house(x,y,w,d,n,0,'餐')
for y in [316,355]:house(1160,y,67,17,8,0,'院','遮阳')
for x in [1135,1185]:house(x,335,17,22,8,0,'院','遮阳')
box(1160,364,66,2,1,28,'玻璃')
for x in range(1128,1193,3):
 box(x,365,1 if 1142<x<1178 else 1.75,1.2,1,28,'蓝玻' if 1142<x<1178 else '遮阳')
for z in [9,28]:box(1160,365,68,2,z,1.6,'遮阳')
box(1160,367,41,6,7.4,.9,'赤陶')
for x in [1141,1149,1171,1179]:box(x,369,.8,.8,.3,7.3,'砂岩')
done('第二图书馆与两翼')
for x,y,w,d in [(1378,228,34,35),(1432,202,56,40),(1510,185,78,76),(1445,154,28,32),(1414,167,23,15),(1580,183,14,50)]:
 house(x,y,w,d,3,0,'工')
 roof(x,y,w+1,d+1,12.2,0,'灰瓦')
 done('工程训练中心')
section('07  规划及在建 · 按校图示意')
court('校医院',813,356,62,33,4,'南','砂岩',11)
bld('28号公寓',(893,360,79,15,6,0,'宿'))
court('校史馆',985,364,72,37,3,'','砂岩',11)
bld('安全与智能开采实验室',(1516,260,151,43,3,0,'工'))
bld('游泳馆',(1556,430,69,56,2,0,'工'))
court('文科实验楼与艺术中心',1541,865,90,72,5,'','杏墙',17)
court('综合实验楼 · 规划',1274,1020,56,54,5,'','砂岩',13)
bld('东南角训练中心',(1563,1041,47,16,3,0,'工'))
bld('西南角规划楼',(240,952,17,62,6,0,'工'),(271,1010,54,32,6,42,'工'))

section('08  体育设施')
mat('赛道','2763ae');mat('浅蓝','57b0d0');mat('草皮','4b8746')
def stadium(x,y,r,d,k):
 def oval(R):
  return arc(x,y+d,R,None,0,180,40)+arc(x,y-d,R,None,180,360,40)+[(x+R,y+d)]
 g=Polygon(oval(r+5));shape(g,.178,'浅蓝' if k else '石材')
 avoid.append(g)
 for j,(w,m) in enumerate([(r,'赛道' if k else '跑道'),(r-9,'浅蓝' if k else '内场')]):
  shape(Polygon(oval(w)),.2+j*.012,m)
 for j in range(9):stroke(oval(r-j*1.1),.31,.23,'白檐')
 for j in range(9):seg((x-r+j*1.1,y-d),(x-r+1.1+j*1.1,y-d),.45,.24,'白檐')
 for i in range(14):box(x,y-45.5+i*7,58,7,.25,0,'内场' if i%2 else '草皮')
 def lines(u,v,w,h,z=.28):
  p=rect(u,v,w,h);stroke(p+[p[0]],.42,z,'白檐')
 lines(x,y,57,96)
 seg((x-28,y),(x+28,y),.35,.29,'白檐')
 stroke(arc(x,y,8),.4,.29,'白檐')
 for s in [-1,1]:
  lines(x,y+s*41,34,14)
  lines(x,y+s*45,16,6)
  for l in [-3.4,3.4]:box(x+l,y+s*48,.28,.28,.23,2.3,'白檐')
  box(x,y+s*48,7,.28,2.52,.26,'白檐')
  stroke(arc(x,y+s*38,7,None,30 if s<0 else 210,150 if s<0 else 330),.32,.29,'白檐')
 for j in range(11):
  for l in range(7):
   a=(l-3)*14
   xx=x-r-4-j*1.45-96*(cos(radians(a))-1)
   yy=y+92*sin(radians(a))
   box(xx,yy,1.65,21,.25,1+j*.82,(['跑道','跑道','遮阳','青场','青场','遮阳','跑道'][l] if k else '蓝场'),-a)
   block(xx,yy,2,22,-a)
 if not k:
  box(x-r-15,y,14,109,11,1.2,'金属')
  for dy in range(-50,51,20):box(x-r-17,y+dy,.85,.85,.2,11,'灰瓦')
 done('东区体育场' if k else '西区田径场')
stadium(1461,578,43,36,True)
stadium(990,939,41,30,False)
def shell(x,y,z,rx,ry,h,m,N=48,rings=10):
 verts=[];faces=[]
 for j in range(rings):
  t=j*pi/(2*rings)
  verts += [(xx,yy,z+h*sin(t)) for xx,yy in arc(x,y,rx*cos(t),ry*cos(t),0,-360,N)[:-1]]
  if j:
   for i in range(N):
    a=(j-1)*N+i;b=(j-1)*N+(i+1)%N
    faces.append((a,b,b+N,a+N))
 faces.append(tuple(range((rings-1)*N,rings*N)));mesh(verts,faces,m)
disc(1548,578,36,.3,'玻璃',13.2,61)
for x,y in arc(1548,578,36,61,n=42)[:-1]:box(x,y,1.2,1.2,.2,13.5,'白檐')
for j in range(4):
 shell(1548,578,11+j*1.35,41-j*2.3,68-j*10,11+j*1.3,'金属')
 stroke(arc(1548,578,41-j*2.3,68-j*10),1.1,11+j*1.35,'白檐',.6)
for j in range(1,4):
 for sign in (-1,1):
  for i in range(-16,17):
   u=i*2
   v=sign*(1-(u/38)**2)**.5*(14+11*j)
   z=max(11+k*1.35+(11+k*1.3)*max(0,1-(u/(41-k*2.3))**2-(v/(68-k*10))**2)**.5 for k in range(4))
   box(1548+u,578+v,2.15,1.7,z-.65,1.16,'白檐')
for y in range(550,609,14):box(1549,y,33,3,29.5-abs(578-y)*.112,2,'蓝玻')
block(1548,578,82,140)
done('体育馆 · 层叠壳顶')
def courts(x,y,w,d,c,r):
 block(x,y,w,d);box(x,y,w,d,.19,0,'青场')
 for j in range(c):
  for k in range(r):
   u=x-w/2+(j+.5)*w/c;v=y-d/2+(k+.5)*d/r
   W=w/c-2.7;D=d/r-3
   box(u,v,W,D,.21,0,'蓝场')
   p=rect(u,v,W,D)
   stroke(p+[p[0]],.31,.236,'白檐')
   seg((u-W/2,v),(u+W/2,v),.33,.235,'白檐')
   stroke(arc(u,v,W*.155,n=16),.25,.23,'白檐')
   for s in [-1,1]:
    box(u,v+s*(D/2-1),.34,.34,.22,3,'白檐')
    box(u,v+s*(D/2-1),2,.16,2.65,1.13,'白檐')
    stroke(arc(u,v+s*D/2,W*.37,None,0 if s<0 else 180,180 if s<0 else 360,12),.26,.24,'白檐')
 done('球场')
for p in [(864,944,64,139,4,5),(851,856,94,31,6,1),(815,897,27,47,2,2),(899,1034,96,27,6,1),(992,1037,78,46,5,2),(1436,332,147,58,9,2),(1461,412,96,82,6,3),(1386,409,45,77,3,3),(1558,344,67,80,4,3),(1507,940,46,34,3,1),(1336,330,43,58,2,2)]:courts(*p)
section('09  校门')
for i in range(-32,32):
 x=594+i+.5;h=17*(1-((i+.5)/33)**2)
 box(x,1054,1.1,7,h,2.6,'白檐' if abs(i)<25 else '赤陶')
 box(x,1054,.17,8,h+2.52,.7,'金属')
 box(x,1057.4,1.05,.28,h+.3,1.9,'蓝玻')
for x in range(586,603,4):box(x,1055,.75,1.35,.2,17,'砂岩')
box(594,1059,22,2,.3,2,'赤陶')
for x in [562,626]:box(x,1054,7,7,.2,5,'清水砖')
done('南大门 · 拱形顶棚')
for x in [1585,1579]:
 for y in [699,731]:
  box(x,y,5.5,6,.2,11,'砂岩');box(x,y,6.5,7,11.2,.8,'灰瓦')
  box(x+2.79,y,.2,1,.5,9,'玻璃')
for y in [683,747]:
 box(1582,y,15,16,.2,7,'砂岩');box(1582,y,18,18,7.2,.7,'灰瓦')
box(1599,715,2.5,19,.2,2.4,'石材')
done('东大门')
for y in [699,731]:box(156,y,7,7,.17,7,'清水砖')
box(156,715,6,40,7,1.3,'砂岩')
done('西大门')
section('10  林荫与庭院')
avoid.extend([sh.box(925,841,1036,1016),sh.box(1573,675,1609,760),Point(594,716).buffer(99)])
mask=sh.union_all(avoid);sh.prepare(mask)
places=set()
def tree(x,y,r=3.9,m=None):
 if x<141 or x>1617 or y<98 or y>1087 or sh.contains_xy(mask,x,y):return
 ij=round(x/5),round(y/5)
 if ij in places:return
 places.add(ij)
 m=m or random.choices(['松柏','香樟','法桐','银杏','柳树','枫树'],[22,32,24,7,13,2])[0]
 h=r*rand(1.8,2.5)
 box(x,y,r*.19,r*.19,.05,h*.68,'树干')
 N=7;v=[];faces=[]
 for j,(z,t) in enumerate([(.39,.53),(.65,1),(.91,.68)]):
  for i in range(N):
   a=-2*pi*(i+j*.5)/N
   R=rand(.84,1.13)*t*r
   v.append((x+cos(a)*R,y+sin(a)*R,h*(z+rand(-.065,.065))))
   if j:
    a0=(j-1)*N+i;b0=(j-1)*N+(i+1)%N
    faces.extend([(a0,b0,a0+N),(b0,b0+N,a0+N)])
 v.append((x+.2*r,y,h*1.1))
 for i in range(N):faces.append((2*N+i,2*N+(i+1)%N,3*N))
 faces.append(tuple(range(N-1,-1,-1)))
 mesh(v,faces,m)
 if len(V)>32000:done('乔木')
for l,w in avenues:
 for i in range(0,int(l.length),10):
  x,y=l.interpolate(i).coords[0];u,v=l.interpolate(i+.5).coords[0]
  for s in (-1,1):
   t=s*(w+7)
   tree(x-(v-y)*t,y+(u-x)*t,rand(3,4.35),pick(['法桐','香樟','柳树']))
for x in range(144,1620,10):
 tree(x,1084,4.7);tree(x,101,4.2)
for x in [148,940,962,1161,1184,1614]:
 for y in range(115,235,11):tree(x,y,4)
for i in range(2100):
 x=rand(146,1432);y=rand(103,322)
 if river.distance(Point(x,y))<24 or (x<1120 and random.random()<.22):tree(x,y,rand(3.4,5.6))
for x,y in [(195,258),(407,156),(582,214),(710,157),(865,219),(1077,172),(1228,145)]:
 for j in range(105):tree(x+rand(-58,58),y+rand(-24,24),rand(3.5,5.9))
for y in range(336,1080,10):
 for x in [145,1615]:tree(x,y,4.7)
for x,y,w,d,num in [(186,830,77,480,480),(706,1015,194,82,210),(859,783,123,91,146),(1212,910,44,299,138),(449,380,563,49,265),(302,446,174,83,98),(346,831,89,187,135),(1343,668,121,53,95),(505,438,150,44,65),(1106,946,108,198,84),(281,990,91,150,117),(870,707,1480,756,9000)]:
 for _ in range(num):tree(x+rand(-w/2,w/2),y+rand(-d/2,d/2),rand(2.8,5.8))
done('乔木')
print('Trees:',len(places),flush=True)

section('11  摄影棚')
box(879,590,24000,24000,-16,0,'背景');ground=done('背景')
W=S.world=bpy.data.worlds.new('日光')
W.use_nodes=True;bg=W.node_tree.nodes.get('Background')
bg.inputs[0].default_value=(.76,.86,1,1);bg.inputs[1].default_value=.67
sun=bpy.data.lights.new('午后','SUN');sun.energy=4.25;sun.angle=.078;sun.color=(1,.88,.71)
obj=bpy.data.objects.new('日光',sun);col.objects.link(obj)
obj.rotation_euler=Vector((.81,.56,-.80)).to_track_quat('-Z','Y').to_euler()
def cam(n,x,y,a,el,width):
 data=bpy.data.cameras.new(n);data.type='ORTHO';data.ortho_scale=width*scl;data.clip_end=10000;data.clip_start=10
 ob=bpy.data.objects.new(n,data);col.objects.link(ob)
 v=Vector((sin(radians(a))*cos(radians(el)),-cos(radians(a))*cos(radians(el)),sin(radians(el))))
 ob.location=Vector(vec(x,y,5))+v*3100
 ob.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler()
 return ob
cams=[cam('01 全景',879,592,-16,49,1970),cam('02 世纪广场',601,744,18,37,492),cam('03 东区体育场',1415,541,-39,36,537),cam('04 总平面',879,592,0,90,1660)]
cams[3].rotation_euler=(0,0,0)
S.camera=cams[0]
S.render.engine='CYCLES';S.cycles.samples=6;S.cycles.max_bounces=2;S.cycles.use_denoising=True;S.cycles.use_adaptive_sampling=False
S.cycles.sample_clamp_indirect=3
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
S.render.resolution_percentage=100;S.render.resolution_x=3200;S.render.resolution_y=2000
S.render.image_settings.file_format='PNG'
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':
  sp=area.spaces.active;sp.clip_end=12000;sp.clip_start=1;sp.overlay.show_overlays=False
  sp.region_3d.view_distance=1800;sp.region_3d.view_perspective='CAMERA'
  sp.shading.color_type='MATERIAL';sp.shading.show_cavity=True
S.render.filepath='//HPU.png'
S.render.threads_mode='FIXED';S.render.threads=8
def render(i,w,s,prefix):
 S.camera=cams[i];S.cycles.samples=s
 S.render.resolution_x=w;S.render.resolution_y=int(w*(.667 if i<3 else .68))
 S.render.filepath=str(Path(prefix+str(i+1)+'.png').resolve())
 bpy.ops.render.render(write_still=True)
if 'draft' in sys.argv:
 render(0,1380,2,'draft')
 render(1,1000,2,'draft')
 render(2,1050,2,'draft')
elif 'final' in sys.argv:
 bpy.ops.wm.save_as_mainfile(filepath=str(Path('HPU.blend').resolve()),compress=True)
 for i,w,s in [(1,2240,6),(0,3200,5),(2,2048,6),(3,2880,5)]:
  render(i,w,s,'HPU-')
elif 'glb' in sys.argv:
 ground.hide_viewport=True
 bpy.ops.export_scene.gltf(filepath=str(Path('HPU.glb').resolve()),export_format='GLB',use_visible=True,export_apply=True,export_yup=True)



