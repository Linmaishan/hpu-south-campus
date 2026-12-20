// Gate dimensions are approximate, expressed in the campus scene's local units.
let barrier;
function buildLandmarks(){
 const red=0xb94230,tile=0x485260,goldTrim=0xf2bd58,blue=0x144778,brick=0xa94e38,
  jade=0x247974,ivory=0xfff2d2,stone=0xc5bda9,glass=0x4d869d,dark=0x233749;
 // Batch repeated rafters, columns and tiles by geometry and material.
 function batch(p){
  p.updateMatrixWorld(true);
  const parts=new Map(),inv=p.matrixWorld.clone().invert();
  p.traverse(o=>{
   if(!o.isMesh||o.material.map||o===barrier)return;
   const key=o.geometry.uuid+o.material.uuid;
   if(!parts.has(key))parts.set(key,[]);
   parts.get(key).push(o)
  });
  for(let list of parts.values()){
   const first=list[0],inst=new T.InstancedMesh(first.geometry,first.material,list.length);
   list.forEach((o,i)=>{inst.setMatrixAt(i,inv.clone().multiply(o.matrixWorld));o.removeFromParent()});
   inst.castShadow=inst.receiveShadow=true;p.add(inst)
  }
 }
 function sign(p,t,y,w,h,z,reverse=false){
  let plate=group(p,0,y,z);if(reverse)plate.rotation.y=PI;
  box(plate,goldTrim,0,0,0,w+.18,h+.18,.15);
  label(plate,t,0,w,h,'#133e78','#ffcf6b',.09)
 }
 const south=prop(594,1054);
 const rise=x=>2.05+13.3*(1-(x/34)**2);
 for(let i=-34;i<34;i++){
  const h=rise(i),next=rise(i+1),sl=Math.atan2(next-h,1);
  const rib=group(south,i+.5,(h+next)/2,0);rib.rotation.z=sl;
  const w=1.008/Math.cos(sl),isEnd=Math.abs(i+.5)>26;
  box(rib,isEnd?brick:0x9dbdc1,0,0,0,w,2.18,6.9);
  for(let s of [-1,1]){
   box(rib,isEnd?red:ivory,0,1.08*s,0,w,.12,7.14);
   if(!isEnd){
    box(rib,0xf5eee0,-w/2,0,s*3.52,.13,2.37,.18);
    box(rib,0xd2e4db,0,-.21,s*3.48,w,.08,.08)
   }
  }
  if(!isEnd)box(rib,0x829397,-w/2,1.24,0,.12,.22,7.9)
 }
 for(let s of [-1,1]){
  for(let i of [1.2,4.25,7.25]){
   bar(south,ivory,[s*i,.4,0],[s*(i-.85),rise(i),0],.55);
   cyl(south,stone,s*i,.6,0,.85,1.1,.85)
  }
  box(south,brick,s*31,1.5,0,8,3,7.4);
  box(south,0x2e4b59,s*30.4,1.48,3.74,6,2.48,.14);
  for(let u=-2;u<=2;u++)for(let dir of [-1,1])bar(south,ivory,[s*30.4+u*.93-dir*.93,.25,3.84],[s*30.4+u*.93+dir*.93,2.7,3.84],.056);
  obstacle(594+31*s,1054,8,7);
  box(south,stone,s*21.7,.32,0,7.8,.63,6.6);
  box(south,glass,s*21.7,1.91,0,7.4,2.58,5.9);
  box(south,ivory,s*21.7,3.38,0,8.25,.4,6.4);
  for(let j=-3;j<=3;j++)box(south,ivory,s*21.7+j,1.96,3,.085,2.66,.14);
  obstacle(594+21.7*s,1054,7.8,6.6)
 }
 box(south,0x9c4535,0,1,1.2,18,1.9,4.4);
 box(south,0xd67c56,0,1.96,1.2,18.2,.12,4.5);
 label(south,'河 南 理 工 大 学',1,13.6,1.58,'#994533','#ffe7ab',3.44);
 obstacle(594,1055,18,5);
 for(let x of [-17,-13,-9.6,9.6,13.6,17.2]){
  box(south,0x63788a,x,.64,0,.5,1.22,2.6);
  box(south,ivory,x,1.24,0,.58,.12,2.65);
  obstacle(594+x,1054,.52,2.65)
 }
 const reader=group(south,13.62,0,1.01);
 cyl(reader,dark,0,1.42,0,.1,1.26,.1);box(reader,dark,0,1.83,0,.84,.94,.17);
 box(reader,0x40e5ce,0,1.84,.095,.72,.76,.04);box(reader,dark,0,1.84,.125,.64,.665,.012);
 ball(reader,0x73dfd4,0,1.95,.15,.23,.25,.04);ball(reader,0x73dfd4,0,1.68,.15,.45,.18,.04);
 barrier=box(south,0xe3513f,11.55,.89,.4,3.6,.19,.16);
 box(south,0x265266,11.6,3.68,0,4.65,1,.17);
 label(south,'新生入校　↓',3.68,4.47,.82,'#154555','#ffffff',.092);
 for(let x of [9.43,13.76])box(south,dark,x,2.1,0,.1,3.3,.1);
 for(let x of [-14,15,23]){
  const awning=group(south,x,0,15);
  for(let s of [-1,1])for(let d of [-1,1])cyl(awning,ivory,s*2.4,1.52,d*1.55,.076,3,.076);
  box(awning,0x164b93,0,3.06,0,5.55,.41,3.65);
  for(let d of [-1,1])box(awning,0x2668ae,0,3.59,d*.91,5.52,.1,2.03).rotation.x=d*.4;
  label(awning,'河南理工大学　迎新服务站',3.03,5.25,.52,'#174b8b','#fff',1.85);
  box(awning,0xf2e2ca,0,.91,0,4.2,.13,1.12);box(awning,0xd24633,0,.465,.45,4,.87,.12);
  obstacle(594+x,1069,4.3,1.12)
 }
 batch(south);
 // West gate. Local +Z faces the street.
 const west=prop(156,715,-PI/2);
 function eaves(p,half,depth,y,rise,flair){
  for(let side of [-1,1]){
   const at=(i,j)=>{
    const t=j/8,f=i/36,x=f*(half-3*t);
    return [x,y+rise*(.55*t+.45*t*t)+flair*Math.pow(Math.abs(f),6)*(1-.74*t),side*depth*(1-t)]
   };
   for(let i=-36;i<=36;i++){
    for(let j=0;j<8;j++){
     const a=at(i,j),b=at(i,j+1);
     bar(p,i%2?0x616970:tile,a,b,half/34);
     if(i%2===0)bar(p,0x87908e,[a[0],a[1]+.15,a[2]],[b[0],b[1]+.15,b[2]],.14)
    }
    const [x,h,z]=at(i,0);
    cyl(p,red,x,h-.27,z,.19,.31,.19);
    ball(p,goldTrim,x,h-.4,z,.17,.13,.17);
    if(i%3===0)box(p,0x742728,x,h-.58,z-side*.76,.22,.23,1.67)
   }
  }
  box(p,tile,0,y+rise+.13,0,half*2-5,.42,.58);
  for(let s of [-1,1]){
   bar(p,tile,[s*(half-3),y+rise,0],[s*(half-2.5),y+rise+.73,0],.4);
   ball(p,tile,s*(half-2.6),y+rise+.78,0,.39,.45,.43)
  }
 }
 eaves(west,15.6,5.4,10.17,3.14,1.56);
 for(let s of [-1,1]){
  let w=group(west,s*21,0,0);box(w,red,0,2.7,0,16,5.4,5.4);box(w,stone,0,.59,0,16,1.2,5.55);
  eaves(w,8.7,3.42,5.6,1.8,.35);
  obstacle(156,715+21*s,5.4,16);
  for(let x of [3.85,10.64]){
   box(west,red,s*x,3.78,0,2.27,7.56,6.5);
   box(west,stone,s*x,.53,0,2.34,1.08,6.63);
   obstacle(156,715+x*s,6.62,2.4);
   for(let d of [-1,1]){
    cyl(west,red,s*x,4.54,d*3.68,.91,8.4,.91);
    for(let k=0;k<3;k++)cyl(west,stone,s*x,.2+k*.23,d*3.68,1.4-.1*k,.23,1.4-.1*k);
    for(let k=0;k<4;k++)box(west,[goldTrim,blue,jade,red][k],s*x,7.2+k*.47,d*3.68,1.57+k*.38,.34,1+k*.34)
   }
  }
  for(let d of [-1,1]){
   for(let j=0;j<5;j++)box(west,stone,s*7.25,.075+j*.063,d*(5.36-j*.53),4.75,.15+j*.125,.57);
   for(let j=0;j<19;j++)box(west,j%2?jade:blue,s*(j+.5)*.68,9.44,d*4.13,.59,.66,1.1)
  }
  const lion=group(west,s*12.32,0,6.2);
  box(lion,stone,0,.55,0,1.9,1.1,1.9);ball(lion,0xafa793,0,1.9,0,1.48,2.05,1.43);
  ball(lion,stone,0,2.94,.32,1.75,1.55,1.58);ball(lion,0x908a7d,0,2.79,1,.91,.52,.6);
  for(let j of [-1,1]){ball(lion,dark,j*.31,3.07,1,.15,.13,.14);ball(lion,stone,j*.48,1.7,.63,.52,1.3,.53)}
  for(let j=0;j<12;j++)ball(lion,0x999381,.82*Math.cos(j*PI/6),2.96+.74*Math.sin(j*PI/6),.24,.43,.45,.67);
  obstacle(149.8,715+12.32*s,1.9,1.9)
 }
 box(west,red,0,7.99,0,23.9,2.66,6.59);
 for(let i=0;i<36;i++){
  const x=-2.76+(i+.5)*5.52/36,y=4.03+Math.sqrt(Math.max(0,2.76**2-x*x));
  box(west,red,x,(y+7.32)/2,0,.166,7.32-y,6.5);
  for(let d of [-1,1])box(west,0xc2543d,x,y+.14,3.28*d,.23,.42,.16).rotation.z=-Math.asin(x/2.76)
 }
 for(let d of [-1,1]){
  box(west,blue,0,8.16,d*3.67,24.9,1.86,.58);
  for(let y of [7.25,8.15,9.05])box(west,goldTrim,0,y,d*4,24.9,.11,.15);
  for(let i=-11;i<=11;i++){
   box(west,jade,i,8.18,d*4.04,.73,.73,.08).rotation.z=.785;
   box(west,goldTrim,i,8.18,d*4.11,.38,.38,.08).rotation.z=.785;
   ball(west,red,i,8.18,d*4.16,.26,.26,.11)
  }
  sign(west,'河 南 理 工 大 学',8.31,5.72,1.91,d*4.35,d<0)
 }
 batch(west);
 // Glass curtain wall and golden book-like fins at the second library.
 const lib=prop(1160,365.9);
 box(lib,0x317993,0,17.8,0,36,16.6,.19);
 for(let i=-32;i<=32;i++){
  const mid=Math.abs(i)<=18;
  box(lib,mid?0x93c4d4:0xe6a64a,i,mid?17.8:18,.19,mid?.08:i%3===0?.84:.12,mid?16.7:20,mid?.21:.42)
 }
 for(let y of [9.6,13,16.4,19.8,23.2,26.4,28.1])box(lib,y===26.4||y===9.6?0xcf8d37:dark,0,y,.46,65,.16,.24);
 for(let i of [-18,18])box(lib,goldTrim,i,18,.39,.72,17.3,.47);
 for(let x of [-26,-17,17,26])box(lib,0xbe8539,x,3.8,2.5,1.25,7.3,1.34);
 label(lib,'第 二 图 书 馆',7.56,20,1.51,'#8a3326','#ffe193',4.33);
 batch(lib);
 const first=prop(595,665.3);
 for(let x=-12;x<=12;x+=4){
  box(first,0xeee1c8,x,3.33,2,.52,6.46,.61);
  if(x<12){box(first,glass,x+2,2.11,.2,3.78,4.14,.22);box(first,dark,x+2,2.12,.39,.07,4.2,.12)}
 }
 box(first,ivory,0,6.48,2.1,28,.35,2.35);
 for(let x of [-14,14])box(first,brick,x,7,.31,1.38,14,.95);
 batch(first);
 const lab=prop(390,1036.4);
 for(let x=-40;x<=40;x+=8){
  box(lab,brick,x,17,0,1.28,34,.73);
  for(let y=3;y<34;y+=3.45)box(lab,ivory,x,y,.39,1.4,.13,.45)
 }
 box(lab,ivory,0,39.73,.32,102,1.68,3.13);
 label(lab,'国家重点实验室大楼',5.48,25,2.2,'#843a2d','#ffedb4',.86);batch(lab);
 for(let [x,z] of [[815,703],[516,701],[675,701],[1108,779]]){
  let b=prop(x,z);box(b,ivory,0,4.75,0,16,.45,4.3);
  for(let j of [-7,-4,4,7])cyl(b,stone,j,2.47,1.65,.51,4.85,.51);
  box(b,glass,0,2.25,-1,11.5,4.5,.41);
  for(let j=-5;j<=5;j++)box(b,ivory,j,2.25,-.73,.071,4.5,.17);
  batch(b)
 }
 for(let [x,z] of [[346,765],[358,857],[350,879],[356,753],[360,784]]){
  const lotus=prop(x,z);
  for(let j=0;j<25;j++){
   const t=2.4*j,r=Math.sqrt(j)*1.57,u=Math.cos(t)*r,v=Math.sin(t)*r;
   cyl(lotus,0x54883c,u,.12,v,1.26,.06,1.1);
   if(j%4===1){
    for(let k=0;k<7;k++)ball(lotus,0xffaac3,u+.28*Math.sin(k),.29,v+.28*Math.cos(k),.42,.41,.42);
    ball(lotus,0xffdb54,u,.45,v,.36,.26,.36)
   }
  }
  batch(lotus)
 }
}
