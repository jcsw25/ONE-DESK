'use strict';
// Read-only acceptance: no Hermes prompt, webhook, message, broker or credential access.
const fs=require('node:fs');const path=require('node:path');
const BASE=process.env.LUNA_ACCEPTANCE_URL||'http://127.0.0.1:3020';
let base;try{base=new URL(BASE);if(base.protocol!=='http:'||base.hostname!=='127.0.0.1'||base.port!=='3020')throw Error();}catch{console.error('Only http://127.0.0.1:3020 is supported');process.exit(2);}
const checks=[];
async function check(url,verify){let status=0;try{
 const r=await fetch(base.origin+url,{signal:AbortSignal.timeout(7000),redirect:'manual',headers:{Accept:'application/json,text/html'}});status=r.status;
 if(r.status!==200)throw Error('HTTP '+r.status);const type=r.headers.get('content-type')||'';const text=await r.text();
 if(!verify(text,type))throw Error('Unexpected response shape');checks.push({path:url,status:'PASS',http:status});
}catch(e){checks.push({path:url,status:'FAIL',http:status,reason:String(e.message).slice(0,120)});}}
async function main(){
 for(const name of ['mission-control.html','messaging.html','community.html','operations-v3.html','research-pilot-v50.html','quant-terminal.html','integration-center.html']){
  await check('/'+name,(text,ct)=>ct.includes('text/html')&&text.toLowerCase().includes('<html'));
 }
 await check('/api/h2-v50/status',(text)=>{const x=JSON.parse(text);return x.version==='luna-h2-v50-1'&&x.trading==='OFF'&&x.ownerSigned===false;});
 await check('/api/h2-v50/verify',(text)=>{const x=JSON.parse(text);return x.trading==='OFF'&&x.chainVerified===true;});
 await check('/api/luna-messenger/health',(text)=>{const x=JSON.parse(text);return x.trading==='OFF'&&typeof x.configured==='boolean';});
 await check('/api/institutional-v3',(text)=>{const x=JSON.parse(text);return x.trading==='OFF'&&x.ownerSigned===false;});
 await check('/api/hermes/connection-check',(text)=>{const x=JSON.parse(text);return ['reachable','disabled','not_configured'].includes(x.state);});
 const pass=checks.filter(x=>x.status==='PASS').length;const report={version:'5.0-acceptance-v1',generatedAt:new Date().toISOString(),host:base.origin,passed:pass,total:checks.length,checks,limitations:[
  'No paid model call or proof of live Rachel reply was attempted.',
  'Hermes gateway reachability is not evidence of per-agent conversation or OpenAI upstream tool support.',
  'This check did not access private credentials, enable trading or test backup restore.',
  'Owner signatures and Windows OS isolation remain separate acceptance gates.'
 ]};
 const target=path.join(__dirname,'..','WINDOWS_V5_ACCEPTANCE_RESULT.json');fs.writeFileSync(target,JSON.stringify(report,null,2));
 for(const c of checks)console.log(c.status.padEnd(5)+' '+c.path+(c.reason?' — '+c.reason:''));
 console.log(`RESULT ${pass}/${checks.length}. Report: ${target}`);
 if(pass!==checks.length)process.exitCode=1;
}
main().catch(e=>{console.error('ACCEPTANCE_FAILED',e.message);process.exitCode=1;});
