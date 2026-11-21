'use strict';
/** Safe local acceptance: HTTP GET, read-only Hermes gateway attach + runtime.describe.
 * No agent prompt, paid inference, research POST, trading order or private token output.
 */
const fs=require('node:fs'),path=require('node:path');
const origin='http://127.0.0.1:3020',checks=[];
async function inspect(target,accept){
 try {
  const response=await fetch(origin+target,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(18000)});
  if(response.status!==200)throw Error('HTTP '+response.status);
  const content=await response.text();
  if(!accept(content))throw Error('Unexpected readiness data');
  checks.push({target,result:'PASS'});
 } catch(err) {
  // Never print response bodies, because misconfigured servers might include private data.
  checks.push({target,result:'FAIL',reason:err.message.replace(/https?:\/\/\S+/g,'[URL]').slice(0,100)});
 }
}
async function main(){
 await inspect('/api/state',s=>JSON.parse(s).version.includes('v5.6'));
 await inspect('/mission-control.html',s=>s.includes('<html'));
 await inspect('/messaging.html',s=>s.includes('<html'));
 await inspect('/quant-validation-v55.html',s=>s.includes('<html'));
 await inspect('/api/hermes/connection-check',s=>JSON.parse(s).state==='reachable');
 await inspect('/api/integration-center/status',s=>{
  const x=JSON.parse(s);
  return x.orderExecution==='OFF'&&x.components?.hermes?.status==='reachable'&&x.components?.modelInference?.status==='not_verified';
 });
 const passed=checks.filter(x=>x.result==='PASS').length;
 const result={version:'5.6',time:new Date().toISOString(),passed,total:checks.length,checks,
  disclaimers:['Gateway check requests a NEW single-use attach ticket but neither logs nor persists it.',
  'Gateway reachable does not verify Rachel replies, actual model identity, or billing.',
  'No paid model inference or broker orders were submitted.']};
 const file=path.join(__dirname,'..','WINDOWS_V56_ACCEPTANCE_RESULT.json');
 fs.writeFileSync(file,JSON.stringify(result,null,2));
 for(const x of checks) console.log(x.result,x.target,x.reason||'');
 console.log('Safe gateway acceptance:',passed+'/'+checks.length);
 if(passed!==checks.length)process.exitCode=1;
}
main().catch(e=>{console.error('Safe acceptance unavailable:',e.message);process.exitCode=1});
