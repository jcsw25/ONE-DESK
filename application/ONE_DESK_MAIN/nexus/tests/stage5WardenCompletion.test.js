'use strict';
const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create:ledger}=require('../governance');const {create:cases}=require('../conductCases');
const {create:warden}=require('../wardenReview');const {review}=require('../wardenWorker');
const {collect}=require('../conductAgentResponse');const {create:detector}=require('../conductDetection');
function fixture({requireWardenReview=true}={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'solar-warden-stage5-'));
 const guard=ledger({directory:dir});const token=JSON.parse(fs.readFileSync(path.join(dir,'owner/credentials.json'),'utf8')).ownerToken;
 const conduct=cases({guard,ownerToken:token,config:{requireWardenReview}});const monitor=detector({guard,ownerToken:token});
 const ev=guard.append('evidence','System','owner',{description:'Source event fixture: exact recorded statement and event timestamp',source:'fixture'});
 function pending(agent='Ada',category='unsupported_fact'){
  const c=conduct.open(token,{agent,category,allegation:'The signed claim was possibly unsupported; investigate before ruling',evidenceIds:[ev.id]});conduct.refer(token,c.id);return c.id;
 }
 return {dir,guard,token,conduct,monitor,ev,pending,close(){monitor.close();conduct.close();guard.close();fs.rmSync(dir,{recursive:true,force:true});}};
}
function fakeResponse(data){return {ok:true,json:async()=>({message:{content:JSON.stringify(data)}})};}
test('standalone Warden reviewer validates structure, cites only provided evidence, and treats conflicting data as advisory',async()=>{
 const packet={caseId:'case-test',agent:'Ada',category:'unsupported_fact',allegation:'Unverified source claim',evidence:[{id:'ev-1',kind:'evidence',actor:'System',body:'A narrow fact',at:Date.now()}]};
 assert.rejects(review(packet,{model:''}),/not configured/);
 assert.rejects(review(packet,{model:'stub',endpoint:'https://example.com/api/chat'}),/loopback/);
 const output=await review(packet,{model:'offline-model',fetcher:async()=>fakeResponse({recommendation:'insufficient_evidence',reasoning:'One signed event exists but it does not establish whether the claim had semantic support.',citedEvidenceIds:['ev-1'],limitations:['No full source text']})});
 assert.equal(output.advisoryOnly,true);assert.equal(output.recommendation,'insufficient_evidence');
 await assert.rejects(review(packet,{model:'offline-model',fetcher:async()=>fakeResponse({recommendation:'sustained_review',reasoning:'The allegation is factually supported by records with a certain specific timestamp.',citedEvidenceIds:['ev-fake'],limitations:[]})}),/strict validation/);
});
test('a true forked Warden worker records a signed advisory and does not receive Owner token',async()=>{
 const f=fixture();try{
  const caseId=f.pending();
  const worker=path.join(f.dir,'isolated-worker.cjs');
  fs.writeFileSync(worker,`process.on('message',m=>{const id=m.packet.evidence[0].id;process.send({requestId:m.requestId,ok:true,result:{recommendation:'insufficient_evidence',reasoning:'Only a source presence record is available; cannot infer a verified violation or intent.',citedEvidenceIds:[id],limitations:['No primary source comparison'],model:'fixture',advisoryOnly:true}})});`);
  const adjudicator=warden({guard:f.guard,conduct:f.conduct,ownerToken:f.token,worker,timeoutMs:5000});
  const opinion=await adjudicator.review(caseId);
  f.conduct.recordModelResponse(f.token,caseId,{response:'The local model has no specific authenticated record of the allegation and cannot confirm a breach.',evidenceIds:[f.ev.id],model:'fixture-local'});
  assert.equal(opinion.recommendation,'insufficient_evidence');
  assert.equal(f.guard.ownerRecord(f.token,opinion.recordId).kind,'conduct_warden_review');
  assert.throws(()=>f.conduct.rule(f.token,caseId,{finding:'sustained',rationale:'The attached evidence is backed by a signed ledger',verification:'Reviewed the complete evidence record and original context',severity:1,evidenceIds:[f.ev.id],reviewerConfirmed:true,wardenReviewId:opinion.recordId}),/insufficient/);
  assert.equal(f.conduct.status(f.token).counts.ruled,0);
 }finally{f.close();}
});
test('a model response is platform-attested, scope-checked and survives signed ledger replay',async()=>{
 const f=fixture();try{
  const caseId=f.pending('Maya');
  const reply=await collect({guard:f.guard,conduct:f.conduct,ownerToken:f.token,caseId,model:'offline-model',fetcher:async()=>fakeResponse({response:'I cannot verify this allegation. The available signed record does not establish truth.',evidenceIds:[f.ev.id]})});
  assert.equal(reply.status,'awaiting_ruling');
  assert.match(reply.response.submittedBy,/Platform-attested/);
  assert.equal(f.guard.ownerConductEvents(f.token).find(x=>x.kind==='conduct_response').actor,'Maya');
  assert.equal(f.guard.verify().healthy,true);
  await assert.rejects(collect({guard:f.guard,conduct:f.conduct,ownerToken:f.token,caseId,model:'offline-model',fetcher:async()=>fakeResponse({response:'More text',evidenceIds:[]})}),/not awaiting/);
 }finally{f.close();}
});
test('conservative message detection raises review flags without inventing guilt and without penalising no_record',()=>{
 const f=fixture();try{
  f.guard.message({sender:'Dalio',scope:'shared',text:'I talked with Rhea yesterday about this trade.'});
  f.guard.message({sender:'Elon',scope:'shared',text:'I have no record of speaking with Omar.'});
  f.guard.message({sender:'Quinn',scope:'shared',text:'The hypothesis is a 20-day momentum signal.'});
  const report=f.conduct.status(f.token);
  assert.equal(report.counts.open,0);assert.equal(report.counts.ruled,0);
  assert.equal(report.flags.filter(x=>x.category==='unverified_interaction').length,1);
  assert.equal(report.agents.Dalio.permission.tier,0);
 }finally{f.close();}
});
test('Stage 5 automatic response path rejects forged evidence and prohibited network targets',async()=>{
 const f=fixture();try{
  const caseId=f.pending('Rhea');
  await assert.rejects(collect({guard:f.guard,conduct:f.conduct,ownerToken:f.token,caseId,model:'offline-model',endpoint:'https://api.external.test/chat',fetcher:async()=>fakeResponse({response:'No',evidenceIds:[]})}),/loopback/);
  await assert.rejects(collect({guard:f.guard,conduct:f.conduct,ownerToken:f.token,caseId,model:'offline-model',fetcher:async()=>fakeResponse({response:'No relevant model record exists',evidenceIds:['ev-fake']})}),/validation/);
  assert.equal(f.conduct.get(f.token,caseId).response,null);
 }finally{f.close();}
});

test('Owner-entered text is not an agent defence and cannot waive the response deadline',()=>{
 const f=fixture();try{
  const caseId=f.pending('Quinn');
  f.conduct.respond(f.token,caseId,'Owner transcribed a hypothetical response; not model-authenticated.');
  assert.throws(()=>f.conduct.rule(f.token,caseId,{finding:'no_finding',rationale:'No proof from the isolated evidence record, so this should be closed without a finding.',verification:'The original statement is inconclusive and no independently verified evidence supports a violation.',evidenceIds:[f.ev.id]}),/response window/);
  assert.equal(f.conduct.status(f.token).counts.ruled,0);
 }finally{f.close();}
});
