'use strict';
(()=>{
 const $=id=>document.getElementById(id),tag=(type,text)=>{const e=document.createElement(type);e.textContent=text;return e;};
 const forms={
 policy:'limit active overdueHours',priority:'title',activate:'exception',retire:'',propose:'title priority question decisionQuestion lead reviewer contributors deliverable criteria due dependencies',queue:'',assign:'lead reviewer',start:'',block:'reason',resume:'',
 capture:'source',submit:'findings assumptions opposing falsifier confidence limitations nextAction url publisher published eventDate retrievedAt passage claim type status maxAgeHours sourceKeys sourceClaim quantitative reproduction',
 review:'submissionVersion outcome support assumptions contrary falsification reproducibility limitations objections',requestDecision:'',decide:'outcome options support contrary recommendation reason dissent trigger',complete:'reason',cancel:'reason',reopen:'reason',
 grant:'seat scope task',authorize:'',revoke:''
 };
 const labels={active:'Activate this policy',overdueHours:'Overdue escalation grace (hours)',decisionQuestion:'Which decision will this inform?',priority:'Priority ID',lead:'Accountable seat key',reviewer:'Independent reviewer key',due:'Due date (blank = not scheduled)',source:'Official source identifier',sourceKeys:'Official source identifiers to include',sourceClaim:'Claim supported by official source',submissionVersion:'Exact submission version',maxAgeHours:'Evidence freshness (hours)',type:'Source category',status:'Observation status',reason:'Rationale / disposition',scope:'Delegation scope',task:'Task ID (blank for CEO dashboard)',exception:'Exception rationale if above limit',reproduction:'Dataset, code version, method, parameters and validation',contributors:'Contributor keys (comma-separated)',dependencies:'Task IDs (comma-separated)'};
 const choices={scope:['lead','reviewer','read'],source:['worldbank-us-inflation','worldbank-us-gdp','sec-nvda-filings','sec-aapl-filings','sec-msft-filings','coinbase-btc-ticker','coinbase-eth-ticker','coinbase-sol-ticker','coinbase-doge-ticker'],type:['primary','secondary','discovery','other'],status:['observed','unavailable','conflicting']};
 let data,selection='',pending=null;
 const endpoint=()=> $('role').value==='owner'?'/api/governance/gd07/operations':'/api/gd07/assigned';
 async function api(payload,history){const r=await fetch(endpoint()+(payload?'':history?'?history='+encodeURIComponent(history):'?since='+Number($('checkpoint').value)),{method:payload?'POST':'GET',cache:'no-store',headers:{Authorization:'Bearer '+$('secret').value,'Content-Type':'application/json'},body:payload?JSON.stringify(payload):undefined});const x=await r.json().catch(()=>({}));if(!r.ok)throw Error(x.error||(r.status===401||r.status===403?'Permission denied':'Integration unavailable'));return x;}
 function link(id,text){const a=tag('a',text);a.href='#record-'+encodeURIComponent(id);a.onclick=()=>{const item=document.getElementById('record-'+id);if(item)item.open=true;};return a;}
 function choose(){const a=$('action').value,isNew=['priority','propose','grant'].includes(a),target=$('target');target.replaceChildren();
  if(isNew)target.add(new Option('New record',''));else if(a==='policy')target.add(new Option('WIP and escalation policy','policy'));
  else for(const r of data.records){const kind=['activate','retire'].includes(a)?'priority':['authorize','revoke'].includes(a)?'grant':'task';if(r.kind===kind)target.add(new Option((r.title||r.seat||r.id)+' · '+r.state,r.id));}
  if([...target.options].some(o=>o.value===selection))target.value=selection;fields();
 }
 function fields(){const a=$('action').value,r=data.records.find(x=>x.id===$('target').value);$('fields').replaceChildren();for(const k of forms[a].split(' ').filter(Boolean)){
  const opts=k==='outcome'?(a==='review'?['accepted','changes requested','rejected']:['accept','reject','defer']):choices[k];
  const e=document.createElement(opts?'select':'input');e.name=k;if(opts)for(const o of opts)e.add(new Option(o,o));
  if(['active','quantitative'].includes(k))e.type='checkbox';else if(['due','published','eventDate','retrievedAt'].includes(k))e.type='datetime-local';
  if(k==='limit')e.value=r?.limit||3;if(k==='maxAgeHours')e.value=24;if(k==='submissionVersion')e.value=r?.submission?.version||'';
  const label=tag('label',labels[k]||k);label.append(' ',e);$('fields').append(label);
 }}
 async function refresh(){
  data=await api();$('form').closest('details').hidden=data.access==='read';$('main').hidden=false;const m=data.metrics;
  $('metrics').textContent=m.activePriorities+' active priorities / '+m.limit+' · policy '+m.policy+(m.conflict?' · reconciliation required':'')+' · '+m.tasks+' tasks · '+m.blocked+' blocked · '+m.overdue+' overdue · '+m.awaitingReview+' awaiting review · '+m.evidenceGaps+' evidence gaps · '+m.reopened+' reopened';
  $('asof').textContent='Last successful refresh '+data.refreshed+' · records as of '+(data.asOf||'no records')+' · checkpoint '+data.checkpoint;
  for(const k of ['work','alerts','changes','records'])$(k).replaceChildren();
  for(const r of data.records){const d=document.createElement('details');d.id='record-'+r.id;d.append(tag('summary',(r.title||r.seat||r.id)+' · '+r.kind+' · '+(r.state||'policy')+' · v'+r.version),tag('pre',JSON.stringify(r,null,2)));const versions=tag('button','Show version history');versions.onclick=async()=>{try{const snapshots=await api(null,r.id);d.append(tag('pre',JSON.stringify(snapshots,null,2)));versions.remove();}catch(e){fail(e);}};d.append(versions);$('records').append(d);
   if(r.kind==='priority'&&r.state==='active'||r.kind==='task'&&!['completed','cancelled'].includes(r.state)){const p=tag('p','');p.append(link(r.id,r.title));if(r.kind==='task')p.append(' · '+r.lead+' · '+r.deliverable+' · '+(r.due||'not scheduled')+' · '+r.state+' · evidence '+r.coverage);if(r.kind==='task'){if(r.reviewAgeHours!=null)p.append(' · review pending '+Math.floor(r.reviewAgeHours)+'h');if(r.decisionAgeHours!=null)p.append(' · decision pending '+Math.floor(r.decisionAgeHours)+'h');if(r.blocker)p.append(' · '+r.blocker);if(r.reopened)p.append(' · reopened: '+r.reopenReason);if(r.submission?.nextAction)p.append(' · proposed next action for '+r.lead+': '+r.submission.nextAction);for(const dep of r.dependencies||[]){p.append(' · depends on ',data.records.some(x=>x.id===dep)?link(dep,dep):'outside assigned view');}}$('work').append(p);}
  }
  for(const alert of data.alerts)$('alerts').append(link(alert.id,alert.reason+' · '+alert.id));
  for(const e of data.changes.slice().reverse())$('changes').append(link(e.id,e.seq+' · '+e.action+' · '+e.actor+' · v'+e.version));
  for(const k of ['work','alerts','changes','records'])if(!$(k).childElementCount)$(k).textContent='No matching records.';
  $('msg').textContent=data.status;choose();
 }
 function fail(e){$('msg').textContent=e.message+' · view unavailable; refresh after resolving the issue.';$('main').hidden=true;}
 for(const a of Object.keys(forms))$('action').add(new Option(a,a));
 $('action').onchange=choose;$('target').onchange=fields;$('refresh').onclick=()=>refresh().catch(fail);
 for(const k of ['secret','role'])$(k).oninput=()=>{$('main').hidden=true;$('result').textContent='';pending=null;};
 $('form').onsubmit=async e=>{e.preventDefault();const a=$('action').value,target=$('target').value,b={};
 for(const el of $('fields').querySelectorAll('input,select'))b[el.name]=el.type==='checkbox'?el.checked:el.value;
 for(const k of ['contributors','dependencies','sourceKeys'])if(k in b)b[k]=b[k].split(',').map(x=>x.trim()).filter(Boolean);
 for(const k of ['limit','submissionVersion','overdueHours','maxAgeHours'])if(k in b)b[k]=Number(b[k]);
 if(a==='submit'){b.evidence=b.url?[Object.fromEntries(['url','publisher','published','eventDate','retrievedAt','passage','claim','type','status','maxAgeHours'].map(k=>[k,b[k]]))]:[];}
 const version=data.records.find(r=>r.id===target)?.version||0,key=JSON.stringify([a,target,version,b]);
 if(!pending||pending.key!==key)pending={key,payload:{id:target||crypto.randomUUID(),request:crypto.randomUUID(),action:a,version,body:b}};
 const button=$('form').querySelector('button');button.disabled=true;try{const x=await api(pending.payload);pending=null;selection=x.record.id;$('result').textContent=x.token?'Private scoped credential (shown once): '+x.token:'Saved '+selection+' · v'+x.record.version;await refresh();}catch(err){$('msg').textContent=err.message;}finally{button.disabled=false;}
 };
})();
