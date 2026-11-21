'use strict';
/** Read-only preflight; no paid Hermes submissions and no trading permissions. */
const crypto=require('node:crypto');
const url='http://127.0.0.1:3020';
async function request(p){const r=await fetch(url+p,{signal:AbortSignal.timeout(9000),headers:{Accept:'application/json'}});if(!r.ok)throw Error(p+': HTTP '+r.status);return r.json();}
(async()=>{const report={release:'v7.0.3',mode:'READ_ONLY_WINDOWS_PREFLIGHT',observedAt:new Date().toISOString(),providerModelsCalled:0,brokerOrders:0,checks:[],pending:['Real verified market-data retrieval','32 real Hermes completions','Authenticated Meridian and Circuit paper-review approvals','Real private-history migration','Long-term forecast settlement']};
 function record(name,pass,details){report.checks.push({name,status:pass?'PASS':'FAIL',details});}
 try{
  const s=await request('/api/v703/status');record('trade-integrity endpoint',s.version==='7.0.3',s.version);
  record('fictional margin account',s.paper?.balanceUsd!=null&&s.paper?.equityUsd!=null&&s.paper?.marginMode==='CROSS',s.paper);
  record('deterministic ledger reconciliation',s.ledgerReconciliation?.status==='RECONCILED',s.ledgerReconciliation);
  record('broker live execution',s.realTrading==='DISABLED',s.realTrading);
  const intelligence=await request('/api/v70/status');record('committee available',Array.isArray(intelligence.recent),{recent:Math.min(intelligence.recent.length,100),error:intelligence.error});
  const terminal=await request('/api/terminal-v691/status');record('paper only terminal',terminal.exchangeExecution==='DISABLED'&&terminal.paper?.marginMode==='CROSS',{exchangeExecution:terminal.exchangeExecution,marginMode:terminal.paper?.marginMode});
 }catch(e){record('http_readonly_preflight',false,String(e.message||e));}
 report.checksum=crypto.createHash('sha256').update(JSON.stringify(report.checks)).digest('hex');console.log(JSON.stringify(report,null,2));
 if(report.checks.some(x=>x.status==='FAIL'))process.exitCode=1;
})().catch(e=>{console.error('WINDOWS_PREFLIGHT_FAILED:',e.message);process.exitCode=1;});
