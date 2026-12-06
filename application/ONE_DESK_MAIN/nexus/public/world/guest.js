'use strict';
(()=>{
 const $=id=>document.getElementById(id),M=TownMap,scene=WorldScene,dlg=$('panel');
 const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
 const button=(label,fn)=>{const n=el('button',label);n.type='button';n.onclick=()=>Promise.resolve().then(fn).catch(fail);return n;};
 const fields={skin:['Porcelain','Honey','Warm beige','Copper','Umber','Deep brown'],hair:['Ink','Chestnut','Copper','Flax','Silver','Cherry','Teal','Ivory','Rose pink'],style:['Classic','Long','Wavy','Bob','Ponytail','Layered'],eyes:['Round','Narrow','Wide'],eyeColor:['Brown','Green','Blue','Violet','Hazel'],face:['Natural','Moustache','Freckles','Smile','Determined'],outfit:['Suit','Jacket','Knit','Uniform','Streetwear','Formal'],coat:['Petrol','Navy','Berry','Moss','Camel','Plum','Graphite'],shoes:['Leather','Black','Suede','Sand'],accessory:['None','Hat','Glasses','Scarf','Cap','Headphones']};
 const labels={skin:'Skin tone',hair:'Hair colour',style:'Hairstyle',eyes:'Eye shape',eyeColor:'Eye colour',face:'Facial detail',outfit:'Outfit',coat:'Clothing colour',shoes:'Footwear',accessory:'Accessory'};
 let joined=false,created=false,sceneStarted=false,lastMessages='',snapTimer=0,me=null,cast=[],sideKey='',draftBalloons=new Map(),ending=false,partyAdmitted=false,partyMode=false,partyBusy=false;
 const channel=WorldFriends({scene,exchange:b=>api('sync',b),onUpdate:draw,onEvent:balloon,onClosed:msg=>{if(ending)return;ending=true;clearInterval(snapTimer);created=false;errorPanel('Visit ended',msg||'Your host has ended this visit. Ask for a new link to play again.');$('content').append(button('Reconnect',()=>location.reload()));}});
 function panel(title,closable=true){$('heading').textContent=title;const box=$('content');box.replaceChildren();$('close').hidden=!closable;if(!dlg.open)dlg.showModal();return box;}
 function fail(e){$('guest-info').textContent=e.message||String(e);if(dlg.open){let n=$('content').querySelector('.message-error');if(!n){n=el('p','','message-error');$('content').append(n);}n.textContent=e.message||String(e);}}
 function errorPanel(title,description){const box=panel(title,false);box.append(el('p',description));$('connection').textContent=title;}
 async function api(name,body){const res=await fetch('/visit/'+name,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,cache:'no-store'});const data=await res.json().catch(()=>({}));if(!res.ok){const err=Error(data.error||'The connection to the host was interrupted.');err.closed=[401,410].includes(res.status);err.rejected=res.status===400;throw err;}return data;}
 function roomName(id){return M.places.find(p=>p.id===id)?.name||'Town';}
 function apply(){if(!me||!sceneStarted)return;scene.apply({seats:cast,player:{look:me.look,party:[],follow:false},slots:{},environment:{}});scene.setLabel(me.name);$('where').textContent=roomName(scene.room);}
 async function world(){const x=await api('world');me=x.player;cast=x.seats;partyAdmitted=!!x.partyAdmitted;toggle.hidden=!partyAdmitted;if(!partyAdmitted&&partyMode){partyMode=false;lastMessages='';$('world-log').replaceChildren();toggle.textContent='Party';}apply();if(partyMode)await partyHistory();return x;}
 const toggle=button('Party',async()=>{partyMode=!partyMode;lastMessages='';toggle.textContent=partyMode?'Friends':'Party';$('world-log').replaceChildren();if(partyMode)await partyHistory();});toggle.hidden=true;document.querySelector('.chat-head').append(toggle);
 async function partyHistory(){if(!partyMode||partyBusy)return;partyBusy=true;try{const d=await api('party');if(!partyMode)return;const log=$('world-log');log.replaceChildren();for(const m of d.messages){const r=el('article',null,'world-line');r.append(el('strong',m.author,'line-meta'),el('span',m.body,'line-copy'));log.append(r);}log.scrollTop=log.scrollHeight;}catch(e){$('world-log').replaceChildren();fail(e);}finally{partyBusy=false;}}
 function balloon(m,id){const text=m.kind==='chat'?m.text:m.name+' '+m.text;const pages=text.match(/.{1,135}(?:\s+|$)|\S{1,135}/g)||[text];const q=draftBalloons.get(id)||{pages:[],until:0};q.pages.push(...pages.map(v=>({name:m.name,text:v})));draftBalloons.set(id,q);}
 setInterval(()=>{for(const [id,q] of draftBalloons){const now=performance.now();if(now>=q.until){if(!q.pages.length){q.n?.remove();draftBalloons.delete(id);continue;}const next=q.pages.shift();if(!q.n){q.n=el('div',null,'actor-balloon');q.n.append(el('b',''),el('span',''));$('speech-layer').append(q.n);}q.n.firstChild.textContent=next.name;q.n.lastChild.textContent=next.text;q.until=now+Math.max(3500,next.text.length*73);}
  const xy=scene.project(id),area=$('speech-layer');q.n.hidden=!xy||xy.x<0||xy.x>area.clientWidth||xy.y<0||xy.y>area.clientHeight;
  if(!q.n.hidden){const w=q.n.offsetWidth/2+2;q.n.style.left=Math.max(w,Math.min(area.clientWidth-w,xy.x))+'px';q.n.style.top=Math.max(q.n.offsetHeight+5,xy.y)+'px';}}},65);
 function draw(x){
  if(x.issue){$('connection').textContent='Reconnecting';$('guest-info').textContent=x.issue;return;}
  const h=x.remote;$('connection').textContent=h?.online?'Playing together':'Waiting for host';if(h){$('host-name').textContent=h.name;$('host-place').textContent=roomName(h.pos.room)+(h.online?' · here':' · away');const key=JSON.stringify(h.look);
   if(key!==sideKey){sideKey=key;const c=$('host-face').getContext('2d');c.clearRect(0,0,46,52);c.save();c.scale(1.2,1.2);drawTownAvatar(c,19,40,h.look);c.restore();}}
  $('where').textContent=roomName(scene.room);if(partyMode)return;const key=x.messages.at(-1)?.id||'empty';if(lastMessages===key)return;lastMessages=key;
  const log=$('world-log'),bottom=log.scrollHeight-log.scrollTop-log.clientHeight<35;log.replaceChildren();if(!x.messages.length)log.append(el('p','Say hello to your friend.','empty-chat'));
  for(const m of x.messages){const r=el('article',null,'world-line');r.append(el('strong',m.name,'line-meta'),el('span',m.kind==='chat'?m.text:m.name+' '+m.text,'line-copy'));log.append(r);}if(bottom)log.scrollTop=log.scrollHeight;
 }
 function setupScene(){
  if(sceneStarted)return;sceneStarted=true;scene.init($('town'),{assetBase:'/visit/art/',onMove:()=>{$('where').textContent=roomName(scene.room);},onTarget:t=>{$('interact').hidden=!t;$('interact').textContent=t?t.label+' · E':'';},action:use});scene.setSettings({quality:'high',atmosphere:true});apply();scene.teleport(me.pos,false);
 }
 function avatar(){
  const root=panel(created?'My character':'Create your character',created);
  const look={...me.look};let saved;try{saved=JSON.parse(localStorage.getItem('gd111-guest-look')||'null');}catch{}
  if(!created&&saved?.look)for(const [k,opts] of Object.entries(fields))if(Number.isInteger(saved.look[k])&&opts[saved.look[k]])look[k]=saved.look[k];
  const name=el('input');name.maxLength=24;name.placeholder='Your name';name.value=created?me.name:saved?.name||'';name.autocomplete='nickname';
  const nameLabel=el('label','Name in this visit');nameLabel.append(name);const builder=el('div',null,'avatar-builder'),portrait=el('canvas',null,'portrait-preview');portrait.width=112;portrait.height=150;const options=el('div',null,'grid');builder.append(portrait,options);
  function update(){const c=portrait.getContext('2d');c.clearRect(0,0,112,150);c.save();c.scale(3,3);drawTownAvatar(c,19,43,look);c.restore();}
  for(const [id,opts] of Object.entries(fields)){const pick=el('select');pick.replaceChildren(...opts.map((v,i)=>new Option(v,i)));pick.value=look[id];pick.onchange=()=>{look[id]=Number(pick.value);update();};const label=el('label',labels[id]);label.append(pick);options.append(label);}
  update();const start=button(created?'Save character':'Join town',async()=>{if(!name.value.trim()){name.focus();throw Error('Enter your name to join.');}start.disabled=true;try{if(!joined){await api('join',{invite:location.hash.slice(1)});joined=true;history.replaceState(null,'',location.pathname);}me=await api('profile',{name:name.value,look});localStorage.setItem('gd111-guest-look',JSON.stringify({name:me.name,look:me.look}));await enter();}finally{start.disabled=false;}});
  start.className='primary';root.append(nameLabel,builder,start);
 }
 async function enter(){await world();created=me.created;if(!created){avatar();return;}setupScene();apply();if(dlg.open)dlg.close();$('guest-options').hidden=false;channel.start();clearInterval(snapTimer);snapTimer=setInterval(()=>{if(!document.hidden)world().catch(fail);},2400);$('town').focus();}
 async function getInvite(){
  // Keep the fragment locally until the one-time join succeeds. It is never sent in an HTTP URL.
  const invite=location.hash.slice(1);joined=!!(await api('session')).joined;
  if(!joined){
   if(!invite)throw Error('The invitation code is missing. Ask your host to copy and send the entire link, including the part after #.');
   await api('inspect',{invite});
   me={look:Object.fromEntries(Object.keys(fields).map(k=>[k,0]))};avatar();return;
  }
  if(invite)history.replaceState(null,'',location.pathname);await enter();
 }
 function travel(){if(!created)return;const b=panel('Travel together');for(const p of M.places.filter(p=>p.id!=='tower'))b.append(button(p.name,()=>{dlg.close();scene.teleport(M.spot(p.id));}));}
 function use(id=scene.target?.id){
  if(!created||!id)return;if(id==='tower'){fail(Error('The Officer station is private.'));return;}if(id.startsWith('visitor/'))return menu();
  if(id.startsWith('agent/')){const a=cast.find(a=>a.id===id.slice(6));if(a){const b=panel(a.name);b.append(el('p',a.attendance?'Attending the ONE DESK board meeting.':'Visiting '+roomName(a.room)+'.'),el('p',partyAdmitted?'Write to your host in Party. For an agent reply, begin with the agent’s name and a comma.':'Your guest pass includes town exploration and chat with your host. Ask your host to add you to Party.'));}return;}
  if(id==='exit')return scene.teleport(M.spot(scene.room));
  if(id==='bench'){channel.send(scene.pose('sit'));return;}
  const p=M.places.find(v=>v.id===id);if(p&&!p.outdoor){const b=M.bounds(id);scene.teleport({room:id,x:b.w/2,y:b.h-40});return;}
  const b=panel(p?.name||roomName(scene.room));b.append(el('p',p?.subtitle||'Explore this room with your friend.'),button('Wave to host',()=>{dlg.close();wave();}));
 }
 function wave(){channel.send('wave');scene.pose('wave');}
 function meet(){channel.joinFriend();if(dlg.open)dlg.close();}
 function highFive(){channel.send('high-five');scene.pose('wave');}
 async function leave(){await api('leave',{});ending=true;channel.stop();clearInterval(snapTimer);created=false;errorPanel('You left the visit','Ask your host for a new link whenever you want to play again.');}
 function menu(){if(!created)return;const b=panel('Visit controls');b.append(button('Meet host',meet),button('Wave hello',()=>{dlg.close();wave();}),button('High five',()=>{dlg.close();highFive();}),button('Travel',travel),button('Leave visit',leave));}
 for(const [id,fn] of Object.entries({'guest-options':avatar,'guest-visit-menu':menu,'find-host':meet,'guest-wave':wave,'guest-five':highFive,'guest-map':travel,'guest-mini':travel,'guest-exit':leave,'guest-chat-focus':()=>$('say-text').focus(),'guest-zoom-in':()=>scene.changeZoom(.2),'guest-zoom-out':()=>scene.changeZoom(-.2),'touchUse':()=>use(),'interact':()=>use(),'close':()=>dlg.close()}))$(id).onclick=()=>Promise.resolve().then(fn).catch(fail);
 dlg.oncancel=e=>{if(!created)e.preventDefault();};
 $('say-form').onsubmit=async e=>{e.preventDefault();try{const text=$('say-text').value;if(partyMode){await api('party',{text,request:Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')});await partyHistory();}else channel.send('chat',text);$('say-text').value='';}catch(err){fail(err);}};
 $('say-text').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('say-form').requestSubmit();}};
 const directions={w:'up',a:'left',s:'down',d:'right',arrowup:'up',arrowleft:'left',arrowdown:'down',arrowright:'right',shift:'sprint'};
 function keys(e,down){if(!created||dlg.open||e.target.closest?.('input,textarea,select')||e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key.toLowerCase();if(directions[k]){e.preventDefault();scene.key(directions[k],down);return;}if(!down||e.repeat)return;
  const f=({e:()=>use(),m:travel,g:wave,z:()=>{channel.send(scene.pose('sit'));},' ':()=>{scene.pose('jump');channel.send('jump');},enter:()=>$('say-text').focus()})[k];if(f){e.preventDefault();try{f();}catch(err){fail(err);}}}
 window.addEventListener('keydown',e=>keys(e,true));window.addEventListener('keyup',e=>keys(e,false));
 const pad=$('pad');function axis(e){const b=pad.getBoundingClientRect();scene.setAxis(M.limit((e.clientX-b.left-b.width/2)/25,-1,1),M.limit((e.clientY-b.top-b.height/2)/25,-1,1));}
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);axis(e);};pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))axis(e);};pad.onlostpointercapture=()=>scene.setAxis(0,0);
 getInvite().catch(e=>errorPanel('Cannot join this visit',e.message));
})();

