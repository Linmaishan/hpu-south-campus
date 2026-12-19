'use strict';
const $=s=>document.querySelector(s), T=THREE, V=T.Vector3, PI=Math.PI, tau=PI*2, rand=Math.random,
 pick=a=>a[Math.floor(rand()*a.length)], clamp=(x,a,b)=>Math.max(a,Math.min(x,b)), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),
 point=(x,z)=>({x,z}), scene=new T.Scene(), camera=new T.PerspectiveCamera(57,1,.12,480);
const mobile=matchMedia('(pointer:coarse)').matches, canvas=$('#world');
let renderer,nav,light,sky,hero,cycle,player,aim,marker,atlasMap;
let yaw=0,pitch=.20,time=0,elapsed=0,timer=0,biking=false,mode='run',stage=0,mark=null,route=[],lastRoute=0;
let tokens=[],taken=new Set(),cue=null,host=null,vel=0,alt=0,rise=0,boost=false,near=null,stopAt=0,muted=true,audioCtx;
const crowds=[],blocks=[],birds=[],tiles=[],mats=new Map(),keys=new Set();
const tasks=[
 [589,735,'迎新第一站','和蓝衣志愿者聊聊','迎新志愿者','同学你好！能帮我把这本书送到第一图书馆吗？'],
 [591,674,'借来的书','把书交给图书馆老师','图书馆老师','谢谢你！摄影社在征集馨月湖的照片，去湖边看看吧。'],
 [728,715,'寻一抹湖光','在湖边拍一张校园照','馨月湖','照片已收入相册。去西区田径场找体育委员吧！'],
 [978,895,'接力邀请','和体育委员碰面','体育委员','穿过三个发光的圆环！跑步或骑车都可以。'],
 [1015,925,'校园接力 · 1 / 3','穿过金色圆环','第一棒','第一棒完成！'],
 [1000,986,'校园接力 · 2 / 3','继续沿场地跑','第二棒','最后一棒，冲刺！'],
 [963,949,'校园接力 · 3 / 3','冲过最后一个圆环','终点','接力成功！去南大门找同学集合吧。'],
 [604,1034,'南门集合','和摄影社同学会合','摄影社同学','今天的校园任务都完成了！试着集齐校园里的纪念章吧。']
].map(([x,z,name,hint,who,line])=>({x,z,name,hint,who,line}));
const landmarks=[['世纪广场',594,716],['第一图书馆',595,652],['馨月湖',691,922],['南大门',594,1051],['明德楼',818,683],['西区田径场',990,942],['东区体育场',1460,578],['第二图书馆',1160,339],['荷花湖',354,820],['西大门',162,716],['东大门',1584,715],['三号教学楼',1110,764],['清涟湖',1349,504],['松园',955,438],['竹园',1100,563],['兰园',1265,547],['教工住宅区',473,488],['校史文化园',1110,940],['学海餐厅',985,493],['新河',790,288],['工程训练中心',1450,208],['综合实验楼',1310,925],['体育馆',1551,575],['国家重点实验室',388,1022],['学府餐厅',984,754]];
const spots=[[556,711],[594,835],[406,715],[821,714],[1040,786],[1178,385],[1403,715],[1461,583],[1110,1031],[930,520],[710,385],[218,902]];
const surface=(x,z)=>nav[2*(Math.round(z*2)*3400+Math.round(x*2))];
function ground(x,z){
 const i=2*(Math.round(z*2)*3400+Math.round(x*2));
 const h=nav[i+1]/32;
 return Math.max(h,nav[i]===1?((x>792&&z>840||x>1300&&z<655)?.29:.206):.025);
}
function valid(x,z,pad=.35){
 if(x<139||x>1619||z<96||z>1088)return false;
 if(surface(x,z)>1||surface(x+pad,z)>1||surface(x-pad,z)>1||surface(x,z+pad)>1||surface(x,z-pad)>1)return false;
 return true
}
function openSpot(x,z,road=false,max=30){
 for(let r=0;r<max;r+=1)for(let a=0;a<tau;a+=.42){
  const u=x+r*Math.cos(a),v=z+r*Math.sin(a);
  if(valid(u,v,.6)&&(!road||surface(u,v)===1))return point(u,v)
 }
}
function obstacle(x,z,w,d){
 for(let i=Math.floor((x-w/2)*2);i<=Math.ceil((x+w/2)*2);i++)for(let j=Math.floor((z-d/2)*2);j<=Math.ceil((z+d/2)*2);j++)nav[(j*3400+i)*2]=4;
}
function color(c){
 if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c,flatShading:true}));
 return mats.get(c)
}
const cube=new T.BoxGeometry(),orb=new T.SphereGeometry(.5,10,8),tube=new T.CylinderGeometry(.5,.5,1,10),plane=new T.PlaneGeometry();
function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
function piece(parent,geo,c,x,y,z,w,h,d){
 const b=new T.Mesh(geo,c.isMaterial?c:color(c));b.scale.set(w,h,d);b.position.set(x,y,z);parent.add(b);return b
}
const box=(p,c,...a)=>piece(p,cube,c,...a),ball=(p,c,...a)=>piece(p,orb,c,...a),cyl=(p,c,...a)=>piece(p,tube,c,...a);
function bar(p,c,a,b,r){
 const A=new V(...a),B=new V(...b),v=B.clone().sub(A),o=cyl(p,c,...A.lerp(B,.5).toArray(),r,v.length(),r);
 o.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return o
}
async function build(){
 const data=Uint8Array.from(atob('%%CAMPUS_BIN%%'),c=>c.charCodeAt(0));
 const buf=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const len=new DataView(buf).getUint32(0,true),[pal,batches]=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,len)));
 nav=new Uint8Array(buf,4+len,3400*2250*2).slice();
 const geoData=new Int16Array(buf,4+len+nav.length);
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true});
 // Add paver seams, facade reflections and subtle variation to the original flat colors.
 mat.onBeforeCompile=s=>{
  s.vertexShader='attribute float surfaceId; varying float sid; varying vec3 campus;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsid=surfaceId;campus=position;');
  s.fragmentShader='varying float sid; varying vec3 campus;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
  vec2 p=campus.xz;
  if (sid>20.5 && sid<21.5 || sid>19.5 && sid<20.5) {
    diffuseColor.rgb *= vec3(1.12,1.33,1.48)*(0.75+0.035*min(campus.y,22.));
    if(fract((p.x+p.y)*0.92)<.047)diffuseColor.rgb*=.46;
  } else if(campus.y<.4 && (sid>9.5&&sid<13.5||abs(sid-7.)<.4)){
    vec2 cell=p/1.7;
    vec2 grid=abs(fract(cell+.5)-.5)/max(fwidth(cell),vec2(.001));
    float seam=1.-smoothstep(.0,1.,min(grid.x,grid.y));
    diffuseColor.rgb*=1.-.19*seam*(1.-smoothstep(18.,55.,distance(cameraPosition,campus)));
    diffuseColor.rgb*=.96+.06*fract(sin(dot(floor(cell),vec2(23.2,17.3)))*423.65);
  } else if(abs(sid-5.)<.4){
    diffuseColor.rgb=vec3(.055,.41,.49)+.07*sin(p.y*6.+2.*sin(p.x*.9));
  }`)
 };
 let off=0;
 for(let count of batches){
  const pos=new Float32Array(count*9),rgb=new Uint8Array(count*9),ids=new Uint8Array(count*3);
  for(let i=0;i<count;i++,off+=10){
   let id=geoData[off+9],t=pal[id];
   ids.fill(id,i*3,i*3+3);
   for(let j=0;j<9;j++){
    let c=j%3;pos[9*i+j]=geoData[off+j]/(c===1?512:32)+[879,0,592][c];
    rgb[9*i+j]=Math.round(255*t[c])
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('color',new T.BufferAttribute(rgb,3,true));geo.setAttribute('surfaceId',new T.BufferAttribute(ids,1));geo.computeVertexNormals();geo.computeBoundingSphere();
  let m=new T.Mesh(geo,mat);m.receiveShadow=m.castShadow=true;scene.add(m);tiles.push(m);
 }
}
function setup(){
 renderer=new T.WebGLRenderer({canvas,antialias:!mobile,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 scene.background=new T.Color(0xaaddff);scene.fog=new T.Fog(0xd2eaf5,58,mobile?165:242);
 scene.add(new T.HemisphereLight(0xfff8ee,0xbbbfd2,1.82));
 light=new T.DirectionalLight(0xffedcd,2.05);light.castShadow=true;scene.add(light,light.target);
 Object.assign(light.shadow.camera,{near:1,far:225,left:-50,right:50,bottom:-50,top:50});light.shadow.camera.updateProjectionMatrix();
 light.shadow.mapSize.setScalar(mobile?1024:2048);light.shadow.bias=-.00036;light.shadow.normalBias=.035;
 sky=group(scene);
 const dome=new T.Mesh(new T.SphereGeometry(345,36,20),new T.ShaderMaterial({side:T.BackSide,
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:`varying vec3 p;void main(){vec3 dir=normalize(p);float v=clamp(dir.y*2.0,0.,1.);
 vec3 c=mix(vec3(.9,.96,.99),vec3(.23,.62,.92),pow(v,.7));
 float s=max(dot(dir,normalize(vec3(-.66,.53,-.51))),0.);
 gl_FragColor=vec4(c+vec3(.9,.7,.44)*pow(s,22.),1.);}`}));
 sky.add(dome);
 let cloud=new T.MeshBasicMaterial({color:0xf8fbff,fog:false});
 for(let i=0;i<17;i++){
  let a=i*tau/17,cl=group(sky,190*Math.cos(a),32+rand()*63,190*Math.sin(a));cl.rotation.y=-a;
  for(let j=-2;j<3;j++)ball(cl,cloud,0,2*(2-Math.abs(j)),j*10,20,8+rand()*8,24)
 }
 const mountain=new T.MeshBasicMaterial({color:0xb8d5df,fog:false});
 for(let j=0;j<24;j++){
  let a=j*tau/24;
  piece(sky,new T.ConeGeometry(1,1,6),mountain,230*Math.cos(a),-20,230*Math.sin(a),80,50+rand()*45,80)
 }
 for(let i=0;i<11;i++){
  let b=group(scene);birds.push(b);
  for(let s of [-1,1]){let wing=group(b);box(wing,0x415268,s*.36,0,0,.76,.065,.18)}
 }
 resize()
}
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
 renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.15:1.6,Math.sqrt(2000000/(innerWidth*innerHeight))));
 renderer.setSize(innerWidth,innerHeight,false)
}

const props=[];
function prop(x,z,a=0){
 let p=group(scene,x,ground(x,z),z);p.rotation.y=a;props.push(p);return p
}
function label(p,text,y,width,height,bg='#0e4958',ink='#fff6d8',z=0){
 const cv=document.createElement('canvas');cv.width=768;cv.height=Math.round(768*height/width);
 const g=cv.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,cv.width,cv.height);
 g.strokeStyle='#ffffff85';g.lineWidth=4;g.strokeRect(6,6,756,cv.height-12);
 g.font='bold '+Math.min(cv.height*.65,675/text.length)+'px Microsoft YaHei,sans-serif';
 g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;g.fillText(text,384,cv.height*.53);
 let tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 piece(p,plane,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),0,y,z,width,height,1)
}
function bike(parent){
 const p=group(parent),metal=0x233241,paint=0x18b4ab;
 for(let z of [-.64,.64]){
  piece(p,new T.TorusGeometry(.347,.049,6,22),metal,0,.4,z,1,1,1).rotation.y=PI/2;
  for(let a=0;a<PI;a+=PI/4)bar(p,0xa1b0b8,[0,.4+Math.cos(a)*.32,z+Math.sin(a)*.32],[0,.4-Math.cos(a)*.32,z-Math.sin(a)*.32],.013);
  bar(p,metal,[0,.4,z],[0,1.02,z*.68],.058);bar(p,paint,[0,.4,z],[0,.4,0],.058)
 }
 for(const [a,b] of [[[0,.4,0],[0,1.06,-.25]],[[0,.4,0],[0,.99,.44]],[[0,.95,-.22],[0,1,.44]],[[0,1.01,-.25],[0,.4,-.64]]])bar(p,paint,a,b,.073);
 bar(p,metal,[0,.99,.44],[0,1.26,.4],.06);box(p,metal,0,1.26,.4,.72,.055,.06);box(p,metal,0,1.04,-.24,.26,.1,.35);
 return p
}
function decorate(){
 for(let [x,z,txt,w,y,a=0] of [[595,665.2,'第 一 图 书 馆',15,9],[1160,366.5,'第 二 图 书 馆',21,12],[675,700,'一号实验楼',12,9],[516,700,'二号实验楼',12,9],[1108,777.5,'三 号 教 学 楼',17,10],[812,701,'明 德 楼',11,9],[594,1057,'河 南 理 工 大 学',22,12,PI],[595,1058,'河 南 理 工 大 学',22,12],[980,517,'学 海 餐 厅',11,6]]){
  let p=prop(x,z,a);label(p,txt,y,w,w*.18,'#843a2d','#ffe0a0')
 }
 for(let i=0;i<12;i++){
  let a=(i+.5)*PI/6,x=594+35.8*Math.sin(a),z=716+35.8*Math.cos(a),p=prop(x,z,a);
  box(p,0xeee0c4,0,.27,0,5.8,.52,1.35);box(p,0x57863d,0,.62,0,5.5,.48,1.15);
  for(let j=0;j<14;j++)ball(p,pick([0xff8a4c,0xffc95c,0xe05341,0xfdf3d8]),j*.38-2.5,.88+rand()*.15,rand()-.5,.33,.38,.36);
  obstacle(x,z,1.4,1.4)
 }
 for(let [x,z,a] of [[576,739,-.6],[611,740,.65],[570,698,.82],[619,698,-.82],[711,724,PI],[686,705,0],[594,809,PI],[937,715,PI],[1192,700,0],[889,741,0],[984,795,0],[981,875,0],[1161,378,0]]){
  let p=prop(x,z,a);
  for(let r of [-1,1])box(p,0x364352,1.2*r,.31,0,.14,.62,.58);
  for(let j=0;j<4;j++)box(p,0xa56033,0,.62,j*.18-.26,3.25,.11,.155);
  for(let j=0;j<3;j++)box(p,0xbc7343,0,.87+j*.19,-.34,3.25,.155,.11);
  obstacle(x,z,2.7,.7)
 }
 for(let x=229;x<1550;x+=39)for(let z of [706,724]){
  if((x>528&&x<665)||!valid(x,z))continue;
  let p=prop(x,z);cyl(p,0x35475a,0,2.65,0,.12,5.3,.12);cyl(p,0x33455a,0,.43,0,.26,.86,.26);ball(p,0xfff5dd,0,5.35,0,.58,.74,.58);obstacle(x,z,.15,.15)
 }
 for(let [x,z,a] of [[566,729,1],[602,749,-1],[577,681,.45],[614,680,-.45],[642,715,0],[753,712,1],[914,839,1],[1186,706,1],[1035,707,.6],[1168,390,0],[608,999,0]]){
  let p=prop(x,z,a);
  cyl(p,0x273d51,0,2.45,0,.11,4.9,.11);
  for(let k=0;k<2;k++){
   const [name,dx,dz]=k?['世纪广场',594,716]:['南大门',594,1054];
   let side=(dx-x)*Math.cos(a)-(dz-z)*Math.sin(a)>0?1:-1;
   let s=group(p,side*.62,0,0);box(s,0x0f4650,0,4.1-k*.54,0,2.25,.49,.1);
   label(s,side>0?name+' →':'← '+name,4.1-k*.54,2.25,.49,'#164959','#ffffff',.056);
  }
  obstacle(x,z,.2,.2)
 }
 for(let [x,z] of [[573,722],[612,702],[560,718],[616,716],[575,790],[614,812],[578,754],[610,744],[580,695],[606,693]]){
  let p=prop(x,z);cyl(p,0x233b50,0,2.6,0,.074,5.2,.074);
  box(p,0x385267,.58,5.07,0,1.4,.05,.06);
  const banner=group(p,.64,0,0);label(banner,'HPU',3.62,1.12,2.87,x%3?'#186399':'#dc6144');
  box(banner,0xffca50,0,2.3,0,1.12,.23,.02);obstacle(x,z,.1,.1)
 }
 for(let [x,z] of [[563,709],[617,686],[688,724],[831,707],[1110,743],[985,870],[1185,373],[591,1004]]){
  for(let j=0;j<4;j++){let p=prop(x+j*.88,z,.28);bike(p);obstacle(x+j*.88,z,.6,1.35)}
 }
 for(let [x,z] of [[567,743],[629,707],[678,723],[608,824],[1046,706],[1188,389],[931,837],[1241,721]]){
  let p=prop(x,z);box(p,0x3f5262,0,1.65,0,3.35,1.96,.23);
  for(let s of [-1,1])box(p,0x374653,1.38*s,.4,0,.12,.9,.13);
  label(p,'校园公告栏',2.28,3.15,.53,'#186a68','#fff',.12);
  for(let j=0;j<4;j++)box(p,[0xffce65,0xe6ede5,0xf97652,0xaeccc9][j],j*.73-1.12,1.4,.13,.62,1,.02);
  obstacle(x,z,3.3,.46)
 }
}
const shadowMat=new T.MeshBasicMaterial({color:0x293747,transparent:true,opacity:.23,depthWrite:false});
function person(role='同学',me=false){
 const root=group(scene),body=group(root),teacher=role.includes('老师'),sport=role==='跑步社员',female=rand()>.5&&!me;
 const skin=pick([0xffce9b,0xeeb789,0xf6bf8d]),hair=pick([0x241f2c,0x302634,0x413134]),coat=me?0x135cca:teacher?0x495568:role==='迎新志愿者'?0x1885cb:pick([0xb04b46,0x008d85,0xf19946,0x5096aa,0x344977,0xe4cb92,0x925fa3,0x467660,0xf8f6ee]),pants=me?0x213454:pick([0x435477,0x344056,0x31383c,0x7f7876]);
 let silhouette=piece(root,new T.CircleGeometry(.5,18),shadowMat,0,.047,0,.47,1.73,1);
 silhouette.rotation.order='YXZ';silhouette.rotation.x=-PI/2;
 let shadow=piece(root,new T.CircleGeometry(.47,16),shadowMat,0,.05,0,1,.72,1);shadow.rotation.x=-PI/2;
 const torso=group(body,0,.91,0),head=group(torso,0,.89,.02),legs=[],arms=[],shins=[],elbows=[];
 box(torso,coat,0,.34,0,.56,.69,.36);ball(torso,coat,0,.66,0,.62,.22,.4);
 box(torso,me?0x123d82:coat,0,.03,0,.58,.1,.38);
 box(torso,0xfef2dc,0,.38,.189,.04,.6,.02);cyl(torso,skin,0,.74,0,.23,.27,.23);
 ball(head,skin,0,.105,.025,.53,.57,.53);ball(head,hair,0,.23,-.02,.576,.49,.57);
 for(let s of [-1,1]){
  ball(head,hair,.233*s,.1,-.055,.103,.28,.26);
  ball(head,skin,.261*s,.05,.015,.086,.124,.095);
  ball(head,0x20212a,.092*s,.068,.268,.048,.073,.026)
 }
 box(head,0xbb714e,0,-.016,.26,.079,.016,.019);
 if(female){ball(head,hair,0,.095,-.29,.3,.42,.28);ball(head,hair,0,-.14,-.32,.25,.39,.21)}
 if(me||sport){cyl(head,me?0x174b9a:0xe64c32,0,.337,0,.607,.19,.607);ball(head,me?0x1b5cba:0xed5d32,0,.42,0,.58,.2,.58);ball(head,0xf9eed7,0,.262,.226,.58,.05,.445);box(head,0xffca49,0,.37,-.30,.14,.06,.023)}
 if(teacher){box(head,0x202331,0,.076,.272,.394,.033,.025);box(torso,0xf7cc76,.31,.23,.19,.22,.35,.11)}
 else if(!sport){
  const bag=me?0xffad2f:pick([0x694c42,0x23324b,0x536451,0xb49a78]);
  for(let s of [-1,1])box(torso,0x223442,s*.21,.42,.176,.073,.58,.061);
  box(torso,bag,0,.4,-.246,.494,.596,.25);ball(torso,bag,0,.67,-.246,.495,.19,.25);
  box(torso,0x373a44,0,.245,-.382,.433,.25,.067);box(torso,bag,0,.232,-.41,.416,.212,.043);box(torso,0xfff7e1,0,.51,-.38,.2,.104,.022);
  if(me)box(torso,0x214579,0,.51,-.399,.13,.042,.015);
 }
 for(let s of [-1,1]){
  let leg=group(body,s*.151,.93,0),shin=group(leg,0,-.425,0),arm=group(torso,s*.363,.61,0),fore=group(arm,0,-.32,0);
  box(leg,pants,0,-.215,0,.244,.465,.25);box(shin,sport?skin:pants,0,-.195,0,.205,.41,.21);
  box(shin,0xfbf8e9,0,-.418,.05,.233,.172,.364);box(shin,me?0x1b5cba:0x334255,0,-.462,.05,.24,.044,.37);
  ball(arm,me?0xfff6e6:coat,0,0,0,.24,.26,.29);
  box(arm,me?0xfff6e6:coat,0,-.153,0,.21,.332,.25);
  box(fore,sport?skin:me?0xfff6e6:coat,0,-.121,0,.187,.3,.213);
  box(fore,coat,0,-.245,0,.194,.068,.228);ball(fore,skin,0,-.362,.01,.176,.204,.19);
  arms.push(arm);legs.push(leg);shins.push(shin);elbows.push(fore)
 }
 if(me){
  const book=group(arms[1],0,-.66,0);book.name='library-book';
  box(book,0x89394a,.12,.08,0,.12,.52,.37);box(book,0xfff5d7,.12,.09,0,.09,.51,.382);
 }
 root.scale.setScalar(me?1:teacher?.96:.82+rand()*.15);
 return {root,silhouette,body,arms,legs,shins,elbows,head,torso,role,shadow,phase:rand()*tau,angle:PI}
}
function animate(a,dt,speed,ride=false,jump=false){
 a.phase+=dt*speed*(ride?1:2.38);
 const step=Math.sin(a.phase),amp=Math.min(speed/4,1);
 a.body.position.y=ride?.18:Math.abs(step)*amp*.077+.013*Math.sin(time*2+a.phase);
 a.torso.rotation.x=ride?.39:amp*.17;
 a.head.rotation.y=speed<.1?Math.sin(time*.78+a.phase)*.28:0;
 for(let i=0;i<2;i++){
  let s=(i?1:-1)*step;
  a.legs[i].rotation.x=ride?-1.13+.44*s:jump?-.6+i*.72:-s*amp*.74;
  a.shins[i].rotation.x=ride?.91+s*.42:jump?.7:amp*Math.max(0,-s)*.8;
  a.arms[i].rotation.x=ride?-.44:jump?-1:s*amp*.67;
  a.elbows[i].rotation.x=ride?-.55:-.18-.59*amp
 }
 a.root.rotation.y=a.angle;
 const az=1.035-a.angle;
 a.silhouette.rotation.y=az;
 a.silhouette.position.set(.73*Math.sin(az),a.shadow.position.y-.01,.73*Math.cos(az))
}

// A shared road-biased routing grid. Re-check each segment at walking resolution.
function line(a,b,pad=.32){
 let n=Math.ceil(dist(a,b)*2.5);
 for(let j=1;j<=n;j++)if(!valid(a.x+(b.x-a.x)*j/n,a.z+(b.z-a.z)*j/n,pad))return false;
 return true
}
const stride=3,cols=570,grid=new Uint8Array(cols*377);
function routeGrid(){
 for(let z=96;z<1089;z+=stride)for(let x=141;x<1620;x+=stride){
  if(valid(x,z,.55))grid[(x+z*cols)/stride]=surface(x,z)?10:18
 }
}
const cell=i=>point(i%cols*stride,Math.floor(i/cols)*stride);
function closest(p){
 let a=Math.round(p.x/stride)+Math.round(p.z/stride)*cols;
 for(let r=0;r<=3;r++)for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
  const k=a+i+j*cols;if(grid[k]&&line(p,cell(k)))return k
 }
 return -1
}
function path(from,to,limit=45000){
 if(!to)return [];
 if(dist(from,to)<22&&line(from,to))return [to];
 let src=closest(from),end=closest(to);
 if(src<0||end<0)return [];
 let heap=[],cost=new Map([[src,0]]),parent=new Map();
 function add(k,d){
  let dx=Math.abs(k%cols-end%cols),dz=Math.abs(Math.floor(k/cols)-Math.floor(end/cols));
  let v={k,d,f:d+10*Math.max(dx,dz)+4*Math.min(dx,dz)},i=heap.length;
  while(i>0&&heap[(i-1)>>1].f>v.f){heap[i]=heap[(i-1)>>1];i=(i-1)>>1}heap[i]=v
 }
 add(src,0);
 while(heap.length&&limit--){
  let {k,d}=heap[0],last=heap.pop();
  if(heap.length){
   let i=0;
   while(i*2+1<heap.length){
    let a=i*2+1;if(a+1<heap.length&&heap[a+1].f<heap[a].f)a++;
    if(last.f<=heap[a].f)break;heap[i]=heap[a];i=a
   }
   heap[i]=last
  }
  if(d!==cost.get(k))continue;
  if(k===end){
   let list=[to];while(k!==src){list.push(cell(k));k=parent.get(k)}list.push(cell(src));
   return list.reverse()
  }
  for(let off of [-1,1,-cols,cols,cols-1,cols+1,-cols-1,-cols+1]){
   let l=k+off;if(!grid[l])continue;
   let c=d+grid[l]*((Math.abs(off)===1||Math.abs(off)===cols)?1:1.414);
   if(c>=(cost.get(l)??Infinity)||!line(cell(k),cell(l)))continue;
   cost.set(l,c);parent.set(l,k);add(l,c)
  }
 }
 return []
}
function place(a,p){
 a.x=p.x;a.z=p.z;
 a.root.position.set(a.x,ground(a.x,a.z),a.z)
}
function walker(a,close){
 for(let i=0;i<16;i++){
  let angle=rand()*tau,r=close?7+rand()*28:31+rand()*46;
  let p=openSpot(player.x+Math.sin(angle)*r,player.z+Math.cos(angle)*r,true,15);
  if(p&&dist(p,player)>6&&crowds.every(b=>a===b||dist(b,p)>1.8)){
   place(a,p);a.way=[];a.wait=rand()*1.3;a.root.visible=true;return
  }
 }
 a.root.visible=false
}
function populate(){
 for(let i=0;i<(mobile?17:29);i++){
  let role=pick(['背包同学','志愿者','辅导员老师','跑步社员','摄影社同学','背包同学','大一新生','读书会同学']);
  let a=person(role);a.speed=role==='跑步社员'?3.7:1.12+rand()*.97;walker(a,i<14);crowds.push(a)
 }
}
// Stationary reading groups, track runners and a basketball dribble drill.
const activities=[];
function clubs(){
 for(let [x,z,role,count] of [[565,691,'读书会同学',2],[617,738,'摄影社同学',2],[722,722,'背包同学',2],[1144,376,'读书会同学',2],[1460,580,'跑步社员',5],[990,939,'跑步社员',4],[865,932,'篮球社同学',2],[1435,415,'篮球社同学',3]]){
  for(let j=0;j<count;j++){
   const a=person(role);a.anchor=point(x,z);a.offset=j*2.1+rand()*.35;
   if(role==='跑步社员')a.runner=true;
   else if(role==='篮球社同学'){
    a.ball=ball(a.root,0xd8601e,.66,.22,.32,.36,.36,.36);a.angle=j%2?PI:0;place(a,point(x+j*2,z+j%2*5))
   }else{
    a.angle=j?PI/2:-PI/2;place(a,point(x+(j?-1:1),z));
    box(a.torso,0x9e4332,0,.31,.39,.53,.37,.072).rotation.x=.45;
    box(a.torso,0xffefce,0,.348,.35,.52,.38,.053).rotation.x=.45
   }
   activities.push(a)
  }
 }
}
function clubTick(dt){
 for(let a of activities){
  a.root.visible=dist(a.anchor,player)<(a.runner?129:57);
  if(!a.root.visible)continue;
  if(a.runner){
   let u=time*.086+a.offset;
   a.angle=Math.atan2(Math.cos(u)*36,-Math.sin(u)*61);
   place(a,point(a.anchor.x+Math.sin(u)*36,a.anchor.z+Math.cos(u)*61));
   animate(a,dt,4.6)
  }else{
   animate(a,dt,0);
   if(a.ball){
    let y=Math.abs(Math.sin(4.6*time+a.offset));
    a.ball.position.y=.2+y*.85;a.arms[1].rotation.x=-.35-y*.63
   }else{
    a.elbows.forEach(e=>e.rotation.x=-1.5);a.head.rotation.x=.26
   }
  }
  if(dist(a,player)<2.8&&(!near||dist(a,player)<dist(near,player)))near=a
 }
}
let planner=0;
function students(dt){
 let best=3.2;near=null;
 for(let a of crowds){
  if(!a.root.visible||dist(a,player)>100){walker(a,false);continue}
  let d=dist(a,player);a.body.visible=a.shadow.visible=a.silhouette.visible=d<61;
  if(d<best){near=a;best=d}
  let speed=a.speed;a.wait-=dt;
  if(a===crowds[planner]&&a.wait<=0&&!a.way.length){
   let to=openSpot(a.x+rand()*64-32,a.z+rand()*64-32,true,15);
   if(to)a.way=path(a,to,500)
  }
  if(!a.way.length||a.wait>0||d<1.65){
   speed=0;if(d<2.8)a.angle=Math.atan2(player.x-a.x,player.z-a.z)
  }else{
   const p=a.way[0],gap=dist(a,p);
   let dx=p.x-a.x,dz=p.z-a.z;
   if(gap<.18){a.way.shift();if(!a.way.length)a.wait=rand()*6}
   else{
    let dir=Math.atan2(dx,dz);a.angle+=Math.sin(dir-a.angle)*Math.min(1,dt*12);
    if(Math.cos(dir-a.angle)<-.9)a.angle=dir;
    const t=Math.min(1,speed*dt/gap);
    if(valid(a.x+dx*t,a.z+dz*t,.24))place(a,point(a.x+dx*t,a.z+dz*t));else a.way=[]
   }
  }
  if(a.body.visible)animate(a,dt,speed)
 }
 planner=(planner+1)%crowds.length
}
const talk={
 '篮球社同学':['下午三点，东区球场见！','打完这场就去食堂。'],
 '背包同学':['我得赶去三号教学楼，回头见！','馨月湖旁边那条小路，傍晚特别好看。'],
 '摄影社同学':['拍照的时候，记得把湖边的红屋顶也拍进去。','去南门看看吧，拱顶很上镜。'],
 '志愿者':['点小地图就能查路，别在宿舍区绕圈啦。','金色纪念章散落在校园各处，碰到就能收集。'],
 '辅导员老师':['骑车经过路口时记得慢一点。','图书馆就在世纪广场北面。'],
 '跑步社员':['我在练五公里，来跑一段？','运动场见！'],
 '大一新生':['原来有两个图书馆！我刚才走错了。','你好，我也在逛校园。'],
 '读书会同学':['还书之后，来读书会坐坐吧。','我喜欢在湖边读诗。']
};
function beep(freq=700,delay=0){
 if(muted||!audioCtx)return;
 let o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime+delay;
 o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.065,t);g.gain.exponentialRampToValueAtTime(.0001,t+.23);
 o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.25)
}
function say(s,d=3.2){$('#msg').textContent=s;$('#msg').hidden=false;stopAt=time+d}
function persist(){
 try{localStorage.setItem('hpu-walk-v1',JSON.stringify({stage,taken:[...taken],timer,elapsed,x:player.x,z:player.z,yaw}))}catch{}
}
function load(){
 try{
  let s=JSON.parse(localStorage.getItem('hpu-walk-v1'));
  if(s&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=tasks.length){
   stage=s.stage;taken=new Set(s.taken);timer=s.timer;elapsed=s.elapsed;
   if(valid(s.x,s.z)){player=point(s.x,s.z);yaw=s.yaw}
  }
 }catch{}
}
function gold(){
 let p=group(scene),m=new T.MeshBasicMaterial({color:0xffc537});
 piece(p,new T.RingGeometry(1.84,2,50),new T.MeshBasicMaterial({color:0xffc537,side:T.DoubleSide}),0,.12,0,1,1,1).rotation.x=-PI/2;
 piece(p,tube,new T.MeshBasicMaterial({color:0xffbe31,transparent:true,opacity:.14,depthWrite:false}),0,.42,0,3.96,.74,3.96);
 const arrow=piece(p,new T.ConeGeometry(.38,.59,4),m,0,3.25,0,1,1,1);arrow.rotation.x=PI;
 return p
}
function token(x,z,i){
 const p=openSpot(x,z);if(!p)return;
 const obj=group(scene,p.x,ground(p.x,p.z)+1.25,p.z);
 const c=cyl(obj,0xffb52a,0,0,0,.94,.135,.94);c.rotation.x=PI/2;
 for(let s of [-1,1]){
  piece(obj,new T.TorusGeometry(.39,.033,5,20),0xffefaa,0,0,s*.078,1,1,1);
  box(obj,0xfffae0,0,0,s*.076,.42,.102,.03);for(let u of [-.18,.18])box(obj,0xfffae0,u,0,s*.076,.093,.45,.03)
 }
 tokens.push({...p,i,obj})
}
function setTask(){
 if(host)scene.remove(host.root);
 host=null;
 hero.root.getObjectByName('library-book').visible=stage===1;
 let t=tasks[stage];
 if(t&&[0,1,3,7].includes(stage)){
  host=person(t.who);place(host,t);host.angle=0;
  if(stage===0){
   let sign=group(host.root,0,2.31,0);label(sign,'迎新志愿者',.24,1.45,.365,'#116eb2','#ffffff');
  }
 }
 marker.visible=!!t;
 if(t)marker.position.set(t.x,ground(t.x,t.z),t.z);
 if(!t&&!mark)mark=tokens.filter(c=>!taken.has(c.i)).sort((a,b)=>dist(a,player)-dist(b,player))[0]||null;
 lastRoute=-20;status()
}
function status(){
 let t=tasks[stage];
 $('#chapter').textContent=(t?'理工漫游　'+String(stage+1).padStart(2,'0')+' / 08':'自由漫游')+'　◆ '+taken.size+' / '+tokens.length;
 $('#title').textContent=t?t.name:taken.size===tokens.length?'校园图鉴已集齐':'校园寻章';
 $('#hint').textContent=t?t.hint:'探索校园，收集金色纪念章';
}
function finish(){
 let t=tasks[stage];if(!t)return;
 if(stage===2)photo();
 if(stage===3)timer=0;
 say((host?t.who+'　':'')+t.line+(stage===6?'\n接力用时 '+timer.toFixed(1)+' 秒':''),4.6);
 stage++;mark=null;beep(660);beep(990,.12);
 setTask();persist()
}
function photo(){
 const old=marker.visible;marker.visible=false;
 let cam=new T.PerspectiveCamera(64,innerWidth/innerHeight,.2,480);
 cam.position.set(730,7,716);cam.lookAt(763,1,814);renderer.render(scene,cam);
 const frame=$('#flash');frame.style.transition='none';frame.style.opacity=1;requestAnimationFrame(()=>{frame.style.transition='opacity .45s';frame.style.opacity=0});
 const snap=canvas.toDataURL('image/jpeg',.85);marker.visible=old;
 $('#album').href=snap;$('#album').hidden=false;
 try{localStorage.setItem('hpu-photo',snap)}catch{}
}
function interact(){
 if(mode!=='run')return;
 if(tasks[stage]&&dist(player,tasks[stage])<3.65){finish();return}
 if(near&&dist(near,player)<3.3){near.wait=4;near.angle=Math.atan2(player.x-near.x,player.z-near.z);say(near.role+'　'+pick(talk[near.role]));beep(510)}
}
function progress(dt){
 let t=tasks[stage];let close=t&&dist(t,player)<3.65;
 if(t){
  marker.children[2].position.y=3.06+Math.sin(time*3)*.18;
  marker.children[2].rotation.y=time;
  if(host){host.angle=Math.atan2(player.x-host.x,player.z-host.z);animate(host,dt,0)}
  if(stage>=4&&stage<=6){timer+=dt;if(close){finish();return}}
 }
 const prompt=$('#prompt');
 prompt.hidden=!near&&!close;
 if(!prompt.hidden)prompt.textContent=(mobile?'':'E　')+(close?(stage===2?'拍摄湖景':'对话 · '+t.who):'打招呼 · '+near.role);
 for(const c of tokens){
  c.obj.visible=!taken.has(c.i)&&dist(player,c)<90;
  if(!c.obj.visible)continue;
  c.obj.rotation.y=time*1.65;c.obj.position.y=ground(c.x,c.z)+1.12+.13*Math.sin(time*3);
  if(dist(player,c)<1.75){
   taken.add(c.i);beep(780);beep(1180,.1);
   say(taken.size===tokens.length?'集齐全部校园纪念章！':'获得校园纪念章　'+taken.size+' / '+tokens.length);
   if(mark===c)mark=null;if(stage>=tasks.length)setTask();else status();persist()
  }
 }
 if(time>stopAt)$('#msg').hidden=true
}

const mini=$('#radar'),big=$('#big');
function makeAtlas(){
 atlasMap=document.createElement('canvas');atlasMap.width=1700;atlasMap.height=1125;
 let g=atlasMap.getContext('2d'),img=g.createImageData(1700,1125);
 let colors=[[138,181,135],[248,238,209],[77,166,198],[83,99,111],[81,147,101]];
 for(let y=0;y<1125;y++)for(let x=0;x<1700;x++){
  let i=4*(y*1700+x),c=colors[surface(x,y)];
  img.data[i]=c[0];img.data[i+1]=c[1];img.data[i+2]=c[2];img.data[i+3]=255
 }
 g.putImageData(img,0,0);
 for(let [x,z,r] of [[594,716,38],[1461,578,44],[990,939,40]]){
  g.strokeStyle=x===1461?'#477fb7':x===990?'#c27752':'#ab996d';g.lineWidth=6;
  g.beginPath();g.ellipse(x,z,r,x===594?r:r*1.62,0,0,tau);g.stroke();
  if(x!==594){g.fillStyle='#81ad67';g.fillRect(x-27,z-48,54,96)}
 }
}
function mapView(full){
 const cv=full?big:mini,g=cv.getContext('2d'),zoom=full?1:biking?1.46:2.68;
 g.save();g.fillStyle='#467563';g.fillRect(0,0,cv.width,cv.height);
 if(full)g.translate(-120,-80);
 else{g.translate(180,180);g.rotate(-yaw);g.scale(zoom,zoom);g.translate(-player.x,-player.z)}
 g.drawImage(atlasMap,0,0);
 function dot(p,r,c){
  g.beginPath();g.fillStyle=c;g.arc(p.x,p.z,r/zoom,0,tau);g.fill();
  g.strokeStyle='#233445';g.lineWidth=full?2:1;g.stroke()
 }
 if(full){
  g.font=innerHeight<550||innerWidth<580?'bold 32px Microsoft YaHei, sans-serif':'bold 21px Microsoft YaHei, sans-serif';g.textAlign='center';g.lineWidth=5;g.strokeStyle='#f5f4e6';g.fillStyle='#112c3b';
  for(let [name,x,z] of landmarks){if((innerHeight<550||innerWidth<580)&&['体育馆','第一图书馆','竹园','学海餐厅','兰园','综合实验楼','国家重点实验室','学府餐厅','明德楼'].includes(name))continue;g.strokeText(name,x,z-13);g.fillText(name,x,z-13)}
 }
 if(route.length){
  g.beginPath();g.moveTo(player.x,player.z);for(let q of route)g.lineTo(q.x,q.z);
  g.lineJoin='round';g.lineWidth=10/zoom;g.strokeStyle='#1c43498c';g.stroke();g.lineWidth=6/zoom;g.strokeStyle=mark?'#34e2db':'#ffbd31';g.stroke()
 }
 for(let c of tokens)if(!taken.has(c.i))dot(c,full?7:5,'#ffdf67');
 if(!full)for(let a of crowds)if(a.root.visible)dot(a,4,'#fefefe');
 if(mark)dot(mark,12,'#43e4df');if(tasks[stage])dot(tasks[stage],14,'#ffc53f');
 g.translate(player.x,player.z);g.rotate(yaw);g.scale(1/zoom,1/zoom);
 g.beginPath();g.moveTo(0,-20);g.lineTo(-13,14);g.lineTo(0,8);g.lineTo(13,14);g.closePath();g.fillStyle='#197afd';g.fill();g.lineWidth=4;g.strokeStyle='#fff';g.stroke();g.restore();
 if(!full){
  const x=180-153*Math.sin(yaw),y=180-153*Math.cos(yaw);
  dot({x,y},44,'#193848');g.font='bold 20px system-ui';g.textAlign='center';g.fillStyle='white';g.fillText('N',x,y+7);
  let spot=landmarks.reduce((a,b)=>Math.hypot(b[1]-player.x,b[2]-player.z)<Math.hypot(a[1]-player.x,a[2]-player.z)?b:a);
  $('#loc').textContent=spot[0]+'　'+Math.round(vel*3.96)+' km/h'
 }
}
function navigation(){
 const dest=mark||tasks[stage],pin=$('#pin');
 if(!dest){pin.hidden=true;route=[];return}
 if(mark&&dist(mark,player)<2&&!tokens.includes(mark)){mark=null;lastRoute=-10;say('已到达标记地点');return}
 if(time-lastRoute>1.75){
  route=path(player,dest);lastRoute=time
 }
 while(route.length&&dist(route[0],player)<3.1)route.shift();
 let d=dist(player,dest);pin.hidden=d<3.5;
 let v=new V(dest.x,ground(dest.x,dest.z)+3.85,dest.z).project(camera);
 const angle=Math.atan2(dest.x-player.x,player.z-dest.z)-yaw;
 let edge=v.z>1||Math.abs(v.x)>.86||Math.abs(v.y)>.77;
 pin.classList.toggle('edge',edge);pin.style.background=mark?'#67ecdb':'';
 pin.textContent=(edge?(Math.cos(angle)<-.72?'↶ ':Math.sin(angle)>0?'→ ':'← '):(mark?'目的地 ':'任务 '))+Math.round(d*1.1)+' m';
 pin.style.left=edge?(Math.sin(angle)>0?'87%':'13%'):(50+v.x*50)+'%';
 pin.style.top=edge?'48%':Math.max(mobile?24:16,50-v.y*50)+'%'
}
const joy={x:0,z:0};
function move(dt){
 let x=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))+joy.x;
 let z=Number(keys.has('KeyS')||keys.has('ArrowDown'))-Number(keys.has('KeyW')||keys.has('ArrowUp'))+joy.z;
 let norm=Math.hypot(x,z),fast=boost||keys.has('ShiftLeft')||keys.has('ShiftRight');
 const target=Math.min(1,norm)*(biking?(fast?17:12):fast?7.9:4.5);
 vel+=(target-vel)*(1-Math.exp(-dt*(biking?5.4:17)));
 if(norm>.05){
  const a=Math.atan2(x*Math.cos(yaw)-z*Math.sin(yaw),z*Math.cos(yaw)+x*Math.sin(yaw));
  hero.angle+=Math.atan2(Math.sin(a-hero.angle),Math.cos(a-hero.angle))*(1-Math.exp(-dt*(biking?8:20)))
 }
 const segs=Math.ceil(vel*dt/.18);
 let moved=0;
 for(let j=0;j<segs;j++){
  let dx=Math.sin(hero.angle)*vel*dt/segs,dz=Math.cos(hero.angle)*vel*dt/segs;
  if(valid(player.x+dx,player.z)){player.x+=dx;moved+=Math.abs(dx)}
  if(valid(player.x,player.z+dz)){player.z+=dz;moved+=Math.abs(dz)}
 }
 if(moved<.0001)vel=0;
 rise-=16*dt;alt+=rise*dt;
 if(alt<0){alt=rise=0}
 const groundY=ground(player.x,player.z);
 hero.root.position.set(player.x,groundY+alt,player.z);hero.shadow.position.y=.056-alt;
 animate(hero,dt,vel,biking,alt>.06);
 cycle.visible=biking;
 if(biking){cycle.position.copy(hero.root.position);cycle.rotation.y=hero.angle;cycle.translateZ(.22)}
}
function view(){
 const top=hero.root.position.clone();top.y+=1.82;
 const side=Math.min(1.12,camera.aspect*1.07),sx=side*Math.cos(yaw),sz=side*Math.sin(yaw);
 if(surface(top.x+sx,top.z+sz)!==3){top.x+=sx;top.z+=sz}
 const L=biking?6.75:5.2;
 let arm=new V(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)),len=L;
 for(let i=.42;i<L;i+=.21){
  let p=top.clone().addScaledVector(arm,i);
  if(surface(p.x,p.z)===3||p.y<ground(p.x,p.z)+.25){len=Math.max(.45,i-.3);break}
 }
 camera.position.copy(top).addScaledVector(arm,len);
 camera.lookAt(top.addScaledVector(arm,-3));camera.updateMatrixWorld();sky.position.copy(camera.position);
 hero.body.visible=cycle.visible?len>1.1:len>.88;
 if(dist(light.target.position,player)>13){
  light.target.position.set(player.x,0,player.z);light.position.set(player.x-66,94,player.z-39);
  renderer.shadowMap.needsUpdate=true
 }
 for(const m of tiles){
  const s=m.geometry.boundingSphere;
  m.visible=dist(s.center,player)<scene.fog.far+s.radius;
  m.castShadow=m.visible&&dist(s.center,player)<84+s.radius
 }
 for(let p of props)p.visible=dist(p.position,player)<119;
 birds.forEach((b,i)=>{
  const a=time*.21+i*.44;
  b.position.set(594+26*Math.sin(a),13+i%4*1.3,705+28*Math.cos(a));b.rotation.y=a;
  b.children.forEach((w,k)=>w.rotation.z=(k?1:-1)*Math.sin(time*5+i)*.42)
 })
}
function tick(){
 requestAnimationFrame(tick);
 const now=performance.now()/1000,dt=Math.min(.065,now-last);last=now;if(mode!=='run')return;
 time+=dt;elapsed+=dt;
 move(dt);students(dt);clubTick(dt);view();progress(dt);navigation();
 if(time>=nextHud){
  nextHud=time+.11;mapView(false);
  const mins=Math.floor(540+elapsed*.6)%1440;
  $('time').textContent=[Math.floor(mins/60),mins%60].map(x=>String(x).padStart(2,'0')).join(':');
  if(stage>=4&&stage<=6)$('#hint').textContent=tasks[stage].hint+'　'+timer.toFixed(1)+' s'
 }
 if(time>nextSave){persist();nextSave=time+5}
 renderer.render(scene,camera)
}
function mount(){
 if(mode!=='run'||alt>0)return;
 biking=!biking;$('#ride').textContent=biking?'下车':'骑车';beep(550);say(biking?'已骑上校园单车':'已下车',1.2)
}
function jump(){if(mode==='run'&&!alt&&!biking){rise=6;alt=.02;beep(320)}}
function release(){keys.clear();joy.x=joy.z=0;$('#knob').style.transform='';stickID=pointer=null}
function panel(next){
 release();mode=next;$('#menu').hidden=next!=='menu';$('#atlas').hidden=next!=='map';$('#hud').hidden=next!=='run';
 if(next==='map')mapView(true);
 if(next==='menu'){
  $('#heading').textContent=stage===8?'今日行程完成':'理工漫游 · 已暂停';
  $('#score').textContent='任务 '+stage+' / 8　纪念章 '+taken.size+' / '+tokens.length+(stage>=7?'　接力 '+timer.toFixed(1)+' 秒':'')+'　进度已在本机自动保存';
  persist()
 }
}
let pointer=null,stickID=null,origin;
function controls(){
 const stick=$('#stick'),knob=$('#knob');
 function drag(e){
  const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2,r=Math.max(b.width*.32,Math.hypot(x,z));
  joy.x=x/r;joy.z=z/r;knob.style.transform='translate('+joy.x*b.width*.32+'px,'+joy.z*b.height*.32+'px)'
 }
 stick.onpointerdown=e=>{stickID=e.pointerId;stick.setPointerCapture(stickID);drag(e)};
 stick.onpointermove=e=>{if(e.pointerId===stickID)drag(e)};
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(e.pointerId===stickID){joy.x=joy.z=0;knob.style.transform='';stickID=null}};
 canvas.onpointerdown=e=>{if(mode!=='run'||pointer!=null)return;pointer=e.pointerId;canvas.setPointerCapture(pointer);origin=e};
 canvas.onpointermove=e=>{
  if(pointer!==e.pointerId)return;
  yaw+=(e.clientX-origin.clientX)*.006;pitch=clamp(pitch+(e.clientY-origin.clientY)*.005,-.18,.97);origin=e
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===pointer)pointer=null};
 canvas.ondblclick=()=>{yaw=PI-hero.angle;pitch=.2};
 canvas.oncontextmenu=e=>e.preventDefault();
 window.addEventListener('keydown',e=>{
  if(e.repeat)return;
  if(e.code==='Escape'){panel(mode==='run'?'menu':'run');return}
  if(e.code==='KeyM'){panel(mode==='map'?'run':'map');return}
  if(mode!=='run')return;
  keys.add(e.code);
  if(e.code==='KeyB')mount();
  if(e.code==='Space'){e.preventDefault();jump()}
  if(e.code==='KeyE')interact()
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',release);window.addEventListener('resize',resize);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')panel('menu')});
 window.addEventListener('pagehide',persist);
 $('#sound').onclick=()=>{
  muted=!muted;
  if(!muted){audioCtx??=new AudioContext();audioCtx.resume();beep()}
  $('#wave').setAttribute('d',muted?'M16 9L22 15M22 9L16 15':'M15 8Q19 12 15 16M18 5Q25 12 18 19')
 };
 $('#jump').onclick=jump;$('#ride').onclick=mount;$('#dash').onclick=()=>{boost=!boost;$('#dash').textContent=boost?'慢行':'跑步';$('#dash').style.color=boost?'#ffcc51':''};
 $('#prompt').onclick=interact;$('#pause').onclick=()=>panel('menu');
 $('#resume').onclick=$('#closemap').onclick=()=>panel('run');
 $('#openmap').onclick=mini.onclick=()=>panel('map');
 $('#respawn').onclick=()=>{player=point(587,746);hero.angle=PI;yaw=0;pitch=.2;alt=rise=vel=0;lastRoute=-10;panel('run');persist()};
 $('#restart').onclick=()=>{
  if(!confirm('清除当前游戏进度和纪念章，重新开始？'))return;
  stage=elapsed=timer=0;mark=null;taken.clear();setTask();$('#respawn').click();if(biking)mount()
 };
 $('#clear').onclick=()=>{mark=null;lastRoute=-10;panel('run')};
 big.onclick=e=>{
  const r=big.getBoundingClientRect();
  mark=openSpot(120+(e.clientX-r.left)*1520/r.width,80+(e.clientY-r.top)*1020/r.height,false,60);
  lastRoute=-10;panel('run');say(mark?'已设置导航，打开地图可切回任务':'此处无法到达')
 };
 if(location.protocol==='file:')$('#original').hidden=true;
}
let last=0,nextHud=0,nextSave=0;
async function start(){
 setup();await build();decorate();routeGrid();makeAtlas();
 player=point(587,746);load();hero=person('主角',true);hero.angle=PI-yaw;cycle=bike(scene);
 marker=gold();spots.forEach(([x,z],i)=>token(x,z,i));
 tasks.forEach(t=>{const q=openSpot(t.x,t.z);if(q)Object.assign(t,q)});
 setTask();populate();clubs();controls();
 try{let a=localStorage.getItem('hpu-photo');if(a){$('#album').href=a;$('#album').hidden=false}}catch{}
 $('#load').hidden=true;last=performance.now()/1000;tick()
}
start().catch(err=>{$('#loading').textContent='加载失败，请使用支持 WebGL 的新版浏览器打开。 '+err.message;console.error(err)})


