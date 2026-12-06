/* ONE DESK v8.0 — faithful, read-only institutional state projection.
 * Financial math and all actions remain in existing authoritative backend services.
 */
'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const views={world:'Open World',markets:"Market Intelligence",investment:"Investment Committee",quant:"Quantitative Laboratory",oversight:"Integrity & Oversight",development:"Development Center",knowledge10:"Knowledge Library",directory:"Agent Directory",models:"Model Management",command:'Command Center',research:'Research Committee',room:'Living Research Room',watchlist:'Watchlist',meeting:'Hourly Meeting Room',messenger:'JARVIS',hale:'Officer Hale',agents:'Agent Messenger',community:'Community',trading:'Trading Terminal',tool:'Specialist Tools',performance:'Performance & Learning',operations:'System Settings'};
 let state=null,inflight=false,updatedAt=0,controller=null;
 let workflowRequestId=null;
 const actionRequestIds=new Map();
 const label=(x,max=140)=>String(x??'—').slice(0,max);
 const uniqueRequestId=()=>{if(typeof crypto?.randomUUID==='function')return crypto.randomUUID();const b=new Uint8Array(20);crypto.getRandomValues(b);return 'v810-'+Array.from(b,x=>x.toString(16).padStart(2,'0')).join('');};
 const money=x=>typeof x==='number'&&Number.isFinite(x)?x.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}):'—';
 const node=(tag,cls,content)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(content!==undefined)el.textContent=label(content,1000);return el;};
 const clear=id=>{$(id)?.replaceChildren();return $(id);};
 const badge=x=>{const status=label(x,36).toUpperCase().replace(/[^A-Z_]/g,'_');return node('span','badge '+status,label(x,35));};
 const empty=(parent,msg)=>{const p=node('p','empty',msg);parent.append(p);};
 function link(text,href){const a=node('a','',text);const destinations={'/institutional-execution-v705.html':'#tool=execution','/trade-integrity-v703.html':'#tool=audit','/institutional-intelligence-v70.html':'#tool=intelligence','/derivatives-terminal-v704.html':'#trading'};a.href=destinations[href]||href;return a;}
 function row(title,detail,status,destination){const el=node('div','lineitem');const body=node('div');body.append(node('strong','',title),node('small','detail',detail));el.append(body);if(status)el.append(badge(status));if(destination)el.append(link('Open ↗',destination));return el;}
 function setText(id,val){if($(id))$(id).textContent=label(val,150);}
 function navigate(){const requested=location.hash.slice(1).split(/[&=]/)[0],view=Object.hasOwn(views,requested)?requested:requested==='researchRunForm'?'research':'command';
  Object.keys(views).forEach(v=>{const element=$('view-'+v);if(element)element.hidden=(v==='research'?!(view==='research'||view==='meeting'):v!==view);});
  if($('researchMain'))$('researchMain').hidden=view==='meeting';if($('researchMeeting'))$('researchMeeting').hidden=view!=='meeting';
  document.querySelectorAll('#primaryNav [data-view]').forEach(a=>{const active=a.dataset.view===view;a.classList.toggle('active',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  if(window.matchMedia('(max-width:900px)').matches){$('primaryNav').classList.remove('mobile-expanded');$('menuToggle').setAttribute('aria-expanded','false');}
  setText('breadcrumb','ONE DESK / '+views[view].toUpperCase());setText('headerTitle',views[view]);document.title='ONE DESK · '+views[view];window.scrollTo({top:0,behavior:'instant'});
  if(view==='world'&&!$('townFrame').hasAttribute('src'))$('townFrame').src='/open-world.html';
  if(view==='operations'&&state)renderOperations(state);
 }
 function renderCommand(s){const [a,b]=s.accounts||[];
  setText('aEquity',a?.status==='READY'?money(a.equityUsd):'UNVERIFIED');setText('bEquity',b?.status==='READY'?money(b.equityUsd):'UNVERIFIED');
  setText('aDetail',a?.status==='READY'?`${a.positions.length} positions · ${a.enabled?'PAPER ON':'PAPER OFF'} · Separate ledger`:a?.error||'No verified account snapshot');
  setText('bDetail',b?.status==='READY'?`${b.positions.length} positions · ${b.orders} pending orders · ${b.enabled?'PAPER ON':'PAPER OFF'}`:b?.error||'No verified account snapshot');
  setText('meetingTotal',s.research?.meetings?.length??'—');setText('meetingDetail',s.research?.running?'Research in progress':'Most recent recorded meetings');
  const ledger=s.checks.find(c=>c.name==='Mode B ledger replay');const status=ledger?.status||'UNVERIFIED';setText('readinessMetric',status);
  $('readinessMetric').classList.toggle('blocked',status==='BLOCKED');
  const attention=clear('attentionList');if(!s.attention.length)empty(attention,'No actionable warnings in the recorded local indexes. This does not prove external services are healthy.');
  for(const a of s.attention.slice(0,12))attention.append(row(a.label,'Server-recorded workflow or account status',a.severity,a.destination));
  const activity=clear('activityList');if(!s.activity.length)empty(activity,'No recorded committee, agent, or financial events in the current local summary.');
  for(const e of s.activity.slice(0,12))activity.append(row(e.description,`${e.kind} · ${e.at||'Time unavailable'} · ${e.id||'no ID'}`,e.status));
  const workflows=clear('workflowList');if(!s.workflows.length)empty(workflows,'No derivatives trade candidates yet. Start with an authorised committee meeting in Research.');
  for(const w of s.workflows.slice(0,10)){
   const wrap=node('details','workflow-detail');const summary=node('summary','workflow-row');summary.append(node('strong','',`${w.symbol||'Market unspecified'} · ${w.direction||'Unverified direction'} · ${w.account||'ACCOUNT UNVERIFIED'}`),badge(w.status),node('small','detail',` · Candidate ${w.id} · Meeting ${w.meetingId||'not linked'}`));wrap.append(summary);
   const pills=node('div','stage-pills');for(const stage of w.steps)pills.append(node('span','',`${stage.name}: ${stage.status}`));wrap.append(pills,link('Review execution evidence ↗',w.account==='MODE_A_SPOT'?'/trade-integrity-v703.html':'/institutional-execution-v705.html'));workflows.append(wrap);
  }
 }
 function renderInstitutionalWorkflows(s){
  const items=Array.isArray(s.institutionalWorkflows)?s.institutionalWorkflows:[];
  for(const [id,limit] of [['institutionalWorkflowList',6],['researchWorkflowList',18]]){
   const target=clear(id);if(!target)continue;
   if(!items.length){empty(target,s.workflowError?'Workflow journal blocked: '+s.workflowError:'No coordinated research assignments recorded. Start one in Research & Committee.');continue;}
   for(const w of items.slice(0,limit)){
    const wrap=node('details','workflow-detail');const summary=node('summary','workflow-row');
    summary.append(node('strong','',`${w.originalRequest?.symbol||'Market'} · ${w.stage||'Unverified stage'}`),badge(w.status),node('small','detail',` · ${w.id}`));wrap.append(summary);
    const body=node('div','stack');
    body.append(node('p','',`Research: ${w.originalRequest?.question||'Unspecified'} · Mode: ${w.mode} · ${w.originalRequest?.existingAgendaHorizon||'Horizon unverified'}`));
    body.append(node('small','detail',`Meeting ${w.meetingId||'not confirmed'} · Candidate ${w.candidate?.id||'not recorded'} · Last update ${w.updatedAt||'unknown'}`));
    if(Array.isArray(w.lifecycle)&&w.lifecycle.length){const stages=node('div','stage-pills');for(const step of w.lifecycle){const p=node('span','workflow-stage',`${step.stage.replaceAll('_',' ')}: ${step.status}`);p.title=step.reference?String(step.reference).slice(0,250):'No independently recorded evidence';stages.append(p);}body.append(stages);}
    if(w.readerError||w.error)body.append(node('p','error',w.readerError||w.error));
    const actions=node('div','workflow-action-row');
    const check=node('button','ld8-submit','Reconcile recorded state');check.type='button';check.dataset.syncWorkflow=w.id;actions.append(check);
    if(w.stage==='RESEARCH_COMPLETED_AWAITING_HANDOFF'&&w.mode!=='NONE'){
     const candidate=node('button','ld8-submit','Create research candidate');candidate.type='button';candidate.dataset.candidateWorkflow=w.id;actions.append(candidate);
    }
    if(w.candidate?.status==='READY'&&!w.reviewIntent){
     const review=node('button','ld8-submit',w.mode==='MODE_A_SPOT'?'Review and paper (Mode A)':'Ask Dimon for board order · 1 call');review.type='button';review.dataset.reviewWorkflow=w.id;actions.append(review);
    }
    if(w.mode==='MODE_B_DERIVATIVES'&&['RISK_APPROVED','CEO_ORDER_READY'].includes(w.candidate?.status)&&!w.paperIntent){
     const paper=node('button','ld8-submit','Authorise fictional paper order');paper.type='button';paper.dataset.paperWorkflow=w.id;actions.append(paper);
    }
    if(w.meetingId)actions.append(link('Meeting evidence ↗','/institutional-intelligence-v70.html'));
    if(w.candidate?.id)actions.append(link('Dimon board orders ↗',w.mode==='MODE_A_SPOT'?'/trade-integrity-v703.html':'/institutional-execution-v705.html'));
    body.append(actions);wrap.append(body);target.append(wrap);
   }
  }
 }
 function renderResearch(s){
  const chooser=$('connectWorkflowChoice'),prior=chooser.value;if(chooser){chooser.replaceChildren();const prompt=node('option','','Choose a workflow');prompt.value='';chooser.append(prompt);for(const w of s.institutionalWorkflows||[]){const o=node('option','',`${w.originalRequest?.symbol||'Market'} · ${w.id} · ${w.stage}`);o.value=w.id;chooser.append(o);}if([...chooser.options].some(x=>x.value===prior))chooser.value=prior;}

  const agendas=$('researchAgenda'),previous=agendas.value;agendas.replaceChildren();
  if(!s.research?.agendas?.length){const o=node('option','','No available agenda from the server');o.value='';agendas.append(o);}else{
   for(const a of s.research.agendas){const o=node('option','',`${a.name||a.id} · ${a.symbol||'market'}`);o.value=a.id;agendas.append(o);}
   if([...agendas.options].some(x=>x.value===previous))agendas.value=previous;
  }
  const meeting=$('candidateMeeting'),prevMeeting=meeting.value;meeting.replaceChildren();
  for(const m of s.research.meetings.filter(x=>x.status==='complete')){const o=node('option','',`${m.agenda?.name||'Research'} · ${m.id}`);o.value=m.id;meeting.append(o);}
  if(!meeting.options.length){const o=node('option','','No completed meetings');o.value='';meeting.append(o);}
  else if([...meeting.options].some(x=>x.value===prevMeeting))meeting.value=prevMeeting;
  const body=clear('researchRows');if(!s.research.meetings.length){const tr=node('tr');const td=node('td','','No archived committee meetings found');td.colSpan=4;tr.append(td);body.append(tr);}
  for(const m of s.research.meetings){const tr=node('tr');const td1=node('td');td1.append(node('strong','',m.agenda?.name||m.agenda?.id||m.id),node('small','detail',m.id));const td2=node('td');td2.append(badge(m.status));
   const td3=node('td','',`${m.completed??'—'} / ${m.total??'—'} recorded turns`);const td4=node('td');td4.append(link('Review ↗','/institutional-intelligence-v70.html'));tr.append(td1,td2,td3,td4);body.append(tr);}
  const cand=clear('candidateCards');if(!s.execution?.candidates?.length)empty(cand,'No institutional derivatives candidates yet. Candidate creation requires a completed meeting; it does not authorise trading.');
  for(const c of s.execution.candidates.slice(0,16))cand.append(row(`${c.market||c.symbol||'Unknown'} · ${c.direction||'UNVERIFIED'} · ${c.mode||'ACCOUNT UNVERIFIED'}`,`Candidate ${c.id} · Research meeting ${c.meetingId||'unknown'}`,c.status,c.mode==='MODE_A_SPOT'?'/trade-integrity-v703.html':'/institutional-execution-v705.html'));
 }
 function renderPerformance(s){const outcomes=clear('connectOutcomes');if(outcomes){const items=s.performance?.institutionalEvidence||[];if(!items.length)empty(outcomes,'No verified original-ledger CLOSE records linked to institutional research. A profitable backtest is not evidence of execution.');for(const e of items.slice(0,12))outcomes.append(row(`${e.account||'Account unknown'} · ${e.symbol||'Market'} · ${money(e.netPaperPnlUsd)} hypothetical`, `Workflow ${e.workflowId} · Position ${e.positionId} · Close ${e.closedAt} · ${e.executionUncertain?'PROVISIONAL/UNCERTAIN':'PAPER ONLY'}`,'RECORDED'));}
const strategies=clear('strategyList');if(!s.performance.strategies.length)empty(strategies,'No research strategies registered in the existing Alpha Validation archive.');
  for(const p of s.performance.strategies.slice(0,15))strategies.append(row(`${p.name||p.id} · ${p.version||'unversioned'}`,`${p.assetId||'market unspecified'} · ${p.id}`,p.stage,'/alpha-validation-v708.html'));
  const shadow=clear('shadowList');if(!s.performance.shadow.length)empty(shadow,'No prospective shadow observations yet. They are not account profits.');
  for(const t of s.performance.shadow.slice(0,15))shadow.append(row(`${t.symbol||t.assetId||'Market'} · ${t.direction||'signal'}`,`Signal ${t.id||'—'} · ${t.createdAt||t.at||'Timestamp unavailable'}`,t.outcome?'RECORDED':'PENDING','/alpha-validation-v708.html'));
 }
 function renderOperations(s){const health=clear('connectHealth');if(health){const d=s.connect?.diagnostics;if(d)health.append(row('Institutional evidence index',`Last scan ${d.lastAttemptAt||'never'} · Last completed ${d.lastSuccessAt||'never'} · Blocked ${d.blocked??'unknown'} · no paid or paper actions`,d.status));else empty(health,s.connect?.error||'Integration health not yet verified');}
setText('checkAsOf','Read-only snapshot · '+s.at);const checks=clear('checkList');for(const c of s.checks){const card=node('div','check');const head=node('div','check-title');head.append(node('strong','',c.name),badge(c.status));card.append(head,node('p','',c.check+' · '+(c.checkedAt||s.at)));checks.append(card);}
  const ac=clear('accountChecks');for(const a of s.accounts)ac.append(row(a.label,a.status==='READY'?`Equity ${money(a.equityUsd)} · ${a.positions.length} positions · ${a.enabled?'PAPER ON':'PAPER OFF'}`:a.error||'Unavailable',a.status,'/derivatives-terminal-v704.html'));
  const mandates=clear('mandateList');if(!s.supervision.mandates.length)empty(mandates,'No bounded supervision mandates recorded; Dimon is advisory by default.');
  for(const m of s.supervision.mandates.slice(-12).reverse())mandates.append(row(`Position ${m.positionId||'—'} · ${m.account||'account unknown'}`,`Mandate ${m.id} · Expires ${m.expiresAt||'not recorded'}`,m.status,'/derivatives-terminal-v704.html#portfolioSupervisorV709'));
 }
 function render(s){state=s;setText('snapshotTime','Updated '+new Date(s.at).toLocaleTimeString()+' · source observed');$('fatalBanner').hidden=true;
  renderCommand(s);renderResearch(s);renderInstitutionalWorkflows(s);renderPerformance(s);renderOperations(s);
 }
 async function refresh(){if(inflight)return;inflight=true;$('globalRefresh').disabled=true;
  controller?.abort();controller=new AbortController();const timer=setTimeout(()=>controller.abort(),12000);
  try{const response=await fetch('/api/v800/snapshot',{cache:'no-store',signal:controller.signal,headers:{Accept:'application/json'}});
   if(!response.ok)throw Error('Local application returned HTTP '+response.status);
   const value=await response.json();if(value.error)throw Error(value.error+': '+(value.detail||''));
   if(!['8.0.1','8.1.0','8.2.0'].includes(value.release)||!Array.isArray(value.accounts)||!Array.isArray(value.checks)||value.realMoneyExecution!=='DISABLED')throw Error('Invalid ONE DESK source contract');
   render(value);updatedAt=Date.now();
  }catch(e){state=null;for(const id of ['aEquity','bEquity','readinessMetric'])setText(id,'UNVERIFIED');$('readinessMetric').classList.add('blocked');$('fatalBanner').hidden=false;$('fatalBanner').textContent=`Could not verify current local state: ${e.message}. Data on this page may be stale. Use System & Operations and the Windows startup log; no model calls or paper orders were attempted.`;setText('snapshotTime','State unavailable');}
  finally{clearTimeout(timer);inflight=false;$('globalRefresh').disabled=false;}
 }
 const post=async(path,payload)=>{const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),cache:'no-store'});const data=await r.json().catch(()=>({}));if(!r.ok||data.error)throw Error(data.error||`HTTP ${r.status}`);return data;};
 function feedback(id,message,isError=false){const element=$(id);element.textContent=message;element.classList.toggle('error',isError);}
 $('researchRunForm').addEventListener('submit',async e=>{e.preventDefault();const b=$('startResearch');if(b.disabled)return;
  const agendaId=$('researchAgenda').value,directive=$('researchDirective').value.trim();if(!agendaId||!$('researchConsent').checked){feedback('researchMessage','A valid agenda and explicit approval are required.',true);return;}
  if(!confirm(`This will authorise 32 potentially paid Hermes model calls for ${agendaId}. Provider charges may be unknown. Proceed?`))return;
  b.disabled=true;feedback('researchMessage','Creating a durable task, then dispatching one Owner-authorised committee. Do not start a new task if the response is uncertain.');
  try{
   const mode=$('workflowAccount').value,autoHandoff=$('workflowHandoff').checked;
   if(autoHandoff&&mode==='NONE')throw Error('Choose the paper research destination before enabling candidate creation.');
   if(!workflowRequestId)workflowRequestId=uniqueRequestId();
   const focus=$('workflowFocus').value.trim();
   const result=await post('/api/v810/workflows',{requestId:workflowRequestId,agendaId,directive,focus:focus?[focus]:[],mode,autoHandoff,
    maxCalls:32,approval:'AUTHORISE V7 32 RESEARCH CALLS',candidateApproval:autoHandoff?'CREATE V705 RESEARCH CANDIDATE':''});
   feedback('researchMessage',result.accepted?`Workflow ${result.workflow.id} started · Meeting ${result.meetingId}. Follow the process journal below.`:`Dispatch not confirmed: ${result.detail||'Inspect the durable workflow journal.'}`,!result.accepted);
   if(result.workflow?.id){workflowRequestId=null;$('researchConsent').checked=false;await refresh();}
  }
  catch(err){feedback('researchMessage',`Dispatch failed or uncertain: ${err.message}. Do not issue a different request ID until you reconcile the journal; a model request might have been billed.`,true);}
  finally{b.disabled=false;}
 });
 $('candidateForm').addEventListener('submit',async e=>{e.preventDefault();const b=$('createCandidate');if(b.disabled)return;
  const meetingId=$('candidateMeeting').value,mode=$('candidateMode').value;if(!meetingId||!$('candidateConsent').checked){feedback('candidateMessage','Choose a recorded completed meeting and explicitly approve candidate creation.',true);return;}
  if(!confirm(`Create one non-executing candidate from ${meetingId} for ${mode}? No agent call or paper order will be authorised.`))return;
  b.disabled=true;feedback('candidateMessage','Checking source meeting and current market evidence…');
  try{const result=await post('/api/v705/candidates',{meetingId,mode,approval:'CREATE V705 RESEARCH CANDIDATE'});
   const id=result.original?.id||result.candidate?.id||result.id||result.candidateId||'ID NOT RETURNED';feedback('candidateMessage',`Candidate ${id} · ${result.duplicate?'Previously recorded':'Created'} for ${mode}. Review the appropriate account-specific trading bridge; separate approval is required.`);$('candidateConsent').checked=false;await refresh();}
  catch(err){feedback('candidateMessage',`Candidate not confirmed: ${err.message}. No trading authority was requested.`,true);}
  finally{b.disabled=false;}
 });
 async function workflowOperation(button,kind){
  const id=kind==='sync'?button.dataset.syncWorkflow:kind==='candidate'?button.dataset.candidateWorkflow:
   kind==='review'?button.dataset.reviewWorkflow:button.dataset.paperWorkflow;
  if(!id)return;
  if(kind==='candidate'&&!confirm(`Create one non-executing research candidate for ${id}? No model call or order is authorised.`))return;
  const all=state?.institutionalWorkflows||[];const workflow=all.find(w=>w.id===id);
  if(!workflow)return;
  let payload={},suffix='/sync';
  if(kind==='candidate'){suffix='/candidate';payload={approval:'CREATE V705 RESEARCH CANDIDATE'};}
  if(kind==='review'){
   const mode=workflow.mode;
   if(!confirm(mode==='MODE_B_DERIVATIVES'?`Authorise ONE potentially paid Dimon CEO Hermes directive for ${id}? He will specify market, side, notional, leverage and stop/take. Meridian/Circuit approvals are NOT required. No order yet.`:`Authorise the legacy Mode A model review and potential fictional paper action for ${id}?`))return;
   if(mode==='MODE_A_SPOT'&&!confirm('Mode A legacy bridge can also create an authorised fictional paper order during this review. Separately authorise that paper action?'))return;
   suffix='/review';const key=id+':review';if(!actionRequestIds.has(key))actionRequestIds.set(key,uniqueRequestId());
   payload={requestId:actionRequestIds.get(key),mode,approval:mode==='MODE_A_SPOT'?'AUTHORISE V703 TWO HERMES RESEARCH AGENTS':'AUTHORISE ONE DIMON HERMES ORDER CALL',
    paperApproval:mode==='MODE_A_SPOT'?'AUTHORISE V703 FICTIONAL PAPER EXECUTION':''};
  }
  if(kind==='paper'){
   if(!confirm(`This will authorise ONE fictional derivatives-paper order for ${id}, if the existing risk engine permits it. Do you approve?`))return;
   suffix='/paper';const key=id+':paper';if(!actionRequestIds.has(key))actionRequestIds.set(key,uniqueRequestId());
   payload={requestId:actionRequestIds.get(key),mode:workflow.mode,approval:'AUTHORISE ONE DIMON DIRECTED PAPER ORDER'};
  }
  button.disabled=true;const old=button.textContent;button.textContent=kind==='review'?'Requesting Dimon order terms…':kind==='paper'?'Checking risk and ledger…':'Checking records…';
  try{const path='/api/v810/workflows/'+encodeURIComponent(id)+suffix;
   const result=await post(path,payload);
   if(result.error||result.accepted===false)throw Error(result.error||'Outcome uncertain — inspect workflow and original journal');
   await refresh();
  }catch(err){button.textContent='Check failed or uncertain: '+String(err.message).slice(0,120);button.disabled=false;return;}
  button.textContent=old;button.disabled=false;
 }
 for(const id of ['institutionalWorkflowList','researchWorkflowList'])$(id)?.addEventListener('click',event=>{
  const button=event.target.closest('button[data-sync-workflow],button[data-candidate-workflow],button[data-review-workflow],button[data-paper-workflow]');
  if(!button)return;event.preventDefault();
  const kind=button.dataset.syncWorkflow?'sync':button.dataset.candidateWorkflow?'candidate':button.dataset.reviewWorkflow?'review':'paper';
  void workflowOperation(button,kind);
 });

 const inspect=async()=>{const id=$('connectWorkflowChoice')?.value;if(!id){setText('connectMessage','Choose a recorded workflow first.');return;}
  const button=$('inspectConnect');button.disabled=true;setText('connectMessage','Reading original committee and workflow records…');
  try{const enc=encodeURIComponent(id);const urls=[`/api/v820/workflows/${enc}/context`,`/api/v820/workflows/${enc}/collaboration`];
   const responses=await Promise.all(urls.map(url=>fetch(url,{cache:'no-store',headers:{Accept:'application/json'}})));
   const values=await Promise.all(responses.map(r=>r.json().then(v=>{if(!r.ok||v.error)throw Error(v.error||`HTTP ${r.status}`);return v;})));
   const [context,collaboration]=values;
   const e=clear('connectEvidence');e.append(row(`Research ${context.instrument||'UNKNOWN'} · ${context.research.status}`,`${context.requiredEvidence.length} available source observations · ${context.missingEvidence.length} missing · ${context.research.completedTurnCount}/32 completed turns`,context.research.completed?'COMPLETED':'UNVERIFIED'));
   for(const item of context.requiredEvidence.slice(0,9))e.append(row(`${item.id} · ${item.field}`,`${item.provider||'No provider'} · ${item.availableAt} · ${item.sourceDigest||'no digest'}`,item.classification==='UNVERIFIED_INFORMATION'?'UNVERIFIED':'READY'));
   const c=clear('connectCollaboration');if(!collaboration.contributions.length)empty(c,'No genuine completed agent contributions recorded yet.');
   for(const t of collaboration.contributions.slice(-16))c.append(row(`${t.agent} · ${t.phase}`,`${t.content||'No recorded contribution'} · receipt ${t.receiptId}`,t.type==='COUNTERARGUMENT'?'DEGRADED':'RECORDED'));
   setText('connectMessage',`Read ${context.research.completedTurnCount} source-validated research contributions; no paid calls, orders or reconstructed agent replies.`);
  }catch(err){setText('connectMessage','Evidence check failed: '+err.message);clear('connectEvidence');clear('connectCollaboration');}
  finally{button.disabled=false;}
 };
 $('inspectConnect').addEventListener('click',()=>void inspect());
 $('reconcileConnect').addEventListener('click',async()=>{const b=$('reconcileConnect');b.disabled=true;setText('connectReconcileFeedback','Reading original paper ledgers; linking only independently reconciled CLOSE events…');
  try{const r=await post('/api/v820/reconcile',{});setText('connectReconcileFeedback',`${r.status}: ${(r.results||[]).filter(x=>x.status==='EVIDENCE_LINKED').length} workflow(s) with evidence links; ${(r.results||[]).filter(x=>x.status==='BLOCKED').length} blocked. No model calls or paper orders.`);await refresh();}
  catch(err){setText('connectReconcileFeedback','Read-only reconciliation failed: '+err.message);}
  finally{b.disabled=false;}
 });
 $('workflowAccount').addEventListener('change',()=>{if($('workflowAccount').value==='NONE')$('workflowHandoff').checked=false;});
 window.addEventListener('hashchange',navigate);$('globalRefresh').addEventListener('click',refresh);$('refreshOperations').addEventListener('click',refresh);
 $('menuToggle').addEventListener('click',()=>{const nav=$('primaryNav');const expanded=nav.classList.toggle('mobile-expanded');$('menuToggle').setAttribute('aria-expanded',String(expanded));});
 navigate();void refresh();const timer=setInterval(()=>{if(!document.hidden&&Date.now()-updatedAt>18000)void refresh();},22000);window.addEventListener('pagehide',()=>{clearInterval(timer);controller?.abort();});
})();
