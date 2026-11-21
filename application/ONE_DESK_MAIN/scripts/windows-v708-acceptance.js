'use strict';
/** Read-only localhost acceptance. Absolutely no trading or paid Hermes calls. */
const origin='http://127.0.0.1:3020';
async function get(route){const r=await fetch(origin+route,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(9000),redirect:'error'});
 const text=await r.text();let json;try{json=JSON.parse(text);}catch{throw Error(route+': expected actual JSON response, status '+r.status);}
 if(!r.ok||json.error)throw Error(route+': '+(json.error||r.status));return json;}
(async()=>{
 const [alpha,verify,quant,modeB,chat]=await Promise.all([
  get('/api/alpha-v708/overview'),get('/api/alpha-v708/verify'),get('/api/quant-v4'),
  get('/api/derivatives-v704/status'),get('/api/trading-agent-chat-v707/state')]);
 if(alpha.mode!=='RESEARCH_AND_PROSPECTIVE_SHADOW_ONLY'||!verify.counts||!Array.isArray(alpha.strategies))throw Error('ALPHA_RESEARCH_GATE');
 if(modeB.exchangeOrders!=='DISABLED'||chat.exchangeExecution!=='DISABLED'||!chat.paperOnly)throw Error('BROKER_ORDER_DISABLED_GATE');
 if(!Array.isArray(quant.datasets)||!Array.isArray(modeB.paper.positions)||!Array.isArray(modeB.paper.orders))throw Error('RESEARCH_OR_PAPER_SHAPES');
 console.log('PASS local HTTP and alpha archive hash-readback');
 console.log('PASS Mode B existing paper history available (no changes)');
 console.log('PASS desk chat state available (configuration is NOT Hermes live completion)');
 console.log('Strategy records:',alpha.strategies.length,'datasets:',quant.datasets.length,'experiments:',alpha.experiments.length);
 console.log('PENDING: actual browser click audit; live provider, real Hermes, prospective shadow outcomes, historical financial migration comparison.');
})().catch(e=>{console.error('v7.0.8 LIVE READ-ONLY ACCEPTANCE FAILED: '+e.message);process.exitCode=1;});
