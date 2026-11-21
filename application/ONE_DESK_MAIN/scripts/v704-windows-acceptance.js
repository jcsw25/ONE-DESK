'use strict';
/** Read-only, real service/provenance preflight; no model calls, no trading. */
const HOST='http://127.0.0.1:3020';
async function main(){
 const list=[['Current account state','/api/derivatives-v704/status'],['Real public perpetual snapshot','/api/derivatives-v704/quote/BTC'],
  ['Completed candles','/api/derivatives-v704/candles/BTC?interval=1m'],['Independent account audit','/api/derivatives-v704/audit']];
 let fail=0;
 for(const [label,endpoint] of list){
  try{const r=await fetch(HOST+endpoint,{signal:AbortSignal.timeout(13000)});const data=await r.json();if(!r.ok||data?.error)throw Error(data?.error||'HTTP '+r.status);
   if(endpoint.includes('/quote/')&&!(data.marketType==='PERPETUAL'&&data.provider==='Hyperliquid public perpetuals'&&Number.isFinite(data.markPx)&&data.status==='OBSERVED_PUBLIC_PERP_SNAPSHOT'))throw Error('Provider origin/mark unverified');
   if(endpoint.includes('/candles/')&&!(Array.isArray(data.bars)&&data.bars.length&&data.marketType==='PERPETUAL'))throw Error('No closed perpetual candles');
   if(endpoint.endsWith('audit')&&data.reconciliation.status!=='RECONCILED')throw Error('Financial ledger not reconciled');
   console.log('PASS',label);
  }catch(err){fail++;console.log('PENDING / FAIL',label,err.message);}
 }
 console.log('Actual Windows/Hermes model workflow NOT verified here. No paid requests or financial orders sent.');
 if(fail)process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
