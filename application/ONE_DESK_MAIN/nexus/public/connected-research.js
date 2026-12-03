'use strict';
const by=id=>document.getElementById(id);
let current,config,poll;
const metrics={accuracy:'Factual accuracy',evidence:'Evidence quality',assumptions:'Unsupported assumptions',errorsCaught:'Material errors caught',revisions:'Useful revisions',reproducibility:'Reproducibility',decisionValue:'Decision relevance',costAndTime:'Cost and turnaround',ownerInterventions:'Owner interventions'};
for(const [key,title] of Object.entries(metrics)){
 const label=document.createElement('label'),input=document.createElement('input');input.id='score-'+key;input.maxLength=600;label.append(title+' ',input);by('metrics').append(label);
}
async function api(suffix='',body){
 const options={headers:{Authorization:'Bearer '+by('token').value}};
 if(body!==undefined){options.method='POST';options.headers['Content-Type']='application/json';options.body=JSON.stringify(body);}
 const response=await fetch('/api/governance/gd06'+suffix,options);
 if(!response.ok){const msg=await response.text();let reason;try{reason=JSON.parse(msg).error;}catch{}throw Error(reason||'Access denied. Check the local Owner token and governance status.');}
 return response.json();
}
function button(id,fn){by(id).onclick=async()=>{try{by('message').textContent='';await fn();}catch(e){by('message').textContent=e.message;}};}
async function openRecord(){
 const id=by('records').value;if(!id)return;
 const r=await api('/'+id);if(by('records').value!==id)return;
 if(current?.id!==id){by('reason').value=r.decision?.reason||'';for(const k of Object.keys(metrics))by('score-'+k).value=r.decision?.comparison?.[k]||'';}
 current=r;by('record').hidden=false;by('status').textContent=r.state+' · version '+r.version+' · '+r.calls+' of 6 model requests reserved';
 by('changes').textContent='Changes after review · '+(r.reports.revision?.report.changes||'Awaiting revision');
 by('issues').textContent=r.failures.join(' · ')||('Unresolved · '+(r.reports.synthesis?.report.unresolved||'Awaiting synthesis'));
 by('approve').disabled=r.state!=='proposed'||!config.localModelConfigured;
 by('stop').disabled=['proposed','Owner review','accepted','unresolved','blocked','stopped'].includes(r.state);
 by('accept').disabled=by('unresolved').disabled=r.state!=='Owner review';
 by('audit').textContent=JSON.stringify({evidence:r.source,calculation:r.calculation,tasks:r.tasks,decision:r.decision,history:r.events},null,2);
 by('reports').replaceChildren();
 for(const [stage,entry] of Object.entries(r.reports)){
  const box=document.createElement('details'),head=document.createElement('summary');head.textContent=stage+' · '+({dimon:'G-Dragon',sophia:'Sophia',victor:'Victor'}[entry.ref.seat])+' · v'+entry.ref.version;box.append(head);
  for(const [field,value] of Object.entries(entry.report)){const p=document.createElement('p');p.textContent=field+' · '+(Array.isArray(value)?value.map(x=>x.id+' '+x.text+' ['+x.refs.join(', ')+']').join('\n'):value);box.append(p);}
  by('reports').append(box);
 }
}
async function load(selected){
 config=await api();by('desk').hidden=false;by('question').textContent=config.question;by('criteria').textContent=config.criteria;
 by('model').textContent=config.localModelConfigured?'Local model configured. Availability is checked on dispatch.':'Live dispatch is off. See the GD06 manual to configure a dedicated local model.';
 by('records').replaceChildren(...config.records.map(x=>new Option(x.state+' · '+x.id.slice(0,8),x.id)));
 if(selected)by('records').value=selected;await openRecord();
}
button('unlock',()=>load());button('new',async()=>load((await api('',{})).id));
button('refresh',openRecord);by('records').onchange=()=>openRecord().catch(e=>by('message').textContent=e.message);
button('approve',async()=>{const r=current;by('approve').disabled=true;clearInterval(poll);poll=setInterval(()=>openRecord().catch(e=>by('message').textContent=e.message),1500);
 try{await api('/'+r.id+'/run',{version:r.version,consent:config.consent});}finally{clearInterval(poll);await load(r.id);}});
button('stop',async()=>{await api('/'+current.id+'/stop',{});await openRecord();});
for(const [id,outcome] of [['accept','accepted'],['unresolved','unresolved']])button(id,async()=>{await api('/'+current.id+'/decision',{version:current.version,outcome,reason:by('reason').value,comparison:Object.fromEntries(Object.keys(metrics).map(k=>[k,by('score-'+k).value]))});await load(current.id);});
