'use strict';
/* GET-only: no external web fetches, Hermes prompts, or paid operations. */
const fs=require('node:fs'),path=require('node:path');const host='http://127.0.0.1:3020',out=[];
async function check(url,validate){try{const r=await fetch(host+url,{signal:AbortSignal.timeout(7000)});if(!r.ok)throw Error('HTTP '+r.status);const raw=await r.text();if(!validate(raw))throw Error('Contract mismatch');out.push({url,pass:true});}catch(e){out.push({url,pass:false,error:e.message});}}
(async()=>{
 await check('/primary-sources-v54.html',s=>s.includes('Primary-source Intelligence v5.4'));
 await check('/research-missions-v52.html',s=>s.includes('worldbank-us-inflation'));
 await check('/api/primary-sources-v54/status',s=>{const j=JSON.parse(s);return j.version==='5.4'&&j.modelCalls===0&&j.trading==='OFF';});
 await check('/api/primary-sources-v54/verify',s=>JSON.parse(s).localIntegrity==='hash-linked-not-owner-signed');
 await check('/api/research-quality-v54',s=>JSON.parse(s).trading==='OFF');
 await check('/api/model-evidence-v53',s=>JSON.parse(s).provider==='UNVERIFIED');
 const report={version:'5.4',asOf:new Date().toISOString(),results:out,passed:out.filter(x=>x.pass).length,total:out.length,
  caveats:['GET-only: official sources not fetched','Human source and claim verification required','Hermes provider, model and cost unverified','No orders']};
 fs.writeFileSync(path.join(__dirname,'..','WINDOWS_V54_ACCEPTANCE_RESULT.json'),JSON.stringify(report,null,2));
 out.forEach(x=>console.log(x.pass?'PASS':'FAIL',x.url,x.error||''));console.log(`${report.passed}/${report.total}`);
 if(report.passed!==report.total)process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1;});
