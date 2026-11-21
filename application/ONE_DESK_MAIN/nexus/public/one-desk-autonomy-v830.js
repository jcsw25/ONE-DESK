(()=>{'use strict';
/** Actual ONE DESK 8.3 API controls. No fixture content or fake agent feed. */
const $=id=>document.getElementById(id);if(!$('od830Jobs'))return;
const clean=(s,n=800)=>String(s==null?'':s).slice(0,n);
const append=(el,text,tag='span',cls='')=>{const n=document.createElement(tag);n.textContent=clean(text,5000);if(cls)n.className=cls;el.appendChild(n);return n;};
const request=async(path,method='GET',payload)=>{const r=await fetch(path,{method,cache:'no-store',headers:{'Content-Type':'application/json'},body:payload?JSON.stringify(payload):undefined});const body=await r.json().catch(()=>({}));if(!r.ok||body.error)throw Error(body.error||'HTTP '+r.status);return body;};
const action=(label,handler,cls)=>{const b=document.createElement('button');b.type='button';b.textContent=label;if(cls)b.className=cls;b.addEventListener('click',async()=>{b.disabled=true;try{await handler();await refresh();}catch(e){feedback(e.message,true);}finally{b.disabled=false;}});return b;};
function feedback(text,isError=false){const e=$('od830Feedback');if(e){e.textContent=clean(text,1500);e.classList.toggle('od830-error',isError);}}
async function refresh(){try{const [status,learning]=await Promise.all([request('/api/v830/status'),request('/api/v830/learning')]);
 const active=status.status==='AUTHORISED_AND_ACTIVE';
 $('od830Status').textContent=active?'RESEARCH MANDATE ACTIVE':'RESEARCH PAUSED / UNVERIFIED';
 $('od830Budget').textContent=`${status.modelCallsUsed} dispatched / ${status.mandate?.maxCalls??0} authorised possible-paid model calls · ${status.remainingCalls} remaining · ${status.mandate?.expiresAt?'expires '+status.mandate.expiresAt:'not configured'}`;
 $('od830Pause').disabled=!active;
 const jobs=$('od830Jobs');jobs.replaceChildren();if(!status.jobs.length)append(jobs,'No recorded autonomous investigations. Research activity will not be invented.','p','od830-muted');
 for(const j of status.jobs.slice(0,35)){const row=append(jobs,'','article','od830-job');append(row,j.title,'h3');append(row,`${j.symbol} · ${j.status} · ${j.completedSteps}/${j.totalSteps} completed steps · ${j.modelCalls} model attempts · ${j.origin}`,'p','od830-small');
 if(j.error)append(row,j.error,'p','od830-error');if(j.finalConclusion)append(row,j.finalConclusion,'p','od830-summary');const controls=append(row,'','div','od830-actions');
 if(j.status==='PROPOSED')controls.appendChild(action('Authorise investigation',()=>request('/api/v830/jobs/'+encodeURIComponent(j.id)+'/authorise','POST',{approval:'APPROVE AUTONOMOUS INVESTIGATION'})));
 if(['QUEUED','RUNNING'].includes(j.status)&&active){controls.appendChild(action('Run next step',()=>request('/api/v830/jobs/'+encodeURIComponent(j.id)+'/advance','POST',{})));controls.appendChild(action('Pause',()=>request('/api/v830/jobs/'+encodeURIComponent(j.id)+'/pause','POST',{})));}
 if(j.status==='PAUSED')controls.appendChild(action('Resume',()=>request('/api/v830/jobs/'+encodeURIComponent(j.id)+'/resume','POST',{approval:'RESUME AUTONOMOUS RESEARCH'})));
 if(['PROPOSED','PAUSED','QUEUED','BLOCKED'].includes(j.status))controls.appendChild(action('Cancel',()=>request('/api/v830/jobs/'+encodeURIComponent(j.id)+'/cancel','POST',{}),'danger'));
 controls.appendChild(action('Inspect evidence',async()=>{const d=await request('/api/v830/jobs/'+encodeURIComponent(j.id));const prior=row.querySelector('.od830-detail');const wasOpen=!!prior&&!prior.hidden;const details=prior||append(row,'','pre','od830-detail');details.textContent=JSON.stringify({steps:d.steps,modelCalls:d.modelCalls,learningRefs:d.learningRefs},null,2).slice(0,13000);details.hidden=wasOpen;}));
 }
 const memories=$('od830Memory');memories.replaceChildren();if(!learning.latestRecords?.length)append(memories,'No recorded institutional lessons. No predictive improvement claimed.','p','od830-muted');
 for(const m of (learning.latestRecords||[]).slice(0,8)){const item=append(memories,'','div','od830-info');append(item,`${m.kind} · ${m.status} · ${m.title}`,'strong');append(item,`${m.content} · Available ${m.availableAt}`,'p');}
 const evals=$('od830Experiments');evals.replaceChildren();if(!learning.recentExperiments?.length)append(evals,'No held-out research-method comparisons recorded. Self-learning advantage is not demonstrated.','p','od830-muted');
 for(const e of (learning.recentExperiments||[]).slice(0,6)){const item=append(evals,'','div','od830-info');append(item,`${e.verdict} · ${e.cases} labeled cases`,'strong');append(item,`Baseline utility ${e.baseline?.benefit??'n/a'} · Candidate utility ${e.candidate?.benefit??'n/a'} · ${e.note}`,'p');}
 }catch(e){$('od830Status').textContent='UNVERIFIED';feedback('Autonomy service unavailable: '+e.message,true);}}
$('od830Mandate').addEventListener('submit',async e=>{e.preventDefault();const btn=$('od830MandateSubmit');btn.disabled=true;
 try{const calls=Number($('od830CallCap').value),hours=Number($('od830Hours').value);if(!Number.isInteger(calls)||calls<1||calls>100||!Number.isFinite(hours)||hours<1||hours>24)throw Error('Choose 1–100 calls and 1–24 hours.');
 if(!window.confirm(`Authorise up to ${calls} potentially paid Hermes research calls during ${hours} hours? ONE DESK will never place orders. It remains paused on restart.`))return;
 await request('/api/v830/mandate','POST',{enabled:true,approval:'AUTHORISE ONE DESK RESEARCH AUTONOMY',expiresAt:new Date(Date.now()+hours*3600000).toISOString(),maxCalls:calls,
 allowedAgents:['Rachel','Alpha','Sigma','Vega','Axiom'],symbols:[$('od830Symbol').value],planner:'Rachel',autoResearch:$('od830Auto').checked,pollMinutes:15});feedback('Mandate active for the local runtime only.');await refresh();}
 catch(err){feedback(err.message,true);}finally{btn.disabled=false;}});
$('od830Pause').addEventListener('click',async()=>{try{await request('/api/v830/mandate','POST',{enabled:false});feedback('All new autonomous model dispatch paused.');await refresh();}catch(e){feedback(e.message,true);}});
$('od830Proposal').addEventListener('submit',async e=>{e.preventDefault();try{await request('/api/v830/propose','POST',{title:$('od830Title').value,question:$('od830Question').value,symbol:$('od830Symbol').value});feedback('Research proposal recorded. Authorise it explicitly before model dispatch.');$('od830Question').value='';await refresh();}catch(err){feedback(err.message,true);}});
$('od830Refresh').addEventListener('click',refresh);
$('od830Tick').addEventListener('click',async()=>{try{await request('/api/v830/tick','POST',{});feedback('One bounded scheduler step attempted.');await refresh();}catch(e){feedback(e.message,true);}});
$('od830Method').addEventListener('submit',async e=>{e.preventDefault();try{const method=await request('/api/v830/methods','POST',{title:$('od830MethodTitle').value,description:$('od830MethodReason').value,change:{kind:'MEMORY_RETRIEVAL_MIN_SCORE',value:Number($('od830Threshold').value)}});feedback('Research method candidate '+method.id+' recorded. It is not promoted without independently labelled held-out evidence.');await refresh();}catch(err){feedback(err.message,true);}});
window.addEventListener('focus',refresh);setInterval(()=>{if(document.visibilityState==='visible')void refresh();},30000);void refresh();
})();
