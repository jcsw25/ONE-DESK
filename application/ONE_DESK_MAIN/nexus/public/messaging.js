"use strict";

// Luna Desk v2.1: private Hermes chat, built-in team, and owner-defined custom groups.

// Model text never fabricated. No off-host messaging. Hale excluded.

(()=>{

 const $=id=>document.getElementById(id), list=$('msgContactList'), log=$('msgMessages'), input=$('msgText'),send=$('msgSend'), activity=$('msgActivity');

 const el=(tag,cls='',txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!==undefined)x.textContent=txt;return x;};

 const time=x=>x?new Date(x).toLocaleTimeString('en-AU',{hour:'numeric',minute:'2-digit'}):'';

 const day=x=>x?new Date(x).toLocaleDateString('en-AU',{dateStyle:'medium'}):'';

 const note=(txt,fail=false)=>{activity.textContent=txt;activity.dataset.error=String(fail);};

 let agents=[],selected='__team__',ready=false,attached=false,group={messages:[],queues:[],settings:{}},customGroups=[],customThreads=new Map(),healthCheck={},sending=false,renderEpoch=0,files=[],images=[],currentAbort=null,groupEditing=null;

 const histories=new Map(),drafts=new Map();

 const terminalMode=new URLSearchParams(location.search).get('desk')==='1';

 if(terminalMode){

  document.documentElement.classList.add('terminal-chat');

  window.oneDeskTerminalChat={

   contacts:()=>agents.filter(a=>a.chatAvailable!==false&&!['Dimon','Hale','Officer Hale'].includes(a.name)).map(a=>({id:a.name,name:({Victor:"Kyle",Eva:"Minnie"}[a.name]||a.displayName)||a.name})),

   open(name){if(!sending&&agentByName(name)){select(name);return true}return false},

   draft(name,message){if(sending||!agentByName(name))return false;if(selected!==name)select(name);if(input.value.trim()&&!confirm('Replace the current unsent draft?'))return false;input.value=message.slice(0,6000);input.dispatchEvent(new Event('input'));input.focus();return true},

   lastCEO:()=>!sending&&selected==='Dimon'?[...log.querySelectorAll('[data-role="assistant"] .msg-bubble-text')].at(-1)?.textContent:null

  };

 }

 const entryQuery=new URLSearchParams(location.search);
 const entryMode=terminalMode?'&desk=1&embed=one-desk':entryQuery.has('embed')?'&embed='+encodeURIComponent(entryQuery.get('embed')):entryQuery.has('archive')?'&archive=1':'';
 const bubuName='Bandit Bubu',bubuPrefix='od-bubu-turn.';
 const bubu={name:bubuName,title:bubuName,role:'Self-appointed spy chief · easily bribed with snacks',avatar:'/messenger-bandit-bubu.png',lastPreview:'Start a private chat',lastAt:0};
 function bubuHistory(){
  const turns=[];
  for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(!key?.startsWith(bubuPrefix))continue;
   try{const t=JSON.parse(localStorage.getItem(key));if(t?.id&&typeof t.text==='string'&&typeof t.reply==='string')turns.push(t)}catch{}}
  return turns.sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id)).flatMap(t=>[
   {id:t.id+'-u',role:'user',content:t.text,at:t.at,status:'sent'},
   {id:t.id+'-b',role:'assistant',author:bubuName,content:t.reply,at:t.at,status:'complete'}]);
 }
 function talkToBubu(text){
  const lines=['bbbbrrrrrrr!!!!!!!!','I am bandit bubu!!!','go away!!!','no talk me!!!','dudu ke bachu kachu!!!!!','U cant see me!!!!!','brrrrr!!!!',' OOooooo family!!!!','i am here to steal your top secret information for my secret spy group!!!'];
  const moods=[
   [/mission|spy|spies|top secret|dossier|investigate|information/i,[8,5,3]],
   [/family|cuddle|hug|love|friend/i,[7,4,6]],
   [/hide|see|find|where|caught|peek/i,[5,0,1]],
   [/roar|growl|loud|scary|brave/i,[0,6,5]],
   [/hello|\bhi\b|who|name|hey/i,[1,7,0]],
   [/bye|leave|goodnight/i,[2,3,7]],
   [/talk|chat|quiet|secret/i,[3,2,4]],
   [/dudu|snack|magic|food|cookie/i,[4,7,5]],
   [/cold|shiver|purr/i,[6,0,7]]
  ];
  const history=bubuHistory(),last=history.at(-1)?.content;
  let mood=moods.find(([cue])=>cue.test(text))?.[1];
  if(!mood&&/again|really|why|please|please\?/i.test(text)){
   mood=last===lines[8]?[3,5,0]:last===lines[5]?[0,5,1]:last===lines[2]||last===lines[3]?[4,7,5]:[5,6,4];
  }
  // Prefer the signature reaction to a new cue. Teasing the bear repeatedly draws out his other lines.
  const recent=history.filter(m=>m.role==='assistant').slice(-2).map(m=>m.content);
  const choices=(mood||lines.map((_,i)=>i)).filter(i=>!recent.includes(lines[i]));
  const index=mood?choices[0]:choices[Math.floor(Math.random()*choices.length)];
  const reply=lines[index],id=crypto.randomUUID(),at=new Date().toISOString();
  localStorage.setItem(bubuPrefix+id,JSON.stringify({id,at,text,reply}));
  histories.set(bubuName,bubuHistory());bubu.lastAt=Date.parse(at);bubu.lastPreview=reply;
 }
 window.addEventListener('storage',event=>{if(!terminalMode&&event.key?.startsWith(bubuPrefix)&&selected===bubuName){histories.set(bubuName,bubuHistory());renderChat();contacts()}});
 const draftKey='luna-v3-unfinished-drafts';

 try{const saved=JSON.parse(localStorage.getItem(draftKey)||'{}');if(saved&&typeof saved==='object'&&!Array.isArray(saved))for(const [key,value] of Object.entries(saved).slice(0,45))if(typeof value==='string'&&value.length<=6000)drafts.set(key,value);}catch{}

 function rememberDrafts(){const stored={};for(const [key,value] of drafts)if(typeof key==='string'&&key.length<150&&typeof value==='string'&&value.length<=6000&&value)stored[key]=value;try{localStorage.setItem(draftKey,JSON.stringify(stored));}catch{/* Browsers may block storage; drafts remain in this session. */}}

 const selectionKey='luna-v21-conversation';let unseen=new Set();let alerts=localStorage.getItem('luna-v20-alerts')==='yes';

 const agentByName=name=>!terminalMode&&name===bubuName?bubu:agents.find(a=>a.name===name);

 const isTeam=()=>selected==='__team__';

 const isCustomGroup=(name=selected)=>typeof name==='string'&&name.startsWith('group:');

 const groupId=(name=selected)=>name.slice(6);

 const customEntry=(name=selected)=>customGroups.find(x=>x.id===groupId(name));

 const currentThread=()=>isTeam()?group.messages.filter(m=>!m.threadId):isCustomGroup()?customThreads.get(groupId())?.messages||[]:histories.get(selected)||[];

 function activityTime(value){
  if(typeof value==='number')return Number.isFinite(value)?value:0;
  if(typeof value!=='string'||!value.trim())return 0;
  const timestamp=/^\d+$/.test(value)?Number(value):Date.parse(value);
  return Number.isFinite(timestamp)?timestamp:0;
 }
 const admittedActivity=new Map();
 function markSent(name){
  admittedActivity.set(name,Date.now());contacts();list.scrollTop=0;
 }
 const savedBubu=bubuHistory().at(-1);
 if(savedBubu){bubu.lastAt=activityTime(savedBubu.at);bubu.lastPreview=savedBubu.content;}
 function contactData(){const chat=group.messages.filter(m=>!m.threadId);const latest=chat.at(-1);return [{name:'__team__',title:'Team chat',role:'All available agents · Hale excluded',lastAt:activityTime(latest?.createdAt),lastPreview:latest?.body||'Start a group discussion',avatar:null},...customGroups.map(g=>({name:'group:'+g.id,title:g.title,role:`Custom group · ${g.members.length} agent${g.members.length===1?'':'s'}`,lastAt:activityTime(g.lastAt),lastPreview:g.lastPreview||'Start your group conversation',lastRole:g.lastRole,avatar:null})),...(terminalMode?[]:[bubu]),...agents.filter(a=>a.chatAvailable!==false).map(a=>({name:a.name,title:({Victor:"Kyle",Eva:"Minnie"}[a.name]||a.displayName)||({Chairman:"Bobby",Dimon:"G-Dragon",Victor:"Kyle",Eva:"Minnie"})[a.name]||a.name,role:a.role||a.expertise||'Research specialist',lastAt:Math.max(activityTime(a.lastAt),admittedActivity.get(a.name)||0),lastPreview:a.lastPreview||'Start a private chat',lastRole:a.lastRole,avatar:a.avatar||null}))].sort((a,b)=>Number(b.lastAt||0)-Number(a.lastAt||0)|| (a.name==='__team__'?-1:b.name==='__team__'?1:a.name.localeCompare(b.name)));}

 function avatar(a,large=false){const n=el('span','msg-avatar'+(large?' msg-avatar-large':''));if(a.avatar){const image=el('img');image.src=a.avatar;image.alt='';image.onerror=()=>{image.remove();n.textContent=(a.title||a.name).slice(0,2).toUpperCase();};n.append(image);}else n.textContent=a.name==='__team__'?'LD':a.name.startsWith('group:')?'👥':(a.title||a.name).slice(0,2).toUpperCase();return n;}

 function contacts(){const prev=list.scrollTop,search=$('msgSearch').value.trim().toLowerCase();list.replaceChildren();const filtered=contactData().filter(a=>(a.title+' '+a.role+' '+a.lastPreview).toLowerCase().includes(search));$('msgCount').textContent=String(filtered.length);$('msgListSummary').textContent=`${filtered.length} conversations · Most recent first`;

  for(const a of filtered){const row=el('button','msg-contact'+(a.name===selected?' selected':''));row.type='button';row.dataset.agent=a.name;if(isCustomGroup(a.name))row.dataset.customGroup='true';row.setAttribute('aria-current',String(a.name===selected));row.append(avatar(a));const col=el('div','msg-contact-copy'),head=el('div','msg-contact-main');head.append(el('span','msg-contact-name',a.title));if(a.lastAt)head.append(el('time','msg-contact-time',time(a.lastAt)));col.append(head,el('p','msg-contact-role',a.role),el('p','msg-contact-preview',(a.lastRole==='user'?'You: ':'')+a.lastPreview));row.append(col);if(unseen.has(a.name))row.append(el('span','msg-unread','●'));row.onclick=()=>select(a.name);list.append(row);}

  list.scrollTop=prev;

 }

 function bubble({role,author,content,body,at,createdAt,status,id,modelOrigin,attachments=[],started=false,liveEvidence=null}){const human=role==='user'||author==='Human',system=role==='system',row=el('article','msg-bubble');row.dataset.role=human?'user':system?'system':'assistant';row.dataset.messageId=id||'';row.append(el('strong','msg-bubble-name',human?'You':({Dimon:'G-Dragon',Chairman:'Bobby',Victor:'Kyle',Eva:'Minnie'}[author||selected]||author||selected)));if(content||body)row.append(el('p','msg-bubble-text',content||body));

  for(const att of attachments||[]){if(att&&typeof att==='object'&&att.mime?.startsWith('image/')&&(att.url||att.preview)){

    const pic=el('img','msg-inline-photo');pic.src=att.url||att.preview;pic.alt='Attached photo: '+(att.name||'image');pic.loading='lazy';pic.addEventListener('click',()=>window.open(pic.src,'_blank','noopener'));row.append(pic);

  }}

  if(liveEvidence?.required){

    const evidence=el('div','msg-bubble-sources');

    evidence.append(el('strong','',`Live sources: ${liveEvidence.status} · ${liveEvidence.items?.length||0} record(s)`));

    for(const item of (liveEvidence.items||[]).slice(0,5)){

      if(typeof item.url!=='string'||!item.url.startsWith('https://'))continue;

      const link=el('a','',`${item.kind==='news-leads-unverified'?'News lead':'Source'} · ${item.provider}`);

      link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.title='External publication · retrieved '+(item.retrievedAt||'unknown');evidence.append(link);

    }row.append(evidence);

  }

  if(status==='pending'&&!content){const waiting=el('div','msg-typing');waiting.setAttribute('aria-label',started?'Agent is responding':'Connecting to Hermes');waiting.append(el('span','msg-dots'));for(let k=0;k<3;k++)waiting.firstChild.append(el('i'));waiting.append(el('small','',started?'Responding…':'Connecting…'));row.append(waiting);}if(['interrupted','failed'].includes(status))row.append(el('span','msg-reply-error','Not delivered · check connection or retry'));if(modelOrigin==='hermes-observed')row.append(el('span','msg-receipt','✓ Hermes completed'));if(at||createdAt)row.append(el('time','msg-bubble-meta',time(at||createdAt)));return row;}

 function renderChat(){const msgs=currentThread(),bottom=log.scrollHeight-log.scrollTop-log.clientHeight<160;log.replaceChildren();if(!msgs.length){const box=el('div','msg-welcome');box.append(el('h3','',isTeam()?'Team chat':isCustomGroup()?'Welcome to '+(customEntry()?.title||'your group'):'Private conversation with '+(({Victor:"Kyle",Eva:"Minnie"}[selected]||agentByName(selected)?.displayName)||selected)),el('p','',isTeam()?'Message the full team, or choose a smaller group.':isCustomGroup()?`Members: ${customEntry()?.members.join(', ')||'none selected'}.`:selected===bubuName?'Ask Bandit Bubu about his secret spy group. Try catching him or offering a snack.':'Write a message below. Hermes must be connected for replies.'));log.append(box);}let currentDay='';for(const m of msgs){const d=day(m.at||m.createdAt);if(d&&d!==currentDay){log.append(el('div','msg-day',d));currentDay=d;}const item=bubble(m);if(m.role!=='user'&&m.author!=='Human'&&m.role!=='system'){const wrap=el('div','msg-reply-row');const a=agentByName(m.author||selected)||{name:m.author||selected,title:m.author||selected,avatar:null};wrap.append(avatar({...a,title:a.name}),item);log.append(wrap);}else log.append(item);}if(bottom)log.scrollTop=log.scrollHeight;

  if(isTeam()||isCustomGroup()){const jobs=isTeam()?(group.queues||[]):(customThreads.get(groupId())?.jobs||[]);const pending=jobs.filter(j=>['queued','running','failed','blocked','interrupted'].includes(j.status));if(pending.length){const item=el('div','msg-queue');item.append(el('strong','',`${pending.filter(x=>['queued','running'].includes(x.status)).length} queued/running · ${pending.filter(x=>['failed','blocked','interrupted'].includes(x.status)).length} blocked/failed`));for(const j of pending.slice(-8)){const row=el('div','msg-job-row');row.append(el('span','',`${j.agent}: ${j.status==='running'?'Responding…':j.status}${j.error?' — '+j.error:''}`));if(j.status==='running'){const d=el('span','msg-dots');for(let k=0;k<3;k++)d.append(el('i'));row.append(d);}if(isCustomGroup()&&['failed','interrupted'].includes(j.status)){const retry=el('button','msg-retry','Retry');retry.type='button';retry.onclick=()=>void retryGroup(j);row.append(retry);}item.append(row);}log.append(item);}}

 }

 async function fetchGroup(){try{const r=await fetch('/api/community',{cache:'no-store'});if(!r.ok)throw Error('Team room HTTP '+r.status);const data=await r.json();group=data;if(isTeam())renderChat();}catch(e){if(isTeam())note('Team room unavailable: '+e.message,true);}}

 async function fetchCustomGroups(){try{const r=await fetch('/api/luna-messenger/groups',{cache:'no-store'}),data=await r.json();if(!r.ok)throw Error(data.error||'Group list unavailable');for(const entry of data.groups||[]){const earlier=customGroups.find(x=>x.id===entry.id);if(earlier&&Date.parse(entry.lastAt||0)>Date.parse(earlier.lastAt||0)&&selected!=='group:'+entry.id){unseen.add('group:'+entry.id);if(alerts&&document.hidden&&typeof Notification!=='undefined'&&Notification.permission==='granted'&&entry.lastRole==='assistant')new Notification('Luna Desk · '+entry.title,{body:String(entry.lastPreview||'New group reply').slice(0,140)});}}customGroups=data.groups||[];contacts();}catch(e){note('Custom groups unavailable: '+e.message,true);}}

 async function fetchCustomThread(id){const epoch=renderEpoch;try{const r=await fetch('/api/luna-messenger/groups/'+encodeURIComponent(id),{cache:'no-store'}),data=await r.json();if(!r.ok)throw Error(data.error||'Group history unavailable');customThreads.set(id,data);if(selected==='group:'+id&&epoch===renderEpoch)renderChat();}catch(e){note('Unable to open group: '+e.message,true);}}

 async function fetchRoster(){try{const r=await fetch('/api/luna-messenger/agents',{cache:'no-store'}),data=await r.json();if(!r.ok)throw Error(data.error||'Roster error');for(const next of data.agents||[]){if(next.chatAvailable===false)continue;const old=agentByName(next.name);if(old&&activityTime(next.lastAt)>activityTime(old.lastAt)&&selected!==next.name){unseen.add(next.name);if(alerts&&typeof Notification!=='undefined'&&Notification.permission==='granted'&&next.lastRole==='assistant'&&document.hidden)new Notification('Luna Desk · '+next.name,{body:String(next.lastPreview||'New research update').slice(0,140)});}}agents=data.agents||[];contacts();}catch(e){note('Could not load inbox: '+e.message,true);}}

 async function fetchHistory(name,force=false){if(name===bubuName&&!terminalMode){histories.set(name,bubuHistory());renderChat();return}if(name==='__team__')return fetchGroup();if(isCustomGroup(name))return fetchCustomThread(groupId(name));if(histories.has(name)&&!force){renderChat();return;}const epoch=renderEpoch;try{const r=await fetch('/api/luna-messenger/'+encodeURIComponent(name),{cache:'no-store'}),data=await r.json();if(!r.ok)throw Error(data.error||'History error');histories.set(name,data.messages||[]);if(name===selected&&epoch===renderEpoch)renderChat();}catch(e){note(e.message,true);}}

 function composer(){const local=selected===bubuName&&!terminalMode;
  $('msgCheckinOpen').hidden=local;
  if(local){$('msgSend').disabled=sending;input.disabled=sending;$('msgAttach').disabled=true;$('msgStop').disabled=true;input.placeholder='Message Bandit Bubu…';$('msgModelState').textContent='Local character';note('Bandit Bubu is ready. This chat is saved in this browser.');return}
  $('msgModelState').textContent=ready&&attached?'Hermes gateway connected':ready?'Hermes connection unavailable':'Hermes not configured';
  const open=ready&&attached&&!sending;input.disabled=sending;$('msgSend').disabled=!open;$('msgAttach').disabled=isTeam();$('msgStop').disabled=!currentAbort;input.placeholder=!ready?'Connect Hermes to send':!attached?'Hermes disconnected — message saved as draft':isTeam()?'Message the team…':isCustomGroup()?'Message your chosen group…':'Message '+({Dimon:'G-Dragon',Chairman:'Bobby',Victor:'Kyle',Eva:'Minnie'}[selected]||selected)+'…';}

 function select(name){if(name!=='__team__'&&!agentByName(name)&&!(isCustomGroup(name)&&customGroups.some(g=>g.id===groupId(name))))return;if(selected)drafts.set(selected,input.value);rememberDrafts();selected=name;renderEpoch++;unseen.delete(name);const entry=contactData().find(a=>a.name===name)||{name,title:name,role:''};$('msgChatName').textContent=entry.title;$('msgChatRole').textContent=entry.role;$('msgEditGroup').hidden=!isCustomGroup(name);const profileLink=$('msgProfileLink');profileLink.hidden=name===bubuName||!(name!=='__team__'&&!isCustomGroup(name));if(!profileLink.hidden)profileLink.href=name==='Grey'?'/grey-performance-v69.html':'/profile.html?agent='+encodeURIComponent(name);const av=avatar(entry,true);av.id='msgChatAvatar';$('msgChatAvatar').replaceWith(av);input.value=drafts.get(name)||'';clearFiles();document.body.classList.add('msg-show-chat');contacts();renderChat();void fetchHistory(name);composer();try{localStorage.setItem(selectionKey,name);}catch{}history.replaceState(null,'',location.pathname+(name==='__team__'?'?room=team':isCustomGroup(name)?'?group='+encodeURIComponent(groupId(name)):'?agent='+encodeURIComponent(name))+entryMode);}

 async function gateway(){

  try{

   const [r,g]=await Promise.all([fetch('/api/luna-messenger/health',{cache:'no-store'}),fetch('/api/hermes/connection-check',{cache:'no-store'})]);

   if(!r.ok)throw Error('Messenger health HTTP '+r.status);

   healthCheck=await r.json();

   const detail=await g.json();

   // v5.6 BUG: the backend only returned `configured`, while the UI checked

   // `enabled`; that permanently disabled sending even after a successful attach.

   // Read the server's stable configuration field and retain compatibility with

   // older health responses. Do not treat config as proof of gateway reachability.

   const state=LunaHermesReadiness.evaluate(healthCheck,detail,g.ok);

   ready=state.configured; attached=state.connected;

   $('msgModelState').textContent=ready&&attached?'Hermes gateway connected':!ready?'Hermes not configured':'Hermes connection unavailable';

   $('msgModelState').dataset.state=ready&&attached?'ready':'offline';

   if(ready&&attached)note('Hermes authenticated gateway check passed. Send one explicit test message; a model response is not yet verified.');

   else if(!ready)note('Hermes attach is not configured for this launch. Use START_LUNADESK_HERMES.bat (v5.7 auto-detects the existing local Hermes CLI).',true);

   else note('Hermes connection diagnostic: '+({attach_command:'Local Hermes executable cannot complete attach',gateway_not_ready:'Hermes gateway is not ready',attach_json:'Hermes attach returned an unexpected response',attach_validation:'Hermes attach credentials or endpoint were rejected',websocket_connection:'The Hermes WebSocket could not connect',websocket_early_close:'The Hermes WebSocket closed during verification',websocket_protocol:'Hermes protocol mismatch',capability_rejected:'Hermes rejected the read-only capability check',capability_timeout:'Hermes capability check timed out',capability_shape:'Hermes returned unexpected capability data'}[detail.stage]||detail.state||'Gateway unavailable')+'. Use System Status for details; existing conversations are preserved.',true);

  }catch(e){ready=false;attached=false;note('Hermes status unavailable: '+e.message,true);}

  composer();

 }

 async function sendDirect(name,text){const state=histories.get(name)||[];const now=Date.now();const human={id:'pending-'+now,role:'user',content:text,at:now,status:'sending',attachments:[...files.map(x=>({name:x.name,kind:'text'})),...images.map(x=>({name:x.name,mime:x.mime,preview:x.data}))]},reply={id:'reply-'+now,role:'assistant',content:'',at:now,status:'pending'};state.push(human,reply);histories.set(name,state);renderChat();let finished=false;

  try{const response=await fetch('/api/luna-messenger/'+encodeURIComponent(name),{method:'POST',headers:{'Content-Type':'application/json'},signal:currentAbort?.signal,body:JSON.stringify({message:text,files,images:images.map(x=>({name:x.name,mime:x.mime,data:x.data}))})});if(!response.ok||!response.body)throw Error('Hermes stream HTTP '+response.status);const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';const handle=line=>{if(!line.trim())return;const evt=JSON.parse(line);if(evt.type==='error')throw Error(evt.error||'Hermes error');if(evt.type==='delta')reply.content+=evt.text||'';if(evt.type==='done'){finished=true;reply.status='complete';reply.content=evt.message?.content||reply.content;reply.id=evt.message?.id||reply.id;reply.at=evt.message?.at||reply.at;}if(evt.type==='start'){human.status='sent';reply.started=true;markSent(name);}if(selected===name)renderChat();};while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let i;while((i=buffer.indexOf('\n'))>=0){handle(buffer.slice(0,i));buffer=buffer.slice(i+1);}}if(buffer.trim())handle(buffer);if(!finished)throw Error('Hermes did not complete a reply');note('Reply completed and saved to your local private conversation.');}catch(e){reply.status='failed';reply.content=reply.content||('Unable to complete response: '+e.message);note(reply.content,true);}finally{currentAbort=null;clearFiles();await fetchHistory(name,true);await fetchRoster();}}

 async function sendGroup(text){if(images.length)throw Error('Photos work in direct chats and custom groups. Choose a smaller group.');const count=agents.filter(a=>a.chatAvailable!==false).length;if(!confirm(`Send this to ${count} individual Hermes research profiles? This may incur paid API usage. Replies are queued; no messages are fabricated.`))return;const response=await fetch('/api/community/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({body:text,recipients:'all'})});const data=await response.json();if(!response.ok)throw Error(data.error||'Unable to queue team message');note('Message recorded. Agent responses are queued; monitor status below.');await fetchGroup();}

 async function sendCustomGroup(id,text){const entry=customGroups.find(x=>x.id===id);if(!entry)throw Error('Group no longer exists');const count=entry.members.length;if(!confirm(`Send this message to ${count} selected agent${count===1?'':'s'} (${entry.members.join(', ')})? Each response is a separate model request and may incur API charges.`))return false;

   const response=await fetch('/api/luna-messenger/groups/'+encodeURIComponent(id)+'/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({body:text,images:images.map(x=>({name:x.name,mime:x.mime,data:x.data}))})}),data=await response.json();if(!response.ok)throw Error(data.error||'Unable to queue group message');note(`Message saved. ${data.queued} actual Hermes response${data.queued===1?'':'s'} queued.`);await Promise.all([fetchCustomGroups(),fetchCustomThread(id)]);return true;

 }

 async function retryGroup(job){if(!confirm(`Retry ${job.agent}'s actual Hermes response? This may incur additional API charges.`))return;try{const id=groupId();const response=await fetch('/api/luna-messenger/groups/'+encodeURIComponent(id)+'/retry',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jobId:job.id})}),data=await response.json();if(!response.ok)throw Error(data.error||'Retry unavailable');note('Retry queued for '+job.agent);await fetchCustomThread(id);}catch(e){note('Retry failed: '+e.message,true);}}

 function groupCandidates(){return agents.filter(a=>a.chatAvailable!==false&&a.name!=='Hale');}

 function renderGroupChoices(){const chosen=new Set((groupEditing?.members)||[]),filter=$('msgGroupMemberSearch').value.toLowerCase().trim();const wrap=$('msgGroupMembers');wrap.replaceChildren();for(const a of groupCandidates()){const label=el('label','msg-member'+(!((a.name+' '+(a.role||'')).toLowerCase().includes(filter))?' msg-member-hidden':''));const check=el('input');check.type='checkbox';check.value=a.name;check.checked=chosen.has(a.name);check.onchange=()=>{if(check.checked)chosen.add(a.name);else chosen.delete(a.name);groupEditing.members=[...chosen];$('msgGroupMemberCount').textContent=`${chosen.size} selected · Hale excluded`;};label.append(check,el('span','',({Victor:"Kyle",Eva:"Minnie"}[a.name]||a.displayName)||a.name),el('small','',(a.role||'').slice(0,95)));wrap.append(label);}$('msgGroupMemberCount').textContent=`${chosen.size} selected · Hale excluded`;}

 function openGroupDialog(existing=null){groupEditing={id:existing?.id||null,members:existing?[...existing.members]:[]};$('msgGroupDialogTitle').textContent=existing?'Edit group':'Create a new group';$('msgGroupName').value=existing?.title||'';$('msgGroupMemberSearch').value='';renderGroupChoices();$('msgGroupDialog').showModal();$('msgGroupName').focus();}

 async function saveGroup(e){e.preventDefault();const body={title:$('msgGroupName').value.trim(),agents:[...groupEditing.members]};if(!body.agents.length){note('Select at least one agent for your group',true);return;}

  try{const editing=groupEditing.id,id=editing||null;const r=await fetch(editing?'/api/luna-messenger/groups/'+encodeURIComponent(id):'/api/luna-messenger/groups',{method:editing?'PATCH':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),data=await r.json();if(!r.ok)throw Error(data.error||'Group operation failed');$('msgGroupDialog').close();await fetchCustomGroups();select('group:'+data.id);note(editing?'Group members and name saved.':'Your private group is ready. Message the selected agents when Hermes is connected.');}catch(err){note('Group could not be saved: '+err.message,true);}}

 async function submit(e){e.preventDefault();const text=input.value.trim()||(images.length?'Photo':''),name=selected;if(!terminalMode&&name===bubuName){if(!text||sending)return;try{talkToBubu(text);list.scrollTop=0;input.value='';drafts.delete(name);rememberDrafts();renderChat();contacts();log.scrollTop=log.scrollHeight}catch{note('This browser could not save the message. Check local storage and try again.',true)}return}if(!text||!ready||!attached||sending)return;sending=true;currentAbort=isTeam()||isCustomGroup()?null:new AbortController();composer();input.value='';drafts.set(name,'');rememberDrafts();try{if(name==='__team__'){await sendGroup(text);clearFiles();}else if(isCustomGroup(name)){const queued=await sendCustomGroup(groupId(name),text);if(!queued){input.value=text;drafts.set(name,text);return;}clearFiles();}else await sendDirect(name,text);}catch(e){input.value=text;note('Message could not be sent: '+e.message,true);}finally{sending=false;currentAbort=null;drafts.set(name,input.value);rememberDrafts();composer();contacts();}}

 async function settings(){const dlg=$('msgCheckinDialog');try{const r=await fetch('/api/luna-messenger/checkins');const data=await r.json();$('msgCheckinStatus').textContent=data.enabled?`Enabled · ${data.dailyCount}/${data.maxDaily} scheduled calls today`:'Off until enabled explicitly. Scheduling stops if Luna Desk closes.';$('msgCheckinAgent').replaceChildren(...agents.filter(a=>a.chatAvailable!==false).map(a=>{const o=el('option','',a.name);o.value=a.name;return o;}));}catch(e){$('msgCheckinStatus').textContent='Check-in configuration unavailable: '+e.message;}dlg.showModal();}

 async function configureCheckins(enabled){if(enabled&&!confirm('Enable paid, periodic agent check-ins while Luna Desk is running? Max 4 requests/day. No live trading.'))return;const response=await fetch('/api/luna-messenger/checkins',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({enabled,agentNames:[$('msgCheckinAgent').value],intervalHours:Number($('msgCheckinHours').value),maxDaily:Number($('msgCheckinDaily').value)})});const data=await response.json();if(!response.ok){$('msgCheckinStatus').textContent=data.error||'Unable to configure';return;}$('msgCheckinStatus').textContent=enabled?'Enabled. The first check-in is due after the selected interval.':'Disabled.';note(enabled?'Agent check-ins enabled. New real messages will enter this inbox.':'Agent check-ins disabled.');}

 $('msgDesktopAlerts').onclick=async()=>{if(typeof Notification==='undefined'){note('Desktop notifications are unavailable in this browser.',true);return;}const permission=await Notification.requestPermission();alerts=permission==='granted';localStorage.setItem('luna-v20-alerts',alerts?'yes':'no');note(alerts?'Desktop alerts enabled for new agent replies while the app is running.':'Desktop alerts not enabled.');};$('msgNewGroup').onclick=()=>openGroupDialog();$('msgEditGroup').onclick=()=>openGroupDialog(customEntry());$('msgGroupForm').onsubmit=saveGroup;$('msgGroupMemberSearch').oninput=renderGroupChoices;$('msgCheckinOpen').onclick=settings;$('msgCheckinEnable').onclick=()=>configureCheckins(true);$('msgCheckinDisable').onclick=()=>configureCheckins(false);

 $('msgSync').onclick=async()=>{await Promise.all([fetchRoster(),fetchHistory(selected,true)]);note('Updated from local records.');};$('msgShowAll').onclick=()=>{$('msgSearch').value='';contacts();};$('msgSearch').oninput=contacts;$('msgBack').onclick=()=>document.body.classList.remove('msg-show-chat');$('msgForm').onsubmit=submit;input.oninput=()=>{drafts.set(selected,input.value);rememberDrafts();};input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!$('msgSend').disabled)$('msgForm').requestSubmit();}};function clearFiles(){files=[];images=[];$('msgFiles').replaceChildren();$('msgFileInput').value='';}

 function fileChips(){$('msgFiles').replaceChildren();for(const f of [...files,...images]){const chip=el('span','msg-file-pill');if(f.mime){const pic=el('img','msg-photo-chip');pic.src=f.data;pic.alt='';chip.append(pic);}else chip.append(el('span','','📄'));chip.append(el('span','',f.name));const x=el('button','','×');x.type='button';x.onclick=()=>{files=files.filter(y=>y!==f);images=images.filter(y=>y!==f);fileChips();};chip.append(x);$('msgFiles').append(chip);}}

 $('msgAttach').onclick=()=>$('msgFileInput').click();

 const readDataUrl=file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('Unable to read photo'));reader.readAsDataURL(file);});

 $('msgFileInput').onchange=async e=>{if(isTeam()){note('Photos are available in direct and custom group chats.',true);return;}

  for(const f of Array.from(e.target.files||[])){

   if(files.length+images.length>=3){note('Maximum 3 attachments',true);break;}

   if(['image/png','image/jpeg','image/webp'].includes(f.type)){

    if(f.size>2*1024*1024){note('Photos must be 2 MB or smaller',true);continue;}

    try{images.push({name:f.name,mime:f.type,data:await readDataUrl(f)});}catch(err){note(err.message,true);}

   }else if(/\.(txt|md|csv|json|log|js|ts|py|html|css|xml|yaml|yml)$/i.test(f.name)&&f.size<=22000){files.push({name:f.name,text:await f.text()});}

   else note('Choose PNG, JPEG, WebP or a small text file',true);

  }$('msgFileInput').value='';fileChips();

 };$('msgStop').onclick=()=>currentAbort?.abort();

 async function refresh(){if(sending)return;await Promise.all([fetchRoster(),fetchGroup(),fetchCustomGroups()]);if(selected!=='__team__'){await fetchHistory(selected,true);}contacts();}

 (async()=>{await Promise.all([gateway(),fetchRoster(),fetchGroup(),fetchCustomGroups()]);const requested=new URLSearchParams(location.search);const remembered=localStorage.getItem(selectionKey)||localStorage.getItem('luna-v20-conversation');const choice=requested.get('group')?'group:'+requested.get('group'):requested.get('agent')|| (requested.get('room')==='team'?'__team__':remembered)||'__team__';select(choice==='__team__'||agentByName(choice)||isCustomGroup(choice)&&customGroups.some(x=>x.id===groupId(choice))?choice:'__team__');setInterval(()=>void refresh(),12000);setInterval(()=>void gateway(),15000);})();

})();

