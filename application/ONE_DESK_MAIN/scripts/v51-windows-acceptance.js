'use strict';
// Read-only Windows local acceptance. Never makes a paid Hermes call.
const fs=require('node:fs'),path=require('node:path');
const origin=process.env.LUNA_ACCEPTANCE_URL||'http://127.0.0.1:3020';
let url;try{url=new URL(origin);if(url.origin!=='http://127.0.0.1:3020')throw Error();}catch{console.error('Only http://127.0.0.1:3020 is supported');process.exit(2);}
const checks=[];
async function check(target,validate){try{
 const r=await fetch(url.origin+target,{redirect:'manual',signal:AbortSignal.timeout(7000),headers:{Accept:'application/json,text/html'}});
 if(r.status!==200)throw Error('HTTP '+r.status);
 const payload=await r.text();if(!validate(payload,r.headers.get('content-type')||''))throw Error('Unexpected contract');
 checks.push({target,result:'PASS'});
}catch(e){checks.push({target,result:'FAIL',reason:String(e.message).slice(0,150)});}}
async function main(){
 for(const p of ['mission-control.html','messaging.html','community.html','research-pilot-v50.html','research-missions-v51.html','quant-terminal.html','integration-center.html'])
  await check('/'+p,(t,ct)=>ct.includes('text/html')&&t.includes('<html'));
 await check('/research-missions-v51.js',(t,ct)=>t.includes('/api/research-missions-v51')&&ct.includes('javascript'));
 await check('/api/research-missions-v51/status',t=>{const d=JSON.parse(t);return d.version==='luna-research-missions-v51-1'&&d.modelCallsPerMission===4&&d.trading==='OFF'&&d.ownerSigned===false&&d.liveWindowsAccepted===false;});
 await check('/api/research-missions-v51/verify',t=>{const d=JSON.parse(t);return d.chainVerified===true&&d.trading==='OFF'&&d.ownerSigned===false;});
 await check('/api/research-missions-v51/missions',t=>Array.isArray(JSON.parse(t).missions));
 await check('/api/research-missions-v51/memory?q=fixture',t=>Array.isArray(JSON.parse(t).items));
 await check('/api/h2-v50/verify',t=>JSON.parse(t).trading==='OFF');
 await check('/api/luna-messenger/health',t=>JSON.parse(t).trading==='OFF');
 const passed=checks.filter(c=>c.result==='PASS').length;
 const report={version:'5.1-windows-read-only-acceptance',at:new Date().toISOString(),origin:url.origin,passed,total:checks.length,checks,notVerified:[
  'No Hermes model request was issued. This check cannot confirm live specialist replies, upstream model identity or provider billing.',
  'No real SEC source was downloaded. SEC access may be denied by the network.',
  'This check cannot prove Owner signatures, actual operating-system Hale isolation or restore any private Windows data.',
  'No broker activity is supported or permitted.'
 ]};
 const out=path.resolve(__dirname,'..','WINDOWS_V51_ACCEPTANCE_RESULT.json');fs.writeFileSync(out,JSON.stringify(report,null,2));
 for(const c of checks)console.log(`${c.result.padEnd(5)} ${c.target}${c.reason?' — '+c.reason:''}`);
 console.log(`RESULT ${passed}/${checks.length}. Read-only report: ${out}`);
 if(passed!==checks.length)process.exitCode=1;
}
main().catch(e=>{console.error('CHECK_FAILED',e.message);process.exitCode=1;});
