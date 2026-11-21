/* Directive 018: real model receipts and persisted master prompts displayed only from backend. */
'use strict';
(()=>{
 const $=id=>document.getElementById(id);if(!$('jarvisStrategy018'))return;
 const api=async(route,body)=>{const r=await fetch('/api/jarvis-strategy/'+route,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:body===undefined?undefined:JSON.stringify(body)});const d=await r.json();if(!r.ok||d.error)throw Error(d.error||'HTTP '+r.status);return d;};
 let selected=null,finalPrompt='',currentState=null;
 const notify=msg=>{$('j018Feedback').textContent=msg;};
 const line=(el,text)=>{const node=document.createElement('p');node.textContent=text;el.append(node);};
 function render(s){currentState=s;const used=s.usage||{};$('j018ModelStatus').textContent=s.mandateActive?'AUTHORISED · REAL MODEL':'MODEL AUTHORISATION REQUIRED';$('j018Usage').textContent=`Calls reserved: ${used.callsUsed||0}/${used.maxCalls||0} · Cost: ${used.monetaryCost||'unavailable'} · Worker: ${s.workerMode} · Low-risk coding: ${s.engineeringMandate?.enabled?'ON':'OFF'}`;
  const c=s.cycles?.[0];selected=c||null;const box=$('j018Cycle');box.replaceChildren();if(!c){line(box,'No strategic model cycle has been started.');$('j018MasterPrompt').textContent='Awaiting independent model review…';finalPrompt='';return;}
  line(box,`${c.id} · ${c.phase} · Created ${c.createdAt}`);line(box,`Objective: ${c.objective}`);if(c.selected)line(box,`Selected: ${c.selected.title} (priority ${c.selected.priority})\nEvidence: ${(c.selected.sourceRefs||[]).join(', ')}`);
  if(c.recommendations?.length){line(box,'Five source-backed opportunities:');c.recommendations.forEach((r,i)=>line(box,`${i+1}. ${r.title} — P${r.priority}`));}
  if(c.review)line(box,`Review: ${c.review.decision} · ${c.review.findings?.length||0} critiques`);
  if(c.genesisTaskId)line(box,`Engineering: ${c.genesisTaskId} · ${c.genesisState||'PROPOSED'}`);
  if(c.blocker)line(box,`BLOCKED: ${c.blocker}`);
  const receipts=(c.modelCalls||[]).map(x=>`${x.phase}: ${x.agent} / ${x.actualModel} / receipt ${x.receiptId}`).join('\n');if(receipts)line(box,'Actual model receipts:\n'+receipts);
 }
 async function refresh(){try{const s=await api('status');render(s);if(selected?.hasPrompt){const d=await api('cycle/'+encodeURIComponent(selected.id));finalPrompt=d.finalPrompt||'';$('j018MasterPrompt').textContent=finalPrompt||'Master prompt in progress…';}else{$('j018MasterPrompt').textContent='Awaiting independent model review…';finalPrompt='';}}
  catch(e){notify('Strategic engine unavailable: '+e.message);}}
 async function run(fn){notify('Running authorised local operation…');try{const r=await fn();await refresh();notify(`Operation completed. ${r?.id||r?.phase||r?.format||''}`.trim());}catch(e){notify('Operation blocked or failed: '+e.message);}}
 $('j018MandateForm').addEventListener('submit',e=>{e.preventDefault();const maxCalls=Number($('j018CallCap').value),hours=Number($('j018Hours').value);if(!Number.isInteger(hours)||hours<1||hours>168)return notify('Expiry must be 1–168 hours.');
  void run(()=>api('mandate',{enabled:true,approval:'AUTHORISE JARVIS STRATEGIC MODEL CALLS',maxCalls,expiresAt:new Date(Date.now()+hours*3600000).toISOString(),autoStrategic:$('j018Auto').checked}));});
 $('j018Pause').addEventListener('click',()=>void run(()=>api('mandate',{enabled:false})));
 $('j018EnableLowRisk').addEventListener('click',()=>{if(!$('j018LowRisk').checked)return notify('Tick the separate low-risk coding authorisation checkbox first.');if(!confirm('Allow Jarvis to queue ONE low-risk frontend-only task under a separate ACTIVE Genesis mandate? No automatic live code execution or production deployment.'))return;
  void run(()=>api('engineering-mandate',{enabled:true,approval:'AUTHORISE JARVIS LOW RISK CODING',maxTasks:1,expiresAt:new Date(Date.now()+24*3600000).toISOString()}));});
 $('j018DisableLowRisk').addEventListener('click',()=>void run(()=>api('engineering-mandate',{enabled:false})));
 $('j018Tick').addEventListener('click',()=>void run(()=>api('tick',{})));

 $('j018NewCycle').addEventListener('click',()=>void run(()=>api('cycle',{})));
 $('j018Advance').addEventListener('click',()=>void run(()=>{if(!selected)throw Error('Start a strategic review first');return api('cycle/'+encodeURIComponent(selected.id)+'/advance',{});}));
 $('j018Approve').addEventListener('click',()=>void run(()=>{if(!selected)throw Error('No reviewed directive');if(!confirm('Approve this reviewed master prompt for isolated Genesis engineering? No production deployment is authorised.'))throw Error('Approval cancelled');return api('cycle/'+encodeURIComponent(selected.id)+'/approve',{approval:'APPROVE JARVIS DIRECTIVE '+selected.id});}));
 $('j018Commission').addEventListener('click',()=>void run(()=>{if(!selected)throw Error('No approved directive');return api('cycle/'+encodeURIComponent(selected.id)+'/commission',{});}));
 $('j018Queue').addEventListener('click',()=>void run(()=>{if(!selected)throw Error('No approved task');return api('cycle/'+encodeURIComponent(selected.id)+'/queue',{});}));
 $('j018Copy').addEventListener('click',async()=>{try{if(!finalPrompt)throw Error('No approved prompt available');await navigator.clipboard.writeText(finalPrompt);notify('Master prompt copied.');}catch(e){notify('Copy unavailable: '+e.message);}});
 $('j018Refresh').addEventListener('click',()=>void refresh());
 let once=false;function show(){if(location.hash.slice(1)==='messenger'&&!once){once=true;void refresh();}}
 window.addEventListener('hashchange',show);show();setInterval(()=>{if(!document.hidden&&location.hash.slice(1)==='messenger')void refresh();},60000);
})();
