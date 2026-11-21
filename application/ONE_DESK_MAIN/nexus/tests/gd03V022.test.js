'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const hale=require('../institution/integrityOversightV022');
const life=require('../institution/autonomousInvestmentV022');
const v830=require('../institution/autonomousIntelligenceV830');
const digest=x=>crypto.createHash('sha256').update(String(x)).digest('hex');
const start=Date.parse('2026-11-21T05:00:00.000Z');
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'gd03-v022-'));
const time=()=>{let ms=start;return {now:()=>ms,step:n=>{ms+=n},date:()=>new Date(ms).toISOString()};};
function quote(clock,{provider='Hyperliquid public perpetuals',price=72000,kind='PERPETUAL_MARKET',source='A',offset=1000}={}){
 const at=new Date(clock.now()-offset).toISOString();return {kind,provider,symbol:'BTC',value:price,sourceDigest:digest(source),observedAt:at,retrievedAt:at,reportedStatus:'VERIFIED'};
}
function context(){const c=time(),dir=temp(),oversight=hale.create({directory:dir,now:c.now});
 const jobs=[],autonomy={status:()=>({jobs:jobs.map(x=>({id:x.id})),status:'PAUSED_OR_EXPIRED'}),detail:id=>jobs.find(x=>x.id===id)};
 const s=life.create({directory:dir,now:c.now,autonomy,oversight});return {c,dir,oversight,s,jobs,autonomy};}
function completedJob(clock,withReceipt=true){
 const record=(i,kind,agent,result)=>({id:'step-'+i,kind,agent,status:'COMPLETED',result,receipt:agent&&withReceipt?{receiptId:'real-receipt-'+i}:null});
 const steps=[record(1,'TOOL',null,{sourceDigest:digest('source-tool')}),
  record(2,'AGENT','Alpha',{finding:'Trend evidence.',sourceRefs:['step-1']}),
  record(3,'CHALLENGE','Sigma',{finding:'Historical regimes may invalidate.',sourceRefs:['step-1']}),
  record(4,'SYNTHESIS','Rachel',{finding:'Falsifiable directional hypothesis',sourceRefs:['step-1'],structuredHypothesis:{direction:'LONG',horizonDays:1,
   probability:.6,mechanism:'Test market momentum effects using timestamped BTC observations.',
   invalidation:'Price falls or source time window fails.',testMethod:'Precommit a direction then evaluate a future validated mark.',
   supportingEvidence:['step-1','step-2'],contradictions:['Macro regime may reverse trend'],costAssumptions:'5bps+5bps illustrative'}})];
 return {id:'source-job-abcdef',status:'COMPLETED',title:'BTC momentum study',origin:'EVENT_DETECTOR',symbol:'BTC',createdAt:new Date(clock.now()-30000).toISOString(),
  updatedAt:new Date(clock.now()).toISOString(),steps,modelCalls:withReceipt?[2,3,4].map(i=>({status:'COMPLETED',receiptId:'real-receipt-'+i})):[],
  finalConclusion:'Check future price after 1 day'};
}
test('GD03 source validation: approved perpetual quote with digest/timestamps is admitted',()=>{
 const c=time();const result=hale.validateObservation(quote(c),{now:c.now()});assert.equal(result.status,'VERIFIED');});
test('GD03 data integrity rejects missing, future, stale and unauthorized market quotes',()=>{
 const c=time(),base=quote(c);assert.equal(hale.validateObservation({...base,sourceDigest:''},{now:c.now()}).status,'BLOCKED');
 assert(hale.validateObservation({...base,provider:'unapproved'},{now:c.now()}).reasons.includes('UNAPPROVED_PROVIDER'));
 assert(hale.validateObservation({...base,observedAt:new Date(c.now()+10000).toISOString()},{now:c.now()}).reasons.includes('FUTURE_TIMESTAMP'));
 assert(hale.validateObservation({...base,observedAt:new Date(c.now()-60000).toISOString(),retrievedAt:new Date(c.now()-60000).toISOString()},{now:c.now()}).reasons.includes('STALE_DATA'));
});
test('GD03 source-aware freshness keeps long-form economic releases separate from quotes',()=>{
 const c=time(),e={...quote(c),kind:'ECONOMIC_RELEASE',provider:'BLS',value:2.4,observedAt:new Date(c.now()-7*86400000).toISOString()};
 assert.equal(hale.validateObservation(e,{now:c.now()}).status,'VERIFIED');
 assert(hale.validateObservation({...e,kind:'PERPETUAL_MARKET',provider:'Hyperliquid public perpetuals'},{now:c.now()}).reasons.includes('STALE_DATA'));
});
test('GD03 Hale creates persisted incident and blocks unverified evidence, no LLM output is forged',()=>{
 const x=context(),bad=quote(x.c,{offset:60000});const evidence=x.oversight.inspect(bad,{context:'RESEARCH'});
 assert.equal(evidence.decision,'BLOCKED');assert.equal(x.oversight.gate([evidence.id]).status,'BLOCKED');
 const incident=x.oversight.status().incidents[0];assert.equal(incident.status,'OPEN');
 const assessment=x.oversight.examine(incident.id);assert.equal(assessment.status,'DETERMINISTICALLY_ASSESSED');
 assert.equal(assessment.assessment,'INDEPENDENT_RULE_ENGINE_NOT_LLM_HALE');
 const reload=hale.create({directory:x.dir,now:x.c.now});assert.equal(reload.status().incidents[0].status,'DETERMINISTICALLY_ASSESSED');
});
test('GD03 Hale identifies conflicting contemporaneous independent price providers',()=>{
 const x=context();x.oversight.inspect({...quote(x.c,{kind:'SPOT_MARKET',provider:'Coinbase Exchange',price:70000,source:'first'})});
 const bad=x.oversight.inspect({...quote(x.c,{kind:'SPOT_MARKET',provider:'Kraken',price:74000,source:'second'})});
 assert.equal(bad.decision,'BLOCKED');assert(bad.reasons.includes('MATERIAL_CROSS_SOURCE_CONFLICT'));
});
test('GD03 Hale does not falsely equate a provider incident with a confirmed software defect',()=>{
 const x=context(),e=x.oversight.inspect(quote(x.c,{offset:60000})),i=x.oversight.examine(x.oversight.status().incidents[0].id);
 assert.throws(()=>x.oversight.refer(i.id,{softwareEvidence:[]}),/REPRODUCTION_REQUIRED/);
 assert.equal(x.oversight.status().incidents[0].referral,null);
});
test('GD03 Hale referral to JARVIS requires reproducible test evidence and actual issue receipt',()=>{
 const c=time(),dir=temp(),issues=[],s=hale.create({directory:dir,now:c.now,onIssue:i=>{issues.push(i);return {id:'JD-123456'};}});
 s.inspect(quote(c,{offset:60000}));const incident=s.examine(s.status().incidents[0].id);
 const r=s.refer(incident.id,{softwareEvidence:['test:price-validator-regression']});
 assert.equal(r.referral.jarvisIssueId,'JD-123456');assert.equal(issues.length,1);
});
test('GD03 persisted records detect tampering without fabricating a replacement',()=>{
 const x=context();x.oversight.inspect(quote(x.c));const v=JSON.parse(fs.readFileSync(x.oversight.file));v.evidence[0].value=1;
 fs.writeFileSync(x.oversight.file,JSON.stringify(v));assert.throws(()=>x.oversight.verify(),/DISK_CHANGED|RECORD_TAMPERED/);
});
test('GD03 real recorded research jobs are projected without initiating extra model requests',()=>{
 const x=context(),j=completedJob(x.c,false);j.status='RUNNING';x.jobs.push(j);
 const r=x.s.sync();assert.equal(r.jobsInspected,1);const status=x.s.status();assert.equal(status.research[0].status,'RUNNING');
 assert.equal(status.hypotheses.length,0);assert.match(status.capabilities.automaticPaperEntry,/BLOCKED/);
});
test('GD03 rejects forged or incomplete committees and source-free model predictions',()=>{
 const x=context();x.oversight.inspect(quote(x.c));const j=completedJob(x.c,false);x.jobs.push(j);
 assert.equal(x.s.ingestJob(j).status,'COMPLETED_RESEARCH_NOT_QUALIFIED_FOR_FORECAST');
 assert.equal(x.s.status().hypotheses.length,0);
 assert.equal(life.qualifyingResearch(j),false);
});
test('GD03 records one immutable, prospective hypothesis only after independently sourced baseline',()=>{
 const x=context();x.oversight.inspect(quote(x.c));const j=completedJob(x.c);x.jobs.push(j);
 const h=x.s.ingestJob(j);assert(h.id.startsWith('h022-'));assert.equal(h.status,'PRECOMMITTED_RESEARCH_FORECAST');
 assert.equal(h.paperTradingAuthority,'NONE');assert.equal(h.originalSynthesisReceipt,'real-receipt-4');
 assert.equal(x.s.ingestJob(j).status,'COMPLETED');assert.equal(x.s.status().hypotheses.length,1);
});
test('GD03 chronology: future observations cannot settle a prediction prematurely',()=>{
 const x=context();x.oversight.inspect(quote(x.c));const j=completedJob(x.c);x.s.ingestJob(j);
 x.c.step(50000);const obs=x.s.ingestObservation(quote(x.c,{source:'early'}));assert.equal(obs.forecastsEvaluated,0);
 assert.equal(x.s.status().evaluations.length,0);
});
test('GD03 independent future forecast scoring is reproducible and idempotent',()=>{
 const x=context();x.oversight.inspect(quote(x.c));x.s.ingestJob(completedJob(x.c));
 x.c.step(86400000+60000);const obs=quote(x.c,{price:75000,source:'later'});
 assert.equal(x.s.ingestObservation(obs).forecastsEvaluated,1);
 assert.equal(x.s.ingestObservation(obs).forecastsEvaluated,0);
 const score=x.s.status().evaluations[0];assert.equal(score.directionOutcome,'CORRECT');
 assert.equal(score.brierScore,.16);assert.equal(score.financialPnl,null);
 const restarted=life.create({directory:x.dir,now:x.c.now,oversight:x.oversight,autonomy:x.autonomy});
 assert.equal(restarted.status().evaluations.length,1);assert.equal(restarted.status().hypotheses.length,1);
});
test('GD03 rejects unstructured or unsupported forecasts and does not invent confidence',()=>{
 const x=context(),j=completedJob(x.c);j.steps[3].result.structuredHypothesis.supportingEvidence=['invented-tool'];
 assert.throws(()=>life.validateHypothesis(j.steps[3].result.structuredHypothesis,j),/CITES_NO_COMPLETED_TOOL/);
 const h={...j.steps[3].result.structuredHypothesis,probability:1.2};assert.throws(()=>life.validateHypothesis(h,j),/PROBABILITY/);
});
test('GD03 integration status never confuses research hypotheses with automatic orders',()=>{
 const x=context();x.oversight.inspect(quote(x.c));x.s.ingestJob(completedJob(x.c));const s=x.s.status();
 assert.equal(s.liveTrading,'DISABLED');assert.equal(s.hypotheses[0].paperTradingAuthority,'NONE');
 assert.equal(s.paperAccounts[0].status,'UNAVAILABLE');
 assert(!('placePaperOrder' in x.s));assert(!('executeOrder' in x.s));
});
test('GD03 source has no new independent paid worker timer, browser-simulated activity or paper POST route',()=>{
 const source=fs.readFileSync(path.join(__dirname,'../institution/autonomousInvestmentV022.js'),'utf8');
 const server=fs.readFileSync(path.join(__dirname,'../server.js'),'utf8');
 assert(!/setInterval\s*\(/.test(source));assert(!/app\.post\('\/api\/v022\/.*(?:paper|trade|order)/.test(server));
 assert.match(server,/autonomyV830Service\.subscribe/);assert.match(server,/onIssue:issue=>jarvisV016Service\.addIssue/);
});
test('GD03 real V830 scan emits provider-failure evidence into independent Hale journal without extra paid work',async()=>{
 const c=time(),dir=temp(),market={quote:async()=>({symbol:'BTC',marketType:'PERPETUAL',provider:'Hyperliquid public perpetuals',
  markPx:60000,at:new Date(c.now()-61000).toISOString(),retrievedAt:new Date(c.now()-60000).toISOString(),sourceDigest:digest('stale')})};
 const s=v830.create({directory:path.join(dir,'v830'),now:c.now,market,model:async()=>{throw Error('no model expected');},autoTimer:false});
 const o=hale.create({directory:path.join(dir,'hale'),now:c.now});
 const l=life.create({directory:path.join(dir,'life'),now:c.now,autonomy:s,oversight:o});s.subscribe(l.sourceEvent);
 s.configure({enabled:true,approval:'AUTHORISE ONE DESK RESEARCH AUTONOMY',expiresAt:new Date(c.now()+3600000).toISOString(),maxCalls:3,
  allowedAgents:['Rachel','Alpha','Sigma'],symbols:['BTC'],planner:'Rachel',autoResearch:true,pollMinutes:5});
 const result=await s.scan();assert.equal(result.newProposals,0);
 const incident=o.status().incidents[0];assert(incident);assert.equal(incident.status,'DETERMINISTICALLY_ASSESSED');
 assert(incident.reasons.includes('STALE_DATA'));
 assert.equal(s.status().modelCallsUsed,0);assert.equal(l.status().hypotheses.length,0);s.stop();
});
test('GD03 data gate revalidates previously fresh evidence at decision time',()=>{
 const x=context(),e=x.oversight.inspect(quote(x.c));assert.equal(x.oversight.gate([e.id]).status,'PASS');
 x.c.step(120000);assert.equal(x.oversight.gate([e.id]).status,'BLOCKED');
});
test('GD03 independent safety and evidence code are protected from autonomous Genesis source edits',()=>{
 const tools=require('../institution/genesisToolsV900');
 for(const file of ['integrityOversightV022','autonomousInvestmentV022','autonomousIntelligenceV830']){
  assert.throws(()=>tools.cleanPath('nexus/institution/'+file+'.js',{write:true}),/GENESIS_PROTECTED_SOURCE_REVIEW_REQUIRED/);
 }
 assert.equal(tools.cleanPath('nexus/public/one-desk-v022.css',{write:true}),'nexus/public/one-desk-v022.css');
});
test('GD03 deterministically records no-trade as default without a qualified strategy or standing mandate',()=>{
 const x=context();x.oversight.inspect(quote(x.c));x.s.ingestJob(completedJob(x.c));
 const s=x.s.status();assert.equal(s.decisions.length,1);assert.equal(s.decisions[0].action,'NO_TRADE');
 assert.equal(s.decisions[0].paperOrderId,null);assert.equal(s.decisions[0].authority,'DETERMINISTIC_POLICY_NOT_AGENT_VOTE');
});
test('GD03 thesis monitoring records adverse verified changes and never makes a financial mutation',()=>{
 const x=context();x.oversight.inspect(quote(x.c));x.s.ingestJob(completedJob(x.c));
 x.c.step(60000);x.s.ingestObservation(quote(x.c,{price:67500,source:'adverse'}));
 const s=x.s.status();assert.equal(s.monitoring.length,1);assert.equal(s.monitoring[0].modelReview,'NOT_DISPATCHED');
 assert.equal(s.evaluations.length,0);assert.equal(s.paperAccounts[0].status,'UNAVAILABLE');
});
