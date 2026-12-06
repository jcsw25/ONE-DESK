'use strict';
(()=>{
 const el=id=>document.getElementById(id), form=el('flightForm');
 let meeting=null,sequence=0,placing=false,lastRead=0,knownId=null;
 const fmt=(n,d=4)=>Number.isFinite(n)?n.toLocaleString(undefined,{maximumFractionDigits:d}):'—';
 const stamp=v=>v?new Date(v).toLocaleString():'—';
 function paperSymbol(m){return m?.researchInstrument?m.researchInstrument.paperSymbol:m?.paperMandate?.symbol||(['BTC','ETH','SOL','DOGE','NVDA','SPY'].includes(m?.agenda?.symbol)?m.agenda.symbol:null);}
 function renderTrade(trade){
  const title=document.createElement('h3');title.textContent=trade.symbol+' / '+trade.direction+' · '+trade.status;
  const grid=document.createElement('dl');grid.className='flight-values';
  const values=[['Entry',fmt(trade.entryPrice)],['Take profit',fmt(trade.takeProfit)],['Stop loss',fmt(trade.stopLoss)],['Size USD',fmt(trade.notional,2)],['Units',fmt(trade.quantity,8)],['Mark',fmt(trade.mark?.markPrice)],['Net P&L USD',fmt(trade.realizedNetUsd??trade.mark?.unrealizedNetUsd,2)],['Exit deadline',stamp(trade.expiresAt)],['Opened',stamp(trade.openedAt)],['Quote as of',stamp(trade.mark?.markAt)],['Exit',trade.closeReason||'Watching bracket'],['Price source',trade.source],['Order authority',trade.orderAuthority==='OWNER_SINGLE_PAPER_TICKET'?'Owner ticket':'CEO paper plan'],['Order ID',trade.id]];
  for(const [label,value] of values){const cell=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;cell.append(dt,dd);grid.append(cell);}
  el('flightBook').replaceChildren(title,grid);el('flightTicket').hidden=true;
 }
 async function refresh(){
  const seq=++sequence,m=meeting;lastRead=Date.now();
  if(!m){el('flightStatus').textContent='Select a meeting to view its order.';return;}
  try{const response=await fetch('/api/paper-desk-v62/meeting/'+encodeURIComponent(m.id),{cache:'no-store'});if(!response.ok)throw Error('Paper ledger unavailable');
   const {trade,offer}=await response.json();if(seq!==sequence)return;
   if(trade){renderTrade(trade);el('flightStatus').textContent=trade.lastQuoteError?'Mark update blocked · '+trade.lastQuoteError:'Recorded in the prospective paper account';return;}
   el('flightBook').replaceChildren();const vote=m.turns?.at(-1),eligible=vote?.name==='Dimon'&&vote.vote?.direction&&['complete','needs-review'].includes(m.status);
   el('flightSymbol').textContent=paperSymbol(m)||'Unavailable';
   el('flightTicket').hidden=!!(!paperSymbol(m)||offer||(m.paperMandate&&!m.paperMandate.ownerBracket)||!eligible);
   el('flightStatus').textContent=offer?[offer.symbol,offer.direction,offer.status,offer.error].filter(Boolean).join(' · '):m.tradeCoverageNotice?.reason||m.paperRoutingError||m.error||(m.status==='running'?'Meeting in progress · awaiting its decision':m.paperMandate?'No fill · '+(m.decision?.reason||m.status):'Research meeting · no automatic order. '+(eligible?'G-Dragon recorded '+vote.vote.direction+'. You can place a separate Owner paper ticket below.':'No authenticated closing vote is available.'));
  }catch(e){if(seq===sequence){el('flightStatus').textContent=e.message;el('flightTicket').hidden=true;}}
 }
 document.addEventListener('od:committee-v60-observed',e=>{
  meeting=e.detail.meeting;if(knownId!==meeting?.id){knownId=meeting?.id;el('flightBook').replaceChildren();el('flightTicket').hidden=true;el('flightTicket').open=false;el('flightResult').textContent='';form.elements.credential.value='';form.reset();if(meeting?.paperMandate?.ownerBracket){for(const [k,v] of Object.entries(meeting.paperMandate.ownerBracket))form.elements[k].value=v;}refresh();}
  else if(Date.now()-lastRead>4500)refresh();
 });
 el('flightTicket').hidden=true;
 form.onsubmit=async e=>{e.preventDefault();const m=meeting;if(!m||placing)return;const direction=m.turns.at(-1)?.vote?.direction;
  const data=Object.fromEntries(new FormData(form)),credential=form.elements.credential;delete data.credential;
  try{await meetingAccessGD8.authorize(credential);}catch(err){el('flightResult').textContent=err.message;return;}
  if(!confirm('Place one '+direction+' '+paperSymbol(m)+' paper market order for USD '+data.notionalUsd+' with '+data.stopPct+'% stop, '+data.targetPct+'% target and '+data.holdHours+'h exit?'))return;
  placing=true;form.querySelector('button').disabled=true;form.elements.credential.value='';
  try{for(const k of ['notionalUsd','stopPct','targetPct','holdHours'])data[k]=Number(data[k]);
   const res=await fetch('/api/governance/gd71/meeting-ticket',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,meetingId:m.id,direction,approval:'PLACE ONE MEETING PAPER ORDER'})});
   const tr=await res.json().catch(()=>({}));if(!res.ok){if(res.status===401)meetingAccessGD8.expired();throw Error(tr.error||'Check the Owner credential');}if(meeting?.id===m.id){el('flightResult').textContent='Paper fill recorded · '+tr.id;await refresh();}
  }catch(err){if(meeting?.id===m.id)el('flightResult').textContent=err.message;}finally{placing=false;form.querySelector('button').disabled=false;}
 };
})();
