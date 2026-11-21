'use strict';
/* v7.0.5 legacy API /review and /paper remain accessible for historical compatibility; primary route is CEO /dimon-directive and /dimon-paper. No frontend-invented trades. */
(()=>{const $=id=>document.getElementById(id),api='/api/v705';let candidates=[],selected=null,selectedAudit=null;
 const money=n=>Number.isFinite(Number(n))?'$'+Number(n).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2}):'—';
 const msg=(s,error=false)=>{const el=$('toast');el.textContent=String(s);el.classList.toggle('error',error)};
 async function request(url,body){const options=body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{};
  const r=await fetch(url,options);let x;try{x=await r.json();}catch{throw Error('Server returned non-JSON response ('+r.status+')');}
  if(!r.ok||x?.error)throw Error(x?.error||'HTTP '+r.status);return x;}
 const button=async(b,fn)=>{b.disabled=true;try{await fn()}catch(e){msg(e.message,true)}finally{await refresh().catch(()=>{});if(['refresh','perfRefresh','create','probeMarket'].includes(b.id))b.disabled=false;}};
 function showAccounts(a){if(!a)return;const s=a.modeA,d=a.modeB;$('spotCash').textContent=money(s?.balanceUsd);$('spotDetail').textContent=s?'Account separate · '+(s.enabled?'PAPER ON':'PAPER OFF')+' · Equity '+money(s.equityUsd):'Original account status unavailable';
  $('perpCash').textContent=money(d?.balanceUsd);$('perpDetail').textContent=d?((d.enabled?'Paper enabled':'Paper disabled')+' · Equity '+money(d.equityUsd)+' · Available margin '+money(d.availableMarginUsd)):'Derivatives account status unavailable';
  $('ledger').textContent=d?.riskHalt?'RISK HALT':(d?'PAPER ONLY':'UNVERIFIED');$('ledgerDetail').textContent='Provisional settlement · '+(d?.riskHalt?'uncertain price path':'no combined-account totals');}
 function showReadiness(r){const items=Object.entries(r||{}).filter(([k,v])=>v&&typeof v==='object'&&v.status);
  $('readiness').replaceChildren(...items.map(([k,v])=>{const el=document.createElement('div');el.className='check';
   const title=document.createElement('strong');title.textContent=k.replace(/([A-Z])/g,' $1').toUpperCase();const state=document.createElement('div');state.className='state '+v.status;state.textContent=v.status;
   const desc=document.createElement('span');desc.textContent=v.check||v.error||'';el.append(title,state,desc);return el;}));}
 function showPerformance(p){const rows=[['RESEARCH / FORECASTS',`Forecasts ${p.research?.forecastTotal??'unavailable'} · settled ${p.research?.settled??'unavailable'}`],
 ['DECISION QUALITY',`Candidates ${p.decisionQuality?.candidates??0} · Meridian no-trade ${p.decisionQuality?.meridianNoTrade??0} · Circuit blocks ${p.decisionQuality?.circuitBlocked??0}`],
 ['PROVISIONAL PAPER RESULTS',`Confirmed exchange fills: 0 · funding unsettled · hypothetical returns NOT verified`]];
 $('performance').replaceChildren(...rows.map(([title,detail])=>{const el=document.createElement('div');el.className='check';const a=document.createElement('strong'),b=document.createElement('span');a.textContent=title;b.textContent=detail;el.append(a,b);return el;}));}
 async function refreshPerformance(){const x=await request(api+'/performance');showPerformance(x);}
 function showCandidates(){const container=$('candidates');container.replaceChildren();$('candidateTotal').textContent=candidates.length;
  if(!candidates.length){container.textContent='No Mode B research candidates. Create one from a completed v7 meeting.';return;}
  for(const c of candidates){const b=document.createElement('button');b.type='button';b.className='candidate'+(c.id===selected?' active':'');
   const left=document.createElement('span'),t=document.createElement('strong'),d=document.createElement('small'),stat=document.createElement('b');
   t.textContent=c.market+' '+c.direction+' · '+c.confidencePct+'%';d.textContent=c.id+' · '+c.meetingId;t.append();left.append(t,d);stat.textContent=c.status;b.append(left,stat);
   b.addEventListener('click',()=>void select(c.id));container.append(b);}
 }
 async function select(id){selected=id;showCandidates();selectedAudit=null;
  try{selectedAudit=await request(api+'/candidates/'+encodeURIComponent(id)+'/audit');const a=selectedAudit;$('selectedStatus').textContent=a.status;
   $('selectedInfo').replaceChildren();const head=document.createElement('strong');head.textContent=a.candidate.market+' '+a.candidate.direction+' · '+a.candidate.confidencePct+'% subjective conviction';
   const notes=document.createElement('div');notes.textContent='Meeting '+a.candidate.meetingId+' · '+a.candidate.mode+' · '+(a.orderId?'Paper order '+a.orderId:'No paper order')+' · '+a.reviews.length+' authenticated/app-observed review receipts';
   $('selectedInfo').append(head,notes);$('auditDetail').textContent=JSON.stringify({status:a.status,candidate:a.candidate,plan:a.plan,circuit:a.circuit,reviews:a.reviews.map(x=>({agent:x.agent,receipt:x.receipt,sha256:x.replySha256})),orders:a.orders,financialEvents:a.financialEvents,ledgerReconciliation:a.ledgerReconciliation},null,2);
   $('review').disabled=a.status!=='READY';$('paper').disabled=!['CEO_ORDER_READY','RISK_APPROVED'].includes(a.status);$('reconcile').disabled=!['ORDER_SUBMITTING','NEEDS_REVIEW','PAPER_PENDING','PAPER_FILLED'].includes(a.status);$('export').disabled=false;
  }catch(e){msg(e.message,true);$('selectedStatus').textContent='ERROR';['review','paper','reconcile','export'].forEach(x=>$(x).disabled=true);}
 }
 async function refresh(){const x=await request(api+'/status');$('state').textContent='LOCAL · '+(x.readiness?.account?.status||'UNVERIFIED');showAccounts(x.accounts);showReadiness(x.readiness);candidates=x.candidates||[];showCandidates();
  if(selected&&candidates.some(c=>c.id===selected))await select(selected);else{selected=null;selectedAudit=null;['review','paper','reconcile','export'].forEach(x=>$(x).disabled=true);$('selectedStatus').textContent='NONE SELECTED';$('selectedInfo').textContent='Select an evidence-backed Mode B candidate to inspect approvals.';$('auditDetail').textContent='Select a candidate to inspect the saved audit.';}}
 $('refresh').addEventListener('click',()=>button($('refresh'),async()=>{await refresh();msg('Actual local source-of-record statuses refreshed.')}));
 $('perfRefresh').addEventListener('click',()=>button($('perfRefresh'),async()=>{await refreshPerformance();msg('Read-only research/decision/paper performance summary refreshed.')}));
 $('create').addEventListener('click',()=>button($('create'),async()=>{const meetingId=$('meeting').value.trim(),mode=$('mode').value;if(!meetingId)throw Error('Enter a completed committee meeting ID');
  if(!window.confirm('Create a research candidate for '+mode+'? This does NOT call Hermes or place an order.'))return;
  const result=await request(api+'/candidates',{meetingId,mode,approval:'CREATE V705 RESEARCH CANDIDATE'});
  if(mode==='MODE_A_SPOT'){msg('Mode A candidate saved using the original v7.0.3 bridge. Open Legacy Bridge to manage it.');return;}
  selected=result.original?.id||null;msg('Mode B source-backed candidate recorded. No model calls or trades submitted.');}));
 $('review').addEventListener('click',()=>button($('review'),async()=>{if(!selected)throw Error('Select candidate');if(!window.confirm('Authorise ONE potentially paid genuine Dimon CEO order directive? Meridian/Circuit approval calls are not required; this step cannot place a paper order.'))return;
  const r=await request(api+'/candidates/'+encodeURIComponent(selected)+'/dimon-directive',{approval:'AUTHORISE ONE DIMON HERMES ORDER CALL',mode:'MODE_B_DERIVATIVES'});msg('Dimon instruction '+r.status+'. Watch progress; uncertain calls will not be automatically retried.');}));
 $('paper').addEventListener('click',()=>button($('paper'),async()=>{if(!selected)throw Error('Select candidate');if(!window.confirm('Separately AUTHORISE one FICTITIOUS Mode B derivatives paper order (never a real exchange order)?'))return;
  const r=await request(api+'/candidates/'+encodeURIComponent(selected)+'/dimon-paper',{approval:'AUTHORISE ONE DIMON DIRECTED PAPER ORDER',mode:'MODE_B_DERIVATIVES'});msg('Paper order operation: '+r.status+'. Audit the journal; results are hypothetical.');}));
 $('reconcile').addEventListener('click',()=>button($('reconcile'),async()=>{if(!selected)throw Error('Select candidate');const r=await request(api+'/candidates/'+encodeURIComponent(selected)+'/reconcile',{approval:'RECONCILE V705 NO MODEL OR PAPER CALLS'});msg('Reconciled from durable ledger. Status: '+r.status+'. No models or orders dispatched.');}));
 $('export').addEventListener('click',()=>{if(!selectedAudit)return;const blob=new Blob([JSON.stringify(selectedAudit,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='luna-v705-execution-audit-'+selected+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 $('probeMarket').addEventListener('click',()=>button($('probeMarket'),async()=>{const r=await request(api+'/probe-market/BTC',{});msg('Actual read-only BTC provider validation: '+r.status+(r.error?' — '+r.error:''),r.status!=='READY');}));
 refresh().catch(e=>msg('Unable to connect to Luna Desk v7.0.5 backend: '+e.message,true));
 refreshPerformance().catch(e=>msg('Financial/research performance not available: '+e.message,true));
 const interval=setInterval(()=>{if(document.visibilityState==='visible')refresh().catch(()=>{});},12000);window.addEventListener('pagehide',()=>clearInterval(interval),{once:true});
})();
