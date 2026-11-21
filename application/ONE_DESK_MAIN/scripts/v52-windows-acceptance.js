'use strict';
/** Local read-only smoke check, no paid Hermes sessions and no broker calls. */
const fs=require('node:fs'),path=require('node:path');
const origin='http://127.0.0.1:3020';const checks=[];
async function request(target,test){
 try{const resp=await fetch(origin+target,{redirect:'manual',signal:AbortSignal.timeout(7000),headers:{Accept:'application/json,text/html'}});
  if(resp.status!==200)throw Error('HTTP '+resp.status);const body=await resp.text();
  if(!test(body,resp.headers.get('content-type')||''))throw Error('Unexpected endpoint contract');
  checks.push({target,result:'PASS'});
 }catch(e){checks.push({target,result:'FAIL',reason:String(e.message).slice(0,120)});}
}
async function main(){
 for(const page of ['mission-control.html','messaging.html','community.html','research-pilot-v50.html','research-missions-v52.html','research-missions-v51.html','quant-terminal.html','integration-center.html'])
  await request('/'+page,(body,type)=>type.includes('text/html')&&body.includes('<html'));
 await request('/research-missions-v51.js',(body,type)=>body.includes('/api/research-missions-v51')&&type.includes('javascript'));
 await request('/api/research-missions-v51/status',body=>{const x=JSON.parse(body);return x.release==='5.2'&&x.trading==='OFF'&&x.modelCallsPerMission===4;});
 await request('/api/research-missions-v51/diagnostics',body=>{const x=JSON.parse(body);return x.release==='5.2'&&x.trading==='OFF'&&x.liveModelProviderVerified===false&&x.provider==='UNVERIFIED';});
 await request('/api/research-missions-v51/verify',body=>{const x=JSON.parse(body);return x.chainVerified===true&&x.ownerSigned===false;});
 await request('/api/research-missions-v51/missions',body=>Array.isArray(JSON.parse(body).missions));
 await request('/api/h2-v50/verify',body=>JSON.parse(body).trading==='OFF');
 await request('/api/luna-messenger/health',body=>JSON.parse(body).trading==='OFF');
 const passed=checks.filter(x=>x.result==='PASS').length;
 const report={version:'5.2-windows-read-only-acceptance',at:new Date().toISOString(),origin,passed,total:checks.length,checks,
 limitations:['Read-only: no Hermes model calls; upstream provider and billing unverified','No Windows restart test or signed Owner approval','No public filing retrieval; SEC may block access','No trading or broker calls']};
 const out=path.join(__dirname,'..','WINDOWS_V52_ACCEPTANCE_RESULT.json');fs.writeFileSync(out,JSON.stringify(report,null,2));
 for(const x of checks)console.log(x.result,x.target,x.reason||'');
 console.log(`RESULT ${passed}/${checks.length}; report: ${out}`);
 if(passed!==checks.length)process.exitCode=1;
}
main().catch(e=>{console.error('READ_ONLY_ACCEPTANCE_FAILED',e.message);process.exitCode=1;});
