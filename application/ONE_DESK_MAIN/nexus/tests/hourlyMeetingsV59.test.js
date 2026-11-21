'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {create,AGENDA,ROSTER,utcSlot,nextHour,validateRecord}=require('../institution/hourlyMeetingsV59');
const DIR=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-hourly-v59-'));
const evidence=async()=>({required:true,status:'covered',at:new Date('2026-11-19T01:00:00Z').toISOString(),plan:{},errors:[],items:[{id:'issuer-1',provider:'NVIDIA official source',url:'https://nvidianews.nvidia.com/news/example',kind:'official-document',reportedAt:'2026-11-12',retrievedAt:'2026-11-19T01:00:00Z',sha256:'b'.repeat(64),verifiedFact:true}]});
const ballot=(name)=>`EVIDENCE: [LIVE-1] Official dated source.\nLONG CASE: demand.\nSHORT CASE: valuation.\nCOUNTERARGUMENT: risk unclear.\nINVALIDATION: earnings miss.\nDIRECTIONAL VOTE: ${name==='Rachel'?'LONG':name==='Axiom'?'SHORT':'LONG'}\nVOTE CONFIDENCE: ${name==='Rachel'?75:66}%\nPROPOSED LEVERAGE: 10%`;
function setup({dir=DIR(),time=Date.UTC(2026,10,19,1,5),source=evidence,connectionReady=()=>true,response}={}){
 let t=time,calls=[];const sendAgent=async (name,prompt,notify,opt)=>{calls.push({name,prompt,opt});if(response)return response(name,prompt,notify,opt);notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:ballot(name)}});};
 const svc=create({directory:dir,now:()=>t,sendAgent,fetchEvidence:source,connectionReady,autoTimer:false});return {svc,calls,dir,advance:x=>{t=x;},get now(){return t;}};
}
const enable=x=>x.svc.configure({enabled:true,acknowledgement:'AUTHORISE HOURLY MODEL CALLS'});
test('all 28 eligible roster identities preserved; Hale isolated; eight genuine delegates per hourly agenda',()=>{
 assert.equal(ROSTER.length,28);assert.ok(!ROSTER.includes('Hale'));assert.equal(AGENDA.length,4);
 for(const agenda of AGENDA){assert.equal(agenda.participants.length,8);assert.equal(agenda.participants.at(-1),'Rachel');assert.ok(agenda.participants.includes('Dimon'));assert.ok(agenda.participants.every(x=>ROSTER.includes(x)));assert.ok(['NVDA','BTC','SPY'].includes(agenda.symbol));}
});
test('hourly paid AI is opt-in and rejected without explicit owner consent',async()=>{const x=setup();assert.equal(x.svc.status().enabled,false);assert.throws(()=>x.svc.configure({enabled:true}),/ACKNOWLEDGEMENT/);await assert.rejects(()=>x.svc.run({manual:true}),/NOT_ENABLED/);assert.equal(x.calls.length,0);enable(x);assert.equal(x.svc.status().limits.modelCallsPerMeeting,8);});
test('eight completed Hermes replies produce recorded ballots, majority LONG, subjective confidence and paper leverage',async()=>{
 const x=setup();enable(x);const result=await x.svc.run({manual:true});const row=x.svc.get(result.id);assert.equal(row.status,'complete');assert.equal(row.turns.length,8);assert.equal(x.calls.length,8);assert.equal(row.voteTally.total,8);assert.equal(row.decision.market,row.agenda.symbol);assert.equal(row.decision.stance,'LONG');assert.ok(row.decision.confidencePct>0&&row.decision.confidencePct<=95);assert.ok(row.decision.proposedLeveragePct>=0&&row.decision.proposedLeveragePct<=25);assert.equal(row.decision.approvedByOwner,false);assert.equal(row.decision.trading,'OFF');assert.equal(row.decision.calibratedProbability,false);assert.equal(validateRecord(row),row);assert.ok(row.turns.every(t=>t.status==='complete'&&t.replySha256&&t.messageId&&t.vote));assert.ok(x.calls.every(c=>c.opt.initiator==='scheduled'&&c.opt.safeResearchOnly&&c.opt.liveEvidence.status==='covered'));assert.match(x.calls.at(-1).prompt,/DIRECTIONAL VOTE/);
});
test('tie is explicitly resolved by real final CIO casting ballot, never fabricated',async()=>{
 let i=0;const x=setup({response:async(name,prompt,notify)=>{i++;notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:`DIRECTIONAL VOTE: ${name==='Rachel'||i%2===0?'SHORT':'LONG'}\nVOTE CONFIDENCE: 61%\nPROPOSED LEVERAGE: 0%`}});}});enable(x);const result=await x.svc.run({manual:true});const row=x.svc.get(result.id);assert.equal(row.status,'complete');assert.equal(row.voteTally.consensus,'TIE');assert.equal(row.decision.stance,'SHORT');assert.equal(row.decision.proposedLeveragePct,0);
});
test('low confidence still records LONG or SHORT research direction but no additional borrowing',async()=>{
 const x=setup({response:async(name,prompt,notify)=>{notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:'DIRECTIONAL VOTE: SHORT\nVOTE CONFIDENCE: 21%\nPROPOSED LEVERAGE: 99%'}});}});enable(x);const res=await x.svc.run({manual:true});assert.equal(x.svc.get(res.id).decision.stance,'SHORT');assert.equal(x.svc.get(res.id).decision.proposedLeveragePct,0);assert.ok(x.svc.get(res.id).decision.confidencePct<30);
});
test('genuine full council mode includes 28 separate Hermes ballots with independent explicit consent',async()=>{
 const x=setup();enable(x);const row=await x.svc.run({manual:true,fullCouncil:true});assert.equal(x.svc.get(row.id).status,'complete');assert.equal(x.calls.length,28);assert.equal(x.svc.get(row.id).voteTally.total,28);assert.ok(x.svc.get(row.id).participants.includes('Chairman'));assert.ok(!x.svc.get(row.id).participants.includes('Hale'));
});
test('hourly tick runs once at next top-of-hour, never silently catches up',async()=>{
 const x=setup();enable(x);await x.svc.tick();assert.equal(x.calls.length,0);x.advance(nextHour(x.now)+3000);let result=await x.svc.tick();assert.equal(result.status,'complete');assert.equal(x.calls.length,8);await x.svc.tick();assert.equal(x.calls.length,8);x.advance(nextHour(x.now)+12*60000);await x.svc.tick();assert.equal(x.calls.length,8);x.advance(nextHour(x.now)+1000);await x.svc.tick();assert.equal(x.calls.length,16);
});
test('missing official evidence blocks BEFORE paid model submissions; no invented forced directional call',async()=>{
 const x=setup({source:async()=>({required:true,status:'partial',at:new Date().toISOString(),items:[],errors:['SOURCE_UNAVAILABLE']})});enable(x);const result=await x.svc.run({manual:true});const row=x.svc.get(result.id);assert.equal(row.status,'blocked');assert.equal(x.calls.length,0);assert.equal(row.decision,null);assert.match(row.error,/LIVE_EVIDENCE/);
});
test('missing Hermes config blocks before agent invocation and archives the failure',async()=>{const x=setup({connectionReady:()=>false});enable(x);const result=await x.svc.run({manual:true});assert.equal(result.status,'blocked');assert.match(result.error,/HERMES_GATEWAY/);assert.equal(x.calls.length,0);});
test('one failed agent stops the meeting, no fabricated ballots for absent participants',async()=>{
 let n=0;const x=setup({response:async(name,prompt,notify)=>{if(++n===3)throw Error('Gateway disconnected');notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:ballot(name)}});}});enable(x);const result=await x.svc.run({manual:true});const row=x.svc.get(result.id);assert.equal(row.status,'blocked');assert.equal(row.turns.length,3);assert.equal(row.turns[2].status,'failed');assert.equal(row.decision,null);assert.equal(row.turns.filter(t=>t.vote).length,2);
});
test('missing ballot line cannot be misrepresented as a vote or forced conclusion',async()=>{
 const x=setup({response:async(name,prompt,notify)=>{notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content: 'My thoughtful opinion has no structured vote lines.'}});}});enable(x);const result=await x.svc.run({manual:true});const row=x.svc.get(result.id);assert.equal(row.status,'needs-review');assert.equal(row.decision.stance,'INCOMPLETE VOTE');assert.equal(row.voteTally.total,0);
});
test('restart keeps archive and marks a running record interrupted without replay',async()=>{
 const x=setup();enable(x);const result=await x.svc.run({manual:true});const second=setup({dir:x.dir,time:x.now});assert.equal(second.svc.status().meetingCount,1);assert.equal(second.svc.get(result.id).voteTally.total,8);await second.svc.tick();assert.equal(second.calls.length,0);
 const sample={format:'luna-hourly-meetings-v59-1',id:'meeting-123-abcdef12',createdAt:x.now,scheduledAt:utcSlot(x.now)*3600000,source:'hourly-scheduler',status:'running',endedAt:null,agenda:{title:'Test'},participants:['Rachel'],turns:[],evidence:[],evidenceStatus:'pending',decision:null,error:null};sample.digest=crypto.createHash('sha256').update(JSON.stringify(sample)).digest('hex');fs.writeFileSync(path.join(x.dir,'records',sample.id+'.json'),JSON.stringify(sample));const third=setup({dir:x.dir,time:x.now});assert.equal(third.svc.get(sample.id).status,'interrupted');assert.equal(third.calls.length,0);
});
test('no arbitrary per-hour spending retry after completion and hard daily model cap declared',()=>{const x=setup();assert.equal(x.svc.status().limits.maxCallsPerDay,250);assert.equal(x.svc.status().limits.noCatchUp,true);});
test('navigation, cinematic meeting presentation and truthful vote widgets are present',()=>{
 const root=path.resolve(__dirname,'..','public');for(const name of ['mission-control.html','messaging.html','solar-shell.js'])assert.match(fs.readFileSync(path.join(root,name),'utf8'),/(hourly-meetings-v59|hourly-meeting-room)\.html/);
 const html=fs.readFileSync(path.join(root,'hourly-meetings-v59.html'),'utf8');for(const word of ['DIRECTIVE','ATTENDANCE','SOURCE REGISTER','MEETING','THE COMMITTEE DECISION','hcFullCouncil','hcLongBar','hcConfidence','hcLeverage'])assert.ok(html.includes(word),word);
 const css=fs.readFileSync(path.join(root,'hourly-meetings-v59.css'),'utf8');assert.match(css,/prefers-reduced-motion/);assert.match(css,/hc-board-illuminate/);
});
