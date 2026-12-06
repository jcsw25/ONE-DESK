/* OD-DIRECTIVE-016: UI is a projection of actual /api/jarvis state, never simulation. */
'use strict';
(()=>{
 const $=id=>document.getElementById(id),chat=$('jarvisMessages'),tickets=$('jarvisTickets');
 if(!chat||!tickets)return;
 let modelChatAvailable=false;
 const asDate=at=>{try{return new Date(at).toLocaleString('en-AU',{dateStyle:'short',timeStyle:'short'});}catch{return String(at||'');}};
 const text=(tag,content,cls)=>{const el=document.createElement(tag);el.textContent=String(content??'');if(cls)el.className=cls;return el;};
 const api=async(endpoint,body)=>{const r=await fetch('/api/jarvis/'+endpoint,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});const d=await r.json();if(!r.ok||d.error)throw Error(d.error||'HTTP '+r.status);return d;};
 const form=$('jarvisChatForm'),input=$('jarvisInput'),send=$('jarvisSend');
 const controls=text('div','','jarvis-chat-controls'),mode=document.createElement('select'),model=document.createElement('select'),retry=text('button','Refresh models'),feedback=text('p','','jarvis-chat-feedback');
 mode.id='jarvisChatMode';mode.setAttribute('aria-label','JARVIS channel');
 mode.append(new Option('Local conversation','local'),new Option('Monitor and commands','commands'),new Option('Authorised strategic model','strategic'));
 model.id='jarvisLocalModel';model.setAttribute('aria-label','Installed local model');retry.type='button';retry.id='jarvisModelsRefresh';feedback.id='jarvisChatFeedback';feedback.setAttribute('role','status');
 controls.append(mode,model,retry);form.before(controls);form.after(feedback);
 let loading=false,sending=false,modelError='',attempt=null;
 function updateComposer(){
  const local=mode.value==='local';model.hidden=retry.hidden=!local;
  send.disabled=sending||(local&&(loading||!model.value))||(mode.value==='strategic'&&!modelChatAvailable);
  input.placeholder=local?'Ask JARVIS a question or follow up on the last answer':mode.value==='commands'?'Ask for status, recommendations or a development task':'Ask the authorised strategic model';
  feedback.textContent=sending?'Waiting for JARVIS to reply…':local?(loading?'Checking installed models…':model.value?'Local conversation · '+model.value:modelError||'Install a local Ollama model and refresh, or select Monitor and commands.'):mode.value==='commands'?'Commands read or update the local project records.':modelChatAvailable?'Strategic model uses the existing authorised mandate.':'A strategic mandate is required. Choose Local conversation to chat using a model on this computer.';
 }
 async function loadModels(){
  if(loading)return;loading=true;updateComposer();const selected=model.value;
  try{const r=await api('local-models');model.replaceChildren(...r.models.map(m=>new Option(m,m)));if(r.models.includes(selected))model.value=selected;modelError='';}
  catch(e){model.replaceChildren();modelError=e.message;}
  finally{loading=false;updateComposer();}
 }
 mode.onchange=()=>{attempt=null;updateComposer();};model.onchange=()=>{attempt=null;updateComposer();};retry.onclick=loadModels;
 updateComposer();
 function render(state){modelChatAvailable=!!state.strategic?.mandateActive;updateComposer(); $('jarvisWorker').textContent=state.workerRunning?'LOCAL WORKER RUNNING':'WORKER STOPPED';$('jarvisWorker').title=state.workerMode;
  $('jarvisSummary').replaceChildren();for(const label of [`Monitoring: ${state.enabled?'ON':'PAUSED'}`,`Genesis mandate: ${state.genesis.mandateActive?'ACTIVE':'REQUIRED'}`,`Issues: ${state.issues.length}`,`Ready for review: ${state.genesis.reviewReady}`,`OS sandbox: ${state.genesis.osSandbox?'YES':'NO'}`,`Strategic AI: ${modelChatAvailable?'MODEL ENABLED':'NOT AUTHORIZED'}`])$('jarvisSummary').append(text('span',label));
  let ideas=$('jarvisIdeas');if(!ideas){ideas=text('section','','od-guide');ideas.id='jarvisIdeas';chat.before(ideas)}
  ideas.replaceChildren(text('h3','Recommended improvements'));const open=state.issues.filter(i=>i.status==='PROPOSED').sort((a,b)=>b.priority-a.priority).slice(0,3);
  for(const i of open){ideas.append(text('strong',i.title),text('p',i.description+' · '+i.source+' · '+i.id))}
  if(!open.length)ideas.append(text('p','No open proposals. Use the system health check to collect a new observation.'));
  chat.replaceChildren();for(const m of state.messages){const box=text('div','','jarvis-bubble'+(m.role==='OWNER'?' owner':''));box.append(text('span',`${m.role==='OWNER'?'YOU':'JARVIS'} • ${asDate(m.at)}${m.actualModel?' · '+(m.provider||'Strategic model')+' / '+m.actualModel:''}`,'jarvis-meta'),text('span',m.text));chat.append(box);}if(!state.messages.length)chat.append(text('p','JARVIS is connected to local project records. Ask for progress, an audit, recommendations, or a development task.','jarvis-progress'));
  chat.scrollTop=chat.scrollHeight;
  tickets.replaceChildren();for(const issue of [...state.issues].sort((a,b)=>b.priority-a.priority).slice(0,6)){const box=text('article','','jarvis-ticket');box.append(text('h3',`${issue.id} · ${issue.title}`),text('p',`${issue.status} · P${issue.priority} · ${issue.source}`));if(issue.status==='PROPOSED'){const actions=text('div','','jarvis-ticket-actions');for(const decision of ['approve','reject']){const btn=text('button',decision==='approve'?'Approve proposal':'Reject',''+(decision==='reject'?'reject':''));btn.type='button';btn.dataset.jarvisDecision=decision;btn.dataset.jarvisId=issue.id;actions.append(btn);}box.append(actions);}tickets.append(box);}if(!state.issues.length)tickets.append(text('p','No evidence-backed proposals recorded.','jarvis-progress'));
  $('jarvisRelease').textContent=state.releases[0]?`${state.releases.at(-1).id} · ${state.releases.at(-1).tasks.length} candidates · awaiting Owner integration`:'No consolidated release candidate yet';
  $('jarvisProgress').textContent=`Last observed health: ${state.cycles.health||'not yet'} · Architecture audit: ${state.audit?.at||'not yet'}. Local backend must remain running; this is not cloud-hosted.`;
 }
 async function refresh(){try{render(await api('status'));}catch(e){$('jarvisProgress').textContent='Jarvis backend unavailable: '+e.message;}}
 async function action(name,payload={}){$('jarvisProgress').textContent='Submitting command to the local Jarvis service…';try{await api(name,payload);await refresh();}catch(e){$('jarvisProgress').textContent='Command failed: '+e.message;}}
 form.addEventListener('submit',async e=>{
  e.preventDefault();const message=input.value.trim();if(!message||sending||send.disabled)return;
  const channel=mode.value,chosen=model.value;const same=attempt?.message===message&&attempt.channel===channel&&attempt.model===chosen;
  if(!same)attempt={message,channel,model:chosen,id:crypto.randomUUID()};
  sending=true;mode.disabled=model.disabled=retry.disabled=true;updateComposer();
  try{const endpoint=channel==='local'?'local-chat':channel==='strategic'?'ask':'message';
   const r=await api(endpoint,{text:message,...(channel==='local'?{model:chosen,requestId:attempt.id}:{})});if(input.value.trim()===message)input.value='';attempt=null;render(r.status);
   sending=false;updateComposer();feedback.textContent=r.message.actualModel?'Reply received · '+r.message.actualModel:'Command recorded.';
  }catch(e){sending=false;updateComposer();feedback.textContent='JARVIS could not complete the request. '+e.message;}
  finally{mode.disabled=model.disabled=retry.disabled=false;}
 });
 $('jarvisQuick').addEventListener('click',e=>{const b=e.target.closest('button[data-message]');if(b){mode.value='commands';updateComposer();$('jarvisInput').value=b.dataset.message;$('jarvisInput').focus();}});
 tickets.addEventListener('click',e=>{const b=e.target.closest('button[data-jarvis-decision]');if(b)void action('issue/'+encodeURIComponent(b.dataset.jarvisId)+'/'+b.dataset.jarvisDecision);});
 $('jarvisRefresh').addEventListener('click',refresh);$('jarvisObserve').addEventListener('click',()=>void action('scan',{runTrustedTests:true}));$('jarvisPlan').addEventListener('click',()=>void action('plan'));$('jarvisReleaseCheck').addEventListener('click',()=>void action('release/prepare'));
 let first=false;function onView(){if(location.hash.slice(1)==='messenger'&&!first){first=true;void loadModels();void refresh();}}
 window.addEventListener('hashchange',onView);onView();
 const interval=setInterval(()=>{if(!document.hidden&&location.hash.slice(1)==='messenger')void refresh();},45000);window.addEventListener('pagehide',()=>clearInterval(interval));
})();
