'use strict';
/** Strictly read-only. No paid Hermes calls, orders, arm/disarm or market probes. */
const http=require('node:http');
const base=process.env.LUNA_ACCEPT_URL||'http://127.0.0.1:3020';
function get(route){return new Promise((resolve,reject)=>{const request=http.get(new URL(route,base),r=>{let body='';r.setEncoding('utf8');r.on('data',chunk=>{body+=chunk;if(body.length>1000000)request.destroy(Error('Response too large'));});r.on('end',()=>resolve({code:r.statusCode,body}));});request.setTimeout(6000,()=>request.destroy(Error('Application timeout')));request.on('error',reject);});}
(async()=>{
 const [page,paper,board,origin,messenger]=await Promise.all([get('/paper-desk-v62.html'),get('/api/paper-desk-v62/status'),get('/api/investment-committee-v60/status'),get('/api/research-pipeline-v61/status'),get('/messaging.html')]);
 if(page.code!==200||!page.body.includes('From the boardroom.'))throw Error('Paper Desk user interface not served by expected version');
 if([paper,board,origin,messenger].some(r=>r.code!==200))throw Error('One or more required routes missing (check old server still using port 3020)');
 const p=JSON.parse(paper.body),c=JSON.parse(board.body),r=JSON.parse(origin.body);
 if(p.version!=='6.2'||c.decisionAuthority!=='Dimon final recorded LONG/SHORT after Rachel synthesis; no real broker execution'||r.version!=='6.1')throw Error('Wrong running server version, expected Luna Desk v6.2');
 if(p.realTrades!==0||p.limits.maxPositionPct!==10||p.limits.fictionalStartingEquity!==100000)throw Error('Unexpected paper risk policy');
 if(!c.pipeline?.enabled||c.rosterSize!==28)throw Error('Canonical committee/pipeline not available');
 console.log('PASS: v6.2 paper dashboard, CEO final authority, research origination and Messenger routes.');
 console.log('Paper desk armed:',p.enabled,'| Hermes attach configured:',p.connected,'| open positions:',p.metrics.open,'| candidates:',p.offers.length);
 console.log('User paper account equity (fictional):',p.metrics.equity,'| real trades:',p.realTrades);
 console.log('Stock quote provider: token required and timestamps must be fresh. Crypto: Coinbase reference feed.');
 console.log('READ-ONLY: NO paid model calls, quote requests, market orders, or paper entries were caused by this test.');
 console.log('PENDING: Actual Windows gateway, live quotes, authorised Meridian/Circuit completions and paper lifecycle.');
})().catch(e=>{console.error('FAIL: '+e.message);process.exitCode=1;});
