'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {create,AGENDA,ROSTER,parseBallot,prepareInputs,riskGate,tally,validateRecord,nextHour,phase}=require('../institution/investmentCommitteeV60');
const dir=()=>fs.mkdtempSync(path.join(os.tmpdir(),'ld-committee-60-'));
const evidence=async()=>({required:true,status:'covered',at:'2026-11-19T01:00:00.000Z',errors:[],items:[{id:'issuer',provider:'NVIDIA issuer',url:'https://nvidianews.nvidia.com/news/nvidia-announces-ceo-transition',kind:'official-document',sha256:'a'.repeat(64),reportedAt:'2026-11-12',retrievedAt:'2026-11-19T01:00:00.000Z',verifiedFact:true,excerpt:'Board announced leadership succession.'}]});
const makeVote=(name='Rachel',direction='LONG',confidence=67)=>`THESIS: [LIVE-1] Investment hypothesis ${name}, catalysts contingent on further pricing.\nCOUNTERCASE: Price can overstate expectations.\nINVALIDATION: Delivery and revenue decline.\nHORIZON: 1–4 weeks\nUNCERTAINTY: Missing current quote and portfolio risk.\nDIRECTIONAL VOTE: ${direction}\nVOTE CONFIDENCE: ${confidence}%${name==='Dimon'?`\nCEO FINAL DIRECTION: ${direction}\nCEO DECISION RATIONALE: After Rachel synthesis and dissent, final decision is ${direction}.`: ''}`;
function setup({source=evidence,response,ready=()=>true,directory=dir(),time=Date.UTC(2026,10,19,1,5)}={}){
 let now=time;const calls=[];const sendAgent=async(name,prompt,notify,options)=>{calls.push({name,prompt,options});if(response)return response(name,prompt,notify,options);notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:makeVote(name)}});};
 const svc=create({directory,now:()=>now,fetchEvidence:source,sendAgent,connectionReady:ready,autoTimer:false});return {svc,calls,directory,setNow:x=>{now=x},get now(){return now;}};
}
const enable=(x,limit=4)=>x.svc.configure({enabled:true,dayLimit:limit,acknowledgement:'AUTHORISE V6 HOURLY RESEARCH'});
test('v6.0 preserves canonical 28 voting seats, Hale never participates and every routine agenda has 8',()=>{
 assert.equal(ROSTER.length,28);assert.ok(!ROSTER.includes('Hale'));assert.equal(AGENDA.length,4);
 for(const a of AGENDA){assert.equal(a.specialists.length,8);assert.equal(a.specialists[6],'Rachel');assert.equal(a.specialists[7],'Dimon');assert.ok(a.specialists.every(n=>ROSTER.includes(n)));assert.ok(a.question.includes('LONG or SHORT'));}
});
test('Owner must affirm a bounded daily meeting budget; unapproved execution is rejected',async()=>{
 const x=setup();assert.equal(x.svc.status().enabled,false);assert.throws(()=>x.svc.configure({enabled:true,dayLimit:24}),/OWNER_COST_CONSENT/);assert.throws(()=>x.svc.configure({enabled:true,dayLimit:25,acknowledgement:'AUTHORISE V6 HOURLY RESEARCH'}),/DAILY_MEETING_BUDGET/);await assert.rejects(()=>x.svc.run({manual:true}),/SCHEDULE_DISABLED/);assert.equal(x.calls.length,0);
});
test('individual first-round ballots are insulated from prior within-meeting replies, then challenge sees compact positions',async()=>{
 const x=setup();enable(x);const summary=await x.svc.run({manual:true});const row=x.svc.get(summary.id);
 assert.equal(row.status,'complete');assert.equal(x.calls.length,8);assert.equal(row.turns.length,8);assert.equal(row.voteTally.total,8);assert.ok(row.turns.every(t=>t.status==='complete'&&t.messageId&&t.replySha256&&t.vote));
 assert.ok(x.calls.slice(0,4).every(c=>c.prompt.includes('deliberately withheld')&&!c.prompt.includes('PRIOR RECORDED MODEL OPINIONS')));
 assert.ok(x.calls[4].prompt.includes('PRIOR RECORDED MODEL OPINIONS'));assert.ok(x.calls[4].prompt.includes('[LIVE-1]'));
 assert.ok(x.calls.every(c=>c.options.initiator==='scheduled'&&c.options.safeResearchOnly===true&&c.options.meetingId===row.id));
 assert.equal(row.decision.stance,'LONG');assert.equal(row.decision.market,row.agenda.symbol);assert.equal(row.decision.trading,'OFF');assert.equal(row.decision.approvedByOwner,false);
 assert.equal(row.decision.proposedLeveragePct,0);assert.equal(row.decision.risk.riskStatus,'NOT_ACTIONABLE');assert.equal(validateRecord(row),row);
});
test('result includes evidence inventory, input gaps, actual dissent, thresholded conviction and noncalibrated framing',async()=>{
 const x=setup({response:async(name,prompt,notify)=>{notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:makeVote(name,name==='Axiom'?'SHORT':'LONG',name==='Rachel'?85:67)}});}});enable(x);
 const res=await x.svc.run({manual:true});const row=x.svc.get(res.id);assert.equal(row.decision.agreementPct,88);assert.equal(row.voteTally.short,1);
 assert.ok(row.decision.confidencePct>0&&row.decision.confidencePct<=90);assert.equal(row.decision.subjectiveConvictionNotProbability,true);
 assert.equal(row.inputs.sourceCount,1);assert.equal(row.inputs.evidenceGrade,'DOCUMENTARY_ONLY');assert.ok(row.inputs.missingInputs.some(x=>x.includes('volatility')));
 assert.match(row.decision.hypothesis,/LIVE-1/);assert.match(row.decision.countercase,/Price/);
});
test('parsing prevents fake citations, malformed confidence, fabricated participant votes',()=>{
 assert.equal(parseBallot('DIRECTIONAL VOTE: LONG\nVOTE CONFIDENCE: 130%','Axiom',1),null);
 assert.equal(parseBallot('THESIS: X','Axiom',1),null);
 const result=parseBallot('DIRECTIONAL VOTE: SHORT\nVOTE CONFIDENCE: 9%\nTHESIS: [LIVE-2] [LIVE-5]','Axiom',2);
 assert.equal(result.confidence,9);assert.deepEqual(result.evidenceRefs,[2]);assert.equal(result.direction,'SHORT');
});
test('tie resolved by authentic final CEO ballot, not synthetic vote',async()=>{
 let i=0;const x=setup({response:async(name,prompt,notify)=>{i++;notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:makeVote(name,i%2===0?'SHORT':'LONG',52)}});}});enable(x);
 const result=await x.svc.run({manual:true});const row=x.svc.get(result.id);assert.equal(row.voteTally.leader,'TIE');assert.equal(row.decision.stance,'SHORT');assert.match(row.decision.voteReason,/resolves tied committee vote/);
});
test('uncertain majority still submits a directional research lean but 0 leverage',async()=>{
 const x=setup({response:async(name,prompt,notify)=>{notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:makeVote(name,'SHORT',4)}});}});enable(x);
 const res=await x.svc.run({manual:true});const row=x.svc.get(res.id);assert.equal(row.decision.stance,'SHORT');assert.ok(row.decision.confidencePct<10);assert.equal(row.decision.proposedLeveragePct,0);
});
test('source outage blocks before any model calls or directional output',async()=>{
 const x=setup({source:async()=>({required:true,status:'partial',at:new Date().toISOString(),items:[],errors:['issuer unavailable']})});enable(x);const res=await x.svc.run({manual:true});const r=x.svc.get(res.id);
 assert.equal(r.status,'blocked');assert.equal(x.calls.length,0);assert.equal(r.decision,null);assert.match(r.error,/SOURCE_PREFLIGHT_FAILED/);
});
test('gateway unavailable blocks immediately and records no false completed evidence',async()=>{
 const x=setup({ready:()=>false});enable(x);const res=await x.svc.run({manual:true});assert.equal(res.status,'blocked');assert.match(res.error,/HERMES_GATEWAY_NOT_READY/);assert.equal(x.calls.length,0);
});
test('failed Hermes specialist causes blocked archive, never an invented vote',async()=>{
 let i=0;const x=setup({response:async(name,prompt,notify)=>{i++;if(i===3)throw Error('gateway dropped');notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:makeVote(name)}});}});enable(x);
 const res=await x.svc.run({manual:true});const row=x.svc.get(res.id);assert.equal(row.status,'blocked');assert.equal(row.turns.length,3);assert.equal(row.turns.filter(t=>t.vote).length,2);assert.equal(row.decision,null);
});
test('missing signed ballot produces needs-review rather than forced accepted decision',async()=>{
 const x=setup({response:async(name,prompt,notify)=>{notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:'Useful opinion with NO valid vote.'}});}});enable(x);
 const res=await x.svc.run({manual:true});const r=x.svc.get(res.id);assert.equal(r.status,'needs-review');assert.equal(r.decision.stance,'INCOMPLETE');assert.equal(r.voteTally.total,0);
});
test('full council uses 28 actual Hermes messages, distinct explicit consent and excludes Hale',async()=>{
 const x=setup();enable(x);const result=await x.svc.run({manual:true,fullCouncil:true});const row=x.svc.get(result.id);
 assert.equal(result.status,'complete');assert.equal(x.calls.length,28);assert.equal(row.participants.length,28);assert.equal(row.turns.length,28);assert.equal(row.participants.at(-1),'Dimon');assert.ok(!row.participants.includes('Hale'));
});
test('next hourly slot runs exactly once and no catch-up after excessive delay',async()=>{
 const x=setup();enable(x,4);await x.svc.tick();assert.equal(x.calls.length,0);x.setNow(nextHour(x.now)+2000);await x.svc.tick();assert.equal(x.calls.length,8);await x.svc.tick();assert.equal(x.calls.length,8);
 x.setNow(nextHour(x.now)+15*60000);await x.svc.tick();assert.equal(x.calls.length,8);
 x.setNow(nextHour(x.now)+3000);await x.svc.tick();assert.equal(x.calls.length,16);
});
test('daily schedule cap prevents runaway calls without retries or catchup',async()=>{
 const x=setup();enable(x,2);for(let i=0;i<3;i++){x.setNow(nextHour(x.now)+4000);await x.svc.tick();}
 assert.equal(x.calls.length,16);assert.equal(x.svc.status().limits.usedTodayMeetings,2);assert.equal(x.svc.status().enabled,true);
});
test('restart preserves checksummed archive and never resumes interrupted paid work',async()=>{
 const x=setup();enable(x);const res=await x.svc.run({manual:true});const b=setup({directory:x.directory,time:x.now});assert.equal(b.svc.status().recent.length,1);assert.equal(b.svc.get(res.id).voteTally.total,8);
 const fake={format:'luna-investment-committee-v60-1',id:'committee-123-abc12345',createdAt:x.now,status:'running',endedAt:null,turns:[],evidence:[],agenda:{symbol:'BTC'},participants:['Rachel']};
 const digest=crypto.createHash('sha256').update(JSON.stringify(fake)).digest('hex');fs.writeFileSync(path.join(x.directory,'records',fake.id+'.json'),JSON.stringify({...fake,digest}));
 const c=setup({directory:x.directory,time:x.now});assert.equal(c.svc.get(fake.id).status,'interrupted');assert.equal(c.calls.length,0);
});
test('source records and market risk data do not become invented leverage',()=>{
 const pack={status:'covered',at:'2026-11-19T01:00:00Z',items:[{provider:'Coinbase Exchange',retrievedAt:'2026-11-19T01:00:00Z',observations:{instrument:'BTC-USD spot',price:90000,quoteAgeMs:3000,units:'USD',quoteTime:'2026-11-19T00:59:57Z'}}]};
 const inputs=prepareInputs(AGENDA[1],pack);assert.equal(inputs.quote.price,90000);assert.equal(inputs.evidenceGrade,'LIMITED_WITH_SPOT_REFERENCE');
 const policy=riskGate({inputs,confidence:95,agreement:100,ballots:[{confidence:99}]});assert.equal(policy.proposedAdditionalLeveragePct,0);assert.equal(policy.permittedBrokerOrders,0);
});
test('new live route and polished reduced-motion presentation exist; older v5.9 retained',()=>{
 const root=path.resolve(__dirname,'..');const server=fs.readFileSync(path.join(root,'server.js'),'utf8');assert.match(server,/investmentCommitteeV60/);assert.match(server,/autoTimer:false/);
 const p=path.join(root,'public');for(const f of ['mission-control.html','messaging.html','solar-shell.js'])assert.match(fs.readFileSync(path.join(p,f),'utf8'),/(investment-committee-v60|hourly-meeting-room)\.html/);
 const html=fs.readFileSync(path.join(p,'investment-committee-v60.html'),'utf8');for(const needle of ['INSTITUTIONAL DECISION PROTOCOL','OWNER MANDATE','SOURCE REGISTER','STRONGEST COUNTERCASE','vMissing','vRun','vDayLimit','vStageCount'])assert.ok(html.includes(needle),needle);
 const css=fs.readFileSync(path.join(p,'investment-committee-v60.css'),'utf8');assert.match(css,/prefers-reduced-motion/);assert.match(css,/hc-board-illuminate/);
});

test('manual debate gives challengers the real previous remark, two return turns, and just eight ballots',async()=>{
 const x=setup({response:async(name,prompt,notify)=>{notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:'FLOOR: Specific claim from '+name+' on this agenda.\n'+makeVote(name)}})}});
 enable(x);const out=await x.svc.run({manual:true,debate:true});const row=x.svc.get(out.id);
 assert.equal(x.calls.length,10);assert.equal(row.turns.length,8);assert.equal(row.rebuttals.length,2);assert.equal(row.voteTally.total,8);assert.equal(x.svc.status().limits.usedTodayCalls,10);
 assert.ok(x.calls[1].prompt.includes('Specific claim from '+x.calls[0].name));assert.equal(x.calls[6].name,x.calls[0].name);assert.equal(x.calls[7].name,x.calls[5].name);
 assert.ok(x.calls[8].prompt.includes('Right-of-reply record'));assert.ok(row.rebuttals.every(t=>t.vote===null));assert.equal(row.status,'complete');
});
test('hourly debates need explicit ten-turn consent and count both return turns',async()=>{
 const x=setup();assert.throws(()=>x.svc.configure({enabled:true,dayLimit:2,scheduledDebate:true,acknowledgement:'AUTHORISE V6 HOURLY RESEARCH'}),/DEBATE_COST_CONSENT/);
 x.svc.configure({enabled:true,dayLimit:2,scheduledDebate:true,acknowledgement:'AUTHORISE V6 HOURLY RESEARCH',debateConsent:'AUTHORISE TEN TURNS PER HOUR'});
 x.setNow(nextHour(x.now)+1000);await x.svc.tick();assert.equal(x.calls.length,10);await x.svc.tick();assert.equal(x.calls.length,10);
});
test('CEO closing ballot resolves a tie without a duplicate direction field and includes the CIO assessment',async()=>{
 let i=0;
 const x=setup({response:async(name,prompt,notify)=>{
  const text=makeVote(name,++i%2?'LONG':'SHORT',35).split('\nCEO FINAL DIRECTION:')[0];
  if(name==='Dimon'){assert.match(prompt,/MANDATORY CEO CLOSE/);assert.match(prompt,/Completed CIO assessment from Rachel/);}
  notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:text}});
 }});enable(x);const r=await x.svc.run({manual:true});assert.equal(r.voteTally.leader,'TIE');assert.equal(r.decision.stance,'SHORT');assert.equal(x.calls.length,8);
});
test('CEO cannot close a meeting with a neutral or contradictory final direction',async()=>{
 const x=setup({response:async(name,prompt,notify)=>{
  notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:makeVote(name).replace('CEO FINAL DIRECTION: LONG','CEO FINAL DIRECTION: NEUTRAL')}});
 }});enable(x);const r=await x.svc.run({manual:true});assert.equal(r.status,'needs-review');assert.equal(r.decision.stance,'INCOMPLETE');
});
test('both meeting pages have a single full-text transcript below the boardroom',()=>{
 for(const file of ['hourly-meeting-room','investment-committee-v60']){
  const html=fs.readFileSync(path.join(__dirname,'../public',file+'.html'),'utf8');
  assert.equal(html.match(/id="v63LiveScroll"/g).length,1);assert.doesNotMatch(html,/id="(?:debateFloor|gdFeedback|vTranscriptText)"/);
  assert.ok(html.indexOf('id="liveTranscript"')>html.indexOf('id="vOrbit"'));
 }
});
