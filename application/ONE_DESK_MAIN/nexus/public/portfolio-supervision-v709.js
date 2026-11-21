(()=>{'use strict';
 const root=document.getElementById('portfolioSupervisorV709');if(!root)return;
 const base='/api/portfolio-supervision-v709';const el=id=>root.querySelector('#'+id);
 const state={current:null,activeReview:null,mandateId:null,lastJob:null,loading:false};
 const tell=(message,error=false)=>{const e=el('psFeedback');e.textContent=message;e.classList.toggle('error',error);};
 const post=async(path,body)=>{const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const j=await r.json();if(!r.ok||j.error)throw Error(j.error||'Server rejected request');return j;};
 const get=async(path)=>{const r=await fetch(base+path,{cache:'no-store'});const j=await r.json();if(!r.ok||j.error)throw Error(j.error||'Read failed');return j;};
 const cid=()=>`v709-${crypto.randomUUID()}`;
 const selection=()=>{const key=el('psPosition').value;const [account,positionId]=key.split('|');if(!account||!positionId)throw Error('Select an open position first');return {account,positionId};};
 const selectedMandate=()=>state.current?.mandates.find(m=>m.id===el('psMandate').value)||null;
 const selectedReview=()=>state.current?.reviews.find(r=>r.id===el('psReview').value)||null;
 const option=(value,text)=>{const o=document.createElement('option');o.value=value;o.textContent=text;return o;};
 const fmt=n=>Number.isFinite(n)?'$'+n.toLocaleString(undefined,{maximumFractionDigits:2}):'—';
 const updateSelect=(node,entries,placeholder)=>{const old=node.value;node.replaceChildren(option('',placeholder));entries.forEach(x=>node.append(option(x.id,x.label)));if([...node.options].some(o=>o.value===old))node.value=old;};
 function draw(s){const p=s.accounts.flatMap(a=>(a.positions||[]).map(x=>({id:a.account+'|'+x.id,label:`${a.account==='MODE_B_DERIVATIVES'?'Derivatives':'Original'} · ${x.symbol} ${x.side} · ${x.origin}`,
  account:a.account,positionId:x.id})));
  const chosen=el('psPosition');updateSelect(chosen,p,'Select an active paper position');
  const current=selectionSafe();const mandates=s.mandates.filter(m=>current&&m.account===current.account&&m.positionId===current.positionId);
  updateSelect(el('psMandate'),mandates.map(m=>({id:m.id,label:`${m.status} · ${m.callsUsed}/${m.maxCalls} calls · expires ${new Date(m.expiresAt).toLocaleString()}`})),'No mandate selected');
  const allReviews=s.reviews.filter(r=>current&&r.account===current.account&&r.positionId===current.positionId).slice(-15).reverse();
  updateSelect(el('psReview'),allReviews.map(r=>({id:r.id,label:`${r.decision.action} · ${new Date(r.createdAt).toLocaleString()}`})),'Select completed Dimon review');
  const m=selectedMandate();const r=selectedReview();
  el('psStatus').textContent=m?`${m.status} · ${m.maxCalls-m.callsUsed} possible model calls remaining`:'NO ACTIVE SUPERVISION';
  el('psLatest').replaceChildren();
  if(r){const card=document.createElement('div');card.className='review-card';const title=document.createElement('strong');title.textContent=`Dimon: ${r.decision.action}`;
   const d=document.createElement('p');d.className='hint';d.textContent=r.decision.rationale;const code=document.createElement('p');code.className='mini';code.textContent=`Thesis: ${r.decision.thesisStatus} · Receipt: ${r.dimondReceiptId} · Review ID: ${r.id}`;
   card.append(title,d,code);el('psLatest').append(card);}
  const jobs=s.jobs.slice(-5).reverse();el('psJobs').textContent=jobs.map(j=>`${j.id.slice(0,21)} · ${j.status}${j.error?' · '+j.error:''}`).join('\n')||'No management reviews submitted.';
  const active=s.accounts.map(a=>`${a.account==='MODE_B_DERIVATIVES'?'DERIVATIVES':'ORIGINAL'}  ${fmt(a.equityUsd)} equity  · ${a.positions.length} open`).join('   |   ');
  el('psAccounts').textContent=active;
  el('psExecute').disabled=!(r&&m&&m.status==='ACTIVE'&&['REDUCE','CLOSE'].includes(r.decision.action)&&r.mandateId===m.id);
 }
 function selectionSafe(){try{return selection();}catch{return null;}}
 async function refresh(){if(state.loading)return;state.loading=true;try{const x=await get('/state');state.current=x;draw(x);}catch(e){tell('Supervision status unavailable: '+e.message,true);}finally{state.loading=false;}}
 const lock=async(fn)=>{if(root.dataset.busy==='1')return;root.dataset.busy='1';root.querySelectorAll('button').forEach(b=>b.disabled=true);
  try{await fn();await refresh();}catch(e){tell('Request not completed: '+e.message,true);}finally{root.dataset.busy='0';root.querySelectorAll('button').forEach(b=>b.disabled=false);if(state.current)draw(state.current);}};
 el('psPosition').addEventListener('change',()=>{if(state.current)draw(state.current);});
 el('psMandate').addEventListener('change',()=>{if(state.current)draw(state.current);});
 el('psReview').addEventListener('change',()=>{if(state.current)draw(state.current);});
 el('psNewMandate').addEventListener('click',()=>lock(async()=>{const sel=selection();const auto=el('psAuto').checked;
  const body={...sel,clientRequestId:cid(),maxCalls:Number(el('psMaxCalls').value),ttlMinutes:Number(el('psDuration').value),
   maxAdjustmentPct:Number(el('psMaxAdjustment').value),minIntervalMinutes:Number(el('psCooldown').value),
   lossTriggerPct:Number(el('psLoss').value),gainTriggerPct:Number(el('psGain').value),actions:['HOLD','REASSESS','REDUCE','CLOSE'],
   allowAutonomousActions:auto,requireSpecialistReview:el('psSpecialists').checked,approval:'AUTHORISE BOUNDED PAPER SUPERVISION'};
  if(!confirm(`Authorize bounded ${sel.account} paper supervision for position ${sel.positionId}? Maximum ${body.maxCalls} potentially PAID model calls, expires in ${body.ttlMinutes} minutes, maximum adjustment ${body.maxAdjustmentPct}%, auto paper reductions/closures ${auto?'YES':'NO'}. No new positions or real orders.`))return;
  const m=await post('/mandate',body);state.mandateId=m.id;tell(`Mandate recorded: ${m.id}. Stops remain independent of Dimon.`);await refresh();el('psMandate').value=m.id;draw(state.current);
 }));
 el('psRevoke').addEventListener('click',()=>lock(async()=>{const m=selectedMandate();if(!m)throw Error('Select a mandate');await post('/revoke',{mandateId:m.id,approval:'REVOKE PAPER SUPERVISION'});tell('Mandate revoked. Further model calls and agent actions blocked.');}));
 el('psRearm').addEventListener('click',()=>lock(async()=>{const m=selectedMandate();if(!m)throw Error('Select a mandate');if(!confirm('Rearm remaining bounded paid supervision calls after restart?'))return;
  await post('/rearm',{mandateId:m.id,approval:'REARM BOUNDED PAPER SUPERVISION'});tell('Mandate rearmed for its remaining original budget and expiry.');}));
 el('psReviewBtn').addEventListener('click',()=>lock(async()=>{const sel=selection(),m=selectedMandate();const usingMandate=!!m&&m.status==='ACTIVE'&&el('psUseMandate').checked;
  const auto=el('psAutoReview').checked&&usingMandate;if(auto&&!m.allowAutonomousActions)throw Error('Mandate does not permit autonomous position actions');
  const specialists=usingMandate?m.requireSpecialistReview:el('psOnDemandSpecialists').checked;
  const calls=specialists?3:1;
  if(!confirm(`Authorise ${calls} potentially paid Hermes calls (Dimon${specialists?', Meridian and Circuit':''}) for a PAPER position review? ${auto?'If valid and approved, an authorised paper reduction or close may occur.':'No action will be executed by this review.'}`))return;
  const j=await post('/review',{clientRequestId:cid(),...sel,question:el('psQuestion').value.trim()||'Please reassess this fictional position and its P&L, original rationale and downside risk',
   mandateId:usingMandate?m.id:null,approval:usingMandate?undefined:(specialists?'AUTHORISE THREE HERMES REVIEWS':'AUTHORISE DIMON HERMES REVIEW'),autoAct:auto,requireSpecialists:specialists});
  state.lastJob=j.id;tell(`Review ${j.status}. Await authentic completed Hermes receipts. No fictional paper order is presumed.`);
 }));
 el('psExecute').addEventListener('click',()=>lock(async()=>{const r=selectedReview(),m=selectedMandate();if(!r||!m)throw Error('Select matching validated review and mandate');
  if(!confirm(`Execute Dimon's ${r.decision.action} in ${r.account} on position ${r.positionId} under mandate ${m.id}? This modifies the fictional financial ledger. It cannot create a live exchange order.`))return;
  const a=await post('/action',{reviewId:r.id,mandateId:m.id,authorization:'EXECUTE WITHIN BOUNDED PAPER MANDATE'});
  tell(`Paper action: ${a.status}. ${a.ledgerEventId?'Ledger event '+a.ledgerEventId:'Check action audit for uncertainty'}`);
 }));
 el('psCheck').addEventListener('click',()=>lock(async()=>{const v=await post('/check',{approval:'CHECK PAPER SUPERVISION EVENTS'});tell(`Market-observation trigger check: ${v.status}. ${v.dispatched.length} eligible bounded review(s).`);}));
 el('psInspect').addEventListener('click',()=>lock(async()=>{const sel=selection(),c=await get('/context?account='+encodeURIComponent(sel.account)+'&positionId='+encodeURIComponent(sel.positionId));
  el('psDetails').textContent=JSON.stringify({account:c.account,origin:c.origin,position:c.position,accountState:c.accountState,mark:c.mark,originalResearch:c.originalResearch,priorReview:c.priorReview?.decision,availableEvidenceRefs:c.availableEvidenceRefs},null,2);
  el('psDisclosure').open=true;tell('Server-side context loaded; it is not a literal screenshot and marked P&L may be provisional.');}));
 el('psExport').addEventListener('click',()=>lock(async()=>{const a=await get('/audit'),blob=new Blob([JSON.stringify(a,null,2)],{type:'application/json'}),u=URL.createObjectURL(blob),link=document.createElement('a');link.href=u;link.download='LunaDesk_v709_Supervision_Audit.json';link.click();setTimeout(()=>URL.revokeObjectURL(u),3000);tell('Local append-only supervision audit exported.');}));
 document.getElementById('positions')?.addEventListener('click',e=>{const btn=e.target.closest('[data-review-position]');if(!btn)return;
   const opt=[...el('psPosition').options].find(o=>o.value.endsWith('|'+btn.dataset.reviewPosition));if(opt){el('psPosition').value=opt.value;if(state.current)draw(state.current);}});
 void refresh();const timer=setInterval(()=>void refresh(),5000);addEventListener('beforeunload',()=>clearInterval(timer));
})();
