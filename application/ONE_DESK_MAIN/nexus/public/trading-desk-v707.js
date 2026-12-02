'use strict';
/** v7.0.7 local desk chat: actual saved Hermes turns only, synthetic paper mandate only. */
(()=>{
 const root=document.querySelector('.deskchat');if(!root)return;
 const by=id=>document.getElementById(id),endpoint='/api/trading-agent-chat-v707';
 let mode='ASK',lastTurnDigest='',focusedPositionId=null,submitting=false,busy=false,seenJob=null,lastContext=null;
 const text=(node,value)=>{if(node)node.textContent=String(value??'');};
 async function request(path,payload){const options={cache:'no-store',headers:{'Content-Type':'application/json'}};
  if(payload!==undefined){options.method='POST';options.body=JSON.stringify(payload);}
  const r=await fetch(endpoint+path,options);let data={};try{data=await r.json();}catch{}if(!r.ok||data.error)throw Error(data.error||'HTTP '+r.status);return data;}
 const uuid=()=>{if(typeof crypto.randomUUID==='function')return crypto.randomUUID();
  if(typeof crypto.getRandomValues!=='function')throw Error('Secure cryptographic request ID unavailable');
  const b=crypto.getRandomValues(new Uint8Array(16));b[6]=b[6]&15|64;b[8]=b[8]&63|128;
  const h=[...b].map(v=>v.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
 };
 const eid=()=>`v707-${uuid()}`;
 const selectedSymbol=()=>by('symbol')?.value||'BTC';
 const selectedInterval=()=>document.querySelector('[data-tf].active')?.dataset.tf||'5m';
 const feed=(message,error=false)=>{const el=by('agentFeedback');if(!el)return;el.textContent=message;el.classList.toggle('error',error);};
 function box(author,body,meta,isOwner=false){const el=document.createElement('article');el.className='chatBubble'+(isOwner?' owner':'');
  const header=document.createElement('div');header.className='bubbleMeta';const title=document.createElement('span');title.textContent=author;const detail=document.createElement('small');detail.textContent=meta||'';
  header.append(title,detail);const content=document.createElement('div');content.className='bubbleText';content.textContent=body;el.append(header,content);return el;}
 function render(state){const list=by('agentMessages');if(!list)return;const turns=state.turns||[],jobs=state.jobs||[];
  const key=JSON.stringify([turns.map(x=>x.id),jobs.map(x=>[x.id,x.status,x.error,x.orderId])]);if(key!==lastTurnDigest){lastTurnDigest=key;const bottom=list.scrollTop+list.clientHeight>=list.scrollHeight-60;
   const fragment=document.createDocumentFragment();if(!turns.length){const blank=document.createElement('div');blank.className='emptyThread';blank.textContent='Direct desk conversation · select an agent, type your question, then approve the model request. No fictional order without separate trade authorisation.';fragment.append(blank);}
   for(const t of turns){const owner=t.role==='owner';fragment.append(box(t.agent||'Agent',t.content,(owner?'Owner instruction':'Hermes completion '+(t.receiptId||'unverified')).slice(0,100),owner));}
   for(const j of jobs.slice(0,5).reverse())if(!['COMPLETE','PAPER_FILLED','PAPER_PENDING','NO_TRADE','BLOCKED'].includes(j.status))fragment.append(box('Execution status',`${j.kind} · ${j.status}${j.error?'\n'+j.error:''}`,'Recorded state · no assumed model answer'));
   list.replaceChildren(fragment);if(bottom||submitting)list.scrollTop=list.scrollHeight;
  }
  const configured=!!state.hermesConfigured;const indicator=by('agentLink');indicator.className='hermesIndicator '+(configured?'ready':'offline');
  text(indicator,configured?'HERMES CONFIGURED · RECEIPT REQUIRED':'HERMES NOT CONFIGURED');
  if(state.activeJobId){text(by('agentSendText'),'Hermes request underway…');by('agentSend').disabled=true;}
  else{by('agentSend').disabled=submitting; text(by('agentSendText'),mode==='ASK'?'Send question':'Authorise paper mandate');}
  if(seenJob){const j=jobs.find(x=>x.id===seenJob);if(j){const message=j.status==='PAPER_FILLED'?`Agent paper order ${j.orderId} recorded. Open positions and orders to inspect provenance.`:
   j.status==='NEEDS_REVIEW'?`Execution needs review: ${j.error||'Hermes result unknown'}. No automatic retry.`:
   j.status==='BLOCKED'||j.status==='NO_TRADE'?`Agent declined paper trade: ${j.review?.reason||j.proposal?.reason||'See saved transcript'}`:
   j.status==='COMPLETE'?'Hermes response saved in conversation.':
   j.status==='RUNNING'?'Waiting for real completed Hermes responses…':`Recorded status: ${j.status}`;
   feed(message,j.status==='NEEDS_REVIEW');if(!['RUNNING','ORDER_SUBMITTING'].includes(j.status)){seenJob=null;}
  }}
 }
 async function refresh(){if(busy)return;busy=true;try{const state=await request('/state');render(state);}catch(err){feed('Desk status unavailable: '+err.message,true);}finally{busy=false;}}
 function setMode(next){mode=next;const ask=mode==='ASK';by('chatTabAsk').classList.toggle('active',ask);by('chatTabTrade').classList.toggle('active',!ask);
  by('chatTabAsk').setAttribute('aria-selected',String(ask));by('chatTabTrade').setAttribute('aria-selected',String(!ask));
  by('agentPick').hidden=!ask;by('mandateControls').hidden=ask;by('agentConsent').checked=false;
  text(by('consentText'),ask?'Authorise one potentially paid Hermes reply for each selected participant. Chat answers do not place paper orders.':'Legacy workflow: AUTHORISE ONE PAPER TRADE IF APPROVED (archived, not the board-order path).');
  text(by('chatModeDetail'),ask?'Ask G-Dragon about any open trade using the actual ledger P&L and position context. Board orders use CEO directives and deterministic checks.':'Historical mandate only; use CEO board orders below.');
  text(by('agentSendText'),ask?'Send question':'Authorise paper mandate');
 }
 async function context(){const url='/context?symbol='+encodeURIComponent(selectedSymbol())+'&interval='+encodeURIComponent(selectedInterval())+(focusedPositionId?'&focusPositionId='+encodeURIComponent(focusedPositionId):'');
  const value=await request(url);lastContext=value;
  text(by('chatPageContext'),`Server context · ${value.quote.status==='VERIFIED_PUBLIC_SNAPSHOT'?'MARKET OBSERVED':'PRICE UNAVAILABLE'} · ${value.modeB.positions.length} active derivatives · ${value.modeA.positions?.length||0} original-account positions`);
  return value;
 }
 by('chatTabAsk').addEventListener('click',()=>setMode('ASK'));
 // Historical two-Hermes mandate code retained in the archive for existing journals.
 // The primary ONE DESK order route now uses the board's Dimon-only instruction.
 by('chatTabTrade').hidden=true;
 by('reviewAllWithDimon').addEventListener('click',()=>void askDimonForPosition(null,null));
 by('showDeskContext').addEventListener('click',async()=>{try{const c=await context();const summary={observed:c.capturedAt,selectedSymbol:c.selectedSymbol,quote:c.quote,technicals:c.technicals,
  derivativesAccount:{balanceUsd:c.modeB.balanceUsd,equityUsd:c.modeB.equityUsd,unrealizedUsd:c.modeB.unrealizedUsd,positions:c.modeB.positions,orders:c.modeB.orders},
  originalAccount:{balanceUsd:c.modeA.balanceUsd,equityUsd:c.modeA.equityUsd,unrealizedUsd:c.modeA.unrealizedUsd,positions:c.modeA.positions},limitations:c.sourcePolicy};
  const el=box('Verified server-side page context',JSON.stringify(summary,null,2),'Read-only snapshot · no AI call');const list=by('agentMessages');list.append(el);list.scrollTop=list.scrollHeight;
 }catch(err){feed('Cannot inspect current data: '+err.message,true);}});
 // v8.5.2: A position's Ask Dimon control must actually send ONE real Hermes request.
 // Previously it merely filled the textarea, leaving the Owner with a non-working button.
 async function askDimonForPosition(positionId,positionSymbol){
  setMode('ASK');by('agentTarget').value='Dimon';focusedPositionId=positionId;
  if(positionSymbol&&[...by('symbol').options].some(o=>o.value===positionSymbol))by('symbol').value=positionSymbol;
  const question=positionId?`Dimon, review active paper position ${positionId} specifically. Using the current authoritative paper ledger, report its correct account, manual or institutional opening authority, entry, current provisional unrealized P&L, margin, stop/target zones, latest verified market timestamp, original research if available, and a HOLD/REDUCE/CLOSE/REASSESS recommendation with reasons. This is an information request, not an order.`:`Dimon, provide a current recorded review of ALL open positions across BOTH independent fictional accounts, including position identifiers, manual or institutional provenance, provisional P&L, exposure, margin, stops/targets, relevant fresh evidence and highest-priority risks. State HOLD/REDUCE/CLOSE/REASSESS considerations for each. This is not an execution request.`;
  by('agentInput').value=question;
  by('agentInput').focus();document.querySelector('.deskchat')?.scrollIntoView({block:'nearest',behavior:'smooth'});
  if(!confirm(`Ask G-Dragon to review ${positionId?'position '+positionId:'both paper accounts'} now? This authorises ONE potentially paid genuine Hermes model request. No fictional or real order will be placed.`)){
   feed('Dimon question prepared but NOT SENT. You can manually authorise it in the chat below.');return;
  }
  if(submitting)return feed('Another Hermes request is already being dispatched.',true);
  submitting=true;by('agentSend').disabled=true;
  try{
   const job=await request('/message',{clientRequestId:eid(),agent:'Dimon',text:question,
    approval:'AUTHORISE THIS CHAT MODEL COST',symbol:selectedSymbol(),interval:selectedInterval(),focusPositionId:positionId});
   seenJob=job.id;by('agentConsent').checked=false;feed(`Dimon request ${job.status}. Awaiting an authentic Hermes response and saved receipt; no paper order submitted.`);
   await refresh();
  }catch(error){feed('Dimon review NOT sent/completed: '+error.message,true);}
  finally{submitting=false;await refresh();}
 }
 document.getElementById('positions')?.addEventListener('click',e=>{const button=e.target.closest('[data-review-position]');if(!button)return;
  void askDimonForPosition(button.dataset.reviewPosition,button.dataset.reviewSymbol);});
 by('symbol').addEventListener('change',()=>{focusedPositionId=null;text(by('chatMarket'),selectedSymbol()+'-PERP');void context().catch(()=>{});});
 by('agentCommandForm').addEventListener('submit',async e=>{e.preventDefault();if(submitting)return;
  const content=by('agentInput').value.trim();if(content.length<4){feed('Enter a substantive question or instruction.',true);return;}
  if(!by('agentConsent').checked){feed('Tick the explicit model-cost and paper-order approval checkbox.',true);return;}
  const id=eid();let payload,path;
  if(mode==='ASK'){
   path='/message';payload={clientRequestId:id,agent:by('agentTarget').value,text:content,approval:'AUTHORISE THIS CHAT MODEL COST',symbol:selectedSymbol(),interval:selectedInterval(),focusPositionId:focusedPositionId};
  }else{
   path='/mandate';payload={clientRequestId:id,text:content,symbol:selectedSymbol(),maxNotionalUsd:Number(by('mandateNotional').value),maxLeverage:Number(by('mandateLeverage').value),
    mode:'MODE_B_DERIVATIVES',modelApproval:'AUTHORISE TWO HERMES MODEL CALLS',paperApproval:'AUTHORISE ONE PAPER TRADE IF APPROVED'};
   if(!confirm(`AUTHORISE TWO potentially paid Hermes calls and, only after approval and risk checks, ONE fictional ${selectedSymbol()} derivatives order up to $${payload.maxNotionalUsd} at ${payload.maxLeverage}×? There will be NO live exchange order.`))return;
  }
  submitting=true;by('agentSend').disabled=true;try{const j=await request(path,payload);seenJob=j.id;by('agentInput').value='';by('agentConsent').checked=false;focusedPositionId=null;
   feed(`Request ${j.status} · ${j.possiblePaidCalls} possible paid Hermes calls. Model replies will appear only after recorded completion.`);await refresh();
  }catch(err){feed('Request NOT accepted: '+err.message,true);}
  finally{submitting=false;await refresh();}
 });
 by('agentAudit').addEventListener('click',async()=>{try{const a=await request('/audit');const row=box('Durable local desk audit',JSON.stringify({jobs:a.jobs?.slice(-8),lastEvents:a.events?.slice(-15),journalDigest:a.digest},null,2),'Raw recorded statuses · no fabricated completions');const root=by('agentMessages');root.append(row);root.scrollTop=root.scrollHeight;
  }catch(err){feed('Audit unavailable: '+err.message,true);}});
 setMode('ASK');void context().catch(()=>{});void refresh();const tick=setInterval(()=>{void refresh();},3000);window.addEventListener('beforeunload',()=>clearInterval(tick));
})();
