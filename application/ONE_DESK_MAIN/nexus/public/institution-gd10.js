'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 for(const id of ['j019Loop','jarvisStrategy018']){const panel=$(id);if(panel)$('developmentControls10').append(panel);}
 const make=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n;};
 const btn=(label,fn)=>{const n=make('button',label);n.type='button';n.onclick=fn;return n;};
 const link=(title,href)=>{const a=make('a',title);a.href=href;return a;};
 let token='',state=null,noticeTimer,session=0,chosen;
 function tell(text){$('notice10').textContent=text;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('notice10').textContent='',6500);}
 async function api(op='',data){
  const generation=session;const r=await fetch('/api/governance/gd10'+(op?'/'+op:''),{method:data?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
  if(generation!==session)throw Error('Research session changed');
  if(r.status===401)throw Error('Unlock Owner access to continue');const x=await r.json();if(!r.ok)throw Error(x.error||'Request failed');return x;
 }
 function open(d){if(!$(d).open)$(d).showModal();}
 function draw(){
  for(const section of ['room','messenger','performance']){
   const host=$(section+'Cases10');if(!host)continue;host.replaceChildren();
   if(!state){host.append(btn('Unlock Owner access',()=>open('access10')));continue;}
   for(const t of state.records){const r=state.runs.find(r=>r.task===t.id);host.append(link(t.title+' · '+(r?.state||t.state),'#research&case='+encodeURIComponent(t.id)),make('br',''));}
   if(!state.records.length)host.append(link('Commission a research case','#research'));
  }
  $('learning10').replaceChildren();$('providerStatus10').replaceChildren();$('healthResult10').textContent='';$('usage10').textContent='Owner access required';$('reservations10').replaceChildren();
  for(const id of ['cases10','summary10','modelAssignments','seats10','memory10'])$(id).replaceChildren();
  $('owner10').textContent=state?'Owner · unlocked':'Owner access';
  if(!state){for(const id of ['cases10','summary10','modelAssignments','seats10','memory10'])$(id).append(btn('Unlock Owner access',()=>open('access10')));return;}
  const term=$('filterCases10').value.toLowerCase();for(const c of state.records.filter(c=>[c.title,c.lead,c.reviewer,c.state,state.runs.find(r=>r.task===c.id)?.state].join(' ').toLowerCase().includes(term)))$('cases10').append(link(c.title+' · '+(state.runs.find(r=>r.task===c.id)?.state||c.state),'#research&case='+encodeURIComponent(c.id)));
  if(state.records.length&&!$('cases10').children.length)$('cases10').textContent='No matching cases.';
  if(!state.records.length)$('cases10').textContent='No cases yet. Enter a question above to commission research.';
  const active=state.runs.filter(r=>r.state==='running').length,waiting=state.runs.filter(r=>r.state==='review'&&!r.approved).length;
  $('summary10').append(make('p',active+' research runs active · '+waiting+' reports awaiting Owner review'),btn(state.paused?'Resume case dispatch':'Pause case dispatch',()=>act('pause',{enabled:!state.paused})));
  const eligible=state.agents.filter(a=>!['chairman','dimon'].includes(a.id));
  const choices=(select,items,initial)=>{const old=select.value||initial;select.replaceChildren(...items.map(a=>new Option(a.name,a.id,false,a.id===old)));};
  choices($('caseForm').lead,eligible,'sophia');choices($('caseForm').reviewer,eligible,'victor');
  choices($('modelForm').seat,state.agents.filter(a=>a.id!=='chairman'),'sophia');
  const providers=$('providerStatus10');providers.replaceChildren();
  for(const name of ['openai','anthropic','gemini','deepseek','ollama','llamacpp','Hermes transport']){
   const approved=state.catalog.filter(x=>x.provider===name).map(x=>x.model);
   providers.append(make('p',name+' · '+(name==='Hermes transport'?'Existing Messenger and board connection':approved.length?'Configured: '+approved.join(', '):['ollama','llamacpp'].includes(name)?'Check local services for installed models':'Unconfigured')));
  }
  for(const run of state.runs)for(const t of run.reports)providers.append(make('small',t.seat+' · '+t.model+' · '+(t.usage?.total_tokens??t.usage?.totalTokenCount??'unknown')+' tokens · '+t.status),make('br',''));
  const opts=$('modelForm').provider;opts.replaceChildren(...[...new Set(['ollama','llamacpp',...state.catalog.map(c=>c.provider)])].map(s=>new Option(s,s)));
  $('usage10').textContent='UTC day '+state.budget.day+' · reserved or billed '+state.budget.held+'¢ · limit '+(state.budget.limits.cents||0)+'¢';
  for(const b of state.budget.items){const line=make('p',b.provider+' · '+b.cents+'¢ reserved · '+(b.actual===null?'billing unconfirmed':b.actual+'¢ billed'));if(b.actual===null)line.append(btn('Reconcile billing',()=>{const v=prompt('Provider-confirmed billed amount in cents');if(v===null||!/^\d+$/.test(v))return;const ref=prompt('Billing statement reference');if(ref)act('reconcile',{taskId:b.task,actualCents:Number(v),billingRef:ref});}));$('reservations10').append(line);}
  for(const seat of new Set([...state.seats,...Object.keys(state.models)])){
   const row=make('p',(seat==='dimon'?'G-Dragon':seat)+' · '+(state.models[seat]?state.models[seat].provider+' / '+state.models[seat].model:'Unconfigured'));
   if(state.models[seat])row.append(' ',btn('Disable',()=>act('removeModel',{seat})));$('modelAssignments').append(row);
  }
  for(const a of state.agents)$('seats10').append(btn(a.name+' · '+a.role,()=>{const d=$('record10');d.replaceChildren(make('h2',a.name),make('p',a.role));for(const t of state.records.filter(t=>t.lead===a.id||t.reviewer===a.id))d.append(link(t.title,'#research&case='+encodeURIComponent(t.id)));open('inspector10');}));
  for(const r of state.runs.filter(r=>r.approved))$('memory10').append(link(r.question,'#research&case='+encodeURIComponent(r.task)));
  for(const r of state.runs){for(const a of r.evaluations||[])$('learning10').append(link(r.question,'#research&case='+encodeURIComponent(r.task)),make('p',a.note+' · support '+a.support+'/5 · decision value '+a.decisionValue+'/5 · '+a.at));}
  if(!$('learning10').children.length)$('learning10').textContent='No scored outcomes yet. Evaluate an approved report in its case inspector.';
  if(!state.memory.length)$('memory10').textContent='No Owner-approved reports yet.';
 }
 async function sync(){state=await api();draw();inspect();}
 async function act(k,v){try{if(!token){open('access10');return;}tell(k==='run'?'Research requested. Open the case to follow progress.':'Saving…');const work=api(k,v);let poll;if(k==='run')poll=setInterval(()=>sync().catch(()=>{}),4000);try{await work;}finally{clearInterval(poll);}await sync();tell('Recorded.');}catch(e){tell(e.message);}}
 function inspect(){
  const id=new URLSearchParams(location.hash.split('&').slice(1).join('&')).get('case');
  if(!id||!state)return;const c=state.records.find(x=>x.id===id),d=$('record10');if(!c){tell('Case unavailable');return;}
  d.replaceChildren(make('h2',c.title),make('p','Case record · '+c.state),make('p','Lead: '+c.lead+' · Reviewer: '+c.reviewer));
  const label=make('label','Evidence source'),sel=document.createElement('select');sel.append(new Option('Search current headlines',''));for(const k of state.sources)sel.append(new Option(k,k));sel.value=chosen||'';sel.onchange=()=>chosen=sel.value;label.append(sel);d.append(label);
  const rr=state.runs.filter(x=>x.task===id);
  const remote=[c.lead,c.reviewer,'dimon'].some(id=>state.models[id]&&!['ollama','llamacpp'].includes(state.models[id].provider));
  if(!rr.some(r=>['running','review','interrupted'].includes(r.state)))d.append(btn(remote?'Review and run cloud research':'Run five local research turns',()=>{if(confirm(remote?'Send case evidence, approved memory and research reports to the assigned providers and authorise up to five requests within your spending limits?':'Run up to five requests using the assigned local models?'))act('run',{id,source:sel.value,approval:remote?'Approve five requests including cloud evidence transfer':'Approve five local requests'});}));
  for(const r of rr){d.append(make('h3',r.state+' · '+r.calls+' requests'),make('p',r.error||''));for(const src of r.evidence){if(src.url&&/^https:\/\//.test(src.url))d.append(link(src.id+' · '+(src.title||src.provider),src.url),make('p',src.kind));}
   for(const t of r.reports){const line=make('details','');line.append(make('summary',t.stage+' · '+(t.seat==='dimon'?'G-Dragon':t.seat)+' · '+t.status),make('p',t.text||'Awaiting confirmed output'),make('small',t.provider+' / '+t.model+' · '+t.started));d.append(line);}
   for(const src of r.evidence.filter(x=>x.observations?.length>=2)){d.append(btn('Verify change in '+src.id,()=>{const ys=src.observations.map(x=>x.year).join(', ');const first=Number(prompt('Starting observation year: '+ys)),last=Number(prompt('Ending observation year: '+ys)),raw=prompt('Reported difference (later minus earlier)');if(raw?.trim())act('verifyNumber',{id:r.id,evidenceId:src.id,first,last,claimed:Number(raw)});}));}
   for(const a of r.checks||[])d.append(make('p',(a.matched?'Verified':'Correction')+' · claimed '+a.claimed+' · reproduced '+a.result+' · '+a.first+'–'+a.last));
   if(r.approved){for(const x of r.evaluations||[])d.append(make('p',x.at+' · evidence support '+x.support+'/5 · decision value '+x.decisionValue+'/5 · '+x.note));
    d.append(btn('Evaluate this report',()=>{const support=Number(prompt('Evidence support, 1–5')),decisionValue=Number(prompt('Decision usefulness, 1–5')),evidenceId=prompt('Evidence ID: '+r.evidence.map(e=>e.id).join(', ')),note=prompt('What observation supports your assessment?');if(note)act('evaluate',{id:r.id,support,decisionValue,evidenceId,note});}));}
   if(r.state==='review'&&!r.approved)d.append(btn('Approve for institutional memory',()=>act('approve',{id:r.id})));
  }open('inspector10');
 }
 $('collapse10').onclick=()=>{const compact=document.body.classList.toggle('compact10');$('collapse10').setAttribute('aria-pressed',String(compact));};
 for(const a of document.querySelectorAll('#primaryNav a')){a.title=a.textContent.trim();a.setAttribute('aria-label',a.title);}
 $('notifications10').onclick=()=>{const host=$('alerts10');host.replaceChildren();if(!state)return open('access10');for(const r of state.runs.slice(0,25)){const a=link(r.state+' · '+r.question,'#research&case='+encodeURIComponent(r.task));a.onclick=()=>$('activity10').close();host.append(a,make('p',r.error||r.started));}if(!host.children.length)host.textContent='No case execution recorded yet.';open('activity10');};
 $('pauseAll10').onclick=async()=>{if(!token)return open('access10');if(!confirm('Pause new GD10 case requests, Rachel’s loop, hourly meetings, proactive research and research autonomy? Existing paper positions remain monitored.'))return;try{const r=await api('pause-all',{});await sync();tell(r.workers.map(w=>w.worker+': '+(w.paused?'paused':w.error)).join(' · '));}catch(e){tell(e.message);}};
 $('find10').onclick=()=>{open('search10');search();$('query10').focus();};
 function search(){const q=$('query10').value.toLowerCase(),dest=$('results10');dest.replaceChildren();
  for(const [title,url] of [...[...document.querySelectorAll('#primaryNav a')].map(a=>[a.textContent.trim(),a.hash]),...(state?.records||[]).map(r=>[r.title,'#research&case='+encodeURIComponent(r.id)]),...(state?.agents||[]).map(a=>[a.name+' · '+a.role,'#directory']),...(state?.runs||[]).flatMap(r=>r.evidence.map(e=>[(e.title||e.provider||e.kind)+' · '+r.question,'#research&case='+encodeURIComponent(r.task)]))].filter(([s])=>s.toLowerCase().includes(q)).slice(0,35)){const a=link(title,url);a.onclick=()=>$('search10').close();dest.append(a);}
  if(!dest.childElementCount)dest.textContent='No matching workspaces or accessible cases.';}
 $('query10').oninput=search;$('owner10').onclick=()=>open('access10');$('unlock10').onsubmit=async e=>{e.preventDefault();session++;state=null;token=e.target.token.value;e.target.reset();try{await sync();$('accessMessage').textContent='';$('access10').close();}catch(err){token='';draw();$('accessMessage').textContent=err.message;}};
 $('lock10').onclick=()=>{session++;token='';state=null;draw();$('alerts10').replaceChildren();$('results10').replaceChildren();$('record10').replaceChildren();$('accessMessage').textContent='Locked';$('access10').close();};
 $('inspector10').addEventListener('close',()=>{if(location.hash.includes('&case='))history.replaceState(null,'',location.hash.split('&')[0]);});
 document.querySelectorAll('[data-dismiss]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
 $('caseForm').onsubmit=async e=>{e.preventDefault();if(!token)return open('access10');const q=e.target.question;try{const c=await api('commission',{id:crypto.randomUUID(),question:q.value,lead:e.target.lead.value,reviewer:e.target.reviewer.value});q.value='';await sync();location.hash='research&case='+c.id;}catch(err){tell(err.message);}};
 $('modelForm').onsubmit=e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));for(const k of ['maxOutput','contextBytes','perTaskCents'])data[k]=Number(data[k]);act('assign',data);};
 $('health10').onclick=async()=>{if(!token)return open('access10');$('healthResult10').textContent='Checking local services…';try{const v=await api('health',{});$('healthResult10').textContent=v.map(p=>p.provider+' · '+(p.models?.join(', ')||p.status)).join(' / ');}catch(e){$('healthResult10').textContent=e.message;}};
 $('fund10').onsubmit=e=>{e.preventDefault();const fields=Object.fromEntries(new FormData(e.target));if(confirm('Apply these spending limits in US cents for one hour?'))act('budget',{...Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,Number(v)])),until:new Date(Date.now()+3600000).toISOString()});};
 $('discover10').onsubmit=async e=>{e.preventDefault();const result=$('marketResults10');result.textContent='Searching providers…';try{const resp=await fetch('/api/v024/catalog/search?q='+encodeURIComponent(e.target.query.value));const data=await resp.json();result.replaceChildren();for(const m of data.items||[]){result.append(btn(m.symbol+' · '+m.name+' · '+m.exchange,()=>{location.hash='research';$('caseForm').question.value='What is the investment case for '+m.name+' ('+m.exchange+':'+m.symbol+')?';$('caseForm').question.focus();}));}
  if(!data.items?.length)result.textContent=data.reason||data.error||'No matching instruments.';}catch{result.textContent='Catalog unavailable. Check Integration Center.';}};
 $('filterCases10').oninput=draw;
 async function decisions(){if(location.hash!=='#investment')return;const h=$('decisions10');h.textContent='Reading committee journal…';try{const resp=await fetch('/api/investment-committee-v60/status',{cache:'no-store'});if(!resp.ok)throw Error();const x=await resp.json();h.replaceChildren();for(const m of x.recent||[]){h.append(link(m.agenda?.question||m.agenda?.name||'Recorded meeting','/hourly-meeting-room.html?meeting='+encodeURIComponent(m.id)),make('p',(m.decision?.ceoFinalDirection||'Direction unrecorded')+' · '+m.status+' · '+new Date(m.createdAt).toLocaleString()));}if(!h.children.length)h.append(make('p','No recorded meetings yet.'),link('Open Hourly Meeting Room','#meeting'));}catch{h.textContent='Committee journal unavailable. Reopen this workspace to retry.';}}
 window.addEventListener('hashchange',decisions);decisions();
 $('refresh10').onclick=()=>token?sync().catch(e=>tell(e.message)):open('access10');
 document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('find10').click();}});
 window.addEventListener('hashchange',inspect);draw();
 setInterval(()=>{if(token&&!document.hidden&&state?.runs.some(r=>r.state==='running'))sync().catch(e=>tell(e.message));},5000);
})();
