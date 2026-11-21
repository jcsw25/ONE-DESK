'use strict';
/** Read-only live localhost smoke checks. No Hermes prompts and no paper orders. */
const origin='http://127.0.0.1:3020';
async function get(path){const resp=await fetch(origin+path,{headers:{Accept:'application/json'},signal:AbortSignal.timeout(9000),redirect:'error'});
 const raw=await resp.text();let body;try{body=JSON.parse(raw)}catch{throw Error(path+': NOT_JSON response '+resp.status)}
 if(!resp.ok||body.error)throw Error(path+': '+(body.error||resp.status));return body;}
(async()=>{
 const [s,a,b,agent,alpha]=await Promise.all([get('/api/portfolio-supervision-v709/state'),
 get('/api/terminal-v691/status'),get('/api/derivatives-v704/status'),get('/api/trading-agent-chat-v707/state'),get('/api/alpha-v708/overview')]);
 if(s.release!=='7.0.9'||!Array.isArray(s.mandates)||!Array.isArray(s.reviews)||!Array.isArray(s.accounts)||s.accounts.length!==2)throw Error('V709_SUPERVISION_RESPONSE_INVALID');
 if(b.exchangeOrders!=='DISABLED'||agent.exchangeExecution!=='DISABLED'||s.noBrokerExecution!==true)throw Error('LIVE_BROKER_NOT_DISABLED');
 if(!Array.isArray(a.paper.positions)||!Array.isArray(b.paper.positions)||!Array.isArray(alpha.strategies))throw Error('PAPER_OR_RESEARCH_ARCHIVES_MISSING');
 console.log('PASS: actual local server responds to v7.0.9 supervision, original paper account, derivatives paper account and Alpha archives.');
 console.log('PASS: no broker execution claimed; 2 separately reported accounts.');
 console.log('MODE A:',JSON.stringify({balance:a.paper.balanceUsd,positions:a.paper.positions.length}));
 console.log('MODE B:',JSON.stringify({balance:b.paper.balanceUsd,positions:b.paper.positions.length}));
 console.log('HERMES configured:',s.modelConfigured,'(configuration is NOT an authenticated completion)');
 console.log('PENDING: actual Hermes calls, new browser click actions, real market provider, agent-supervised paper reduction/close, full committee and historical migration review.');
})().catch(e=>{console.error('v7.0.9 READ-ONLY WINDOWS ACCEPTANCE FAILED: '+e.message);process.exitCode=1;});
