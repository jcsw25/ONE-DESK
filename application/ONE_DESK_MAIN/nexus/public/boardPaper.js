'use strict';
(() => {
 const panel=document.createElement('section');panel.className='board-voting paper-board';
 document.getElementById('meeting-room').nextElementSibling.after(panel);
 const money=x=>Number.isFinite(x)?new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(x):'—';
 const time=x=>x?new Date(x).toLocaleString('en-AU',{timeZone:'Australia/Sydney'}):'—';
 window.addEventListener('solar-meeting-state',({detail})=>{
  const book=detail.paper;panel.replaceChildren();
  const add=(tag,text,parent=panel)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
  add('h3',book?.executionEnabled===false?'Preserved paper ledger · execution paused':'Elon & Dalio · paper-trading accountability');
  if(!book){add('p','Waiting for the paper ledger. No live orders are enabled.');return;}
  add('p',book.executionEnabled===false?'RECOMMENDATION ONLY · Real, forward and automated paper execution OFF. Historical records preserved; deadline scoring paused.':'PAPER ONLY · Real trading OFF · Deadline: '+time(book.deadline)+' AEDT');
  add('p',book.policy);
  for(const [name,account] of Object.entries(book.accounts)){
   const own=book.trades.filter(t=>t.agent===name),wins=own.filter(t=>t.pnl?.netPnl>0).length;
   add('h4',name+' · '+account.status.toUpperCase()+' · '+wins+' / '+own.length+' currently positive (first 10 count)');
   add('p','Equity '+money(account.equity)+' · Realized net '+money(account.realized)+' · Open net '+money(account.unrealized)+' · Available margin '+money(account.availableMargin));
   if(account.evaluation)add('p','Deadline result: '+account.evaluation.result+' · '+account.evaluation.wins+'/5 required profitable trades · '+account.evaluation.missing+' without usable deadline evidence');
  }
  const wrap=add('div','');wrap.style.overflowX='auto';const table=add('table','',wrap);table.style.width='100%';
  const head=add('tr','',add('thead','',table));for(const label of ['Agent / asset','Direction / status','Entry / opened','Margin / notional / units','Leverage','TP / SL','Mark / exit','Net P&L','Costs / quote status'])add('th',label,head);
  const body=add('tbody','',table);
  for(const t of book.trades){const row=add('tr','',body);const costs=t.pnl.entryFee+t.pnl.exitFee+t.pnl.holdingCost;
   const cells=[t.agent+' · '+t.symbol,t.direction+' · '+t.status,money(t.entry)+' · '+time(t.openedAt),money(t.margin)+' / '+money(t.notional)+' / '+t.quantity.toFixed(6),t.leverage+'x',money(t.takeProfit)+' / '+money(t.stopLoss),money(t.status==='closed'?t.exit:t.pnl.mark),money(t.pnl.netPnl),money(costs)+' · '+(t.quoteError||t.exitReason||('Quote '+time(t.lastQuoteAt)))];
   cells.forEach(value=>add('td',value,row));row.children[7].style.color=t.pnl.netPnl>0?'#72dca3':'#ff9b9b';
  }
  if(!book.trades.length)add('p','No paper fills yet. Model proposals require a valid trade plan and a fresh market quote; no trades are fabricated to fill the table.');
  const proposals=add('details','');add('summary','Proposal audit log · '+book.proposals.length+' records',proposals);
  for(const p of book.proposals.slice().reverse().slice(0,50))add('p',time(p.at)+' · '+p.agent+' · '+(p.proposal?.direction||'')+' '+(p.proposal?.symbol||'')+' · '+p.status+' · '+(p.error||p.reason),proposals);
  const assumptions=add('details','');add('summary','Paper accounting and execution assumptions',assumptions);
  add('p','US$10,000 initial equity each. Maximum US$1,000 margin per trade. Synthetic 10–25x leverage. '+book.assumptions.feePerSidePct+'% fees and '+book.assumptions.slippagePerSidePct+'% slippage per side; '+book.assumptions.holdingPerDayPct+'% of notional per day holding charge. These are simulation assumptions, not live broker costs.',assumptions);
  add('p',book.assumptions.execution+' Open net P&L includes estimated exit costs. Quotes are polled every 30 seconds while the server runs. The deadline evaluator also requires the server to be running; a restart evaluates saved deadline evidence.',assumptions);
 });
})();
