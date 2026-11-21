'use strict';
/** v6.8 non-paid Windows acceptance. Read-only: does not open positions, start
 * meetings, enable schedulers or invoke paid Hermes model sessions. */
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
async function read(url){const response=await fetch(url,{signal:AbortSignal.timeout(5000),cache:'no-store'});const json=await response.json();if(!response.ok)throw Error('HTTP '+response.status+' '+JSON.stringify(json).slice(0,120));return json;}
async function main(){
 const result={version:'6.8',at:new Date().toISOString(),tests:[],limitations:[],brokerOrders:0,paidModelCalls:0};
 const check=(name,ok,detail)=>{result.tests.push({name,result:ok?'PASS':'FAIL',detail});console.log((ok?'PASS ':'FAIL ')+name+': '+detail);};
 console.log('LUNA DESK v6.8 — WINDOWS READ-ONLY ACCEPTANCE (NO PAID HERMES CALLS OR PAPER ORDERS)');
 try{execFileSync(process.execPath,[path.join(root,'scripts','verify-release.js')],{cwd:root,timeout:180000});check('Release integrity',true,'Source manifest verified');}catch(e){check('Release integrity',false,'ZIP changed or source hashes invalid');}
 for(const [label,url,valid] of [
  ['Case audit API','http://127.0.0.1:3020/api/decision-audit-v65/cases',x=>Array.isArray(x.cases)],
  ['Paper reconciliation API','http://127.0.0.1:3020/api/paper-verification-v66',x=>Array.isArray(x.trades)],
  ['Research comparison API','http://127.0.0.1:3020/api/research-comparison-v67/status',x=>Array.isArray(x.comparisons)],
  ['Proactive follow-up API','http://127.0.0.1:3020/api/proactive-agents-v64/status',x=>Array.isArray(x.followUps)]
 ]){try{const x=await read(url);check(label,valid(x),valid(x)?'Current server has v6.8 route':'Unexpected server response; check old server on port 3020');}
 catch(e){check(label,false,e.message+'; launch v6.8 server, stop older version on port 3020');}}
 const live=process.argv.includes('--public-quote');
 if(live){try{const {publicQuote}=require('../nexus/institution/prospectivePaperDeskV62');const q=await publicQuote('BTC');check('Coinbase live BTC quote',q.price>0,`BTC USD ${q.price} as of ${q.at} via ${q.provider} — reference only, not an executable fill`)}catch(e){check('Coinbase live BTC quote',false,String(e.message));}}
 else result.limitations.push('No external quote requested. Re-run with --public-quote for optional actual Coinbase network check.');
 result.limitations.push('No paid Hermes inference, committee, paper order or real market trade lifecycle was exercised.');
 result.limitations.push('This cannot certify exact GPT provider identity or investment profitability.');
 const output=path.join(root,'v68_windows_acceptance_result.json');fs.writeFileSync(output,JSON.stringify(result,null,2));
 console.log('Read-only report: '+output);
 if(result.tests.some(x=>x.result==='FAIL'))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1});
