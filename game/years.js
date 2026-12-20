// Each entry pairs a reachable shutter location with a carefully framed view.
const years=['大一','大二','大三','大四'],themes=['初入理工','课堂内外','青春赛场','山水留影'];
const sites=[
 [0,'南大门',606,1045,[594,4.2,1104,594,8.5,1054,48]],
 [0,'国家重点实验室大楼',401,1049,[405,15,1090,390,18,1027,51]],
 [0,'第一图书馆',595,682,[601,7,725,595,12,650,55]],
 [0,'馨月湖',726,715,[776,19,743,779,2,817,58]],
 [1,'一号实验楼',677,710,[657,8,733,683,9,681,58]],
 [1,'二号实验楼',516,710,[530,7,738,510,9,682,57]],
 [1,'明德楼',811,714,[804,12,737,814,9,694,55]],
 [1,'三号教学楼',1109,784,[1126,17,824,1107,9,772,55]],
 [2,'西区田径场',989,897,[1029,23,854,977,3,944,63]],
 [2,'东区体育场',1456,646,[1408,36,676,1460,4,579,61]],
 [2,'体育馆',1504,635,[1462,22,621,1548,14,580,57]],
 [3,'清涟湖',1318,444,[1320,22,457,1242,1,389,60]],
 [3,'第二图书馆',1160,382,[1160,9,431,1160,15,348,56]],
 [3,'新河',716,330,[704,12,283,858,1,302,59]],
 [3,'荷花湖',353,812,[352,8,810,349,1,765,62]],
 [3,'西大门',177,715,[127,3.6,715,156,6.5,715,47]]
].map(([year,name,x,z,shot],id)=>({year,name,x,z,shot,id}));
const finalPhoto={id:16,name:'西大门毕业照',year:3,x:145,z:715,shot:[127,2.55,715,156,5.85,715,45]};
const tasks=[
 [0,607,1072,'迎新第一站','和蓝衣志愿者聊聊','迎新志愿者','欢迎来到河南理工大学！请在前面的闸机刷脸入校。'],
 [0,605.6,1057.4,'刷脸入校','靠近人脸识别屏，核验游戏角色','模拟刷脸',''],
 [0,605.6,1049,'跨进大学校门','穿过已开启的绿色通道','','欢迎入校！带上志愿者交给你的书，去第一图书馆归还吧。'],
 [0,591,674,'借来的书','去还书，沿途可拍照打卡','图书馆老师','谢谢你！把大学四年的校园风景拍成一本相册吧。'],
 [0],[1],
 [2,978,895,'校园跑 · 签到','找体育委员签到，步行参加','体育委员','穿过三个金色圆环，跑完你的校园跑！'],
 [2,1015,925,'校园跑 · 1 / 3','跑过金色圆环','','第一段完成！'],
 [2,1000,986,'校园跑 · 2 / 3','沿场地跑向下一站','','最后一段，冲刺！'],
 [2,963,949,'校园跑 · 3 / 3','冲过终点','','校园跑完成！'],
 [2],[3],
 [3,145,715,'毕业季 · 西大门','穿过西门，到门外拍毕业合影','拍毕业照','毕业快乐！']
].map(([year,x,z,name,hint,who,line])=>({year,x,z,name,hint,who,line}));
const isPhotoYear=()=>[4,5,10,11].includes(stage),isRun=()=>stage>=7&&stage<=9;
const spawn=()=>point(605.4,1085.6),yearNow=()=>tasks[stage]?.year??3;
const saveKey='hpu-uni-4y-v2';
const images=new Map();
let saved=true,activeSite=null,scanStart=0,shotReview=null,graduateNotice=false;
function persist(){
 try{
  localStorage.setItem(saveKey,JSON.stringify({stage,photos:[...taken],timer,elapsed,x:player.x,z:player.z,yaw,graduateNotice}));
 }catch{saved=false}
}
function load(){
 try{
  let s=JSON.parse(localStorage.getItem(saveKey));
  if(s&&Number.isInteger(s.stage)&&s.stage>=0&&s.stage<=13){
   taken=new Set(s.photos.filter(i=>sites[i]));
   stage=s.stage;timer=s.timer||0;elapsed=s.elapsed||0;graduateNotice=!!s.graduateNotice;
   if(stage>=12&&taken.size!==16)stage=4;
   if(valid(s.x,s.z)&&entryAllowed(s.x,s.z)){player=point(s.x,s.z);yaw=s.yaw||0}
  }
 }catch{saved=false}
}
function entryAllowed(x,z){
 if(stage<2)return z>=1056.6&&x>=563&&x<=625;
 if(stage===2)return x>=563&&x<=625&&(z>1056.6||(x>=604.2&&x<=607.1&&z>1045));
 return true
}
function progressYears(){
 while(isPhotoYear()){
  const year=yearNow(),left=sites.filter(p=>p.year===year&&!taken.has(p.id));
  if(left.length){
   activeSite=left.sort((a,b)=>dist(a,player)-dist(b,player))[0];break
  }
  stage++;
  if(stage===12){graduateNotice=true;mark=null}
 }
}
function setTask(){
 if(host){scene.remove(host.root);host=null}
 activeSite=null;progressYears();
 let t=tasks[stage];
 hero.root.getObjectByName('library-book').visible=stage===3;
 barrier.visible=stage<2;
 if([0,3,6].includes(stage)){
  host=person(t.who);place(host,t);host.angle=0;
  if(stage===0){let board=group(host.root,0,2.5,0);label(board,'迎新志愿者',0,1.53,.4,'#12639c','#ffffff')}
 }
 if(isRun()&&biking){biking=false;$('#ride').textContent='骑车'}
 $('#ride').disabled=isRun()||stage<3;
 $('#ride').textContent=isRun()?'跑步中':stage<3?'入校后':biking?'下车':'骑车';
 lastRoute=-100;route=[];status()
}
function goal(){return mark||activeSite||tasks[stage]}
function status(){
 const t=tasks[stage],y=yearNow(),list=sites.filter(p=>p.year===y);
 $('#chapter').textContent='大学 ONLINE　/　'+(stage===13?'已毕业':years[y]+' · '+themes[y]);
 $('#title').textContent=mark?.id!=null?'拍照 · '+mark.name:activeSite?'拍照 · '+activeSite.name:t?.name||'毕业快乐 · 自由漫游';
 $('#hint').textContent=mark?'跟随青色导航，可在地图取消':activeSite?'本学年已拍 '+list.filter(p=>taken.has(p.id)).length+' / '+list.length+'　到达后拍照':t?.hint||'打开四年相册，回看你的大学时光';
 $('#count').textContent='相册　'+taken.size+' / 16';
 $('#track').innerHTML=years.map((k,i)=>'<span class="'+(i<y||stage===13?'done':i===y?'current':'')+'">'+k+'</span>').join('')
}
function advance(){
 let old=stage,t=tasks[stage];
 if(stage===6)timer=0;
 stage++;mark=null;setTask();persist();
 beep(660);beep(990,.12);
 if(graduateNotice){notice();return}
 if(old===2){yaw=0;pitch=.18}
 say((t.who&&old!==12?t.who+'　':'')+t.line+(old===9?'　用时 '+timer.toFixed(1)+' 秒':''),4.2)
}
function notice(){
 panel('notice');$('#noticeTitle').textContent='恭喜你已完成大学ONLINE任务允许毕业';
 beep(784);beep(988,.17);beep(1175,.33)
}
function startScan(){
 if(stage!==1)return;
 panel('scan');scanStart=performance.now();
 $('#scanText').textContent='正在核验游戏角色…';
 const portrait=group(scene,0,0,0);

 // Match the exact player mesh rather than requesting camera or biometric data.
 portrait.add(hero.root.clone(true));
 const actor=portrait.children[0];actor.position.set(0,0,0);actor.rotation.set(0,0,0);actor.children[0].visible=true;
 const booth=new T.Scene();booth.background=new T.Color(0x123d4d);booth.add(portrait,new T.HemisphereLight(0xfff8e9,0xc7e7fb,2.55));
 const fill=new T.DirectionalLight(0xffffff,1.65);fill.position.set(2,4,3);booth.add(fill);
 const cam=new T.PerspectiveCamera(40,1,.01,7);cam.position.set(0,1.8,1.93);cam.lookAt(0,1.67,0);
 renderCard(booth,cam,$('#portrait'))
}
function scanTick(now){
 if(mode!=='scan')return;
 if(now-scanStart>1200)$('#scanText').textContent='核验通过 · 闸机已开启';
 if(now-scanStart>2000){
  panel('run');advance();say('核验通过，请向前穿过闸机')
 }
}
function renderCard(world,cam,out){
 const old=renderer.getPixelRatio(),size=renderer.getSize(new T.Vector2());
 try{
  renderer.setPixelRatio(1);renderer.setSize(out.width,out.height,false);
  renderer.render(world,cam);out.getContext('2d').drawImage(canvas,0,0)
 }finally{renderer.setPixelRatio(old);renderer.setSize(size.x,size.y,false)}
}
function graduates(){
 const row=group(scene,139.7,.01,715);
 for(let i=-4;i<=4;i++){
  const a=person('毕业生',i===0);row.add(a.root);a.root.position.set(Math.abs(i)*.18,0,i*1.27);a.root.rotation.y=-PI/2;
  a.root.scale.setScalar(i===0?1:.91+.06*Math.cos(i*4));
  a.head.children.filter(o=>o.position.y>.28).forEach(o=>o.visible=false);
  const ink=0x182339,scarf=i===0?0xf1bb48:0xba4254;
  box(a.torso,ink,0,.19,0,.665,1.04,.53);
  for(let s of [-1,1]){
   box(a.torso,scarf,s*.142,.49,.277,.116,.5,.065).rotation.z=-s*.53;
   box(a.torso,ink,s*.395,.35,0,.23,.59,.36);
   box(a.torso,ink,s*.4,.04,0,.254,.23,.38)
  }
  cyl(a.head,ink,0,.365,0,.613,.19,.61);
  box(a.head,ink,0,.473,0,.79,.063,.79).rotation.y=.785;
  cyl(a.head,0xffcc54,.434,.291,.06,.023,.4,.023);
  ball(a.head,0xffcc54,.434,.087,.06,.061,.124,.06);
  if(!i)box(a.torso,0x862732,0,.038,.325,.56,.39,.055)
 }
 return row
}
function photograph(p){
 const grad=p===finalPhoto;
 let [x,y,z,u,h,v,fov]=p.shot;
 const cam=new T.PerspectiveCamera(fov,1.6,.12,480);
 cam.position.set(x,y,z);cam.lookAt(u,h,v);
 const card=$('#photoFrame'),hidden=[hero.root,cycle,marker,...crowds.map(a=>a.root),...activities.map(a=>a.root)];
 if(host)hidden.push(host.root);
 const prev=hidden.map(o=>o.visible);
 hidden.forEach(o=>o.visible=false);
 const groupPhoto=grad?graduates():null;
 sky.position.copy(cam.position);
 for(const prop of props)prop.visible=dist(prop.position,p)<155;
 try{renderCard(scene,cam,card)}finally{
  if(groupPhoto)scene.remove(groupPhoto);
  hidden.forEach((o,i)=>o.visible=prev[i]);sky.position.copy(camera.position)
 }
 const g=card.getContext('2d'),w=card.width,b=card.height;
 const fade=g.createLinearGradient(0,b-138,0,b);fade.addColorStop(0,'#10223b00');fade.addColorStop(1,'#10223bdd');
 g.fillStyle=fade;g.fillRect(0,b-138,w,138);
 g.fillStyle='#fff9ea';g.font='bold 33px Microsoft YaHei, sans-serif';g.fillText(grad?'毕业快乐 · 河南理工大学':p.name,35,b-36);
 g.fillStyle='#ffe08b';g.font='bold 18px system-ui';g.textAlign='right';g.fillText('大学 ONLINE   /   '+years[p.year]+'   '+(grad?'毕业合影':String(p.id+1).padStart(2,'0')+'  ·  16'),w-35,b-38);g.textAlign='left';
 return card.toDataURL('image/jpeg',.85)
}
function recordShot(p,data){
 if(p===finalPhoto&&stage!==12)return;
 images.set(p.id,data);
 try{localStorage.setItem(saveKey+'-pic-'+p.id,data)}catch{saved=false}
 if(p===finalPhoto){stage=13;mark=null;graduateNotice=false}
 else{taken.add(p.id);if(mark===p)mark=null}
 setTask();persist()
}
function snap(p){
 const old=yearNow(),jpeg=photograph(p);
 recordShot(p,jpeg);beep(932);beep(1175,.11);
 showPhoto(p,jpeg,old!==yearNow()?'新学年 · '+years[yearNow()]+' '+themes[yearNow()]:'');
}
function showPhoto(p,jpeg,extra=''){
 shotReview=p;panel('photo');
 $('#preview').src=jpeg;$('#savePhoto').href=jpeg;$('#savePhoto').download=p.name+'.jpg';
 $('#photoTitle').textContent=p===finalPhoto?'毕业快乐，前程似锦！':p.name+'　'+taken.size+' / 16';
 $('#photoDetail').textContent=extra|| (p===finalPhoto?'大学 ONLINE · 四年完结':years[p.year]+' · '+themes[p.year]);
 $('#photoBack').textContent=graduateNotice?'查看毕业通知':'继续漫游'
}
function getPhoto(id){try{return images.get(id)||localStorage.getItem(saveKey+'-pic-'+id)}catch{return images.get(id)}}
function showBook(){
 const box=$('#photos');box.replaceChildren();
 $('#bookStatus').textContent='已打卡 '+taken.size+' / 16　'+(stage===13?'毕业合影已拍摄':stage===12?'西大门见！':'完成主线与全部打卡，解锁毕业合影');
 for(let y=0;y<4;y++){
  const title=document.createElement('h3');title.textContent=years[y]+'　'+themes[y];box.append(title);
  const list=document.createElement('div');list.className='photoList';box.append(list);
  for(let p of [...sites,finalPhoto].filter(p=>p.year===y)){
   const b=document.createElement('button'),ok=p===finalPhoto?stage===13:taken.has(p.id),img=ok&&getPhoto(p.id);
   b.className=ok?'stamped':'';b.disabled=stage<3||(p===finalPhoto&&stage<12);
   if(img){const thumb=document.createElement('img');thumb.src=img;b.append(thumb)}
   const txt=document.createElement('span');txt.textContent=(ok?'✓ ':p===finalPhoto&&stage<12?'待解锁 · ':'↗ ')+(p===finalPhoto?'':String(p.id+1).padStart(2,'0')+'　')+p.name;b.append(txt);
   b.onclick=()=>{if(img)showPhoto(p,img);else navigate(p)};
   list.append(b)
  }
 }
}
function navigate(p){
 if(stage<3){panel('run');say('请先完成迎新和入校核验');return}
 mark=p;route=[];lastRoute=-20;status();panel('run');say('正在导航到'+(p.name||'标记地点'))
}
function choose(){
 const t=tasks[stage],d=t?.x!=null?dist(player,t):Infinity;
 if(stage===12&&d<6)return {label:'拍毕业照',fn:()=>snap(finalPhoto)};
 if(stage===1&&d<2.95)return {label:'刷脸入校',fn:startScan};
 if([0,3,6].includes(stage)&&d<3.7)return {label:'对话 · '+t.who,fn:advance};
 if(stage>=3){
  const p=sites.filter(p=>!taken.has(p.id)||p===mark).sort((a,b)=>dist(a,player)-dist(b,player))[0];
  if(p&&dist(p,player)<7)return {label:'拍照打卡 · '+p.name,fn:()=>snap(p)}
 }
 if(near&&dist(near,player)<3.3)return {label:'打招呼 · '+near.role,fn:()=>{near.wait=4;near.angle=Math.atan2(player.x-near.x,player.z-near.z);say(near.role+'　'+pick(talk[near.role]));beep(510)}}
}
function interact(){if(mode==='run')choose()?.fn()}
function progress(dt){
 const t=tasks[stage],dest=goal();
 marker.visible=!!dest;
 if(dest){
  marker.position.set(dest.x,ground(dest.x,dest.z),dest.z);
  marker.children[2].position.y=3.06+Math.sin(time*3)*.18;marker.children[2].rotation.y=time
 }
 if(host){host.angle=Math.atan2(player.x-host.x,player.z-host.z);animate(host,dt,0)}
 if(stage===2&&player.z<1051.7){advance();return}
 if(isRun()){timer+=dt;if(dist(player,t)<3.65&&!biking){advance();return}}
 const action=choose(),prompt=$('#prompt');prompt.hidden=!action;
 if(action)prompt.textContent=(mobile?'':'E　')+action.label;
 if(time>stopAt)$('#msg').hidden=true
}
