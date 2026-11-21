/* ONE DESK v8.5.0 — Evolution Center in existing Operations workspace. Real backend records only. */
'use strict';
(()=>{
 const $=id=>document.getElementById(id);const api='/api/evolution';
 const escape=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 const renderTime=s=>s?new Date(s).toLocaleString():'—';
 const state={tasks:[],loaded:false};
 async function request(endpoint,body){const r=await fetch(api+endpoint,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store'});
   const data=await r.json().catch(()=>({error:'Malformed backend response'}));if(!r.ok)throw Error(data.error||'HTTP '+r.status);return data;}
 function say(msg,error){const p=$('od850Feedback');if(p){p.textContent=msg;p.dataset.error=error?'true':'false';}}
 function listTasks(tasks){const el=$('od850Tasks');if(!el)return;
  if(!tasks.length){el.innerHTML='<p class="od850-muted">No verified improvement proposals or isolated code changes recorded.</p>';return;}
  el.innerHTML=tasks.map(t=>`<article class="od850-task" data-id="${escape(t.id)}"><header><strong>${escape(t.title)}</strong><span class="od850-state">${escape(t.state)}</span></header><div class="od850-meta">${escape(t.kind)} · ${escape(t.origin)} · ${escape(renderTime(t.updatedAt))}</div>${t.error?`<p class="od850-error">${escape(t.error)}</p>`:''}${t.review?.verifiedCommit?`<p>Verified isolated commit <code>${escape(t.review.verifiedCommit.slice(0,12))}</code> · not deployed</p>`:''}<div class="od850-actions">${t.state==='PROPOSED'?'<button data-action="approve">Approve isolation</button>':''}${['QUEUED','RESEARCH','ARCHITECT','IMPLEMENT','VERIFY','CRITIC','LEARN'].includes(t.state)?'<button data-action="advance">Run stage</button>':''}${t.state==='NEEDS_REVIEW'?'<button data-action="resume">Reconcile fixture</button>':''}${t.kind==='UI_PATCH_REVIEW'&&t.state==='AWAITING_APPROVAL'&&!t.review?'<button data-action="propose-patch">Request one Hermes patch</button>':''}${t.kind==='UI_PATCH_REVIEW'&&t.state==='PATCH_PROPOSED'?'<button data-action="verify-patch">Independently test patch</button>':''}${t.state!=='REJECTED'&&t.state!=='DONE'?'<button data-action="reject">Reject</button>':''}${t.review?.verifiedCommit||t.state==='DONE'?'<button data-action="rollback">Remove isolated worktree</button>':''}</div></article>`).join('');
 }
 function render(data){state.loaded=true;state.tasks=data.tasks||[];
  const enabled=data.enabled;const label=$('od850State');if(label)label.textContent=enabled?'BOUNDED LOOP ENABLED':'PAUSED / NO AUTHORISED WORK';
  const budget=$('od850Budget');if(budget)budget.textContent=data.mandate?`${data.mandate.cyclesUsed}/${data.mandate.maxCycles} local cycles · ${data.modelCallsUsed}/${data.mandate.maxModelCalls} Hermes model calls · expires ${renderTime(data.mandate.expiresAt)}`:'No development mandate granted';
  if($('od850Git'))$('od850Git').textContent=data.gitAvailable?`Git checkpoint ${String(data.baseline).slice(0,12)}`:'GIT NOT INITIALISED — use bootstrap script';
  if($('od850LastScan'))$('od850LastScan').textContent=data.lastScan?`Last observed test run: ${renderTime(data.lastScan)}`:'No real test scan recorded';
  listTasks(state.tasks);
  const events=$('od850Observations');if(events)events.innerHTML=(data.observations||[]).slice(0,6).map(o=>`<div class="od850-log"><b>${escape(o.source)}</b> · ${escape(o.result?.passed?'PASS':'FAIL')} · <time>${escape(renderTime(o.at))}</time><small>${escape(o.result?.outputHash?.slice(0,12))} · ${escape((o.files||[]).join(', '))}</small></div>`).join('')||'<p class="od850-muted">No recorded test observations.</p>';
  const lessons=$('od850Lessons');if(lessons)lessons.innerHTML=(data.lessons||[]).slice(0,6).map(l=>`<div class="od850-log"><b>${escape(l.kind)}</b><p>${escape(l.finding)}</p><small>${escape(l.confidence||l.verifiedCommit||'')}</small></div>`).join('')||'<p class="od850-muted">No validated lessons yet. An empty registry is not an error.</p>';
 }
 async function refresh(){try{render(await request('/status'));}catch(e){say('Evolution Center: '+e.message,true);}}
 async function submit(endpoint,body,description){try{say('Running: '+description+'…');await request(endpoint,body);say('Recorded: '+description+'.');await refresh();}catch(e){say(description+' failed: '+e.message,true);await refresh();}}
 function boot(){
  $('od850Refresh')?.addEventListener('click',refresh);
  $('od850Observe')?.addEventListener('click',()=>submit('/observe',{},'Independent local regression scan'));
  $('od850Tick')?.addEventListener('click',()=>submit('/tick',{},'One bounded evolution cycle'));
  $('od850Pause')?.addEventListener('click',()=>submit('/mandate',{enabled:false},'Pause evolution worker'));
  $('od850Mandate')?.addEventListener('submit',e=>{e.preventDefault();const cycles=Number($('od850Cycles').value),models=Number($('od850ModelCalls').value),hours=Number($('od850Hours').value);
   if(!confirm('Authorise only isolated development and local tests? No production deployment or trading authority.'))return;
   submit('/mandate',{enabled:true,approval:'AUTHORISE ISOLATED DEVELOPMENT ONLY',maxCycles:cycles,maxModelCalls:models,expiresAt:new Date(Date.now()+hours*3600000).toISOString(),allowFixtureOnly:true},'Authorise bounded isolated development');});
  $('od850Propose')?.addEventListener('submit',e=>{e.preventDefault();const title=$('od850Title').value,problem=$('od850Problem').value,filePath=$('od850Path').value.trim();
   submit('/propose',{title,problem,filePath:filePath||null,kind:filePath?'UI_PATCH_REVIEW':'REVIEW_ONLY',origin:'OWNER'},'Record real development proposal');});
  $('od850Tasks')?.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(!b)return;const t=b.closest('[data-id]');if(!t)return;const id=encodeURIComponent(t.dataset.id);
   const commands={approve:['/approve',{approval:'APPROVE ISOLATED EVOLUTION TASK'}],advance:['/advance',{}],resume:['/resume',{approval:'RECONCILE ISOLATED WORKSPACE'}],reject:['/reject',{}],rollback:['/rollback',{}],
     'propose-patch':['/request-patch',{approval:'AUTHORISE ONE HERMES PATCH PROPOSAL'}],'verify-patch':['/verify-patch',{approval:'APPROVE ISOLATED PATCH TEST'}]};
   const entry=commands[b.dataset.action];if(!entry)return;
   if(['propose-patch','verify-patch','rollback'].includes(b.dataset.action)&&!confirm('Confirm '+b.dataset.action+' for this isolated development task?'))return;
   submit('/task/'+id+entry[0],entry[1],b.dataset.action+' '+t.dataset.id.slice(0,8));});
  refresh();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
}) ();
