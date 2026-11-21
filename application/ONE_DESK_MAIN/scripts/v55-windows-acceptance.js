'use strict';
/** Read-only local smoke test. No paid model calls, public-source POST, dataset writes or orders. */
const fs=require('node:fs'),path=require('node:path'),origin='http://127.0.0.1:3020';const checks=[];
async function check(uri,validator){try{const res=await fetch(origin+uri,{cache:'no-store',signal:AbortSignal.timeout(6500)});if(!res.ok)throw Error('HTTP '+res.status);const body=await res.text();if(!validator(body))throw Error('Schema mismatch');checks.push({path:uri,result:'PASS'});}catch(e){checks.push({path:uri,result:'FAIL',reason:e.message.slice(0,130)});}}
async function main(){
 for(const page of ['mission-control.html','research-missions-v52.html','primary-sources-v54.html','quant-terminal.html','quant-validation-v55.html'])await check('/'+page,s=>s.includes('<html'));
 await check('/api/research-missions-v51/status',s=>JSON.parse(s).trading==='OFF');
 await check('/api/model-evidence-v53',s=>JSON.parse(s).provider==='UNVERIFIED');
 await check('/api/primary-sources-v54/verify',s=>JSON.parse(s).localIntegrity==='hash-linked-not-owner-signed');
 await check('/api/quant-validation-v55/status',s=>{const v=JSON.parse(s);return v.release==='5.5'&&v.brokerOrders===0&&v.promotion==='BLOCKED';});
 await check('/api/quant-validation-v55/verify',s=>JSON.parse(s).integrity==='local-digest-checked-not-owner-signed');
 await check('/api/quant-v4/health',s=>{const j=JSON.parse(s);return j.liveExecutionEnabled===false&&j.brokerConnections===0;});
 const passed=checks.filter(x=>x.result==='PASS').length;
 const report={version:'5.5',checkedAt:new Date().toISOString(),origin,passed,total:checks.length,checks,
  caveats:['Does NOT prove live Hermes requests or provider billing','No official public-source GET performed','No synthetic trial automatically launched','No out-of-sample real-return verification','No broker paper or live order tests','Windows startup and restart require Owner observation']};
 const file=path.join(__dirname,'..','WINDOWS_V55_ACCEPTANCE_RESULT.json');fs.writeFileSync(file,JSON.stringify(report,null,2));
 checks.forEach(x=>console.log(x.result,x.path,x.reason||''));console.log(`Read-only acceptance: ${passed}/${checks.length}`);
 if(passed!==checks.length)process.exitCode=1;
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
