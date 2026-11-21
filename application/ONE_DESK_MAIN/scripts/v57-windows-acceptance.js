'use strict';
/** Read-only Windows acceptance: no model prompts or token disclosure. */
const fs=require('node:fs'),path=require('node:path');
const origin='http://127.0.0.1:3020',checks=[];
async function inspect(route,test){
 try{
  const r=await fetch(origin+route,{cache:'no-store',redirect:'manual',signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw Error('HTTP '+r.status);
  const body=await r.text(); if(!test(body))throw Error('Unexpected response structure');
  checks.push({path:route,status:'PASS'});
 }catch(e){checks.push({path:route,status:'FAIL',reason:String(e.message||'failed').slice(0,80)});}
}
async function main(){
 await inspect('/api/state',s=>JSON.parse(s).version?.includes('v5.7'));
 await inspect('/messaging.html',s=>s.includes('hermes-readiness-v57.js'));
 await inspect('/hermes-readiness-v57.js',s=>s.includes('configured')&&s.includes('connected'));
 await inspect('/api/luna-messenger/health',s=>{const x=JSON.parse(s);return x.configured===true&&x.enabled===true&&x.trading==='OFF';});
 await inspect('/api/hermes/connection-check',s=>{const x=JSON.parse(s);return x.state==='reachable'&&x.sessionCreateAdvertised===true&&x.trading==='OFF';});
 await inspect('/api/integration-center/status',s=>{const x=JSON.parse(s);return x.orderExecution==='OFF'&&x.components.hermes.status==='reachable'&&x.components.modelInference.status==='not_verified';});
 const pass=checks.filter(x=>x.status==='PASS').length;
 const report={version:'5.7',at:new Date().toISOString(),passed:pass,total:checks.length,checks,
  modelCalls:0,exchangeOrders:0,comment:'Read-only gateway handshake. No live model turn has been tested.'};
 fs.writeFileSync(path.join(__dirname,'..','WINDOWS_V57_ACCEPTANCE_RESULT.json'),JSON.stringify(report,null,2));
 checks.forEach(x=>console.log(x.status,x.path,x.reason||''));
 console.log('Luna Desk v5.7 Windows acceptance:',pass+'/'+checks.length);
 if(pass!==checks.length)process.exitCode=1;
}
main().catch(()=>{console.log('Read-only acceptance could not complete.');process.exitCode=1;});
