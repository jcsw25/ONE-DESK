'use strict';
/** Actual localhost, READ-ONLY Windows acceptance. No model call, code modification or paper order. */
const http=require('node:http');
const root='http://127.0.0.1:3020';
function get(url){return new Promise((resolve,reject)=>{const req=http.get(root+url,{timeout:5000},res=>{
 const chunks=[];res.on('data',b=>chunks.push(b));res.on('end',()=>resolve({status:res.statusCode,body:Buffer.concat(chunks).toString('utf8')}));});req.on('timeout',()=>req.destroy(Error('REQUEST_TIMEOUT '+url)));req.on('error',reject);});}
(async()=>{
 const routes=['/one-desk.html','/one-desk-genesis-v900.js','/one-desk-genesis-v900.css','/api/genesis/status','/api/evolution/status','/api/v810/diagnostics'];
 const outputs={};for(const p of routes){const r=await get(p);if(r.status!==200)throw Error('HTTP '+r.status+' '+p);outputs[p]=r.body;console.log('PASS localhost GET',p);}
 const html=outputs['/one-desk.html'];if(!html.includes('od900Genesis')||!html.includes('Trading Desk')||!html.includes('Community'))throw Error('GENESIS_INTERFACE_MISSING');
 const state=JSON.parse(outputs['/api/genesis/status']);if(state.autoProductionMerge!==false||state.brokerAuthority!==false||state.osSandbox!==false)throw Error('GENESIS_AUTHORITY_CLAIM_MISMATCH');
 console.log('PASS: genuine localhost GET, source-delivered interface and stored engineering status.');
 console.log('PENDING: genuine Hermes model completions, real agent bug fixes, actual Windows browser actions, blinded held-out learning, any production integration.');
})().catch(e=>{console.error('GENESIS_WINDOWS_READ_ONLY_ACCEPTANCE_FAILED:',e.message);process.exitCode=1;});
