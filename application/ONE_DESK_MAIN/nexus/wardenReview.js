'use strict';
const path=require('node:path');const {fork}=require('node:child_process');const crypto=require('node:crypto');
// Read signed ledger records through a privileged Owner path; send a narrow,
// redacted packet to a separate Warden process. The child never receives the
// Owner token and cannot write ledger events or change agent permissions.
function create({guard,conduct,ownerToken,worker=path.join(__dirname,'wardenWorker.js'),timeoutMs=75000}={}){
 if(!guard?.authenticate(ownerToken)||!conduct)throw Error('Warden requires trusted Owner runtime');
 function packetFor(caseId){
  const c=conduct.get(ownerToken,caseId);
  if(!['awaiting_response','awaiting_ruling'].includes(c.status))throw Error('Case not referred');
  const evidence=c.evidenceIds.map(id=>guard.ownerRecord(ownerToken,id));
  if(evidence.some(x=>!x))throw Error('Case has missing signed evidence');
  const {redact}=require('./governance');
  return {caseId:c.id,agent:c.agent,category:c.category,allegation:c.allegation,response:c.response?.text||null,
   evidence:evidence.map(r=>({id:r.id,kind:r.kind,actor:r.actor,at:r.at,body:JSON.stringify(redact(r)).slice(0,1600)}))};
 }
 async function review(caseId){
  const packet=packetFor(caseId), requestId=crypto.randomUUID();
  const outcome=await new Promise((resolve,reject)=>{
   const child=fork(worker,{silent:true,env:{PATH:process.env.PATH,HOME:process.env.HOME,SystemRoot:process.env.SystemRoot,TEMP:process.env.TEMP,TMP:process.env.TMP,USERPROFILE:process.env.USERPROFILE,SOLAR_WARDEN_MODEL:process.env.SOLAR_WARDEN_MODEL||'',SOLAR_WARDEN_OLLAMA_URL:process.env.SOLAR_WARDEN_OLLAMA_URL||''}});
   let done=false;
   const timer=setTimeout(()=>finish(Error('Independent Warden process timed out')),timeoutMs);
   function finish(err,result){if(done)return;done=true;clearTimeout(timer);child.kill();err?reject(err):resolve(result);}
   child.on('message',msg=>{if(msg?.requestId!==requestId)return;msg.ok?finish(null,msg.result):finish(Error(msg.error||'Warden unavailable'));});
   child.once('error',error=>finish(error));child.once('exit',code=>finish(Error('Warden worker exited without a review ('+code+')')));
   child.send({type:'review',requestId,packet});
  });
  if(!outcome?.advisoryOnly || !['sustained_review','no_finding','insufficient_evidence'].includes(outcome.recommendation) ||
    typeof outcome.reasoning!=='string'||outcome.reasoning.length<30||!Array.isArray(outcome.citedEvidenceIds)||
    outcome.citedEvidenceIds.length<1||outcome.citedEvidenceIds.some(id=>!packet.evidence.some(e=>e.id===id)))
    throw Error('Invalid reviewer output');
  const c=conduct.get(ownerToken,caseId);
  if(c.status==='ruled'||c.status==='closed_no_finding')throw Error('Case ruled during review');
  const entry=guard.append('conduct_warden_review','Warden (separate inference process)','owner',{caseId,agent:packet.agent,at:Date.now(),...outcome,note:'Advisory; Owner ruling and evidence inspection still required'});
  return {recordId:entry.id,...outcome};
 }
 return {review,packetFor};
}
module.exports={create};
