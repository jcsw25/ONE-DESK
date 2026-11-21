'use strict';
/** v5.8: independently checks the running local backend + an actual PUBLIC source fetch.
 * No Hermes ticket, model prompt, paid inference, brokerage or credential access.
 * Use --offline to skip the source fetch; readiness alone cannot prove live sources.
 */
const fs=require('node:fs'),path=require('node:path');
const origin='http://127.0.0.1:3020',checks=[];
async function run(name,callback){try{const result=await callback();if(!result)throw Error('Invalid response');checks.push({name,status:'PASS'});}catch(e){checks.push({name,status:'FAIL',reason:String(e.message||'failed').slice(0,200)});}}
async function read(route,{method='GET',body}={}){
 const r=await fetch(origin+route,{method,cache:'no-store',redirect:'manual',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(35000)});
 if(!r.ok)throw Error(route+' HTTP '+r.status);return r.json();
}
async function main(){
 await run('v5.8 application',async()=>String((await read('/api/state')).version||'').includes('v5.8'));
 await run('Hermes gateway authenticated',async()=>{const x=await read('/api/hermes/connection-check');return x.state==='reachable'&&x.sessionCreateAdvertised===true;});
 await run('Messenger enabled',async()=>{const x=await read('/api/luna-messenger/health');return x.enabled===true&&x.trading==='OFF';});
 await run('Live Intelligence archive',async()=>{const x=await read('/api/live-intelligence-v58/status');return x.version==='5.8'&&x.trading==='OFF'&&typeof x.records==='number';});
 await run('Evidence records readable',async()=>Array.isArray((await read('/api/live-intelligence-v58/records')).records));
 if(!process.argv.includes('--offline'))await run('LIVE NVIDIA primary-source verification',async()=>{
   const x=await read('/api/live-intelligence-v58/preview',{method:'POST',body:{approval:'FETCH PUBLIC RESEARCH',question:'What are the current implications of Jensen Huang leaving NVIDIA?'}});
   if(x.status!=='covered')throw Error('No primary-source document verified event. Status '+x.status+'; errors: '+(x.errors||[]).join(';'));
   return x.items.some(s=>s.kind==='official-document'&&s.verifiedFact&&s.url.startsWith('https://'));
 });
 const pass=checks.filter(x=>x.status==='PASS').length;
 const report={version:'5.8',at:new Date().toISOString(),passed:pass,total:checks.length,checks,publicSourceRequest:!process.argv.includes('--offline'),paidModelRequests:0,brokerOrders:0,limitations:'This does not test inference quality, all 28 agents, or every provider.'};
 fs.writeFileSync(path.join(__dirname,'..','WINDOWS_V58_ACCEPTANCE_RESULT.json'),JSON.stringify(report,null,2));
 checks.forEach(x=>console.log(x.status,x.name,x.reason||''));console.log(`Luna Desk v5.8 acceptance: ${pass}/${checks.length}`);
 if(pass!==checks.length)process.exitCode=1;
}
main().catch(e=>{console.error('Acceptance error:',String(e.message||e));process.exitCode=1;});
