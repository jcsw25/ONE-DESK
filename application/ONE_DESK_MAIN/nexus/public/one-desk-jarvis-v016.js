/* OD-DIRECTIVE-016: UI is a projection of actual /api/jarvis state, never simulation. */
'use strict';
(()=>{
 const $=id=>document.getElementById(id),chat=$('jarvisMessages'),tickets=$('jarvisTickets');
 if(!chat||!tickets)return;
 let modelChatAvailable=false;
 const asDate=at=>{try{return new Date(at).toLocaleString('en-AU',{dateStyle:'short',timeStyle:'short'});}catch{return String(at||'');}};
 const text=(tag,content,cls)=>{const el=document.createElement(tag);el.textContent=String(content??'');if(cls)el.className=cls;return el;};
 const api=async(endpoint,body)=>{const r=await fetch('/api/jarvis/'+endpoint,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});const d=await r.json();if(!r.ok||d.error)throw Error(d.error||'HTTP '+r.status);return d;};
 function render(state){modelChatAvailable=!!state.strategic?.mandateActive; $('jarvisWorker').textContent=state.workerRunning?'LOCAL WORKER RUNNING':'WORKER STOPPED';$('jarvisWorker').title=state.workerMode;
  $('jarvisSummary').replaceChildren();for(const label of [`Monitoring: ${state.enabled?'ON':'PAUSED'}`,`Genesis mandate: ${state.genesis.mandateActive?'ACTIVE':'REQUIRED'}`,`Issues: ${state.issues.length}`,`Ready for review: ${state.genesis.reviewReady}`,`OS sandbox: ${state.genesis.osSandbox?'YES':'NO'}`,`Strategic AI: ${modelChatAvailable?'MODEL ENABLED':'NOT AUTHORIZED'}`])$('jarvisSummary').append(text('span',label));
  let ideas=$('jarvisIdeas');if(!ideas){ideas=text('section','','od-guide');ideas.id='jarvisIdeas';chat.before(ideas)}
  ideas.replaceChildren(text('h3','Recommended improvements'));const open=state.issues.filter(i=>i.status==='PROPOSED').sort((a,b)=>b.priority-a.priority).slice(0,3);
  for(const i of open){ideas.append(text('strong',i.title),text('p',i.description+' · '+i.source+' · '+i.id))}
  if(!open.length)ideas.append(text('p','No open proposals. Use the system health check to collect a new observation.'));
  chat.replaceChildren();for(const m of state.messages){const box=text('div','','jarvis-bubble'+(m.role==='OWNER'?' owner':''));box.append(text('span',`${m.role==='OWNER'?'YOU':'JARVIS'} • ${asDate(m.at)}`,'jarvis-meta'),text('span',m.text));chat.append(box);}if(!state.messages.length)chat.append(text('p','JARVIS is connected to local project records. Ask for progress, an audit, recommendations, or a development task.','jarvis-progress'));
  chat.scrollTop=chat.scrollHeight;
  tickets.replaceChildren();for(const issue of [...state.issues].sort((a,b)=>b.priority-a.priority).slice(0,6)){const box=text('article','','jarvis-ticket');box.append(text('h3',`${issue.id} · ${issue.title}`),text('p',`${issue.status} · P${issue.priority} · ${issue.source}`));if(issue.status==='PROPOSED'){const actions=text('div','','jarvis-ticket-actions');for(const decision of ['approve','reject']){const btn=text('button',decision==='approve'?'Approve proposal':'Reject',''+(decision==='reject'?'reject':''));btn.type='button';btn.dataset.jarvisDecision=decision;btn.dataset.jarvisId=issue.id;actions.append(btn);}box.append(actions);}tickets.append(box);}if(!state.issues.length)tickets.append(text('p','No evidence-backed proposals recorded.','jarvis-progress'));
  $('jarvisRelease').textContent=state.releases[0]?`${state.releases.at(-1).id} · ${state.releases.at(-1).tasks.length} candidates · awaiting Owner integration`:'No consolidated release candidate yet';
  $('jarvisProgress').textContent=`Last observed health: ${state.cycles.health||'not yet'} · Architecture audit: ${state.audit?.at||'not yet'}. Local backend must remain running; this is not cloud-hosted.`;
 }
 async function refresh(){try{render(await api('status'));}catch(e){$('jarvisProgress').textContent='Jarvis backend unavailable: '+e.message;}}
 async function action(name,payload={}){$('jarvisProgress').textContent='Submitting command to the local Jarvis service…';try{await api(name,payload);await refresh();}catch(e){$('jarvisProgress').textContent='Command failed: '+e.message;}}
 $('jarvisChatForm').addEventListener('submit',async e=>{e.preventDefault();const input=$('jarvisInput'),message=input.value.trim();if(!message)return;const b=$('jarvisSend');b.disabled=true;try{const r=await api(modelChatAvailable?'ask':'message',{text:message});input.value='';render(r.status);}catch(e){$('jarvisProgress').textContent=e.message;}finally{b.disabled=false;}});
 $('jarvisQuick').addEventListener('click',e=>{const b=e.target.closest('button[data-message]');if(b){$('jarvisInput').value=b.dataset.message;$('jarvisInput').focus();}});
 tickets.addEventListener('click',e=>{const b=e.target.closest('button[data-jarvis-decision]');if(b)void action('issue/'+encodeURIComponent(b.dataset.jarvisId)+'/'+b.dataset.jarvisDecision);});
 $('jarvisRefresh').addEventListener('click',refresh);$('jarvisObserve').addEventListener('click',()=>void action('scan',{runTrustedTests:true}));$('jarvisPlan').addEventListener('click',()=>void action('plan'));$('jarvisReleaseCheck').addEventListener('click',()=>void action('release/prepare'));
 let first=false;function onView(){if(location.hash.slice(1)==='messenger'&&!first){first=true;void refresh();}}
 window.addEventListener('hashchange',onView);onView();
 const interval=setInterval(()=>{if(!document.hidden&&location.hash.slice(1)==='messenger')void refresh();},45000);window.addEventListener('pagehide',()=>clearInterval(interval));
})();
