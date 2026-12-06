'use strict';
(()=>{
 const $=id=>document.getElementById(id),scene=WorldScene,M=TownMap,dialog=$('panel');
 const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;};
 let state=null,body=$('content'),channel='world',token='',timer,saveQueue=Promise.resolve(),messageTimer,initial=true,lastAgent='chairman',dialogMode='';
 let settings;try{settings=JSON.parse(localStorage.getItem('one-desk-world-controls')||'{}');}catch{settings={};}
 settings={quality:'high',atmosphere:true,rain:false,sound:false,left:false,keys:{},...settings};
 const updateSettings=()=>{localStorage.setItem('one-desk-world-controls',JSON.stringify(settings));scene.setSettings(settings);};
 function notify(text){$('notice').textContent=text;clearTimeout(messageTimer);messageTimer=setTimeout(()=>$('notice').textContent='',5000);}
 function error(e){const text=e?.message||String(e);if(dialog.open){let n=body.querySelector('.message-error');if(!n){n=el('p','message-error');n.setAttribute('role','alert');body.prepend(n);}n.textContent=text;}else notify(text);}
 function button(label,fn,cls=''){const b=el('button',cls,label);b.type='button';b.addEventListener('click',()=>Promise.resolve().then(fn).catch(error));return b;}
 function bind(id,fn){$(id).onclick=()=>Promise.resolve().then(fn).catch(error);}
 function row(...children){const n=el('div','row');n.append(...children);return n;}
 function field(label,control){const n=el('label','',label);n.append(control);return n;}
 function card(title,text){const n=el('section','card');n.append(el('strong','',title),el('p','',text));return n;}
 const line=text=>el('p','line',text);
 function link(text,href,target='_top'){const a=el('a','action-link',text);a.href=href;a.target=target;return a;}
 function select(options,val){const s=el('select');for(const [value,label] of options){const o=el('option','',label);o.value=value;s.append(o);}if(val!==undefined)s.value=val;return s;}
 function panel(sub,title,mode=''){dialog.dataset.mode=mode;scene.clear();clearInterval(timer);dialogMode=mode;const fresh=el('div');fresh.id='content';$('content').replaceWith(fresh);body=fresh;$('heading').textContent=title;$('eyebrow').textContent=sub;$('close').hidden=false;if(!dialog.open)dialog.showModal();return body;}
 function close(){if(!state?.player.created&&state){customize();return;}dialog.close();scene.clear();$('town').focus({preventScroll:true});}
 dialog.addEventListener('close',()=>{clearInterval(timer);dialogMode='';});dialog.addEventListener('cancel',e=>{if(!state?.player.created)e.preventDefault();});
 async function request(url,b,auth=false){const r=await fetch(url,{method:b?'POST':'GET',cache:'no-store',headers:{...(b?{'Content-Type':'application/json'}:{}),...(auth?{Authorization:'Bearer '+token}:{})},body:b?JSON.stringify(b):undefined});
  if(r.status===401)throw Error('Unlock this panel with the local Owner token.');let x;try{x=await r.json();}catch{throw Error('The local service returned '+r.status+'.');}if(!r.ok)throw Error(x.error||'Request was declined.');return x;}
 const api=(name,b)=>request('/api/world'+(name?'/'+name:''),b),admin=b=>request('/api/governance/gd11',b,true);
 function download(filename,text){const url=URL.createObjectURL(new Blob([text],{type:'text/plain'}));const a=el('a');a.download=filename;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);}
 function audioPulse(){if(!settings.sound)return;try{const ac=new AudioContext(),s=ac.createOscillator(),v=ac.createGain();s.frequency.value=523;v.gain.setValueAtTime(.025,ac.currentTime);v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.13);s.connect(v);v.connect(ac.destination);s.start();s.stop(ac.currentTime+.14);s.onended=()=>ac.close();}catch{}}
 function applyPlayer(p){state.player=p;scene.apply(state);}
 function saved(pos){where();saveQueue=saveQueue.catch(()=>{}).then(()=>api('move',pos)).catch(error);return saveQueue;}
 function where(){$('market-notices').hidden=$('board-agenda').hidden=$('studio').hidden=scene.room!=='hq';const pos=scene.pos,p=M.places.find(p=>p.id===pos.room);let name=p?.name;if(!name){if(pos.y<320)name='Headquarters district';else if(pos.y>705)name='Museum district';else if(pos.x>700)name='Candy’s Garden';else name='Chairman’s Square';}$('where').textContent=name;$('activities').hidden=pos.room==='town';}
 const integrated=GD13Meeting.create({scene,request,close,dialog,notify});
 let openNotices=new URLSearchParams(location.search).get('panel')==='market-notices';
 let refreshing=false,profileResearchPending=new URLSearchParams(location.search).get('research');
 async function refresh(){if(refreshing)return;refreshing=true;try{const x=await api('');state=x;research.apply(x);scene.apply(x);$('connection').textContent='Town online';$('connection').title=x.seats.length+' registered colleagues · '+x.meeting.status;where();
  social.update(x);headquarters.update(x);void research.refresh(x);
  if(initial){initial=false;scene.setCar(x.player.vehicle);scene.teleport(x.player.pos,false);if(!x.player.created)customize();else void hostVisit.status().catch(()=>{});}integrated.update(x);if(x.player.created&&openNotices){openNotices=false;void headquarters.marketNotices().catch(error);}if(x.player.created&&profileResearchPending){const name=profileResearchPending.toLowerCase();profileResearchPending=null;const id=({bobby:'chairman','g-dragon':'dimon',kyle:'victor',minnie:'eva'})[name]||name.replaceAll(' ','-');if(x.seats.some(a=>a.id===id))void research.hub(id).catch(error);}}catch(e){$('connection').textContent='Service offline';if(!state){panel('Connection','Town service unavailable');body.append(line(e.message),button('Reconnect',refresh));}}finally{refreshing=false;}}
 const ui={panel,box:()=>body,open:()=>dialog.open,row,field,select,el,button,line,api,card,state:()=>state,error,download,training:trainingPage};
 const looks={skin:['Porcelain','Honey','Warm beige','Copper','Umber','Deep brown'],hair:['Ink','Chestnut','Copper','Flax','Silver','Cherry','Teal','Ivory','Rose pink'],style:['Classic','Long','Wavy','Bob','Ponytail','Layered'],eyes:['Round','Narrow','Wide'],eyeColor:['Brown','Green','Blue','Violet','Hazel'],face:['Natural','Moustache','Freckles','Smile','Determined'],outfit:['Suit','Jacket','Knit','Uniform','Streetwear','Formal'],coat:['Petrol','Navy','Berry','Moss','Camel','Plum','Graphite'],shoes:['Leather','Black','Suede','Sand'],accessory:['None','Hat','Glasses','Scarf','Cap','Headphones']};
 const words={skin:'Skin tone',hair:'Hair colour',style:'Hairstyle',eyes:'Eye shape',eyeColor:'Eye colour',face:'Facial detail',outfit:'Outfit',coat:'Clothing colour',shoes:'Footwear',accessory:'Accessory'};
 const presets=[{skin:1,hair:0,style:0,eyes:0,eyeColor:0,face:0,outfit:0,coat:0,shoes:0,accessory:0},{skin:3,hair:1,style:2,eyes:0,eyeColor:1,face:2,outfit:1,coat:3,shoes:2,accessory:4},{skin:0,hair:5,style:1,eyes:2,eyeColor:3,face:0,outfit:2,coat:2,shoes:1,accessory:3}];
 function customize(){
  const target=panel('Owner profile','Create your character','create');if(!state.player.created)$('close').hidden=true;
  let look={...state.player.look},preset=0,previewDirection='down',previewPose='idle';const preview=el('canvas','portrait-preview');preview.width=112;preview.height=150;
  const options=el('div','grid'),selectors={},builder=el('div','avatar-builder');const previewBox=el('div','gd13-preview');previewBox.append(preview,field('Facing',select([['down','Front'],['up','Back'],['left','Left'],['right','Right']],'down')),field('Animation',select([['idle','Idle'],['walk','Walking'],['sit','Sitting'],['jump','Jumping']],'idle')));const controls=previewBox.querySelectorAll('select');controls[0].onchange=()=>previewDirection=controls[0].value;controls[1].onchange=()=>previewPose=controls[1].value;builder.append(options,previewBox);target.append(builder);
  for(const [k,vals] of Object.entries(looks)){const s=select(vals.map((v,i)=>[i,v]),look[k]);selectors[k]=s;s.onchange=()=>look[k]=Number(s.value);const cycle=d=>{s.value=(Number(s.value)+d+vals.length)%vals.length;look[k]=Number(s.value);};const controls=row(button('‹',()=>cycle(-1)),s,button('›',()=>cycle(1)));controls.classList.add('gd13-selector');options.append(field(words[k],controls));}
  function set(p){look={...p};for(const [k,s] of Object.entries(selectors))s.value=look[k];}
  function draw(t){if(body!==target||!dialog.open)return;const c=preview.getContext('2d');c.clearRect(0,0,112,150);c.setTransform(3,0,0,3,0,0);scene.person(c,19,41-(previewPose==='jump'?Math.abs(Math.sin(t/350))*7:0),look,'',t/1000,previewPose==='walk',previewPose==='sit',previewDirection);c.setTransform(1,0,0,1,0,0);requestAnimationFrame(draw);}requestAnimationFrame(draw);
  const gallery=el('div','gd13-presets');gallery.append(el('strong','','Character presets'));for(const [i,name] of ['Analyst','Explorer','Designer'].entries()){const pick=button(name,()=>set(presets[preset=i])),icon=el('canvas');icon.width=48;icon.height=54;const c=icon.getContext('2d');c.scale(1.2,1.2);scene.person(c,20,40,presets[i]);pick.prepend(icon);gallery.append(pick);}builder.append(gallery);gallery.append(row(button('‹ Preset',()=>set(presets[preset=(preset+2)%3])),button('Preset ›',()=>set(presets[preset=(preset+1)%3]))));
  target.append(row(button('Randomize',()=>set(Object.fromEntries(Object.entries(looks).map(([k,v])=>[k,Math.floor(Math.random()*v.length)])))),button('Reset',()=>set(presets[0]))));
  target.append(button(state.player.created?'Save character':'Confirm character & enter world',async()=>{const first=!state.player.created;applyPlayer(await api('profile',{look}));close();if(first)$('tutorial').hidden=false;audioPulse();},'primary'));
 }
 function item(name,sub,fn,img){const b=button('',fn,'item');if(img){const i=el('img');i.src=img;i.alt='';b.append(i);}const s=el('span');s.append(el('b','',name),el('small','',sub));b.append(s);return b;}
 function travel(){
  const dest=panel('Town atlas','Travel map','travel'),mini=el('canvas');mini.width=560;mini.height=340;mini.style.cssText='width:100%;border:1px solid #809578;border-radius:7px';dest.append(mini);scene.mini(mini,true);
  const grid=el('div','grid');for(const p of M.places)grid.append(item(p.name,p.subtitle,()=>go(M.spot(p.id)), '/world/art/'+p.id+'.webp'));dest.append(grid,button('Town garage · choose a car',garage));
 }
 function go(p){if(!state?.player.created)return;close();scene.teleport(p);where();audioPulse();}
 function garage(){
  panel('Town garage','Choose a vehicle');const v=scene.vehicle();
  const styles=['Rosso sport coupé','Atlantic grand tourer','Electric fastback','Classic roadster','Wedge supercar','Executive saloon'];
  const pick=select(styles.map((label,i)=>[i,label]),v.style);body.append(field('Car',pick),button('Collect at current parking spot',async()=>{const pl=await api('garage',{...v,style:Number(pick.value)});applyPlayer(pl);scene.setCar(pl.vehicle);go({room:'town',x:v.x,y:v.y+13});notify('Press F to drive. Press F again to park.');},'primary'));
 }
 window.addEventListener('world-parked',e=>{api('garage',e.detail).then(applyPlayer).catch(error);});
 function locate(){panel('Colleagues','Agent directory','people');const search=el('input');search.placeholder='Find a colleague';const list=el('div','grid');body.append(search,list);
  function draw(){list.replaceChildren();for(const a of state.seats.filter(a=>(a.name+' '+a.role).toLowerCase().includes(search.value.toLowerCase())))list.append(item(a.name,a.role,()=>agentDetails(a),'/world/art/people/'+a.id+'.webp'));}search.oninput=draw;draw();
 }
 function safeNear(a){const b=M.bounds(a.room);for(const [x,y] of [[a.x+8,a.y+18],[a.x-28,a.y],[a.x+35,a.y+29],[b.w/2,b.h-26]])if(!M.blocked(a.room,x,y))return {room:a.room,x,y};}
 async function intelligence(actor){
  const target=panel('Living World','World intelligence');
  const call=(op,data={})=>request('/api/governance/gd14-world',{op,actor,...data});
  if(!(await request('/api/governance/gd8/session')).unlocked){
   const key=el('input');key.type='password';target.append(field('Local Owner token',key),button('Unlock',async()=>{const r=await fetch('/api/governance/gd8/session',{method:'POST',headers:{Authorization:'Bearer '+key.value}});key.value='';if(!r.ok)throw Error('Owner token declined.');return intelligence(actor);}));return;
  }
  const state=await call('status'),o=await call('observe');if(!target.isConnected)return;
  target.append(card(o.actorDisplayName,o.area+' · '+o.activity+' · Structured perception'),line('In sight: '+[...o.nearbyActors,...o.objects].map(v=>v.name).join(', ')),row(...[['Follow me','follow'],['Stay here','stop'],['Come here','move']].map(([label,action])=>button(label,async()=>{const r=await call('action',{request:crypto.randomUUID(),command:{action,target:action==='move'?'owner':undefined}});notify(r.status);await intelligence(actor);}))));
  target.append(button(state.settings.paused?'Resume world actions':'Pause world actions',async()=>{await call('settings',{paused:!state.settings.paused});await intelligence(actor);}));
  target.append(line('Recipient turns available this hour: '+(Date.now()<state.policy.until?state.policy.remaining:0)),button('Allow up to 4 recipient model turns for one hour',async()=>{await call('budget',{budget:4,turns:2});await intelligence(actor);}),button('Disable further recipient turns',async()=>{await call('budget',{budget:0,turns:2});await intelligence(actor);}));
  const advanced=el('details'),summary=el('summary','','Optional scheduled discussions');advanced.append(summary);const topic=el('input');topic.maxLength=350;const partner=select([]);
  for(const colleague of document.querySelectorAll('#cast-rail [data-agent]')){const id=colleague.dataset.agent;if(id&&id!==actor&&!['hale','grey','meridian','circuit','jarvis'].includes(id))partner.add(new Option(colleague.querySelector('strong')?.textContent||id,id));}
  advanced.append(field('Topic',topic),field('Partner',partner),button('Enable for one hour · up to 4 recipient turns',async()=>{await call('budget',{budget:4,turns:2,auto:true,actors:[actor,partner.value],topic:topic.value});await intelligence(actor);}));target.append(advanced);
  for(const a of state.activities)target.append(button(a.state+' · '+a.topic,async()=>{const viewer=panel('Private activity',a.topic),status=line('Opening activity…'),messages=el('div');viewer.append(status,messages);
    let last=0,loading=false;async function refreshThread(){if(!viewer.isConnected||!dialog.open||loading)return;loading=true;try{const d=await call('thread',{id:a.id});if(!viewer.isConnected||!dialog.open)return;status.textContent=d.reason||d.state;for(const m of d.messages.filter(m=>m.seq>last)){messages.append(card(stateLabel(m.author),m.text));if(last&&m.kind==='reply')social.bubble(m.author,m.text);last=m.seq;}if(['expired','failed','cancelled','completed'].includes(d.state))clearInterval(timer);}catch(e){clearInterval(timer);error(e);}finally{loading=false;}}
    const stateLabel=id=>document.querySelector('[data-agent="'+CSS.escape(id)+'"] strong')?.textContent||id;
    timer=setInterval(refreshThread,1800);await refreshThread();}));
 }
 window.addEventListener('world-intelligence',e=>intelligence(e.detail).catch(error));
 function agentDetails(a){const target=panel('Colleagues',a.name,'profile');target.append(card(a.role,a.activity),line('Location · '+(M.places.find(p=>p.id===a.room)?.name||'Town')),row(button('Talk here',()=>agent(a.id),'primary'),button('Find on foot',()=>go(safeNear(a)))));
  if(a.id!=='hale')target.append(button(state.player.party.includes(a.id)?'Remove from party':'Invite to party',async()=>{await social.invite(a);agentDetails(a);}));
  if(!['hale','jarvis','grey','meridian','circuit'].includes(a.id))target.append(button('World intelligence',()=>intelligence(a.id)));
  research.profile(target,a);
  if(a.group)target.append(link('Inspect shared research case','/one-desk.html#research&case='+encodeURIComponent(a.group)));
  if(a.evidence)target.append(line('Current meeting · '+a.evidence),button('Watch the board floor',()=>{close();social.select('board');}));
 }
 function agent(id){const a=state.seats.find(s=>s.id===id);if(!a)return;lastAgent=id;if(dialog.open)close();return social.openAgent(id);}
 async function chat(){if(dialog.open)close();social.focus();}
 function party(){panel('Social','Your party');body.append(line(state.player.party.length?state.player.party.map(id=>state.seats.find(a=>a.id===id)?.name).join(', '):'Invite a colleague from the directory.'),button('Invite colleagues',locate));
  if(state.player.party.length)body.append(row(button(state.player.follow?'Stop following':'Follow me',async()=>{applyPlayer(await api('party',{action:state.player.follow?'stay':'follow'}));party();}),button('Disband',async()=>{applyPlayer(await api('party',{action:'disband'}));party();})));
 }
 async function interact(id=scene.target?.id){
  if(id?.startsWith('research/'))return research.table(id.slice(9));
  if(id?.startsWith('agent/')&&research.interact(id.slice(6)))return;
  if(!id){notify('Walk closer to a door, a colleague or a bench.');return;}
  if(id.startsWith('visitor/'))return hostVisit.friendAction();if(id.startsWith('agent/'))return agent(id.slice(6));if(id==='bench'){hostVisit.react('sit');return notify('Seated · Z to stand');}if(id==='vehicle'){panel('Town garage','Parked vehicle');body.append(button('Drive',()=>{close();scene.toggleCar();},'primary'),button('Choose a different car',garage));return;}if(id==='exit')return go(M.spot(scene.room));
  if(id==='club')return TownGames.club(ui);if(id==='games'){panel('Starfall Arcade','Game room');body.append(button('Play pocket billiards',()=>TownGames.pool(ui),'primary'),button('Play signal memory',()=>TownGames.memory(ui)),button('Enter the Chess Club',()=>go({room:'chess',x:247,y:285})));return;}
  if(id==='meeting')return headquarters.meeting();
  if(id==='market-notices')return headquarters.marketNotices();
  if(id==='ideas')return headquarters.wishes();
  if(id==='officer')return headquarters.hale();
  if(id==='gallery')return gallery();if(id==='sweets'){panel('Candy Room','The confectionery counter');body.append(line('Pick a sweet to add to your tasting collection.'));for(const [country,sweet] of M.exhibits)body.append(item(sweet,country+(state.player.collection?.includes(sweet)?' · collected':''),async()=>{await saved(scene.pos);applyPlayer(await api('sweet',{sweet}));audioPulse();await interact('sweets');}));return;}
  if(id==='coffee'){panel('Lotus Café','Coffee with colleagues');body.append(button('Take a seat',()=>{close();hostVisit.react('sit');}),button('Invite company',party),button('Open nearby conversation',()=>{close();return social.select('nearby');}));return;}
  const p=M.places.find(p=>p.id===id);if(!p)return;
  if(!p.outdoor){const b=M.bounds(id);go({room:id,x:b.w/2,y:b.h-47});notify('Entered '+p.name);return;}
  panel('Protected landmark',p.name);const pic=el('div','picture'),im=el('img');im.src='/world/art/'+p.id+'.webp';im.alt=p.name;pic.append(im);body.append(pic);
  body.append(line(id==='candy'?'Candy holds her pink flowers and cascading white orchids at the centre of three planted rings. Follow the paths through the inner roses, middle hydrangeas and outer peonies.':id==='bobby-monument'?'The chairman’s bronze likeness wears Bobby’s signature top hat and executive suit.':'The fountain sits on the walking path between the café and the central gardens.'),button('Return to the garden',close));
 }
 async function gallery(){const target=panel('Paper accounts','Hall of Fame and Shame');const data=await api('gallery');if(body!==target)return;
  const mode=select(['Live positions','Wall of Fame','Wall of Shame','Grand Trade Ledger','Performance Observatory'].map(n=>[n,n]));const grid=el('div','list');target.append(field('Gallery',mode),grid,link('Open the Trading Terminal','/one-desk.html#trading'));
  function draw(){grid.replaceChildren();const name=mode.value;if(name==='Performance Observatory'){for(const a of data.accounts||[])grid.append(card(a.name,a.status+(a.equity!=null?' · Equity USD '+a.equity:'')));for(const issue of data.issues||[])grid.append(line(issue));grid.append(card('Prospective paper account',data.performance.closed+' closed · Net realized USD '+(data.performance.realizedNetUsd??'unavailable')+' · '+data.status));return;}
   const rows=data.rows.filter(t=>name==='Grand Trade Ledger'||(name==='Live positions'?t.status==='OPEN':t.status==='CLOSED'&&Number.isFinite(t.net)&&(name==='Wall of Fame'?t.net>0:t.net<0)));
   if(!rows.length)grid.append(line('No matching records in the connected prospective paper ledger.'));for(const t of rows)grid.append(card(t.book+' · '+t.symbol+' · '+t.side+' · '+t.status,[t.id,'Size '+(t.size??'unrecorded')+' USD · Quantity '+(t.quantity??'unrecorded'),'Entry '+(t.entry??'unrecorded')+' · Exit '+(t.exit??'open')+' · Net USD '+(t.net??'unavailable'),'Stop '+(t.stop??'unrecorded')+' · Target '+(t.target??'unrecorded'),'Meeting '+(t.meeting||'unlinked'),t.thesis||'No thesis on this record.'].join('\n')));}
  mode.onchange=draw;draw();
 }
 function settingsPage(){
  panel('Owner profile','World settings');body.append(row(button('Edit Character',customize),button('Owner controls & audit',()=>journal()),button('Full screen',full)));
  const o=el('div','grid');for(const [k,title] of [['atmosphere','Day & night'],['rain','Simulated rain'],['sound','Interaction sound'],['left','Left-handed keys (IJKL)']]){const cb=el('input');cb.type='checkbox';cb.checked=settings[k];cb.onchange=()=>{settings[k]=cb.checked;updateSettings();};const l=field(title,cb);o.append(l);}body.append(o);
  const qual=select([['high','Sharp'],['low','Battery saver']],settings.quality);qual.onchange=()=>{settings.quality=qual.value;updateSettings();};body.append(field('Rendering quality',qual));
  const remap=el('div','grid');for(const [k,defaultKey] of Object.entries({up:'w',left:'a',down:'s',right:'d',use:'e',sit:'z',jump:' '})){const i=el('input');i.maxLength=1;i.value=settings.keys[k]||defaultKey;i.onchange=()=>{if(i.value.length===1){settings.keys[k]=i.value.toLowerCase();updateSettings();}};remap.append(field('Key · '+k,i));}body.append(remap,button('Reset keys',()=>{settings.keys={};settings.left=false;updateSettings();settingsPage();}));
 }
 function help(){panel('How to use','Town controls');body.append(card('Explore','W A S D or arrow keys to walk. Hold Shift to sprint. Right-click or tap the ground to walk there. Scroll to zoom. On a phone, drag the pad and tap E.'),
 card('Interact','E opens the nearest door or object. F drives or parks the car. Space jumps. Z sits or stands. G waves, X dances and T opens reactions.'),
 card('Find people and places','M opens the map. Q opens a nearby colleague or the directory. V manages your party. Enter opens chat, Alt + Tab in the panel cycles chat channels, and R opens the last colleague. Escape closes a panel.'),button('Customize controls',settingsPage));}
 async function trainingPage(){panel('Chess Club','Training & benchmarks');body.append(line('Run a local engine benchmark against curated positions. Search time and position results are recorded by seat. A stronger profile is adopted only on a strict held-out improvement.'));
  const a=select(state.seats.filter(a=>a.id!=='hale').map(a=>[a.id,a.name]),'chairman');body.append(field('Seat',a),button('Evaluate current and candidate search depths',async()=>{const e=await api('training',{seat:a.value});body.append(card(e.adopted?'Higher depth adopted':'Benchmark recorded',e.summary));},'primary'));
  const records=await api('training');for(const r of records)body.append(card(r.name,r.summary));
 }
 async function journal(){
  const target=panel('Owner controls','World journal');const pw=el('input');pw.type='password';pw.autocomplete='off';pw.placeholder='Local Owner token';
  if(!token){target.append(line('Unlock to review decisions, authorize local initiatives, inspect milestones and reverse a change.'),field('Owner token',pw),button('Unlock journal',async()=>{token=pw.value.trim();pw.value='';try{await admin();await journal();}catch(e){token='';throw e;}},'primary'));return;}
  const d=await admin();if(body!==target)return;target.append(card('World audit · '+(d.integrity.healthy?'verified':'discrepancy'),d.history.length+' recent entries · '+(d.working?'Local decision in progress':d.mandate.enabled?'Mandate armed':'Autonomy paused')));
  const model=el('input');model.value=d.mandate.model||'qwen2.5:7b';const actor=select(state.seats.filter(a=>!['hale','jarvis'].includes(a.id)).map(a=>[a.id,a.name]),'chairman'),calls=select([1,2,4,8].map(x=>[x,x+' local decision'+(x===1?'':'s')])),minutes=select([5,15,30,60].map(x=>[x,x+' minutes']),60);
  const kind=select([['environment','Environmental decisions'],['wishlist','Publish Ideas Studio suggestions'],['proposal','Allow research proposals'],['run','Allow proposals and five local research calls per case']]);
  const showActors=()=>{for(const o of actor.options)o.disabled=kind.value!=='wishlist'&&!['chairman','dimon','rachel'].includes(o.value);if(actor.selectedOptions[0]?.disabled)actor.value='chairman';};kind.onchange=showActors;showActors();
  const focus=el('input');focus.placeholder='Optional research scope, e.g. quantum computing filings';const source=select([['news','Current news discovery'],['sec-ionq-filings','SEC · IonQ filing index']]);
  target.append(field('Research focus',focus),field('Research source',source),field('Installed Ollama model',model),row(field('Colleague',actor),field('Decision budget',calls),field('Interval',minutes)),field('Permitted work',kind),
  row(button('Authorize local mandate',async()=>{await admin({action:'mandate',enabled:true,model:model.value,actor:actor.value,calls:Number(calls.value),minutes:Number(minutes.value),focus:focus.value,source:source.value,mode:kind.value,research:['proposal','run'].includes(kind.value),autoRun:kind.value==='run'});await journal();},'primary'),button('Pause mandate',async()=>{await admin({action:'mandate',enabled:false});await journal();})),
  button(d.recreation?'Suspend recreation':'Resume recreation',async()=>{await admin({action:'recreation',enabled:!d.recreation});await journal();}));
  target.append(button(d.dailyClub?.enabled?'Pause daily chess challenges':'Allow one autonomous chess challenge per day',async()=>{await admin({action:'club-schedule',enabled:!d.dailyClub?.enabled});await journal();}));
  target.append(button(d.roaming?'Pause ambient walks':'Resume ambient walks',async()=>{await admin({action:'roaming',enabled:!d.roaming});await journal();}));
  for(const [slot,v] of Object.entries(state.environment)){target.append(card(v.asset+' · '+slot,v.reason),button('Reverse change in '+slot,async()=>{await admin({action:'rollback',slot});await refresh();await journal();}));}
  for(const r of d.initiatives)target.append(card((state.seats.find(a=>a.id===r.actor)?.name||r.actor)+' · '+r.state,(r.choice?.reason||r.error||'Awaiting reply')+(r.tokens!=null?' · '+r.tokens+' reported local tokens':'')));
  for(const review of (await api('gallery')).reviews.filter(r=>r.state==='awaiting independent review').slice(0,5)){const note=el('textarea');note.placeholder='Record the evidence, uncertainty and a testable lesson.';target.append(card('Review closed trade',review.trade+' · recorded net '+(review.net??'unavailable')),note,button('Save review',async()=>{await admin({action:'review',id:review.trade,note:note.value});await journal();}));}
  target.append(line('Observed milestones · '+d.snapshots.map(x=>'Day '+x.day+' ('+new Date(x.at).toLocaleDateString()+')').join(', ')));
  for(const e of d.history.slice(0,8))target.append(el('div','sub',new Date(e.at).toLocaleString()+' · '+e.actor+' · '+e.kind));
  target.append(row(button('Refresh journal',journal),button('Lock',()=>{token='';journal();})));
 }
 function full(){if(document.fullscreenElement)return document.exitFullscreen();return document.documentElement.requestFullscreen().catch(()=>{location.href='/open-world.html';});}
 function input(e,down){
  if(!state?.player.created)return;const typing=e.target.matches('input,select,textarea,[contenteditable=true]');
  if(dialog.open){if(down&&e.key==='Tab'&&dialogMode==='chat'&&!typing&&e.altKey){e.preventDefault();channel=['world','nearby','party','private'][(['world','nearby','party','private'].indexOf(channel)+1)%4];chat().catch(error);}return;}
  if((e.key==='Enter'||e.key===' ')&&e.target.closest?.('button,a'))return;
  if(typing||e.altKey||e.ctrlKey||e.metaKey)return;const k=e.key.toLowerCase(),m={up:settings.left?'i':'w',down:settings.left?'k':'s',left:settings.left?'j':'a',right:settings.left?'l':'d',use:'e',sit:'z',jump:' ',...settings.keys};
  const ctrl=Object.keys(m).find(n=>m[n]===k)||({arrowleft:'left',arrowright:'right',arrowup:'up',arrowdown:'down',shift:'sprint'}[k]);if(['up','down','left','right','sprint'].includes(ctrl)){e.preventDefault();scene.key(ctrl,down);return;}if(!down||e.repeat)return;
  const a=({use:()=>interact(),sit:()=>hostVisit.react('sit'),jump:()=>hostVisit.react('jump')}[ctrl])||({m:travel,q:()=>scene.target?.id.startsWith('agent/')?interact():locate(),f:()=>{if(!scene.toggleCar())notify('Approach the car on the north road.');},g:()=>hostVisit.react('wave'),x:()=>hostVisit.react('dance'),t:()=>{panel('Social','Reactions');body.append(row(...['wave','dance','sit','jump'].map(v=>button(v,()=>{close();hostVisit.react(v);}))))},v:party,r:()=>agent(lastAgent),enter:()=>scene.target?.id.startsWith('agent/')?agent(scene.target.id.slice(6)):chat()}[k]);
  if(a){e.preventDefault();Promise.resolve().then(a).catch(error);}
 }
 bind('activities',()=>interact(({hq:'meeting',cafe:'coffee',arcade:'games',chess:'club',shop:'sweets',tower:'officer',hall:'gallery'})[scene.room]));bind('dismiss',()=>{$('tutorial').hidden=true;$('town').focus();});bind('close',close);bind('map',travel);bind('locator',travel);bind('people',locate);bind('chat',chat);bind('journal',journal);bind('help',help);bind('settings',settingsPage);bind('expand',full);bind('closer',()=>scene.changeZoom(.18));bind('farther',()=>scene.changeZoom(-.18));bind('touchUse',()=>interact());bind('interact',()=>interact());
 window.addEventListener('keydown',e=>input(e,true));window.addEventListener('keyup',e=>input(e,false));
 const pad=$('pad');function point(e){const r=pad.getBoundingClientRect(),x=M.limit((e.clientX-r.left-r.width/2)/29,-1,1),y=M.limit((e.clientY-r.top-r.height/2)/29,-1,1);scene.setAxis(x,y);pad.firstElementChild.style.transform='translate('+x*17+'px,'+y*17+'px)';}
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);point(e);};pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))point(e);};pad.onlostpointercapture=()=>{scene.setAxis(0,0);pad.firstElementChild.style.transform='';};
 const headquarters=WorldHeadquarters({...ui,close,request,dialog:()=>dialogMode,scene,go,refresh,social:()=>social,link,journal});
 $('market-notices').onclick=()=>void headquarters.marketNotices().catch(error);
 const hostVisit=WorldHostVisit({...ui,request,close,social:()=>social,scene});
 const social=WorldSocial({profile:agentDetails,visit:()=>hostVisit,state:()=>state,scene,api,request,applyPlayer,refresh,savePosition:saved,meeting:headquarters.meeting,wishes:headquarters.wishes,hale:headquarters.hale});
 const research=WorldResearch({...ui,scene,social,close,notify,dialog:()=>dialogMode,hale:headquarters.hale});
 scene.init($('town'),{context:research.context,onMove:saved,onTarget:t=>{$('interact').hidden=!t;$('interact').textContent=t?(t.id==='exit'?'Exit':'Interact · '+t.label)+'   E':'';},action:id=>interact(id).catch(error)});scene.setSettings(settings);
 setInterval(()=>{$('clock').textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});},1000);
 let ticks=0;refresh();setInterval(()=>{if(!document.hidden&&(state?.meeting.running||++ticks%2===0))refresh();},1000);
})();
