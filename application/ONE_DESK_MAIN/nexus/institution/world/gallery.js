'use strict';
const {verifyTrade}=require('../paperVerificationV66');
function createGallery(paper,books=[]){
  let stamp=0,value;
  function read(fresh=false){
    if(!fresh&&value&&Date.now()-stamp<5000)return value;
    const issues=[],rows=[],accounts=[];
    try{
      const b=paper.overview();accounts.push({name:'Prospective paper',status:b.status,performance:b.performance});
      const trades=paper.db?.trades||b.trades;
      for(const t of trades){let verification=null;if(t.status==='CLOSED'){try{verification=verifyTrade(t);}catch{}}
        rows.push({id:t.id,book:'Prospective paper',symbol:t.symbol,side:t.direction,status:t.status,entry:t.entryPrice,exit:t.exitPrice,size:t.notional,quantity:t.quantity,stop:t.stopLoss,target:t.takeProfit,meeting:t.meetingId,thesis:t.ceoTerms?.rationale||t.ownerTerms?.rationale||null,net:t.status==='CLOSED'?t.realizedNetUsd:t.mark?.unrealizedNetUsd,at:t.closedAt||t.openedAt,closeReason:t.closeReason,source:t.source,verification:verification?.status||null});}
    }catch(e){issues.push('Prospective ledger · '+e.message);}
    for(const [name,book] of books){try{
      const b=book.auditLedger(),recon=book.reconcile?.();accounts.push({name,status:b.riskHalt?'Halted':b.enabled?'Armed':'Paused',equity:b.paperEquityUsd,reconciled:recon?.status||null});
      const opened=new Map();for(const e of b.events){const d=e.data||{};if(e.kind==='OPEN')opened.set(d.positionId||d.id,d);
        if(!['CLOSE','REDUCE'].includes(e.kind))continue;const origin=opened.get(d.positionId)||{};
        rows.push({id:name+'-'+(e.hash||e.id||e.seq),book:name,symbol:d.symbol,side:d.side||origin.side,status:'CLOSED',partial:e.kind==='REDUCE',entry:origin.entryPrice??origin.fill,exit:d.fill??d.exitPrice,size:origin.notionalUsd,quantity:d.quantity,stop:origin.stopLoss,target:origin.takeProfit,meeting:d.researchLink?.meetingId,thesis:d.researchLink?.thesis||null,net:d.roundTripNetUsd,at:e.at,closeReason:d.reason,source:b.mode});}
      for(const p of b.positions)rows.push({id:name+'-'+p.id,book:name,symbol:p.symbol,side:p.side,status:'OPEN',entry:p.entryPrice??p.entry,size:p.notionalUsd,quantity:p.quantity,stop:p.stopLoss,target:p.takeProfit,meeting:p.researchLink?.meetingId,thesis:p.researchLink?.thesis||null,net:p.unrealizedNetUsd??p.unrealizedUsd,at:p.openedAt,source:b.mode});
    }catch(e){issues.push(name+' · '+e.message);}}
    const first=accounts.find(a=>a.name==='Prospective paper');
    value={rows:rows.sort((a,b)=>String(b.at||'').localeCompare(String(a.at||''))),accounts,issues,performance:first?.performance||{closed:0,realizedNetUsd:null},status:first?.status||'Unavailable'};stamp=Date.now();return value;
  }return {read};
}
module.exports={createGallery};
