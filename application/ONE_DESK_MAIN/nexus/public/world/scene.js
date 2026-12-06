'use strict';
window.WorldScene=(()=>{
 const M=TownMap,assets={},staticMaps=new Map(),objects=[],scenery=[];
 const skin=['#f5d9b9','#eabb96','#d79c76','#b87e5f','#90624d','#694938'],hair=['#302c32','#614333','#ae7956','#d6b773','#a2a2ad','#934d5b','#427c83'],coats=['#456e73','#42506c','#845369','#5e7251','#b48255','#6e638f','#343842'],eyes=['#44382d','#536e59','#46839b','#403340','#99733e'];
 let meetingFocus=false,speaking=null,renderZoom=1,researchFocus=null,canvas,ctx,ground,me={...M.home},room='town',state,settings={},zoom=1,cam={x:0,y:0},size={w:0,h:0},key=new Set(),axis={x:0,y:0},facing='down',trail=[],moving=false,pose='',poseAt=0,seat=false,driving=false,car={x:555,y:266},frame=0,prev=0,visible=true,closest=null,action=()=>{},onTarget=()=>{},onMove=()=>{},lastSave=0,dirty=false,frames=[],carStyle=0,velocity=0;
 const R=(c,x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h);};
 function oval(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();}
 function line(c,x1,y1,x2,y2,k,width=1){c.strokeStyle=k;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
 function seeded(n){return ()=>{n=(1664525*n+1013904223)>>>0;return n/4294967296;};}
 function art(c,id,x,y,w,h){const im=assets[id];if(im?.naturalWidth)c.drawImage(im,Math.round(x-w/2),Math.round(y-h),w,h);}
 function bench(c,x,y){R(c,x-11,y-3,22,3,'#775d3a');R(c,x-11,y-8,22,3,'#b98755');R(c,x-9,y,2,5,'#354b3b');R(c,x+7,y,2,5,'#354b3b');}
 function lamp(c,x,y){R(c,x-2,y-25,4,26,'#38473c');R(c,x-4,y,8,2,'#39453c');R(c,x-5,y-30,10,7,'#38473c');R(c,x-3,y-29,6,5,'#ffdd87');R(c,x-2,y-32,4,2,'#514d37');}
 function flower(c,x,y,kind,rand){
  const col=kind==='hydrangea'?['#8992c9','#beb8fa','#a6cadf']:kind==='rose'?['#cc697e','#f195a2','#ffd3cc']:['#d796b0','#f6bbcc','#fff0de'];
  oval(c,x,y+3,5,2.5,'#4e7548');for(let j=0;j<(kind==='hydrangea'?9:4);j++){const a=rand()*6.28,r=rand()*4;const u=x+Math.cos(a)*r,v=y+Math.sin(a)*r*.7;oval(c,u,v,kind==='peony'?2.7:1.9,kind==='peony'?2:1.5,col[j%3]);}R(c,x,y-1,2,1,col[2]);
 }
 function paved(c,x,y,w,h){R(c,x,y,w,h,'#ded0bf');for(let row=0;row<h;row+=8){line(c,x,y+row,x+w,y+row,'#c5b7ad');for(let k=0;k<w;k+=24){const dx=(row%16?12:0)+k;if(dx<w)R(c,x+dx,y+row,1,7,'#c8b9ad');}}}
 function drawTown(c){
  const rng=seeded(12119);R(c,0,0,M.width,M.height,'#86aa71');
  for(let i=0;i<19500;i++){const x=rng()*M.width,y=rng()*M.height;R(c,x,y,1+rng()*4,1+rng()*2,['#79a36c','#91b77a','#8bb276','#83a96c','#9cbd7d'][i%5]);}
  for(const y of [250,663]){
    paved(c,0,y-24,M.width,94);R(c,0,y,M.width,1,'#655e4c');R(c,0,y+2,M.width,47,'#777985');
    for(let n=0;n<M.width;n+=38){R(c,n,y+25,17,2,'#efe7c9');if(n%76===0)R(c,n,y+46,15,1,'#858e80');}
    for(const x of [159,545,920])for(let i=0;i<8;i++)R(c,x+i*4,y+6,2.5,38,'#d9d5aa');
    for(let x=60;x<M.width;x+=144){lamp(c,x,y-6);if(x%3===0)lamp(c,x+48,y+62);}
  }
  for(const p of M.places.filter(p=>!p.outdoor)){paved(c,p.x-p.w*.58,p.y-26,p.w*1.16,58);
    if(p.y<250)paved(c,p.x-23,p.y+30,46,Math.max(1,225-p.y-30));else if(p.y>700)paved(c,p.x-24,724,48,p.y-722);else paved(c,p.x-24,p.y+32,48,640-p.y-32);}
  for(const x of [324,684,1039])paved(c,x,322,17,314);
  paved(c,275,545,770,22);paved(c,275,408,460,16);paved(c,469,323,24,288);
  // Grand promenades leave open walking lanes at the four cardinal points of every flower ring.
  for(const [x,y,rx,ry] of [[510,460,111,68],[853,511,143,103]]){oval(c,x,y,rx+4,ry+4,'#7a8b60');oval(c,x,y,rx,ry,'#daca9d');oval(c,x,y,rx-8,ry-7,'#88a873');}
  for(const ring of M.gardens){for(let i=0;i<ring.n;i++){const a=2*Math.PI*i/ring.n;if(Math.abs(Math.sin(a))<.14||Math.abs(Math.cos(a))<.12)continue;for(let j=-1;j<=1;j++){flower(c,853+(ring.r+j*3)*Math.cos(a)*1.38,515+(ring.r+j*3)*Math.sin(a)*.91,ring.kind,rng);}}}
  paved(c,711,510,283,7);paved(c,850,416,9,197);oval(c,853,518,31,14,'#b79078');oval(c,853,516,28,12,'#e3c2a4');
  for(let i=0;i<49;i++){const a=i*6.283/49;if(Math.abs(Math.cos(a))<.13||Math.abs(Math.sin(a))<.1)continue;flower(c,512+94*Math.cos(a),460+53*Math.sin(a),'peony',rng);}
  for(const [x,y] of [[468,492],[555,488],[760,553],[948,553],[735,470],[969,470],[228,223],[165,224],[586,890]])bench(c,x,y);
  for(const [x,y] of [[728,450],[977,450],[734,579],[970,579],[432,426],[581,427]])lamp(c,x,y);
  for(let x=31;x<1124;x+=14){if(x%7!==0){R(c,x,966,12,2,'#755a42');R(c,x,970,12,2,'#9b7855');R(c,x,960,2,14,'#785f44');}}
  for(let x=721;x<835;x+=27){R(c,x,211,2,16,'#e4d6a7');R(c,x,226,26,1,'#e4d6a7');}
 }
 function populate(){
  for(const p of M.places){scenery.push({...p,type:'landmark'});}
  const trees=[[31,85],[68,108],[116,48],[305,121],[356,147],[394,79],[737,95],[785,138],[838,73],[1075,92],[1124,178],[34,185],[63,403],[60,455],[289,373],[338,382],[416,352],[560,364],[660,410],[702,362],[761,356],[829,335],[995,362],[1070,414],[1110,461],[1062,537],[1083,592],[1027,618],[623,596],[569,630],[355,597],[73,593],[35,778],[69,842],[307,798],[367,841],[411,786],[691,793],[748,843],[787,755],[1052,833],[1114,880],[60,949],[145,952],[248,941],[373,939],[516,951],[651,940],[773,951],[868,947],[1035,954],[1108,949]];
  trees.forEach(([x,y],i)=>{const pink=(i%7===2||x>700&&x<1000&&y>320&&y<615);scenery.push({type:'tree',id:pink?'sakura':'beech',x,y,w:pink?62:56,h:pink?65:62});});
  for(const p of M.places)objects.push({id:p.id,label:p.name,x:p.x,y:p.y+15,room:'town',reach:p.outdoor?45:40});
  objects.push({id:'vehicle',label:'Drive town car',room:'town',x:car.x,y:car.y,reach:37});
  for(const x of [468,555,760,948,735,969,228,165])objects.push({id:'bench',label:'Sit on bench',room:'town',x,y:x<300?225:x<600?492:x===735||x===969?470:553,reach:16});
 }
 function tag(c,x,y,t,font=8){c.save();c.font='700 '+font+'px "Segoe UI",sans-serif';c.textAlign='center';const w=c.measureText(t).width+9;c.fillStyle='#fffbf3ee';c.strokeStyle='#6e627c';c.lineWidth=.8;c.beginPath();c.roundRect(x-w/2,y-font-1,w,font+5,3);c.fill();c.stroke();c.fillStyle='#42394f';c.fillText(t,x,y);c.restore();}
 function drawRoom(c,id){
  const b=M.bounds(id),image=assets[id+'-interior'];c.fillStyle='#d5cbda';c.fillRect(0,0,b.w,b.h);
  if(!image?.naturalWidth)return;
  c.drawImage(image,0,0,b.w,b.h);
  if(id==='hq'){
    for(const [x,y,name] of [[144,201,'Bobby · Chairman'],[405,201,'G-Dragon · CEO'],[655,200,'Boardroom'],[646,376,'Ideas Studio']])tag(c,x,y,name,8.5);
  }
  tag(c,b.w/2,b.h-10,'Exit ↓',8);
 }
 function background(id){if(staticMaps.has(id))return staticMaps.get(id);const b=M.bounds(id),layer=document.createElement('canvas');layer.width=b.w;layer.height=b.h;const c=layer.getContext('2d');id==='town'?drawTown(c):drawRoom(c,id);staticMaps.set(id,layer);return layer;}
 const rearArt=new Map(),gaits=new Map();
 function backView(id,im){
  if(rearArt.has(id))return rearArt.get(id);
  const w=im.naturalWidth,h=im.naturalHeight,layer=document.createElement('canvas');layer.width=w;layer.height=h;
  const a=layer.getContext('2d',{willReadFrequently:true});a.drawImage(im,0,0);const pixels=a.getImageData(0,0,w,h),data=pixels.data;
  // Wrap the existing side and crown textures around the rear silhouette. Keep ears, brim, tail and clothing outline.
  const top=id==='chairman'?.25:id==='dimon'?.27:id==='jarvis'?.10:.10,bottom=id==='chairman'?.52:.43;
  const input=new Uint8ClampedArray(data);
  for(let y=Math.floor(h*top);y<h*bottom;y++){
   let l=0,r=w-1;while(l<r&&input[(y*w+l)*4+3]<100)l++;while(l<r&&input[(y*w+r)*4+3]<100)r--;
   if(r-l<7)continue;const cy=(y-h*top)/(h*(bottom-top));
   for(let x=l+2;x<r-1;x++){
    const u=(x-l)/(r-l),ix=(y*w+x)*4;if(data[ix+3]<95)continue;
    const across=Math.sin(Math.PI*u),band=Math.min(1,cy*12,(1-cy)*13);
    const sx=Math.round(l+(r-l)*(.11+.20*u)),sy=Math.max(1,Math.round(h*(id==='chairman'?.27:id==='dimon'?.26:.083))+Math.round((cy*.048+Math.cos(u*12+cy*3)*.008)*h));
    let sample=(sy*w+sx)*4;if(input[sample+3]<190)sample=(y*w+Math.min(r-2,l+Math.max(2,Math.floor((r-l)*.08))))*4;
    const mix=Math.min(1,across*4)*band,shade=.76+.27*across-.15*cy+.036*Math.sin(22*u+3*cy);
    for(let k=0;k<3;k++)data[ix+k]=Math.round(input[ix+k]*(1-mix)+input[sample+k]*shade*mix);
   }
  }
  a.putImageData(pixels,0,0);rearArt.set(id,layer);return layer;
 }
 function person(c,x,y,look={},id='',time=0,walk=false,sitting=false,dir=1){
  if(!id)return drawTownAvatar(c,x,y,look,time,walk,sitting,dir);
  const im=assets['person/'+id];if(!im?.naturalWidth)return;
  const h=id==='chairman'?38:40,w=h*im.naturalWidth/im.naturalHeight;
  const gait=gaits.get(id)||{x,y,room,travel:0,seat:0};const dist=Math.hypot(x-gait.x,y-gait.y);if(gait.room===room&&dist<16)gait.travel+=dist;gait.x=x;gait.y=y;gait.room=room;gait.seat+=(Number(!!sitting)-gait.seat)*.3;gaits.set(id,gait);
  const phase=walk&&dist>.006?Math.sin(gait.travel*.63):0,sideView=dir==='left'||dir==='right'||dir===-1||dir===1,texture=dir==='up'?backView(id,im):im;
  oval(c,x,y+1,w*.34,2.1,'#332a4438');
  c.save();c.translate(Math.round(x),Math.round(y));c.scale((dir==='left'||dir===-1?-1:1)*(sideView?.82:1),1);
  const split=.75,cut=Math.round(im.naturalHeight*split);
  const lower=h*((1-split)-.095*gait.seat),bob=walk?Math.abs(phase)*1.15:speaking===id?Math.abs(Math.sin(time*8))*.9:.16*Math.sin(time*2);
  c.drawImage(texture,0,0,im.naturalWidth,cut,-w/2,-lower-h*split-bob,w,h*split+.35);
  const half=Math.floor(im.naturalWidth/2);
  for(const [sx,sw,side] of [[0,half,-1],[half,im.naturalWidth-half,1]]){const stride=walk?phase*side:0;const dx=side<0?-w/2:0;c.drawImage(texture,sx,cut,sw,im.naturalHeight-cut,dx+stride*1.8,-lower-bob-stride*1.5,w*sw/im.naturalWidth,lower+bob+stride*1.5);}
  c.restore();
 }
 const cast=['chairman', 'dimon', 'rachel', 'isabel', 'lucas', 'ethan', 'axiom', 'victor', 'hale', 'jarvis', 'meridian', 'circuit', 'alex', 'alpha', 'amelia', 'benjamin', 'chloe', 'claire', 'delta', 'eva', 'julian', 'natalie', 'sophia', 'vega', 'cathie-wood', 'elon-musk', 'jensen-huang', 'masayoshi-son', 'michael-saylor', 'ray-dalio', 'sigma', 'warren-buffett', 'grey'];
 const agentLook=()=>({});
 let playerLabel='Owner';
 const peers=new Map();
 function peerPoint(p){
  const f=Math.min(1,Math.max(0,(performance.now()-p.fromAt)/220));
  return {x:p.from.x+(p.pos.x-p.from.x)*f,y:p.from.y+(p.pos.y-p.from.y)*f};
 }
 function setPeers(list){
  const ids=new Set(list.map(p=>p.id));for(const id of peers.keys())if(!ids.has(id))peers.delete(id);
  for(const p of list){const prev=peers.get(p.id);
   if(prev&&prev.pos.room===p.pos.room&&prev.pos.x===p.pos.x&&prev.pos.y===p.pos.y){Object.assign(prev,{...p,from:prev.from,fromAt:prev.fromAt});continue;}
   peers.set(p.id,{...p,from:prev?.pos.room===p.pos.room?peerPoint(prev):p.pos,fromAt:performance.now()});}
 }
 const vehicles=[['#b54744',18,7],['#416d94',19,8],['#d4dcda',18,6],['#b8a653',16,8],['#989f50',20,5],['#515961',21,8]];
 function carSprite(c,x,y){const [tone,len,roof]=vehicles[carStyle];oval(c,x,y+3,18,5,'#36554575');R(c,x-17,y-9,34,12,'#263b3b');R(c,x-len,y-7,len*2,7,tone);R(c,x-9,y-7-roof,19,roof,tone);R(c,x-7,y-12,15,4,'#648382');R(c,x-13,y,5,4,'#303c38');R(c,x+8,y,5,4,'#303c38');R(c,x+15,y-6,3,2,'#ffdfa0');}
 function doorTargets(){
  const p=M.places.find(p=>p.id===room),b=M.bounds(room);
  const t=room==='town'?[...objects]:[{id:'exit',label:'Return to town',room,x:b.w/2,y:b.h-18,reach:45}];
  if(room==='hq')t.push({id:'market-notices',label:'Read the office market board',room,x:395,y:260,reach:65},{id:'meeting',label:'Open Hourly Meeting Room',room,...M.office.meeting,reach:98},{id:'ideas',label:'Read the wish board',room,...M.office.ideas,reach:90});
  else if(room!=='town'){const ids={shop:'sweets',cafe:'coffee',chess:'club',arcade:'games',hall:'gallery',tower:'officer'};t.push({id:ids[room],label:p.name,room,x:b.w/2,y:175,reach:160});}
  for(const p of peers.values())if(p.pos.room===room){const v=peerPoint(p);t.push({id:'visitor/'+p.id,label:'Talk to '+p.name,room,...v,reach:34});}
  for(const q of (globalThis.ResearchTables||[]).filter(v=>v.room===room))t.push({id:'research/'+q.id,label:q.name,room,x:q.x,y:q.y+20,reach:28});
  for(const a of actors())t.push({id:'agent/'+a.id,label:a.name,room,x:a.x,y:a.y+5,reach:20});
  return t;
 }
 function actors(){return (state?.seats||[]).map((a,i)=>{

  if(a.room===room&&Array.isArray(a.transition)){const f=Math.min(1,(performance.now()-a.transition[2])/a.transition[3]),dx=a.x-a.transition[0],dy=a.y-a.transition[1];return {...a,renderWalking:f<1&&Math.hypot(dx,dy)>.5,x:a.transition[0]+dx*f,y:a.transition[1]+dy*f};}
  return a;
 }).filter(a=>a.room===room);}
 function updateTargets(){let target=null,best=Infinity;for(const v of doorTargets()){if(v.id==='vehicle'){v.x=car.x;v.y=car.y;}const d=Math.hypot(v.x-me.x,v.y-me.y);if(d<v.reach&&d<best){best=d;target=v;}}
  if(target?.id!==closest?.id||target?.label!==closest?.label){closest=target;onTarget(target);}}
 function visibleObj(p){return p.x+p.w>cam.x&&p.x-p.w<cam.x+size.w/zoom&&p.y>cam.y-45&&p.y-p.h<cam.y+size.h/zoom;}
 function paint(dt,t){
  const c=ctx,b=M.bounds(room);size.w=canvas.clientWidth;size.h=canvas.clientHeight;
  const dpr=Math.min(devicePixelRatio||1,settings.quality==='low'?1:2);if(canvas.width!==Math.round(size.w*dpr)||canvas.height!==Math.round(size.h*dpr)){canvas.width=Math.round(size.w*dpr);canvas.height=Math.round(size.h*dpr);}
  c.setTransform(dpr,0,0,dpr,0,0);c.imageSmoothingEnabled=false;
  renderZoom=meetingFocus&&room==='hq'?Math.min(size.w/280,size.h/215):zoom;const vw=size.w/renderZoom,vh=size.h/renderZoom;
  cam.x=vw>b.w?(b.w-vw)/2:M.limit(me.x-vw/2,0,b.w-vw);cam.y=vh>b.h?(b.h-vh)/2:M.limit(me.y-vh*.52,0,b.h-vh);
  if(meetingFocus&&room==='hq'){cam.x=660-vw/2;cam.y=106-vh/2;}
  if(!meetingFocus&&researchFocus?.room===room&&size.w>860){const space=(size.w*.19)/zoom;cam.x=researchFocus.x-space*.5;cam.y=researchFocus.y-vh*.58;}
  c.fillStyle=room==='town'?'#88a984':'#cdc5d5';c.fillRect(0,0,size.w,size.h);c.save();c.scale(renderZoom,renderZoom);c.translate(-Math.round(cam.x),-Math.round(cam.y));if(meetingFocus&&room==='hq'){c.beginPath();c.rect(520,0,280,213);c.clip();}c.drawImage(background(room),0,0);
  const layers=[];
  if(room==='town'){for(const p of scenery){if(!visibleObj(p))continue;layers.push([p.y,()=>{oval(c,p.x+3,p.y-2,p.w*.45,p.h*.078,'#3f604b39');art(c,p.id,p.x,p.y,p.w,p.h);if(p.type==='landmark'&&!p.outdoor)tag(c,p.x,p.y+6,p.name,p.id==='hq'?10:8);}]);}if(!driving)layers.push([car.y,()=>carSprite(c,car.x,car.y)]);}
  for(const [slot,obj] of Object.entries(state?.environment||{})){const loc=state.slots[slot];if(loc?.room!==room)continue;layers.push([loc.y,()=>{if(obj.asset==='cherry-tree')art(c,'sakura',loc.x,loc.y,46,49);else if(obj.asset==='rose-bush'||obj.asset==='orchids')for(let i=0;i<6;i++)flower(c,loc.x+i*2-5,loc.y-3+(i%2)*3,'rose',seeded(i+1));else if(obj.asset.includes('wall'))R(c,loc.x-16,loc.y-18,32,15,obj.asset==='teal-wall'?'#397e7d':'#b97e83');else if(obj.asset==='potted-fern'){R(c,loc.x-3,loc.y-5,6,5,'#ba8b60');art(c,'beech',loc.x,loc.y-4,13,15);}else if(obj.asset==='reading-lamp')lamp(c,loc.x,loc.y);else {R(c,loc.x-7,loc.y-13,14,13,'#94734d');oval(c,loc.x,loc.y-7,5,5,obj.asset==='vinyl-display'?'#383c3d':'#c0a879');}}]);}
  for(const a of actors()){layers.push([a.y,()=>{const age=Date.now()-a.poseAt,jump=a.pose==='jump'&&age>=0&&age<660?Math.sin(age/660*Math.PI)*10:0;person(c,a.x,a.y-jump,agentLook(a.id),a.id,t,a.renderWalking===true,a.seated||a.attendance==='arrived'||(room==='hq'&&!a.ambient&&!state.player?.party?.includes(a.id)&&a.y<=355&&(a.y===134||a.y===289||a.y===355)),a.facing||'down');if(room==='hq'){const c0=a.attendance==='invited'?'#f1b867':a.attendance==='arrived'?'#79db99':a.group&&a.activity.includes('running')?'#79db99':a.activity.includes('blocked')?'#e98979':'#99a4a0';R(c,a.x+9,a.y-37,2.5,2.5,c0);}
   if(room==='hq'&&['chairman','dimon'].includes(a.id)||a.attendance||a.caseId||a.noticeId||room==='town'&&a.ambient||Math.hypot(me.x-a.x,me.y-a.y)<52)tag(c,a.x,a.y-43,a.name,7.4);}]);}
  if(room==='hq'&&assets['hq-interior']?.naturalWidth){
   const im=assets['hq-interior'],sx=im.naturalWidth/800,sy=im.naturalHeight/534;
   layers.push([140,()=>c.drawImage(im,584*sx,136*sy,151*sx,13*sy,584,136,151,13)]);
  }
  for(const p of peers.values()){
   if(p.pos.room!==room)continue;const v=peerPoint(p);
   layers.push([v.y+.1,()=>{const age=Date.now()-p.poseAt,jump=p.pose==='jump'&&age<660?Math.sin(age/660*Math.PI)*10:0;
    person(c,v.x,v.y-jump,p.look,'',t,p.walking,p.pose==='sit'&&!p.walking,p.facing||'down');
    tag(c,v.x,v.y-43-jump,p.name+(p.pose==='wave'&&age<2400?' · 👋':''),8);}]);
  }
  layers.push([me.y,()=>{const since=t-poseAt,jump=pose==='jump'&&since<.6?Math.sin(since/.6*Math.PI)*10:0;const dance=pose==='dance'&&since<3?Math.sin(since*9)*3:0;
   if(driving)carSprite(c,me.x,me.y);else person(c,me.x+dance,me.y-jump,state?.player?.look||{},'',t,moving||!!dance,seat,facing);tag(c,me.x,me.y-(driving?21:41)-jump,pose==='wave'&&since<2?'Hello!':playerLabel,7);}]);
  layers.sort((a,b)=>a[0]-b[0]);for(const [,draw] of layers)draw();c.restore();
  if(room==='town'&&settings.atmosphere){const hour=new Date().getHours(),night=hour<6||hour>=20;if(night){c.fillStyle='#35365a29';c.fillRect(0,0,size.w,size.h);}if(settings.rain){for(let i=0;i<34;i++){const x=(i*193+t*37)%size.w,y=(i*81+t*185)%size.h;line(c,x,y,x-2,y+6,'#d8edf078');}}}
 }
 function mini(canvas,large=false){if(!canvas)return;const c=canvas.getContext('2d'),w=canvas.width,h=canvas.height,scaleX=w/M.width,scaleY=h/M.height;c.setTransform(scaleX,0,0,scaleY,0,0);R(c,0,0,M.width,M.height,'#7d9e75');for(const y of [250,663])R(c,0,y,M.width,49,'#c7bf94');for(const p of M.places){const color=p.id==='candy'?'#f4b7c2':p.id==='hq'?'#ecc77a':'#346659';R(c,p.x-p.w*.37,p.y-p.h*.49,p.w*.74,p.h*.5,color);
   if(large){c.textAlign='center';c.fillStyle='#1a3a31';c.font='bold 18px sans-serif';c.fillText(p.name,p.x,p.y+23);}}
  const p=room==='town'?me:M.spot(room);oval(c,p.x,p.y,large?9:24,large?9:24,'#fff6cd');oval(c,p.x,p.y,large?5:13,large?5:13,'#9a5d35');}
 function step(t){if(!visible){frame=0;return;}const dt=Math.min(.08,(t-prev)/1000||0);if(prev&&dt>0)frames.push(t-prev);if(frames.length>180)frames.shift();prev=t;
  let dx=axis.x+(key.has('right')?1:0)-(key.has('left')?1:0),dy=axis.y+(key.has('down')?1:0)-(key.has('up')?1:0);if(dx||dy)trail=[];
  velocity=driving?Math.min(135,Math.max(0,velocity+((dx||dy||trail.length)?135:-240)*dt)):0;const speed=(driving?Math.max(12,velocity):key.has('sprint')?80:40)*dt;
  if(!dx&&!dy&&trail.length){const p=trail[0],x=p.x-me.x,y=p.y-me.y,n=Math.hypot(x,y);if(n<speed+1)trail.shift();else{dx=x/n;dy=y/n;}}
  if(meetingFocus){dx=0;dy=0;trail=[];}moving=!!(dx||dy);if(moving){seat=false;const oldX=me.x,oldY=me.y,n=Math.max(1,Math.hypot(dx,dy)),x=me.x+dx*speed/n,y=me.y+dy*speed/n;if(!M.blocked(room,x,me.y))me.x=x;if(!M.blocked(room,me.x,y))me.y=y;moving=Math.hypot(me.x-oldX,me.y-oldY)>.001;facing=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');dirty=true;}
  if(dirty&&t-lastSave>1600){lastSave=t;dirty=false;onMove({...me,room});}
  updateTargets();paint(dt,t/1000);if(Math.floor(t/120)%2===0)mini(document.querySelector('#mini'));frame=requestAnimationFrame(step);
 }
 function teleport(p,save=true){if(!p)return;if(driving)toggleCar();room=p.room;me={...p};trail=[];seat=false;driving=false;dirty=false;cam={x:0,y:0};if(room==='hq'&&size.w&&size.h)setZoom(Math.min(size.w/800,size.h/534));if(save)onMove({...me,room});}
 function pathTo(x,y){const unit=12,b=M.bounds(room),sx=Math.round(me.x/unit),sy=Math.round(me.y/unit),tx=Math.round(x/unit),ty=Math.round(y/unit),q=[[sx,sy]],parent=new Map([[sx+','+sy,null]]);let best=0,dist=Infinity;
  for(let head=0;head<q.length;head++){const [u,v]=q[head],d=Math.hypot(u-tx,v-ty);if(d<dist){dist=d;best=head;}if(d<1)break;for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){const a=u+dx,z=v+dy,k=a+','+z;if(!parent.has(k)&&!M.blocked(room,a*unit,z*unit)&&a<=Math.ceil(b.w/unit)&&z<=Math.ceil(b.h/unit)){parent.set(k,[u,v]);q.push([a,z]);}}}
  let p=q[best];trail=[];while(p&&parent.get(p.join(','))){trail.unshift({x:p[0]*unit,y:p[1]*unit});p=parent.get(p.join(','));}
 }
 function atPointer(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/zoom+cam.x,y:(e.clientY-r.top)/zoom+cam.y};}
 function toggleCar(){if(room!=='town')return false;if(driving){driving=false;velocity=0;car={x:me.x,y:me.y};window.dispatchEvent(new CustomEvent('world-parked',{detail:{...car,style:carStyle}}));}else{if(Math.hypot(me.x-car.x,me.y-car.y)>42)return false;driving=true;seat=false;}return true;}
 function init(el,callbacks){canvas=el;ctx=el.getContext('2d');({onMove,onTarget,action}=callbacks);populate();for(const id of new Set([...scenery.map(p=>p.id),...Array.from(M.rooms,p=>p+'-interior'),...cast.map(p=>'person/'+p)])){
    const im=new Image();assets[id]=im;im.onload=()=>{if(id.endsWith('-interior'))staticMaps.delete(id.slice(0,-9));};im.src=(callbacks.assetBase||'/world/art/')+id.replace('person/','people/')+'.webp';
  }
  canvas.addEventListener('contextmenu',e=>{e.preventDefault();if(meetingFocus)return;const p=atPointer(e),who=actors().filter(a=>Math.abs(a.x-p.x)<17&&p.y>=a.y-43&&p.y<=a.y+6).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];if(!callbacks.context?.(who,p,room,e))pathTo(p.x,p.y);});
  canvas.addEventListener('click',e=>{if(meetingFocus){action('meeting');return;}const p=atPointer(e);
    const visitor=Array.from(peers.values()).find(v=>v.pos.room===room&&Math.abs(peerPoint(v).x-p.x)<15&&p.y>=peerPoint(v).y-39&&p.y<=peerPoint(v).y+4);
    if(visitor){action('visitor/'+visitor.id);return;}
    const who=actors().filter(a=>Math.abs(a.x-p.x)<15&&p.y>=a.y-40&&p.y<=a.y+4).sort((a,b)=>Math.abs(p.y-(a.y-18))-Math.abs(p.y-(b.y-18)))[0];
    if(who){action('agent/'+who.id);return;}
    if(room==='hq'&&p.x>577&&p.x<741&&p.y>228&&p.y<302){action('ideas');return;}
    if(room==='hq'&&p.x>580&&p.x<741&&p.y>129&&p.y<181){action('meeting');return;}
    const picked=room==='town'&&M.places.find(v=>Math.abs(v.x-p.x)<v.w*.43&&p.y>v.y-v.h*.85&&p.y<v.y+9);if(picked&&Math.hypot(me.x-picked.x,me.y-picked.y)<85)action(picked.id);else pathTo(picked?picked.x:p.x,picked?picked.y+14:p.y);canvas.focus();});
  canvas.addEventListener('wheel',e=>{e.preventDefault();setZoom(zoom+(e.deltaY<0?.12:-.12));},{passive:false});
  document.addEventListener('visibilitychange',()=>setVisible(!document.hidden));new IntersectionObserver(v=>setVisible(v[0].isIntersecting&&!document.hidden)).observe(canvas);window.addEventListener('blur',()=>{key.clear();axis={x:0,y:0};});
  setZoom(innerWidth<650?1.35:1.2);setVisible(true);
 }
 function setZoom(z){zoom=M.limit(z,.43,3);}
 function setVisible(v){visible=v;if(v&&!frame){prev=0;frame=requestAnimationFrame(step);}if(!v){cancelAnimationFrame(frame);frame=0;key.clear();axis={x:0,y:0};}}
 function project(id){
  const actor=id==='owner'?me:id.startsWith('visitor/')?(()=>{const p=peers.get(id.slice(8));return p?.pos.room===room?peerPoint(p):null;})():actors().find(a=>a.id===id);if(!actor||meetingFocus&&room==='hq'&&(actor.x<520||actor.x>800||actor.y>213))return null;
  return {x:(actor.x-Math.round(cam.x))*renderZoom,y:(actor.y-42-Math.round(cam.y))*renderZoom,foot:(actor.y-Math.round(cam.y))*renderZoom};
 }
 return {init,mini,project,setPeers,setSpeaker(id){speaking=id;},setMeetingFocus(v){meetingFocus=!!v;key.clear();axis={x:0,y:0};trail=[];},get facing(){return facing;},focusTable(t){researchFocus=t||null;},setLabel(name){playerLabel=String(name||'Owner').slice(0,24);},person,agentLook,vehicle(){return {...car,style:carStyle};},setCar(v){if(v&&!driving){car={x:v.x,y:v.y};carStyle=v.style;}},isDriving:()=>driving,teleport,toggleCar,pathTo,apply(s){if(state){const visible=new Map(actors().map(a=>[a.id,a]));for(const a of s.seats){const last=state.seats.find(b=>b.id===a.id);if(last?.room!==a.room)continue;const dx=a.x-last.x,dy=a.y-last.y;
    if(Math.hypot(dx,dy)>.3){const from=visible.get(a.id)||last;a.facing=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');a.transition=[from.x,from.y,performance.now(),Math.max(120,Math.min(1700,Math.hypot(a.x-from.x,a.y-from.y)/.059))];}
    else{a.transition=last.transition;a.facing=a.facing||last.facing;}}}state=s;},setSettings(s){settings=s;},setZoom,changeZoom(d){setZoom(zoom+d);},setAxis(x,y){axis={x,y};},key(k,v){v?key.add(k):key.delete(k);},clear(){key.clear();axis={x:0,y:0};trail=[];},pose(k){if(k==='sit'){seat=!seat;return seat?'sit':'stand';}pose=k;poseAt=performance.now()/1000;return k;},get room(){return room;},get pos(){return {...me,room};},get target(){return closest;},get fps(){return frames.length?1000/(frames.reduce((s,x)=>s+x,0)/frames.length):null;},get ready(){return Object.values(assets).every(i=>i.complete&&i.naturalWidth);}};
})();
