/* PROJECT GENESIS v9.0 — actual source-linked model-tool engineering, review-only releases. */
'use strict';
(()=>{
 const $=id=>document.getElementById(id),base='/api/genesis';
 const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
 const date=x=>x?new Date(x).toLocaleString():'—';
 const feedback=(msg,error=false)=>{const el=$('od900Feedback');if(el){el.textContent=msg;el.dataset.error=String(error);}};
 async function api(url,payload){const r=await fetch(base+url,{method:payload===undefined?'GET':'POST',headers:payload===undefined?{}:{'Content-Type':'application/json'},body:payload===undefined?undefined:JSON.stringify(payload),cache:'no-store'});const d=await r.json().catch(()=>({error:'Invalid JSON response'}));if(!r.ok)throw Error(d.error||'HTTP '+r.status);return d;}
 async function action(url,payload,label){feedback('Running '+label+'…');try{await api(url,payload);feedback(label+' recorded.');await refresh();}catch(e){feedback(label+': '+e.message,true);await refresh();}}
 function render(d){
  if($('od900State'))$('od900State').textContent=d.enabled?'ACTIVE WITH BOUNDED MANDATE':'PAUSED / UNVERIFIED';
  if($('od900Budget'))$('od900Budget').textContent=d.mandate?`${d.mandate.stepsUsed}/${d.mandate.maxSteps} steps · ${d.mandate.modelCallsUsed}/${d.mandate.maxModelCalls} Hermes requests · expiry ${date(d.mandate.expiresAt)}`:'No mandate';
  if($('od900Evidence'))$('od900Evidence').textContent=`${d.eventCount||0} persistent events · ${d.tasks?.length||0} listed tasks · ${d.osSandbox?'OS sandbox verified':'Git isolation only'}`;
  const t=$('od900Tasks');if(t)t.innerHTML=(d.tasks||[]).map(x=>`<article class="od900-task" data-id="${esc(x.id)}"><header><b>${esc(x.objective)}</b><span>${esc(x.state)}</span></header><small>${esc(x.origin)} · ${esc(date(x.updatedAt))} · ${esc(x.steps)} model-tool steps</small><small>${esc((x.changedFiles||[]).join(', ')||'No changed files')}</small>${x.lastError?`<p>${esc(x.lastError)}</p>`:''}${x.review?.candidateCommit?`<small>Verified isolated commit ${esc(x.review.candidateCommit.slice(0,12))} · NOT MERGED</small>`:''}<div class="od900-actions">${x.state==='PROPOSED'?'<button data-do="approve">Approve task</button>':''}${['QUEUED','INSPECTING','RUNNING'].includes(x.state)?'<button data-do="advance">Advance</button>':''}${x.state==='TEST_APPROVAL_REQUIRED'?'<button data-do="approve-testing">Review &amp; approve isolated tests</button>':''}${x.state==='NEEDS_REVIEW'?'<button data-do="reconcile">Reconcile uncertain state</button>':''}${x.state==='VERIFY_PENDING'?'<button data-do="verify">Independently verify</button>':''}${x.state!=='REJECTED'&&x.state!=='REVIEW_READY'?'<button data-do="reject">Reject</button>':''}${x.review?.candidateCommit?'<button data-do="rollback">Remove worktree</button>':''}</div></article>`).join('')||'<p>No recorded engineering tasks.</p>';
  if($('od900Observations'))$('od900Observations').innerHTML=(d.observations||[]).map(o=>`<div class="od900-log"><b>${esc(o.source)}</b> · ${o.result?.exitCode===0?'PASS':'FAIL'}<small>${esc(o.result?.outputHash?.slice(0,14)||'')} · ${esc(date(o.at))}</small></div>`).join('')||'<p>No test runs recorded.</p>';
  if($('od900Lessons'))$('od900Lessons').innerHTML=(d.lessons||[]).map(l=>`<div class="od900-log"><b>${esc(l.kind)}</b><small>${esc(l.candidateCommit?.slice(0,14)||'No commit')} · ${esc(l.validatedFor)}</small></div>`).join('')||'<p>No validated engineering candidates.</p>';
 }
 async function refresh(){try{render(await api('/status'));}catch(e){feedback('Cannot retrieve Genesis state: '+e.message,true);}}
 function boot(){if(!$('od900Genesis'))return;
  $('od900Refresh')?.addEventListener('click',refresh);
  $('od900Pause')?.addEventListener('click',()=>action('/mandate',{enabled:false},'Pause engineering'));
  $('od900Tick')?.addEventListener('click',()=>action('/tick',{},'One development step'));
  $('od900Observe')?.addEventListener('click',()=>action('/observe',{},'Actual registered regression tests'));
  $('od900Mandate')?.addEventListener('submit',e=>{e.preventDefault();if(!confirm('Authorise bounded isolated engineering and the specified potential Hermes model expenditure? No production deployment.'))return;
   action('/mandate',{enabled:true,approval:'AUTHORISE GENESIS ISOLATED ENGINEERING',maxSteps:Number($('od900Steps').value),maxModelCalls:Number($('od900Calls').value),expiresAt:new Date(Date.now()+Number($('od900Hours').value)*3600e3).toISOString(),allowedPrefixes:[$('od900Scope').value],autoObserve:$('od900AutoObserve').checked},'Development mandate');});
  $('od900Propose')?.addEventListener('submit',e=>{e.preventDefault();const paths=$('od900Paths').value.split(',').map(s=>s.trim()).filter(Boolean);action('/propose',{objective:$('od900Objective').value,problem:$('od900Problem').value,allowedPaths:paths,origin:'OWNER'},'New development objective');});
  $('od900Tasks')?.addEventListener('click',e=>{const b=e.target.closest('button[data-do]');if(!b)return;const row=b.closest('[data-id]');if(!row)return;
   const map={approve:['approve',{approval:'APPROVE GENESIS DEVELOPMENT TASK'}],advance:['advance',{}],verify:['verify',{approval:'VERIFY ISOLATED RELEASE CANDIDATE'}],reconcile:['reconcile',{approval:'REVIEW RECOVERED GENESIS WORKTREE'}],'approve-testing':['approve-testing',{approval:'AUTHORISE TEST EXECUTION OF ISOLATED CODE'}],reject:['reject',{}],rollback:['rollback',{}]};const v=map[b.dataset.do];if(!v)return;
   if(['approve-testing','verify','rollback','reconcile'].includes(b.dataset.do)&&!confirm('Review this operation carefully. An isolated Git worktree is NOT an OS sandbox. Continue?'))return;
   action('/task/'+encodeURIComponent(row.dataset.id)+'/'+v[0],v[1],v[0]+' task '+row.dataset.id.slice(0,8));});
  refresh();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
