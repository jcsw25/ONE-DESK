'use strict';
(()=>{
 const status=document.querySelector('#gdBoardStatus'),book=document.querySelector('#gdBoardBook');
 let busy=false;
 function table(title,headers,rows){
  const section=document.createElement('section'),h=document.createElement('h3');h.textContent=title;section.append(h);
  if(!rows.length){const p=document.createElement('p');p.textContent='No records.';section.append(p);return section;}
  const t=document.createElement('table');
  for(const [index,row] of [headers,...rows].entries()){
   const tr=t.insertRow();for(const value of row){const cell=document.createElement(index?'td':'th');cell.textContent=value??'—';tr.append(cell);}
  }section.append(t);return section;
 }
 async function refresh(){if(busy||document.hidden)return;busy=true;try{
  const res=await fetch('/api/paper-desk-v62/status',{cache:'no-store'});if(!res.ok)throw Error('Status unavailable');
  const x=await res.json();if(x.error)throw Error(x.error);
  for(const [id,value] of Object.entries({flightOpen:x.metrics.open,flightExposure:x.metrics.openNotional,flightPnl:x.metrics.unrealizedNetUsd,flightCapacity:x.metrics.budgetRemaining})){
   const field=document.getElementById(id);if(field)field.textContent=Number.isFinite(value)?value.toLocaleString(undefined,{maximumFractionDigits:2}):'—';
  }
  status.textContent='Prospective paper account · '+x.status+' · updated '+new Date().toLocaleTimeString();
  book.replaceChildren(table('Board positions',['Market','Direction','Status','Entry','Target','Stop','Quantity','Notional USD','Opened','Exit deadline','Latest mark','Net P&L USD','Exit price','Exit reason','Closed','Price source','Latest quote time','Order authority','Rationale','Meeting'],
   x.trades.map(t=>[t.symbol,t.direction,t.status,t.entryPrice,t.takeProfit,t.stopLoss,t.quantity,t.notional,t.openedAt,t.expiresAt,t.mark?.markPrice,t.realizedNetUsd??t.mark?.unrealizedNetUsd,t.exitPrice,t.closeReason,t.closedAt,t.source,t.mark?.markAt,t.orderAuthority==='OWNER_SINGLE_PAPER_TICKET'?'Owner ticket':'CEO paper plan',t.ownerTerms?.rationale??t.ceoTerms?.rationale,t.meetingId])),
   table('Order queue',['Market','Direction','Stage','Blocker','Meeting'],x.offers.map(o=>[o.symbol,o.direction,o.status,o.error,o.meetingId])));
 }catch(e){status.textContent='Board ledger unavailable · '+e.message+'. Any displayed records are from the last successful refresh.';}finally{busy=false;}}
 refresh();setInterval(refresh,15000);
})();
