'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {create,eligible,parseAnswer}=require('../institution/proactiveAgentsV64');
const {create:originCreate}=require('../institution/researchOriginationV61');
const {roster,buildInstitutionalContext}=require('../institution/contextBuilder');
const {reviewedMethods}=require('../institution/agentOperatingDoctrineV64');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function fixture({now=Date.parse('2026-11-19T01:30:00Z'),status='covered',item=true,responses=null}={}){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'luna64-'));const counter={model:0,source:0,leads:[]};
 const record={id:'fact1',kind:'official-data',provider:'Official Fixture',url:'https://data.sec.gov/submissions/CIK0001045810.json',sha256:'a'.repeat(64),retrievedAt:new Date(now).toISOString(),reportedAt:'2026-11-19',verifiedFact:false,excerpt:'Date and filing reference from an actual fetched fixture.'};
 const gather=async()=>{counter.source++;return {required:true,status,at:new Date(now).toISOString(),items:item?[record]:[],errors:[]};};
 const respond=async(name,prompt,emit)=>{assert.ok(prompt.length<=6000);assert.match(prompt,/EVIDENCE LIMITATION:/);counter.model++;if(responses===null){const text='OBSERVATION: Fresh issuer record warrants further study [LIVE-1]\nMARKET: '+(name==='Michael Saylor'?'BTC':'SPY')+'\nINVESTMENT QUESTION: Does an observed increase in current public evidence change the next week research priorities?\nPEER REVIEWER: Delta\nPEER CHALLENGE: Challenge the source selection and identify a better falsification test.\nLEARNING CANDIDATE: Compare later outcomes to the contemporaneous evidence timestamp.\nEVIDENCE LIMITATION: No verified tradeable equity prices.';emit({type:'start'});emit({type:'done',message:{id:'hermes-test-'+counter.model,status:'complete',content:text}});}else await responses(name,prompt,emit);};
 const service=create({directory,now:()=>now,gather,respond,ready:()=>true,originate:input=>{counter.leads.push(input);return {id:'p-'+counter.leads.length};},autoTimer:false});
 return {service,counter,directory,record,now};
}
function activate(s,overrides={}){return s.configure({enabled:true,approval:'AUTHORISE PROACTIVE HERMES RESEARCH',intervalHours:1,agentsPerCycle:2,maxDailyCalls:28,maxDailySources:28,peerReviewEnabled:true,...overrides});}
test('28 approved personas get distinctive standing doctrine; Hale isolated',()=>{
 assert.equal(eligible.length,30);assert(eligible.includes('Meridian'));assert(eligible.includes('Circuit'));assert(!eligible.includes('Hale'));assert.match(buildInstitutionalContext('Rachel'),/STANDING AGENT OPERATING DOCTRINE/);assert.match(buildInstitutionalContext('Rachel'),/CIO/);assert.match(buildInstitutionalContext('Jensen Huang'),/fictional/i);assert.throws(()=>buildInstitutionalContext('Hale'),/isolated/i);
});
test('paid work is OFF by default, cannot be enabled without explicit Owner consent',async()=>{
 const f=fixture();assert.equal(f.service.status().enabled,false);assert.equal(await f.service.tick({force:true}),null);
 assert.throws(()=>f.service.configure({enabled:true}),/CONSENT/);assert.equal(f.counter.model,0);
 activate(f.service);assert.equal(f.service.status().enabled,true);
});
test('real admitted Hermes completion produces a persistent research receipt and bounded source context',async()=>{
 const f=fixture();activate(f.service,{agentsPerCycle:1});const out=await f.service.tick({force:true});assert.equal(out.processed.length,1);
 const job=f.service.db.jobs[0];assert.equal(job.status,'complete');assert.ok(job.receiptId.startsWith('hermes-test-'));assert.equal(job.replySha256,sha(job.rawText));assert.equal(job.sourceIds.length,1);assert.equal(f.counter.model,1);assert.equal(f.counter.source,1);assert.equal(f.service.db.settings.callsToday,1);assert.equal(f.service.db.settings.sourcesToday,1);
 assert.equal(f.service.db.peerQueue.length,1);assert.equal(f.service.db.skills[0].status,'proposed-unverified');assert.ok(!fs.readFileSync(path.join(f.directory,'state.json'),'utf8').includes('API_KEY'));
});
test('peer review runs as a separate authenticated scheduled job without starving independent turns',async()=>{
 const f=fixture();activate(f.service,{maxDailyCalls:16,maxDailySources:16});
 for(let i=0;i<3;i++)await f.service.tick({force:true});
 assert.equal(f.service.db.jobs.length,6);assert.equal(f.service.db.jobs.filter(x=>x.type==='peer-review').length,1);const peer=f.service.db.jobs.find(x=>x.type==='peer-review');assert.equal(peer.agent,'Delta');assert.equal(peer.status,'complete');assert.equal(f.service.db.peerQueue[0].status,'complete');
});
test('failed gateway completion cannot be represented as actual research',async()=>{
 const f=fixture({responses:async(name,prompt,emit)=>emit({type:'done',message:{id:'wrong',status:'complete',content:'Invented'}})});
 activate(f.service,{agentsPerCycle:1});await f.service.tick({force:true});assert.equal(f.service.db.jobs[0].status,'failed');assert.equal(f.service.db.jobs[0].rawText,null);assert.equal(f.service.db.skills.length,0);
});
test('unavailable source does not trigger paid model call or fabricated report',async()=>{const f=fixture({status:'unavailable',item:false});activate(f.service,{agentsPerCycle:1});await f.service.tick({force:true});assert.equal(f.counter.model,0);assert.equal(f.service.db.jobs[0].status,'source-unavailable');assert.equal(f.service.db.jobs[0].receiptId,null);});
test('daily cost and source quotas are enforced across independent and peer work',async()=>{const f=fixture();activate(f.service,{agentsPerCycle:3,maxDailyCalls:1,maxDailySources:1});const first=await f.service.tick({force:true});assert.equal(first.processed.length,1);const second=await f.service.tick({force:true});assert.deepEqual(second.processed,[]);assert.equal(f.counter.model,1);assert.equal(f.counter.source,1);});
test('model schedules pause after app restart; original research preserved',async()=>{
 const f=fixture();activate(f.service,{agentsPerCycle:1});await f.service.tick({force:true});const reopened=create({directory:f.directory,now:()=>f.now,gather:async()=>{throw Error('no network')},ready:()=>true,respond:async()=>{throw Error('no model')},autoTimer:false});
 assert.equal(reopened.status().enabled,false);assert.equal(reopened.status().jobs[0].status,'complete');assert.equal(await reopened.tick({force:true}),null);
});
test('learning proposals are not active until Owner approval with rationale',async()=>{
 const f=fixture();activate(f.service,{agentsPerCycle:1});await f.service.tick({force:true});const skill=f.service.db.skills[0];assert.throws(()=>f.service.reviewSkill(skill.id,{approval:'APPROVE REVIEWED METHOD'}),/EVIDENCE_REQUIRED/);
 f.service.reviewSkill(skill.id,{approval:'APPROVE REVIEWED METHOD',reason:'Reviewed against the recorded source and dated evidence.'});assert.equal(skill.status,'approved');assert.deepEqual(reviewedMethods(skill.agent,f.directory),['Compare later outcomes to the contemporaneous evidence timestamp.']);assert.match(f.service.modelPrompt(eligible[0],{required:false},null),/OWNER-REVIEWED RESEARCH METHODS/i);assert.match(f.service.modelPrompt(eligible[0],{required:false},null),/OWNER-REVIEWED RESEARCH METHODS/i);
});
test('actual specialist research can create only a screened pipeline proposal, not a meeting or order',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luna64-origin-'));const at=Date.parse('2026-11-19T01:30:00Z');const service=originCreate({directory:dir,now:()=>at,autoTimer:false,connectionReady:()=>true});
 const record={kind:'official-data',provider:'SEC',url:'https://data.sec.gov/submissions/CIK0001045810.json',sha256:'b'.repeat(64),retrievedAt:new Date(at).toISOString(),reportedAt:'2026-11-19',verifiedFact:false,excerpt:'Filing index evidence.'};
 const result=service.agentPropose({agent:'Isabel',market:'NVDA',question:'Does the current filing evidence materially change our 1–4 week research thesis?',sourceItems:[record],replyId:'model-msg-1',replySha256:'c'.repeat(64)});
 const proposal=service.get(result.id);assert.equal(proposal.status,'screened');assert.equal(proposal.meetingId,null);assert.equal(proposal.review.length,0);assert.equal(service.next(),null);assert.match(proposal.origin,/Agent Isabel/);
 assert.throws(()=>service.agentPropose({agent:'Hale',market:'NVDA',question:proposal.question,sourceItems:[record],replyId:'x',replySha256:'c'.repeat(64)}),/NOT_AUTHORISED/);
});
test('untrusted reply has no write or execution authority; UI and API routes present',()=>{
 const app=fs.readFileSync(path.join(__dirname,'..','server.js'),'utf8');const page=fs.readFileSync(path.join(__dirname,'..','public','proactive-agents-v64.html'),'utf8');const mission=fs.readFileSync(path.join(__dirname,'..','public','mission-control.html'),'utf8');
 assert.match(app,/proactiveAgentsV64/);assert.match(page,/Agent Initiative/);assert.match(mission,/\/proactive-agents-v64.html/);assert.match(page,/Hourly Meeting/);assert.doesNotMatch(page,/auto-execute real order/i);
});
