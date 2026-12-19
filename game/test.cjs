// Headless gameplay tests. Load the same scene data and drive the game logic with a simulated clock.
const fs=require('node:fs'),assert=require('node:assert/strict');
global.THREE=require('../vendor/three.min.js');
const nodes={},storage={};
global.document={querySelector:key=>nodes[key]??={style:{},toDataURL:()=> 'photo'},createElement:()=>({getContext:()=>({fillRect(){},strokeRect(){},fillText(){}})})};
global.matchMedia=()=>({matches:false});
global.localStorage={setItem:(k,v)=>storage[k]=v,getItem:k=>storage[k]};
global.innerWidth=1280;global.innerHeight=720;
global.requestAnimationFrame=()=>{};
const code=fs.readFileSync('game/main.js','utf8').split('start().catch')[0].replace('%%CAMPUS_BIN%%',fs.readFileSync('workfiles/campus.bin.gz').toString('base64'));
const check=String.raw`
(async()=>{
 await build();decorate();routeGrid();marker=gold();hero=person('主角',true);cycle=bike(scene);
 renderer={render(){}};
 player=point(587,746);spots.forEach(([x,z],i)=>token(x,z,i));
 for(const t of tasks){const q=openSpot(t.x,t.z);assert.ok(q);Object.assign(t,q)}
 setTask();populate();clubs();clubTick(.016);
 assert.equal(tokens.length,12);assert(!valid(595,655));assert(!valid(690,922));
 assert.equal(crowds.length,29);
 for(let t=0;t<400;t++){students(.033);clubTick(.033);time+=.033}
 for(let a of crowds)if(a.root.visible)assert.ok(valid(a.x,a.z,.24));
 jump();move(.03);assert(alt>0);for(let i=0;i<60;i++)move(.03);
 mount();assert(biking);mount();assert(!biking);
 for(const t of tasks){
  let list=path(player,t);
  console.log(t.name,t.x,t.z,list.length);
  assert(list.length);
  for(let p of list){
   assert.ok(line(player,p,.32));
   player=point(p.x,p.z);
  }
  const prev=stage;
  if(stage>=4&&stage<=6)progress(.03);else interact();
  assert.equal(stage,prev+1)
 }
 assert.equal(stage,8);stage=0;load();assert.equal(stage,8);
 for(let c of tokens){
  let list=path(player,c);console.log('token',c.i,list.length);assert(list.length);
  player=point(c.x,c.z);progress(.05)
 }
 assert.equal(taken.size,12);
 console.log('OK');
})().catch(e=>{console.error(e);process.exitCode=1})`;
new Function('assert',code+check)(assert);

