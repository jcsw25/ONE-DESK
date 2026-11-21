'use strict';
// Actual localhost live endpoint smoke checks: READ ONLY; NO model calls, NO paper orders.
const root='http://127.0.0.1:3020';
async function get(path){const r=await fetch(root+path,{signal:AbortSignal.timeout(9000),headers:{accept:'application/json'}});
 const x=await r.json();if(!r.ok||x.error)throw Error(path+': '+(x.error||r.status));return x;}
(async()=>{
 const [paper,chat]=await Promise.all([get('/api/derivatives-v704/status'),get('/api/trading-agent-chat-v707/state')]);
 if(paper.exchangeOrders!=='DISABLED'||chat.exchangeExecution!=='DISABLED'||!chat.paperOnly)throw Error('NO_EXCHANGE_EXECUTION_GATE_FAILED');
 if(!Array.isArray(paper.paper?.orders)||!Array.isArray(paper.paper?.positions)||!Array.isArray(chat.jobs))throw Error('PAPER_ACCOUNT_OR_CHAT_STATE_INVALID');
 console.log('PASS local server, Mode B paper account, and desk-chat route');
 console.log('Hermes configured:',chat.hermesConfigured,'(configuration is NOT proof of a live model completion)');
 const ctx=await get('/api/trading-agent-chat-v707/context?symbol=BTC&interval=5m');
 if(!ctx.modeB||!ctx.modeA||!ctx.quote?.status)throw Error('SERVER_PAGE_CONTEXT_MISSING');
 console.log('PASS both paper-account contexts and current public-provider state:',ctx.quote.status);
 console.log('Mode B orders:',ctx.modeB.orders.length,'Mode B active positions:',ctx.modeB.positions.length,'Mode A active positions:',ctx.modeA.positions?.length||0);
 console.log('PENDING: actual browser click tests, genuine Hermes responses, paper mandate acceptance and private account migration.');
})().catch(e=>{console.error('READ ONLY ACCEPTANCE FAILED:',e.message);process.exitCode=1});
