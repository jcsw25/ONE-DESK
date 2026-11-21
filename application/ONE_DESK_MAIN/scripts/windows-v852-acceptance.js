// ONE DESK v8.5.2 READ-ONLY acceptance. Does not invoke Hermes or submit a paper order.
'use strict';
const http=require('node:http');
const root='http://127.0.0.1:3020';
function get(p){return new Promise((resolve,reject)=>{const req=http.get(root+p,{timeout:5000},res=>{const chunks=[];res.on('data',d=>chunks.push(d));res.on('end',()=>resolve({code:res.statusCode,body:Buffer.concat(chunks).toString('utf8')}));});req.on('timeout',()=>req.destroy(Error('TIMEOUT '+p)));req.on('error',reject);});}
(async()=>{
 const paths=['/one-desk.html','/derivatives-terminal-v704.html?embed=one-desk','/derivatives-terminal-v704.js','/trading-desk-v707.js','/ceo-board-orders-v852.js?v=852',
 '/api/v705/status','/api/v705/candidates','/api/trading-agent-chat-v707/state','/api/derivatives-v704/status','/api/v810/diagnostics'];
 const results={};for(const p of paths){const r=await get(p);if(r.code!==200)throw Error('HTTP '+r.code+' '+p);results[p]=r.body;console.log('PASS GET',p);}
 if(!results['/derivatives-terminal-v704.html?embed=one-desk'].includes('ceoBoardOrders')||!results['/derivatives-terminal-v704.html?embed=one-desk'].includes('Ask Dimon'))throw Error('CEO_DESK_CONTROLS_NOT_SERVED');
 if(!results['/ceo-board-orders-v852.js?v=852'].includes('/dimon-directive')||!results['/trading-desk-v707.js'].includes('async function askDimonForPosition'))throw Error('DIRECT_CEO_DISPATCH_NOT_SERVED');
 const statuses=JSON.parse(results['/api/v705/status']),chat=JSON.parse(results['/api/trading-agent-chat-v707/state']);
 if(statuses.liveExchangeOrders!=='DISABLED'||!statuses.paperOnly||chat.exchangeExecution!=='DISABLED')throw Error('UNEXPECTED_REAL_TRADE_AUTHORITY');
 const accounts=JSON.parse(results['/api/derivatives-v704/status']);if(!accounts.paper||!Array.isArray(accounts.paper.orders))throw Error('ACTUAL_PAPER_LEDGER_READER_UNAVAILABLE');
 console.log('PASS: actual local HTTP app exposes CEO order contracts, direct chat handler and fictional ledger state.');
 console.log('PENDING: genuine Dimon Hermes completion, real quote freshness, optional fictional board order, restart persistence, Windows UI interaction.');
})().catch(e=>{console.error('V852_READ_ONLY_WINDOWS_ACCEPTANCE_FAILED',e.message);process.exitCode=1;});
