'use strict';
// Non-invasive verification. No Hermes prompts, network requests to markets, or trading.
const fs=require('node:fs'),path=require('node:path');
const BASE='http://127.0.0.1:3020',checks=[];
async function verify(url,accept){try{const r=await fetch(BASE+url,{signal:AbortSignal.timeout(6000)});if(r.status!==200)throw Error('HTTP '+r.status);const raw=await r.text();if(!accept(raw))throw Error('Unexpected payload');checks.push({url,pass:true});}catch(e){checks.push({url,pass:false,reason:e.message.slice(0,150)});}}
(async()=>{
 await verify('/mission-control.html',s=>s.includes('<html'));
 await verify('/research-missions-v52.html',s=>s.includes('<html'));
 await verify('/api/model-evidence-v53',s=>{const j=JSON.parse(s);return j.version==='5.3'&&j.trading==='OFF'&&j.provider==='UNVERIFIED';});
 await verify('/api/research-missions-v51/diagnostics',s=>{const j=JSON.parse(s);return j.release==='5.2'&&j.trading==='OFF'&&j.ownerAuthForPaidMission==='governance-owner-bearer-and-healthy-ledger';});
 await verify('/api/research-missions-v51/verify',s=>JSON.parse(s).chainVerified===true);
 const report={release:'5.3',checkedAt:new Date().toISOString(),checks,passed:checks.filter(x=>x.pass).length,
  notVerified:['Actual model provider/billing','Real Hermes completions','Owner identity over operating-system boundaries','Windows restart continuity','External evidence authenticity']};
 fs.writeFileSync(path.join(__dirname,'..','WINDOWS_V53_ACCEPTANCE_RESULT.json'),JSON.stringify(report,null,2));
 for(const c of checks)console.log(c.pass?'PASS':'FAIL',c.url,c.reason||'');
 console.log(report.passed+'/'+checks.length);if(report.passed!==checks.length)process.exitCode=1;
})().catch(e=>{console.error(e.message);process.exitCode=1;});
