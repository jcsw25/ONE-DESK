"use strict";
/* ONE DESK 8.5.2 — Dimon board instructions; no Merlin/Circuit model approval gate. */
(()=>{
 const root=document.getElementById('ceoBoardOrders');if(!root)return;
 const by=id=>document.getElementById(id);let rows=[],selected=null,awaiting=false;
 const status=(s,error=false)=>{const el=by('ceoBoardFeedback');el.textContent=s;el.classList.toggle('error',error);};
 async function api(path,body){const options={cache:'no-store',headers:{Accept:'application/json'}};
  if(body){options.method='POST';options.headers['Content-Type']='application/json';options.body=JSON.stringify(body);}
  const r=await fetch('/api/v705'+path,options);const out=await r.json().catch(()=>({}));if(!r.ok||out.error)throw Error(out.error||'HTTP '+r.status);return out;}
 function show(){const chosen=rows.find(c=>c.id===selected),box=by('ceoBoardTerms');
  by('ceoGenerate').disabled=!chosen||chosen.status!=='READY'||awaiting;
  by('ceoExecute').disabled=!chosen||chosen.status!=='CEO_ORDER_READY'||awaiting;
  box.textContent=chosen?.orderTerms?JSON.stringify({...chosen.orderTerms,status:chosen.status},null,2):chosen?`Market ${chosen.market} · ${chosen.direction}\nBoard meeting ${chosen.meetingId}\nStage: ${chosen.status}\nNo verified executable order terms yet.`:'Select a saved board candidate.';
  by('ceoBoardSource').textContent=chosen?.status==='CEO_ORDER_READY'?'Dimon model receipt saved. Separate Owner paper execution authorisation is still required.':'Meridian and Circuit have no required model votes in this route; financial checks still apply.';
 }
 async function refresh(){const s=await api('/candidates');rows=s.filter(c=>c.mode==='MODE_B_DERIVATIVES');const dropdown=by('ceoCandidate'),old=selected||dropdown.value;
  dropdown.replaceChildren();const empty=document.createElement('option');empty.value='';empty.textContent=rows.length?'Choose candidate from the board':'No completed board candidates (create in Research Committee)';dropdown.append(empty);
  for(const c of rows){const o=document.createElement('option');o.value=c.id;o.textContent=`${c.market} ${c.direction} · ${c.status} · ${c.meetingId.slice(0,23)}`;dropdown.append(o);}
  if(rows.some(c=>c.id===old)){dropdown.value=old;selected=old;}else{dropdown.value='';selected=null;}show();}
 by('ceoCandidate').addEventListener('change',()=>{selected=by('ceoCandidate').value;show();});
 by('ceoRefresh').addEventListener('click',()=>refresh().then(()=>status('Latest saved board status retrieved.')).catch(e=>status(e.message,true)));
 by('ceoGenerate').addEventListener('click',async()=>{if(!selected||awaiting)return;
  if(!confirm('Authorise ONE potentially paid Hermes response from Dimon to specify a board-directed FICTIONAL paper order? Meridian/Circuit approval calls are not required. No order will be submitted by this step.'))return;
  awaiting=true;show();try{const r=await api('/candidates/'+encodeURIComponent(selected)+'/dimon-directive',{mode:'MODE_B_DERIVATIVES',approval:'AUTHORISE ONE DIMON HERMES ORDER CALL'});
   status('Dimon instruction '+r.status+'. Actual model reply and order terms appear here only after verified completion.');await refresh();}
  catch(e){status('No model instruction accepted: '+e.message,true);}finally{awaiting=false;show();}});
 by('ceoExecute').addEventListener('click',async()=>{if(!selected||awaiting)return;const c=rows.find(x=>x.id===selected);if(!c?.orderTerms)return;
  const t=c.orderTerms;
  if(!confirm(`Authorize ONE fictional ${t.market}-PERP ${t.side} order FROM DIMON: $${t.notionalUsd}, ${t.leverage}×, stop approximately $${t.stopLossZoneUsd}, take approximately $${t.takeProfitZoneUsd}? No exchange execution. Existing margin, liquidity and deterministic risk gates must pass.`))return;
  awaiting=true;show();try{const r=await api('/candidates/'+encodeURIComponent(selected)+'/dimon-paper',{mode:'MODE_B_DERIVATIVES',approval:'AUTHORISE ONE DIMON DIRECTED PAPER ORDER'});
   status(r.error?`Order outcome uncertain: ${r.error}. Reconcile ledger; do not automatically retry.`:`Paper order ${r.status} · ID ${r.order?.id||'unavailable'}. Hypothetical fill, no exchange transaction.`,!!r.error);await refresh();}
  catch(e){status('Paper order NOT accepted: '+e.message,true);}finally{awaiting=false;show();}});
 refresh().catch(e=>status('Could not load board orders: '+e.message,true));
 const timer=setInterval(()=>{if(document.visibilityState==='visible'&&!awaiting)void refresh().catch(()=>{});},3500);
 window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});
})();
