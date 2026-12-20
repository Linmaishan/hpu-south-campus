// Run with Node 20+ after building the game. Use the shipped geometry and simulated inputs.
const fs=require('node:fs'),assert=require('node:assert/strict');
global.THREE=require('../vendor/three.min.js');
const nodes={},storage={};
const context={fillRect(){},strokeRect(){},fillText(){},drawImage(){},createLinearGradient:()=>({addColorStop(){}})};
global.document={querySelector:key=>nodes[key]??={style:{},width:1152,height:720,getContext:()=>context,toDataURL:()=> 'photo'},createElement:()=>({getContext:()=>context})};
global.matchMedia=()=>({matches:false});
global.localStorage={setItem:(k,v)=>storage[k]=v,getItem:k=>storage[k]};
global.innerWidth=1280;global.innerHeight=720;
const code=['landmarks.js','years.js','main.js'].map(f=>fs.readFileSync('game/'+f,'utf8')).join('\n').split('start().catch')[0].replace('%%CAMPUS_BIN%%',fs.readFileSync('workfiles/campus.bin.gz').toString('base64'));
const check=String.raw`
(async()=>{
 await build();decorate();routeGrid();marker=gold();hero=person('主角',true);cycle=bike(scene);
 renderer={render(){},getPixelRatio:()=>1,getSize:v=>v.set(1280,720),setPixelRatio(){},setSize(){}};sky=group(scene);
 player=spawn();
 for(const t of [...tasks,...sites,finalPhoto])if(t.x!=null){const q=openSpot(t.x,t.z);assert.ok(q);Object.assign(t,q)}
 setTask();populate();clubs();clubTick(.016);
 assert.equal(sites.length,16);assert(!valid(595,655));assert(!valid(690,922));
 assert.equal(crowds.length,29);assert(valid(player.x,player.z));
 for(let t=0;t<200;t++){students(.033);clubTick(.033);time+=.033}
 for(let a of crowds)if(a.root.visible)assert.ok(valid(a.x,a.z,.24));
 assert(!entryAllowed(605.6,1054));mount();assert(!biking);
 function walk(p){
  const list=path(player,p);
  console.log(stage,p.name,p.x,p.z,list.length);
  assert(list.length);
  for(let q of list){assert.ok(line(player,q));player=point(q.x,q.z)}
 }
 walk(goal());interact();assert.equal(stage,1);
 keys.add('KeyW');for(let i=0;i<140;i++)move(.03);keys.clear();
 assert(player.z>=1056.6);assert.equal(stage,1);
 walk(goal());interact();assert.equal(mode,'scan');scanTick(scanStart+2100);
 assert.equal(stage,2);assert(!barrier.visible);
 keys.add('KeyW');for(let i=0;i<70;i++){move(.03);progress(.03)}keys.clear();
 assert.equal(stage,3);mount();assert(biking);mount();assert(!biking);
 recordShot(finalPhoto,'invalid');assert.equal(stage,3);
 walk(goal());interact();assert.equal(stage,4);
 for(let i=0;i<24&&stage<12;i++){
  const t=goal();walk(t);
  if(isRun()){mount();assert(!biking);progress(.03)}
  else{
   interact();
   if(t.id!=null){assert(taken.has(t.id));assert.equal(mode,'photo');back()}
  }
 }
 assert.equal(taken.size,16);assert.equal(stage,12);assert.equal(mode,'notice');
 assert.equal($('#noticeTitle').textContent,'恭喜你已完成大学ONLINE任务允许毕业');
 back();walk(goal());interact();assert.equal(stage,13);assert(getPhoto(16));
 stage=0;taken.clear();load();assert.equal(stage,13);assert.equal(taken.size,16);
 console.log('OK');
})().catch(e=>{console.error(e);process.exitCode=1})`;
new Function('assert',code+check)(assert);
