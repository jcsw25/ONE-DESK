'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const names=require('./boardProfiles').map(p=>p.name),actions=['buy','hold','sell','avoid','watch'];
const benchmark=require('./decisionBenchmark');
const decisionAudit=require('./decisionAudit');
const comparison=require('./decisionComparison');
function create({directory,graph,guard=null,now=Date.now}={}){
 fs.mkdirSync(directory,{recursive:true});const file=path.join(directory,'cards.json');let cards=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):[];
 const persist=()=>require('./persistJSON').write(file,cards);
 // This fingerprint deliberately ignores retrieval timestamps, quote price fluctuations
 // and model interpretations. Only a material change in source-backed fundamentals
 // or quote *availability* can resume a blocked investment case.
 function evidenceSignature(asset){
  const metrics=Object.values(graph(asset)?.metrics||{});
  const facts=metrics.filter(m=>!['price','momentum20SessionsPct'].includes(m.name)).map(m=>({
   name:m.name,status:m.status,value:m.status==='sourced'?m.value:null,
   unit:m.unit||null,asOf:m.asOf||null,start:m.start||null,
   concept:m.concept||null,accession:m.accession||null
  })).sort((a,b)=>a.name.localeCompare(b.name));
  const freshQuote=metrics.find(m=>m.name==='price');
  const priceAvailable=freshQuote?.status==='sourced'&&Number.isFinite(freshQuote.observedAt)&&now()-freshQuote.observedAt<=120000;
  return crypto.createHash('sha256').update(JSON.stringify({facts,priceAvailable})).digest('hex');
 }
 function researchRequired(card,reason,blockers=[]){
  card.status='Research required';card.updatedAt=now();
  card.researchRequest={at:now(),requestedBy:card.challenge?.agent||'System',question:card.challenge?.text||'Obtain missing evidence',reason,blockers,baseline:evidenceSignature(card.asset)};
  return event(card,'research_required','System',{request:card.researchRequest});
 }
 // Restart-safe migration of cards produced before the research-required state existed.
 function migrateReviewed(){for(const card of cards){
  if(card.status==='Under debate'&&card.challenge?.review){
   const checks=assessment(card);
   researchRequired(card,'Earlier challenger review was not sufficient for Owner readiness',checks.blockers);
  }
 }}
 function invalidateExpiredReadiness(){
  for(const card of cards){
   if(card.status!=='Ready for Owner')continue;
   const checks=assessment(card);
   if(checks.blockers.length)researchRequired(card,'Previously reviewed evidence is no longer sufficient',checks.blockers);
  }
 }
 function reopenOnEvidence(){
  for(const card of cards){
   if(card.status!=='Research required'||!card.researchRequest)continue;
   const current=evidenceSignature(card.asset);
   if(current===card.researchRequest.baseline)continue;
   const sourced=Object.values(graph(card.asset)?.metrics||{}).some(m=>m.status==='sourced');
   if(!sourced)continue;
   const previous=card.researchRequest;
   card.status='Under debate';card.updatedAt=now();card.answer=null;
   if(card.challenge){delete card.challenge.review;card.challenge.requiresMoreResearch=true;}
   card.researchRequest=null;
   return event(card,'research_resumed','System',{priorRequest:previous,newEvidenceSignature:current});
  }
  return null;
 }
 function event(card,type,actor,data){const entry={id:crypto.randomUUID(),at:now(),type,actor,...data};card.history.push(entry);guard?.append('recommendation_'+type,actor,'shared',{cardId:card.id,...entry,recipients:names});persist();return card;}
 function get(id){const card=cards.find(c=>c.id===id);if(!card)throw Error('Unknown recommendation');return card;}
 function text(value,label,max=2000){if(typeof value!=='string'||!value.trim()||value.length>max)throw Error(label+' is required');return value.trim();}
 function texts(value,label){if(!Array.isArray(value)||!value.length||value.length>8)throw Error(label+' requires 1–8 entries');return value.map(v=>text(v,label,1000));}
 function payload(input){if(!actions.includes(input.action))throw Error('Action must be buy, hold, sell, avoid or watch');if(!Number.isInteger(input.horizonDays)||input.horizonDays<3||input.horizonDays>28)throw Error('Horizon must be 3–28 days');if(!Number.isFinite(input.confidence)||input.confidence<0||input.confidence>100)throw Error('Confidence must be 0–100');
  if(!Array.isArray(input.evidenceIds)||!input.evidenceIds.length||input.evidenceIds.length>8||input.evidenceIds.some(id=>typeof id!=='string'))throw Error('Supply 1–8 evidence IDs');
  if(!Array.isArray(input.unverifiedClaims)||input.unverifiedClaims.length>10||input.unverifiedClaims.some(v=>typeof v!=='string'||v.length>1000))throw Error('unverifiedClaims must be an explicit bounded list');
  if(input.probabilityUpPct!=null&&(!Number.isFinite(input.probabilityUpPct)||input.probabilityUpPct<0||input.probabilityUpPct>100))throw Error('probabilityUpPct must be a percentage between 0 and 100');
  return {action:input.action,horizonDays:input.horizonDays,confidence:input.confidence,confidenceReason:text(input.confidenceReason,'Confidence reason'),thesis:text(input.thesis,'Thesis'),risks:texts(input.risks,'Risks'),changesMind:text(input.changesMind,'Observable change conditions'),evidenceIds:[...new Set(input.evidenceIds)],unverifiedClaims:input.unverifiedClaims,probabilityUpPct:input.probabilityUpPct??null};
 }
 function assessment(card){const asset=graph(card.asset),byId=new Map(Object.values(asset?.metrics||{}).filter(m=>m.id).map(m=>[m.id,m])),blockers=[],keyEvidence=[];
  for(const id of card.evidenceIds){const saved=guard?.read?.(id,card.author,'shared');const metric=byId.get(id)||(saved?.tool==='asset_graph'&&saved.result?.asset===card.asset?saved.result:null);if(!metric||metric.status!=='sourced'){blockers.push('Unknown or superseded metric: '+id);continue;}
   if(!Number.isFinite(metric.value)||!metric.sourceId||!Number.isFinite(metric.fetchedAt)||metric.fetchedAt>now()||now()-metric.fetchedAt>172800000){blockers.push('Invalid, missing or stale source provenance: '+id);continue;}
   const observed=metric.observedAt??Date.parse(metric.asOf);
   if(!Number.isFinite(observed)||observed>now()){blockers.push('Invalid or future observation timestamp: '+id);continue;}keyEvidence.push({...metric,validation:'Code-matched source value/formula',interpretationVerified:false});}
  if(!keyEvidence.length)blockers.push('No validated key evidence');
  if(['buy','sell'].includes(card.action)&&(!asset?.metrics.price?.id||!keyEvidence.some(m=>m.name==='price'&&now()-m.observedAt<=120000)||now()-asset.metrics.price.observedAt>120000))blockers.push('Buy/sell requires a cited fresh source quote');
  if(card.unverifiedClaims.length)blockers.push('UNVERIFIED claims must be resolved; they are not key evidence');
  if(!card.challenge)blockers.push('Separate agent challenge required');if(!card.answer)blockers.push('Researcher answer required');if(!card.challenge?.review)blockers.push('Independent challenge review required');if(card.challenge?.requiresMoreResearch)blockers.push('Challenger has an unresolved research concern');
  return {blockers,keyEvidence,oldestDataPoint:keyEvidence.length?Math.min(...keyEvidence.map(m=>m.observedAt||Date.parse(m.asOf))):null,oldestRetrieval:keyEvidence.length?Math.min(...keyEvidence.map(m=>m.fetchedAt)):null};
 }
 function draft(author,asset,input){if(!names.includes(author)||!graph(asset))throw Error('Unknown author or asset');guard?.permission(author,'publish');const p=payload(input),card={id:crypto.randomUUID(),asset,assetClass:graph(asset).assetClass,author,...p,status:'Draft',createdAt:now(),updatedAt:now(),history:[],challenge:null,answer:null,decision:null,outcomes:[]};cards.push(card);return event(card,'draft',author,{proposal:p});}
 function challenge(id,actor,input){const card=get(id);if(!names.includes(actor)||actor===card.author)throw Error('A different agent must challenge');if(!['Draft','Under debate'].includes(card.status))throw Error('Card is not open to debate');guard?.permission(actor,'publish');card.challenge={agent:actor,text:text(input.text,'Challenge'),requiresMoreResearch:input.requiresMoreResearch===true,at:now()};card.answer=null;card.status='Under debate';card.updatedAt=now();return event(card,'challenge',actor,card.challenge);}
 function answer(id,actor,input){const card=get(id);if(actor!==card.author||!card.challenge||card.status!=='Under debate')throw Error('Only the researcher can answer an open challenge');guard?.permission(actor,'publish');const response=text(input.text,'Challenge response'),revision=input.revision?payload(input.revision):null;card.answer={agent:actor,text:response,at:now()};if(revision)Object.assign(card,revision);card.updatedAt=now();return event(card,'answer',actor,{answer:card.answer,revision});}
 function review(id,actor,input){const card=get(id);if(actor!==card.challenge?.agent||!card.answer||card.status!=='Under debate')throw Error('Only the challenger can review the answer');guard?.permission(actor,'publish');const reviewReason=text(input.reason,'Review rationale');card.challenge.requiresMoreResearch=input.resolved!==true;card.challenge.review=reviewReason;const a=assessment(card);event(card,'review',actor,{resolved:input.resolved===true,reason:card.challenge.review,blockers:a.blockers});if(a.blockers.length)return researchRequired(card,card.challenge.review,a.blockers);card.status='Ready for Owner';card.updatedAt=now();return event(card,'ready_for_owner',actor,{evidenceIds:card.evidenceIds});}
 function decide(id,token,decision,reason){
  if(!guard?.authenticate(token))throw Error('Owner authentication required');
  const card=get(id);if(!['Approved','Rejected'].includes(decision))throw Error('Invalid Owner decision');
  if(card.status!=='Ready for Owner')throw Error('Card is not Ready for Owner');
  // Validate everything before changing state: invalid input must not create an
  // in-memory approval or a partially persisted decision.
  const decisionReason=text(reason,'Decision reason');const checks=assessment(card);
  if(checks.blockers.length){researchRequired(card,'Owner review blocked: evidence changed or expired',checks.blockers);throw Error('Evidence changed or expired; new research required');}
  const at=now();const reviewedProposal={asset:card.asset,assetClass:card.assetClass,
   action:card.action,horizonDays:card.horizonDays,confidence:card.confidence,
   confidenceReason:card.confidenceReason,probabilityUpPct:card.probabilityUpPct??null,
   thesis:card.thesis,risks:[...card.risks],changesMind:card.changesMind,
   evidenceIds:[...card.evidenceIds],unverifiedClaims:[...card.unverifiedClaims],
   author:card.author,challenge:card.challenge?{...card.challenge}:null,
   response:card.answer?{...card.answer}:null};
  card.status=decision;card.updatedAt=at;
  const draftProposal=card.history.find(entry=>entry.type==='draft')?.proposal || null;
  const frozenDraft=draftProposal?JSON.parse(JSON.stringify(draftProposal)):null;
  card.decision={at,by:'Owner',reason:decisionReason,evidence:checks.keyEvidence,
   oldestDataPoint:checks.oldestDataPoint,reviewedProposal,
   discussion:decisionAudit.compareDraftToDecision(frozenDraft,reviewedProposal),
   initialProposal:frozenDraft,initialProposalHash:frozenDraft?decisionAudit.hash(frozenDraft):null,
   proposalHash:decisionAudit.hash(reviewedProposal)};
  card.benchmark=benchmark.initialise(card,at,checks.keyEvidence);
  card.comparison=comparison.prepare(frozenDraft,reviewedProposal,card.benchmark);
  return event(card,'decision','Owner',{decision,reason:decisionReason,
   proposalHash:card.decision.proposalHash,benchmarkStatus:card.benchmark.status,orderPlaced:false});
 }
 function outcome(id,token,input){if(!guard?.authenticate(token))throw Error('Owner authentication required');const card=get(id);if(!card.decision)throw Error('No Owner decision to review');const item={id:crypto.randomUUID(),at:now(),note:text(input.note,'Outcome note'),evidenceIds:Array.isArray(input.evidenceIds)?input.evidenceIds:[],verified:false};if(item.evidenceIds.length>8||item.evidenceIds.some(ref=>!guard.read(ref,card.author,'shared')))throw Error('Unknown outcome evidence');card.outcomes.push(item);return event(card,'outcome','Owner',{outcome:item,limitation:'Owner-recorded review; no fabricated return or profitability score'});}

 function observeMatured(){
  let scored=0;
  let missed=0;
  for(const card of cards){
   if(!card.decision||card.benchmark?.status!=='pending')continue;
   // A mismatched decision snapshot is not reliable enough for evaluation.
   if(decisionAudit.proposalIntegrity(card.decision).status!=='self_consistent'){
    card.benchmark={...card.benchmark,status:'integrity_hold',reason:'Decision snapshot integrity is not verifiable. No performance credit allowed.'};
    card.comparison=comparison.integrityHold(card.comparison);
    event(card,'benchmark_integrity_hold','System',{reason:card.benchmark.reason,orderPlaced:false});continue;
   }
   const next=benchmark.evaluate(card.benchmark,graph(card.asset)?.metrics?.price,now());
   const expired=next?null:benchmark.expire(card.benchmark,now());
   if(!next&&!expired)continue;
   card.benchmark=next||expired;card.updatedAt=now();
   if(next)card.comparison=comparison.score(card.comparison,next,card.decision.initialProposal,card.decision.reviewedProposal);
   else card.comparison=comparison.missing(card.comparison);
   if(next){scored++;event(card,'benchmark_evaluated','System',{outcome:next.outcome,orderPlaced:false});}
   else{missed++;event(card,'benchmark_missing_outcome','System',{reason:expired.reason,orderPlaced:false});}
  }
  return {evaluated:scored,missingOutcome:missed};
 }
 function performance(){
  const verified=cards.filter(c=>!c.decision||decisionAudit.proposalIntegrity(c.decision).status==='self_consistent');
  return {...benchmark.summarize(verified),comparison:comparison.summarize(verified),integrityHold:cards.filter(c=>c.benchmark?.status==='integrity_hold').length,excludedIntegrity:cards.length-verified.length};
 }
 function phase(card){
  if(['Approved','Rejected'].includes(card.status))return 'Decided / Rejected';
  if(card.status==='Ready for Owner')return 'Awaiting Owner decision';
  if(card.status==='Research required')return 'Researching (blocked)';
  if(card.status==='Under debate')return 'Under debate';
  if(card.status==='Draft')return 'Evidence gathered';
  return 'Researching';
 }
 function snapshot(){return cards.map(card=>{
  const decided=Boolean(card.decision),checks=decided?{keyEvidence:card.decision.evidence||[],blockers:[],oldestDataPoint:card.decision.oldestDataPoint||null,oldestRetrieval:null}:assessment(card);
  const status=card.status==='Ready for Owner'&&checks.blockers.length?'Research required':card.status;
  const effective={...card,status};
  return {...effective,...checks,phase:phase(effective),decisionIntegrity:decisionAudit.proposalIntegrity(card.decision),dissentingAgents:card.challenge?[card.challenge.agent]:[],supportingAgents:[card.author],thesisLabel:'Model interpretation, not independently verified',execution:'OFF'};
 });}
 migrateReviewed();
 return {draft,challenge,answer,review,decide,outcome,snapshot,get,reopenOnEvidence,invalidateExpiredReadiness,observeMatured,performance,discussion:()=>decisionAudit.summarize(cards)};
}
module.exports={create,actions};
