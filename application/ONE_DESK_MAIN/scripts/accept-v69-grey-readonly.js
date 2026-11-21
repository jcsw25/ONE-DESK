'use strict';
/** v6.9 non-paid Windows acceptance. No Hermes requests, position entries or schedules. */
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const tests=[];
function record(name,pass,detail){tests.push({name,pass,detail});console.log(`${pass?'PASS':'FAIL'} ${name}: ${detail}`);}
async function fetchJson(url){const r=await fetch(url,{signal:AbortSignal.timeout(6500),cache:'no-store'});const j=await r.json();if(!r.ok)throw Error('HTTP '+r.status+' '+JSON.stringify(j).slice(0,150));return j;}
async function main(){
 console.log('LUNA DESK v6.9 GREY — WINDOWS READ-ONLY ACCEPTANCE. 0 PAID MODEL CALLS. 0 PAPER ORDERS.');
 try{execFileSync(process.execPath,[path.join(root,'scripts','verify-release.js')],{cwd:root,timeout:120000});record('Full application source integrity',true,'Manifest source hashes match');}catch{record('Full application source integrity',false,'Release files missing or changed');}
 const server='http://127.0.0.1:3020';
 try{const s=await fetchJson(server+'/api/grey-v69/status');record('Grey read-only performance API',s.version==='6.9'&&s.agent?.name==='Grey'&&s.registeredInstitutionalSeats===29,`v${s.version}, agent ${s.agent?.name}; ${s.snapshot?.counts?.meetings??'?'} persisted cases`);
  record('Grey cost consent state',s.enabled===false,'Owner-paid scheduler should be disabled on fresh launch');
 }catch(e){record('Grey read-only performance API',false,e.message+' — check v6.9 server, not older server on port 3020');}
 try{const s=await fetchJson(server+'/api/grey-v69/snapshot');record('Grey deterministic case audit',s.schema==='luna-grey-deterministic-snapshot-v69-1'&&Array.isArray(s.cases)&&Array.isArray(s.findings),`${s.counts?.meetings??0} meetings in source-of-record view`);}catch(e){record('Grey deterministic case audit',false,e.message);}
 try{const s=await fetchJson(server+'/api/luna-messenger/agents');const agents=Array.isArray(s)?s:Array.isArray(s.agents)?s.agents:[];record('Grey available for authentic Messenger',agents.some(x=>x.name==='Grey'),`${agents.length} profile records available; Hale must remain isolated`);record('Hale shared Messenger restriction',agents.find(x=>x.name==='Hale')?.chatAvailable===false,'Isolated oversight must remain disabled');}catch(e){record('Grey available for authentic Messenger',false,e.message);}
 try{const r=await fetch(server+'/grey-performance-v69.html',{signal:AbortSignal.timeout(6500)});const s=await r.text();record('Grey Owner page served',r.ok&&s.includes('Accountability')&&s.includes('Grey'),`HTTP ${r.status}`);}catch(e){record('Grey Owner page served',false,e.message);}
 const result={release:'6.9',generatedAt:new Date().toISOString(),tests,paidModelCalls:0,realBrokerOrders:0,paperOrdersCreated:0,modelCompletionVerified:false,
  limitations:['Grey has not made a paid live Hermes audit in this read-only check.','Offline source-record integrity is not independent exchange confirmation.','Historic chat/meeting/paper data does not auto-transfer to a fresh v6.9 folder.','This read-only script does not test end-to-end paper trading or strategy profitability.']};
 const dest=path.join(root,'v69_grey_windows_readonly_result.json');fs.writeFileSync(dest,JSON.stringify(result,null,2));console.log('Read-only result: '+dest);
 if(tests.some(x=>!x.pass))process.exitCode=1;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
