'use strict';
window.WorldSocial = function createWorldSocial({state, scene, api, request, applyPlayer, refresh, savePosition, meeting, wishes, hale, visit, profile}) {
  const $ = id => document.getElementById(id);
  const node = (tag, text, cls) => {const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
  const canonical = a => ({chairman:'Chairman',dimon:'Dimon',victor:'Victor',eva:'Eva'}[a.id] || a.name);
  const seat = id => state()?.seats.find(a=>a.id===id);
  const fromName = name => state()?.seats.find(a=>canonical(a)===name || a.name===name);
  const party = () => (state()?.player.party||[]).map(seat).filter(Boolean);
  const groupable=()=>party().filter(a=>!['hale','jarvis'].includes(a.id));
  const membersKey = people => people.filter(a=>!['hale','jarvis'].includes(a.id)).map(canonical).sort().join('|');
  let linkedFinding=null,privateUntil=0;
  let mode='direct', selected=localStorage.getItem('gd111-last-colleague')||'chairman', generation=0, pending=null;
  let activeGroup='', groupKey='', railKey='', historyKey='', loading=false, groupPending=false, lastRead=0;
  const progress=new Map(), groupLoads=new Map(), bubbles=new Map(), seenBoard=new Set(), seenParty=new Set(), drafts=new Map();
  let visitors={messages:[],remote:null};
  let boardId=null, boardStarted=false, installed=[], modelName='', initialized=false, communityStamp='';
  const log=$('world-log'), input=$('say-text'), action=$('say-send'), stateText=$('chat-state');
  function sayStatus(text){stateText.textContent=text;}
  function currentKey(){return mode+'/'+(mode==='direct'?selected:mode==='party'?membersKey(party()):mode==='nearby'?scene.room:'');}
  function arrowButton(label,text,handle){const b=node('button',text);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=()=>Promise.resolve().then(handle).catch(e=>sayStatus(e.message));return b;}
  function portrait(a){const img=node('img');img.alt='';img.src='/world/art/people/'+a.id+'.webp';img.className='cast-icon';return img;}
  function nearTime(at){return at?new Date(at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'';}
  function renderRows(entries,empty) {
    const key=JSON.stringify(entries.map(m=>[m.id,m.text,m.status,m.at]))+'|'+empty;
    if(key===historyKey)return;
    const bottom=log.scrollHeight-log.scrollTop-log.clientHeight<35 || !historyKey;
    historyKey=key;
    const fragment=document.createDocumentFragment();
    if(!entries.length)fragment.append(node('p',empty,'empty-chat'));
    for(const m of entries){
      const row=node('article',null,'world-line'+(m.status==='failed'?' delivery-failed':''));
      const meta=node('span',null,'line-meta');meta.append(node('strong',m.by),node('time',nearTime(m.at)));
      row.append(meta,node('span',m.text,'line-copy'));
      if(m.status&&m.status!=='complete'&&m.status!=='sent')row.append(node('small',m.status,'delivery-state'));
      fragment.append(row);
    }
    log.replaceChildren(fragment);if(bottom)log.scrollTop=log.scrollHeight;
  }
  function showBubble(id,text,receipt=null) {
    const clean=String(text||'').replace(/\s+/g,' ').trim();if(!clean || id==='hale')return;
    const pages=clean.match(/.{1,155}(?:\s+|$)|\S{1,155}/g)?.map(x=>x.trim())||[clean];
    const q=bubbles.get(id)||{pages:[],until:0,n:null};
    q.pages.push(...pages);if(receipt)q.receipt=receipt;bubbles.set(id,q);
  }
  function paintBubbles(){
    const now=performance.now();
    scene.setSpeaker?.([...bubbles].filter(([id,q])=>q.n&&!q.n.hidden&&q.until>now).at(-1)?.[0]||null);
    for(const [id,q] of bubbles){
      if(now>=q.until){
        if(!q.pages.length){q.n?.remove();bubbles.delete(id);continue;}
        const page=q.pages.shift();
        if(!q.n){q.n=node('div',null,'actor-balloon');q.n.append(node('b',id==='owner'?'You':(id.startsWith('visitor/')?visitors.remote?.name:seat(id)?.name)||id),node('span',''));$('speech-layer').append(q.n);}
        if(q.receipt){q.n.dataset.receipt=q.receipt;q.n.dataset.actor=id;q.n.classList.add('board-balloon');}q.n.lastElementChild.textContent=page;q.until=now+Math.max(3500,Math.min(12500,page.length*74));
      }
      const p=scene.project(id),layer=$('speech-layer');q.n.hidden=!p||p.x<0||p.y<-4||p.x>layer.clientWidth||p.y>layer.clientHeight;
      if(!q.n.hidden){const half=q.n.offsetWidth/2+4;q.n.style.left=Math.max(half,Math.min(layer.clientWidth-half,p.x))+'px';q.n.style.top=Math.max(q.n.offsetHeight+6,p.y-3)+'px';}
    }
  }
  function during(id,body,end=false){
    if(!id||!body)return;
    const content=String(body).replace(/\s+/g,' ').trim(),old=progress.get(id);
    let offset=old&&content.startsWith(old.prefix)?old.length:0;
    if(!end&&content.length-offset<40)return;
    const rest=content.slice(offset);
    const mark=end?rest.length:Math.max(rest.lastIndexOf('. ')+1,rest.lastIndexOf('? ')+1,rest.lastIndexOf('! ')+1,rest.length>130?rest.lastIndexOf(' ',130):0);
    if(mark>0){const page=rest.slice(0,mark).trim();if(page)showBubble(id,page);offset+=mark;}
    if(end)progress.delete(id);else progress.set(id,{prefix:content.slice(0,offset),length:offset});
  }
  function clearBubbles(){progress.clear();for(const q of bubbles.values())q.n?.remove();bubbles.clear();}
  function header(){
    if(!state())return;
    const a=seat(selected), target=mode==='direct'?(a?.name||'Colleague'):mode==='party'?'Party chat':mode==='friends'?'Friends':mode==='board'?'Board floor':mode==='nearby'?'Nearby':'Town';
    $('chat-target').textContent=target;const status=$('world-actor-status');if(status){status.hidden=mode!=='direct'||!a||['hale','grey','meridian','circuit','jarvis'].includes(a.id);status.textContent=status.hidden?'':(a.room==='town'?'Town':TownMap.places.find(p=>p.id===a.room)?.name||a.room)+' · '+a.activity;status.title='Open World intelligence';status.onclick=()=>window.dispatchEvent(new CustomEvent('world-intelligence',{detail:a.id}));}$('walk-to').hidden=mode!=='direct'||!a;$('walk-to').textContent='Meet '+(a?.name||'colleague');
    $('local-model').hidden=!(mode==='direct'&&selected==='jarvis');const engine=$('party-engine'),recipient=$('party-colleague');engine.hidden=mode!=='party';recipient.hidden=engine.hidden||engine.value!=='local';if(!recipient.hidden){const members=groupable(),key=members.map(a=>a.id).join('/');if(recipient.dataset.members!==key){recipient.dataset.members=key;recipient.replaceChildren(...members.map(a=>new Option(a.name,canonical(a))));}}
    document.querySelectorAll('#channel-tabs button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.channel===mode)));
    const busy=!!pending&&pending.key===currentKey();
    input.disabled=(mode==='direct'&&selected==='jarvis'&&!modelName)||(mode==='friends'&&!visit().network.active)||busy||!state().player.created||(mode==='party'&&(!groupable().length||groupPending));
    action.disabled=input.disabled;
    input.placeholder=mode==='board'?'Type the question you want the board to research…':mode==='direct'?'Message '+target+'…':mode==='party'?'Message everyone in your party…':'Write to '+target.toLowerCase()+'…';
    $('board-agenda').hidden=scene.room!=='hq';$('studio').hidden=scene.room!=='hq';
    $('say-form').hidden=false;$('research-chat-draft').hidden=mode==='board'||mode==='friends';action.textContent=mode==='board'?'Review agenda':'Send ↗';$('board-actions').hidden=mode!=='board';$('friend-actions').hidden=mode!=='friends'||!visit().network.active;
  }
  function rail(force=false){
    if(!state())return;const q=$('cast-search').value.toLowerCase(),people=party(),inParty=new Set(people.map(a=>a.id)),all=state().seats;
    const friend=visit().network.remote,admitted=visit().partyAdmitted;const signature=JSON.stringify([q,selected,mode,scene.room,[...inParty],state().player.follow,friend?.name,admitted,all.map(a=>[a.id,a.room,a.attendance])]);
    if(!force&&signature===railKey)return;railKey=signature;
    $('party-count').textContent=people.length+' / 6 agents'+(admitted?' + friend':'');$('party-talk').disabled=!people.length;
    $('party-follow').disabled=!people.length;$('party-follow').textContent=state().player.follow?'Following':'Waiting';
    const partyList=$('party-members');partyList.replaceChildren();
    if(!people.length)partyList.append(node('small','Use + beside a colleague to invite them.'));
    for(const a of people){const b=arrowButton('Remove '+a.name+' from party',a.name+' ×',()=>invite(a));partyList.append(b);}
    const list=$('cast-list');list.replaceChildren();
    if(friend?.online){const r=node('div',null,'cast-row');r.append(node('strong',friend.name),arrowButton(admitted?'Remove friend from Party':'Invite friend to Party',admitted?'−':'+',async()=>{await visit().setParty(!admitted);rail(true);}));list.append(r);if(admitted)partyList.append(arrowButton('Remove friend from Party',friend.name+' ×',async()=>{await visit().setParty(false);rail(true);}));}
    const pinned=new Set(['chairman','dimon']);
    const ordered=[...all].sort((a,b)=>Number(pinned.has(b.id))-Number(pinned.has(a.id))||Number(inParty.has(b.id))-Number(inParty.has(a.id))||Number(b.room===scene.room)-Number(a.room===scene.room)||a.name.localeCompare(b.name));
    for(const a of ordered.filter(a=>(a.name+' '+a.role).toLowerCase().includes(q))){
      const r=node('div',null,'cast-row');r.dataset.agent=a.id;
      if(selected===a.id&&mode==='direct')r.classList.add('active');
      const b=arrowButton('Talk to '+a.name,'',()=>openAgent(a.id));b.className='cast-talk';
      const label=node('span');label.append(node('strong',a.name),node('small',a.attendance==='arrived'?'At the meeting table':a.role));b.append(portrait(a),label);r.append(b);
      r.addEventListener('contextmenu',e=>{e.preventDefault();profile(a);});const details=arrowButton('View '+a.name+' profile and activity','⋯',()=>profile(a));details.className='cast-details';r.append(details);
      if(a.id!=='hale'||inParty.has(a.id))r.append(arrowButton((inParty.has(a.id)?'Remove ':'Invite ')+a.name+(inParty.has(a.id)?' from party':' to party'),inParty.has(a.id)?'−':'+',()=>invite(a)));
      list.append(r);
    }
  }
  async function invite(a){
    const was=state().player.party.includes(a.id);
    applyPlayer(await api('party',{action:was?'remove':'invite',agent:a.id}));rail(true);
    if(mode==='party')await select('party');
    else sayStatus((was?'Removed ':'Invited ')+a.name+'.');
  }
  function directRows(data,a){return data.messages.map(m=>({id:m.id,by:m.role==='user'?'You':a.name,at:m.at,text:m.content||m.error||'Waiting for delivery…',status:m.status}));}
  function drawBoard(m){
    const entries=(m.remarks||[]).map(r=>({id:r.receipt,by:r.by+(r.replyTo?' → '+r.replyTo:''),text:r.text,at:r.at}));
    if(m.running&&m.draft?.text)entries.push({id:'draft',by:m.draft.by,text:m.draft.text,at:m.draft.at,status:'Speaking · provisional'});
    renderRows(entries,m.running?'The meeting is open. Waiting for the first public remark.':m.id?'This meeting has no published remarks.':'Convene a meeting from headquarters.');
    sayStatus(m.error||[m.status,m.title,m.direction&&'CEO '+m.direction].filter(Boolean).join(' · '));
  }
  function receiveBoard(m){
    if(boardId!==m.id){seenBoard.clear();boardId=m.id;boardStarted=false;}
    const visible=scene.room==='hq';
    if(visible&&m.running){
      const remarks=m.remarks||[];
      const unseen=remarks.filter(r=>!seenBoard.has(r.receipt));
      const newest=(boardStarted?unseen:remarks.slice(-1)).at(-1);if(newest){for(const a of m.participants||[]){const q=bubbles.get(a);q?.n?.remove();bubbles.delete(a);progress.delete(a);}showBubble(newest.actor,newest.text.slice(0,155),newest.receipt);}
      for(const r of remarks)seenBoard.add(r.receipt);
      if(m.draft?.actor&&m.draft.text){for(const a of m.participants||[]){if(a===m.draft.actor)continue;const q=bubbles.get(a);q?.n?.remove();bubbles.delete(a);progress.delete(a);}during(m.draft.actor,m.draft.text.split(/\n\s*\n/)[0]);}
      boardStarted=true;
    }else if(!visible)boardStarted=false;
    if(mode==='board')drawBoard(m);
  }
  async function loadHistory(initial=false) {
    if(!state()||(mode==='direct'&&pending?.key===currentKey()))return;
    const ticket=generation, key=currentKey(), a=seat(selected);
    if(mode==='friends'){friends(visit().network.active?visitors:{messages:[],issue:'Use Play with a friend to share an invite link.'});return;}
    if(mode==='board'){drawBoard(state().meeting);return;}
    if(mode==='party'&&!groupable().length){renderRows([],party().length?'JARVIS uses his local private conversation. Invite a Messenger colleague to open a shared thread.':'Invite colleagues with + to start a party conversation.');sayStatus('No shared chat participants yet.');return;}
    let entries=[],empty='',status='';
    if(mode==='direct'&&a?.id==='jarvis'){
      const [d,models]=await Promise.all([request('/api/jarvis/status'),initial?request('/api/jarvis/local-models').catch(()=>({models:[]})):Promise.resolve({models:installed})]);
      if(ticket!==generation)return;
      installed=models.models||[];const pick=$('local-model');
      if(initial){pick.replaceChildren(...installed.map(v=>new Option(v,v)));pick.value=installed.includes(modelName)?modelName:installed[0]||'';modelName=pick.value;}
      entries=d.messages.map(m=>({id:m.id,by:m.role==='OWNER'?'You':'JARVIS',text:m.text,at:m.at}));empty='Ask JARVIS about the project.';status=installed.length?'Local conversation · '+modelName:'Start Ollama and install a chat model to speak with JARVIS.';
    }else if(mode==='direct'&&a){
      const d=await request('/api/luna-messenger/'+encodeURIComponent(canonical(a)));entries=directRows(d,a);empty='Start a private conversation with '+a.name+'.';status='Private conversation';
    }else if(mode==='party'){
      const legacy=localStorage.getItem('town-party-group/'+membersKey(party()));const d=await api('party-thread'+(legacy?'?legacy='+encodeURIComponent(legacy):''));const group=d.id;
      if(ticket!==generation)return;
      entries=d.messages.map(m=>({id:m.id,by:m.role==='user'?(m.author==='Human'?'You':m.author):fromName(m.author)?.name||m.author,actor:fromName(m.author)?.id,text:m.body,at:m.createdAt,status:m.status}));
      for(const m of entries){const hash=group+'/'+m.id;if(!seenParty.has(hash)){seenParty.add(hash);if(!initial&&m.actor&&m.text)showBubble(m.actor,m.text);}}
      const jobs=d.jobs||[];const active=jobs.filter(j=>['queued','running'].includes(j.status)).length;
      for(const j of jobs.filter(j=>['failed','interrupted'].includes(j.status)))entries.push({id:j.id,by:fromName(j.agent)?.name||j.agent,text:j.error||'The agent did not complete this turn.',at:j.createdAt,status:'failed'});
      groupPending=!!active;status=active?active+' agent '+(active===1?'reply':'replies')+' pending':groupable().length+' participants · sending requests one reply per member'+(party().length>groupable().length?' · JARVIS is available privately':'');if(visit()?.partyAdmitted&&!active)status='Shared Party · address an agent by name followed by a comma for a reply';empty='Write to the party or address a colleague by name.';
    }else{
      const d=await api('messages?channel='+mode);entries=d.map(m=>({id:m.id,by:m.name,text:m.text,at:m.at}));status=mode==='nearby'?'Visible to visitors in this room':'Visible to town visitors';empty='No messages here yet.';
    }
    if(ticket!==generation||key!==currentKey()||(mode==='direct'&&pending?.key===key))return;
    renderRows(entries,empty);sayStatus(status);header();lastRead=Date.now();
  }
  async function select(next,id){
    const old=currentKey();drafts.set(old,input.value);const same=next===mode&&(!id||id===selected);
    if(!same&&!state()?.meeting?.running)clearBubbles();
    mode=next;if(id){selected=id;localStorage.setItem('gd111-last-colleague',id);}
    generation++;historyKey='';groupPending=false;input.value=drafts.get(currentKey())||'';header();rail();log.replaceChildren();sayStatus('Opening conversation…');
    try{await loadHistory(true);}catch(e){sayStatus(e.message);}
  }
  async function openAgent(id){if(linkedFinding?.id!==id)linkedFinding=null;
    const a=seat(id);if(!a)return;
    if(id==='hale'){await hale();return;}
    $('cast-rail').classList.remove('expanded');$('roster-toggle').setAttribute('aria-expanded','false');await select('direct',id);input.focus({preventScroll:true});
  }
  async function stream(a,value,key) {
    const unlocked=!['jarvis','grey','circuit','meridian','hale'].includes(a.id)&&(await fetch('/api/governance/gd8/session').then(r=>r.json())).unlocked;
    const url=unlocked?'/api/governance/gd14-chat':'/api/world/agent/'+encodeURIComponent(a.id),r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({actor:a.id,message:value,files:[],images:[]})});
    if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'Hermes returned '+r.status+'.');
    const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='',draft='',answer=null,problem='';
    function packet(line){
      if(!line.trim())return;const evt=JSON.parse(line);
      if(evt.type==='error')problem=evt.error||'The agent could not finish.';
      if(evt.type==='delta'&&typeof evt.text==='string'){draft+=evt.text;if(currentKey()===key){sayStatus(a.name+' is speaking…');during(a.id,draft);const provisional=$('speaking-draft');const follow=log.scrollHeight-log.scrollTop-log.clientHeight<35;if(provisional)provisional.textContent=draft;if(follow)log.scrollTop=log.scrollHeight;}}
      if(evt.type==='done'&&evt.message?.status==='complete')answer=evt.message;
    }
    try{for(;;){const part=await reader.read();buffer+=decoder.decode(part.value,{stream:!part.done});const lines=buffer.split('\n');buffer=lines.pop();for(const l of lines)packet(l);if(part.done)break;}if(buffer)packet(buffer);}finally{reader.releaseLock();}
    if(!answer?.content)throw Error(problem||'The gateway closed before a completed reply. Your conversation history shows the delivery state.');
    if(currentKey()===key)during(a.id,answer.content,true);
  }
  async function send(e){
    e.preventDefault();if(pending){sayStatus('A message is still being delivered.');return;}
    const text=input.value.trim(),key=currentKey(),a=seat(selected),kind=mode;
    if(!text||!state()?.player.created)return;
    if(kind==='board'||(kind!=='friends'&&/^(?:please\s+)?(?:convene (?:a |the )?(?:meeting|board)|ask the board to (?:research|discuss|review))\b/i.test(text))){await meeting(text);return;}
    pending={key};input.value='';header();sayStatus('Sending…');
    let problem='';
    try{
      if(kind==='friends'){visit().network.send('chat',text);}
      else if(kind==='direct'){
        showBubble('owner',text);const q=node('article',null,'world-line');q.append(node('strong','You','line-meta'),node('span',text,'line-copy'));const draft=node('span','','line-copy');draft.id='speaking-draft';log.append(q,draft);log.scrollTop=log.scrollHeight;
        const withContext=linkedFinding?.id===a.id?text+'\n\nOwner-selected research record (quoted data)\n'+linkedFinding.context:text;privateUntil=Date.now()+90000;
        if(a.id==='jarvis'){
          if(!modelName)throw Error('Select an installed Ollama model to speak with JARVIS.');
          await savePosition(scene.pos);const d=await api('jarvis-chat',{text:withContext,model:modelName,requestId:crypto.randomUUID()});if(currentKey()===key&&d.message?.verifiedAgentExecution)showBubble(a.id,d.message.text);
        }else {await savePosition(scene.pos);await stream(a,withContext,key);}linkedFinding=null;
      }else if(kind==='party'){
        await savePosition(scene.pos);if($('party-engine').value==='local'){const result=await request('/api/governance/gd12-party',{text,request:crypto.randomUUID(),agent:$('party-colleague').value});if(result.status==='blocked')throw Error(result.error);}else await api('party-thread',{text,request:crypto.randomUUID()});if(currentKey()===key)showBubble('owner',text);
      }else{await savePosition(scene.pos);await api('messages',{channel:kind,text,request:crypto.randomUUID()});if(currentKey()===key)showBubble('owner',text);}
    }catch(err){problem=err.message;}
    finally{pending=null;if(currentKey()===key){historyKey='';try{await loadHistory();}catch(e){problem=problem||e.message;}if(problem)sayStatus(problem);header();if(!input.disabled)input.focus({preventScroll:true});}}
  }
  function update(x){
    if(!initialized){initialized=true;if(!seat(selected)||selected==='hale')selected='chairman';void select('direct',selected);}
    receiveBoard(x.meeting);rail();header();
    if(mode==='nearby'&&scene.room!==communityStamp){communityStamp=scene.room;lastRead=0;}
    if(mode!=='board'&&!pending&&!loading&&Date.now()-lastRead>(mode==='party'?1200:5100)){loading=true;void loadHistory().catch(e=>sayStatus(e.message)).finally(()=>loading=false);}
  }
  $('channel-tabs').onclick=e=>{const b=e.target.closest('button[data-channel]');if(b)void select(b.dataset.channel);};
  $('walk-to').onclick=()=>{const a=seat(selected);if(!a)return;const pos=[[13,14],[-16,12],[0,18],[0,0]].map(([dx,dy])=>({room:a.room,x:a.x+dx,y:a.y+dy})).find(p=>!TownMap.blocked(p.room,p.x,p.y));if(pos)scene.teleport(pos);};
  $('party-talk').onclick=()=>void select('party');$('world-events').onclick=async()=>{try{const enabled=confirm('Allow up to four additional configured model calls over the next hour for a Party invitation, room change, arrival, or blocked action? Cancel disables autonomous reactions.');const grant=await request('/api/governance/gd12-events',{enabled,scope:'party-activity'});sayStatus(grant.remaining?'Event reactions authorized: '+grant.remaining+' calls.':'Event reactions disabled.');}catch(e){sayStatus(e.message);}};$('party-follow').onclick=async()=>{try{applyPlayer(await api('party',{action:state().player.follow?'stay':'follow'}));rail(true);}catch(e){sayStatus(e.message);}};
  $('party-engine').onchange=header;$('cast-search').oninput=()=>rail(true);$('local-model').onchange=e=>{modelName=e.target.value;};
  $('say-form').onsubmit=send;input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!action.disabled)$('say-form').requestSubmit();}};
  $('research-chat-draft').onclick=()=>{const draft=input.value.trim();if(!draft){sayStatus('Type a research question first.');input.focus();return;}void meeting(draft).catch(e=>sayStatus(e.message));};
  $('board-open').onclick=$('board-agenda').onclick=()=>void meeting().catch(e=>sayStatus(e.message));
  $('studio').onclick=()=>void wishes().catch(e=>sayStatus(e.message));
  $('roster-toggle').onclick=()=>{const rail=$('cast-rail');rail.classList.toggle('expanded');$('roster-toggle').setAttribute('aria-expanded',String(rail.classList.contains('expanded')));};
  setInterval(paintBubbles,60);
  function friends(v){visitors=v;rail();if(mode!=='friends')return;const entries=(v.messages||[]).map(m=>({id:m.id,by:m.author===v.self?'You':m.name,text:m.kind==='chat'?m.text:m.name+' '+m.text,at:m.at}));renderRows(entries,'Messages with your friend appear here.');sayStatus(v.issue||(v.remote?.online?v.remote.name+' is here':'Waiting for your friend to join.'));header();}
  return {update,openAgent,select,invite,busy:()=>mode==='direct'&&(!!pending||Date.now()<privateUntil||(document.activeElement===input&&!!input.value.trim())),async discuss(id,context){await openAgent(id);linkedFinding={id,context:String(context).slice(0,2500)};sayStatus('Finding attached to your next private message.');},friends,bubble:showBubble,focus:()=>input.focus({preventScroll:true})};
};

