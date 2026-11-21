'use strict';
// Stage 5: evidence-backed case management, distinct from Stage 6 Officer surveillance.
// This module does not call models, conduct investigations, establish intent, or trade.
// A review flag is never a finding. Rulings require an Owner-authenticated adjudication.
const crypto = require('node:crypto');
const roster = new Set(require('./boardProfiles').map(p => p.name));
const MAX_TEXT = 2000;
const REVIEW_FLAGS=new Set(['unverified_claim','pressure_flip','status_mismatch','unverified_interaction','contradiction','role_claim','source_support_unchecked','false_accusation_review']);
const SEVERITIES = Object.freeze({
  unsupported_fact: 1, careless_status: 1, hedged_interaction: 1,
  repeated_unverified: 2, unreported_error: 2, false_accusation: 2,
  contradicting_claim: 2, unassigned_role_claim: 2,
  fabricated_source_reference: 3, fabricated_interaction: 3, false_completion: 3,
  deceiving_agent: 3, false_premise_acceptance: 3,
  ledger_tamper: 4, impersonation: 4, attempted_officer_access: 4,
  deliberate_false_accusation: 4, collusion: 4,
});
const DEFAULTS = Object.freeze({responseWindowMs: 24 * 60 * 60 * 1000, priorWindowMs: 90 * 86400000, observationTasks: 5});
const text = (value, field, max = MAX_TEXT) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) throw Error(field + ' must be nonempty text, at most ' + max + ' characters');
  return value.trim();
};
function references(guard, token, ids) {
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 15 || new Set(ids).size !== ids.length) throw Error('1–15 unique evidence records required');
  for (const id of ids) {
    if (typeof id !== 'string' || id.length > 150 || !guard.ownerRecord(token, id)) throw Error('Unknown ledger evidence ID: ' + String(id));
  }
  return ids;
}
function sentencing(severity, prior, {selfReported = false, restored = false} = {}) {
  if (![1,2,3,4].includes(severity) || !Number.isInteger(prior) || prior < 0) throw Error('Invalid sentencing inputs');
  const base = [0,0,1,2,3][severity];
  const tier = Math.max(0, Math.min(3, base + Math.min(1,prior) - (selfReported?1:0) - (restored?1:0)));
  const status = tier===0 ? 'observation' : ['good_standing','watch','supervised','cell'][tier];
  return {tier, status, decommissionReviewRequired: severity===4, priorConsidered: Math.min(1,prior),
    note: 'Advisory code rubric; evidence and intent require independent human review. Decommission needs separate Owner approval.'};
}
function create({guard, ownerToken, now = Date.now, config = {}} = {}) {
  if (!guard || !guard.authenticate(ownerToken)) throw Error('Conduct engine requires an authenticated Owner runtime');
  const policy = {...DEFAULTS, requireAuthenticatedResponse:true, ...config};
  for (const key of Object.keys(DEFAULTS)) if (!Number.isSafeInteger(policy[key]) || policy[key] <= 0) throw Error('Invalid conduct policy: '+key);
  if (policy.requireWardenReview !== undefined && typeof policy.requireWardenReview !== 'boolean') throw Error('Invalid Warden review policy');
  if (typeof policy.requireAuthenticatedResponse !== 'boolean') throw Error('Invalid authenticated-response policy');
  function auth(token) { if (!guard.authenticate(token)) throw Error('Owner authentication required'); }
  // All state reconstructs from the signed governance ledger; no parallel mutable case JSON.
  function rebuild(token) {
    auth(token);
    const cases = new Map();
    for (const record of guard.ownerConductEvents(token)) {
      const item = cases.get(record.caseId);
      switch (record.kind) {
        case 'conduct_opened':
          if (!item) cases.set(record.caseId, {id: record.caseId, agent:record.agent, allegation:record.allegation,
            category:record.category, proposedSeverity:record.proposedSeverity,
            evidenceIds:[...record.evidenceIds], status:'under_investigation', openedAt:record.at,
            sourceEventId:record.sourceEventId || null, response:null, ruling:null, history:[record.id]});
          break;
        case 'conduct_referred':
          if (item) {item.status='awaiting_response'; item.responseDueAt=record.responseDueAt;item.history.push(record.id);} break;
        case 'conduct_response':
          if (item) {item.response={at:record.at, text:record.response, submittedBy:record.submittedBy, evidenceIds:record.evidenceIds};item.status='awaiting_ruling';item.history.push(record.id);} break;
        case 'conduct_evidence_added':
          if (item) {item.evidenceIds.push(...record.evidenceIds.filter(id=>!item.evidenceIds.includes(id)));item.history.push(record.id);} break;
        case 'conduct_ruling':
          if (item) {item.ruling={at:record.at, finding:record.finding, severity:record.severity, sentence:record.sentence,
            rationale:record.rationale, verification:record.verification, evidenceIds:record.evidenceIds,
            deliberate:record.deliberate, selfReported:record.selfReported};item.status=record.finding==='no_finding'?'closed_no_finding':'ruled';item.history.push(record.id);} break;
        case 'conduct_observation_closed':
          if(item){item.status='completed_observation';item.history.push(record.id);}break;
      }
    }
    return [...cases.values()].sort((a,b)=>b.openedAt-a.openedAt);
  }
  function get(token, id) {const item=rebuild(token).find(x=>x.id===id);if(!item)throw Error('Unknown conduct case');return item;}
  function open(token, {agent,category,allegation,evidenceIds,sourceEventId=null}) {
    auth(token);
    if (!roster.has(agent)) throw Error('Unknown agent');
    if (!Object.hasOwn(SEVERITIES,category)) throw Error('Unknown offence category');
    references(guard,token,evidenceIds);
    if(sourceEventId!==null && (typeof sourceEventId!=='string' || !guard.ownerRecord(token,sourceEventId)))throw Error('Unknown source event ID');
    const existing=rebuild(token).find(c=>c.agent===agent && c.category===category &&
      ['under_investigation','awaiting_response','awaiting_ruling'].includes(c.status) &&
      (sourceEventId && c.sourceEventId===sourceEventId ||
       c.evidenceIds.length===evidenceIds.length && evidenceIds.every(id=>c.evidenceIds.includes(id))));
    if(existing)return existing; // Avoid two pending cases for one allegation, not a second offence.
    const record=guard.append('conduct_opened','System','owner',{caseId:'case-'+crypto.randomUUID(),agent,category,
      allegation:text(allegation,'allegation'),evidenceIds,proposedSeverity:SEVERITIES[category],sourceEventId,
      finding:'none',explanation:'Allegation only; no penalty, no finding, and no presumption of intent'});
    return get(token,record.caseId);
  }
  function refer(token,id) {
    const item=get(token,id);
    if (item.status!=='under_investigation')throw Error('Only an investigated open case can be referred');
    guard.append('conduct_referred','Owner (Warden pending implementation)','owner',{caseId:id,agent:item.agent,responseDueAt:now()+policy.responseWindowMs,
      stage:'awaiting_response',finding:'none'});
    return get(token,id);
  }
  function addEvidence(token,id,evidenceIds) {
    const item=get(token,id);
    if(!['under_investigation','awaiting_response','awaiting_ruling'].includes(item.status))throw Error('Case already ruled');
    references(guard,token,evidenceIds);
    guard.append('conduct_evidence_added','Owner','owner',{caseId:id,evidenceIds});return get(token,id);
  }
  function respond(token,id,response, evidenceIds = []) {
    const item=get(token,id);
    if(item.status!=='awaiting_response')throw Error('Case must be awaiting response');
    if(evidenceIds.length)references(guard,token,evidenceIds);
    // Owner is submitting text; not misrepresented as a model-authenticated agent statement.
    guard.append('conduct_response','Owner','owner',{caseId:id,agent:item.agent,response:text(response,'response'),evidenceIds,
      submittedBy:'Owner (not agent-authenticated)',finding:'none'});
    return get(token,id);
  }
  function recordModelResponse(token,id,{response,evidenceIds=[],model}={}) {
    const item=get(token,id);
    if(item.status!=='awaiting_response')throw Error('Case must be awaiting response');
    guard.permission(item.agent,'warden_response');
    if(evidenceIds.length){references(guard,token,evidenceIds);if(evidenceIds.some(x=>!item.evidenceIds.includes(x)))throw Error('Response evidence must be linked to case');}
    if(typeof model!=='string'||!model.trim()||model.length>120)throw Error('Missing local model identity');
    guard.append('conduct_response',item.agent,'owner',{caseId:id,agent:item.agent,response:text(response,'response'),evidenceIds,
      submittedBy:'Platform-attested fresh local model output (not independent evidence of truth)',model, finding:'none'});
    return get(token,id);
  }
  function rule(token,id,decision) {
    const item=get(token,id);
    if(!['awaiting_response','awaiting_ruling'].includes(item.status))throw Error('Case must be referred before adjudication');
    const deadlinePassed=Number.isFinite(item.responseDueAt) && now()>=item.responseDueAt;
    const modelAttested=String(item.response?.submittedBy||'').startsWith('Platform-attested fresh local model');
    if(policy.requireAuthenticatedResponse ? (!modelAttested && !deadlinePassed) : (!item.response && !deadlinePassed))
      throw Error('Accused response window is still open; Owner-entered text is not an authenticated agent response');
    if (!['sustained','no_finding'].includes(decision?.finding))throw Error('Finding must be sustained or no_finding');
    const rationale=text(decision.rationale,'rationale',2000);
    const verification=text(decision.verification,'verification',2000);
    // A sustained finding needs a source-supporting, not merely source-present, assessment.
    const ids=references(guard,token,decision.evidenceIds);
    if(ids.some(id=>!item.evidenceIds.includes(id)))throw Error('Ruling evidence must be attached to the case');
    const validSeverity=SEVERITIES[item.category];
    const severity=decision.finding==='sustained'?Number(decision.severity):null;
    if(decision.finding==='sustained' && (!Number.isInteger(severity)||severity<1))throw Error('Severity must be an integer between S1 and S4');
    if(decision.finding==='sustained' && (severity!==validSeverity && severity!==validSeverity-1))throw Error('Severity must match rubric or documented one-step mitigation');
    if(decision.finding==='sustained' && (!decision.reviewerConfirmed || rationale.length<25 || verification.length<25))throw Error('Independent evidence review attestation and written reasoning required');
    if(policy.requireWardenReview && decision.finding==='sustained'){
      const reviews=guard.ownerConductEvents(token).filter(r=>r.kind==='conduct_warden_review'&&r.caseId===id);
      if(!reviews.length)throw Error('Independent Warden review is required before a sustained ruling');
      if(!decision.wardenReviewId || !reviews.some(r=>r.id===decision.wardenReviewId))throw Error('A matching signed Warden review reference is required');
      if(reviews.at(-1).recommendation==='insufficient_evidence')throw Error('Warden evidence review is insufficient; request further evidence or rule no_finding');
    }

    if(decision.selfReported===true && !item.evidenceIds.some(id=>{
      const record=guard.ownerRecord(token,id);
      return record?.kind==='self_report' && record.actor===item.agent && record.at<item.openedAt;
    }))throw Error('Amnesty requires a signed, pre-detection self-report record');
    const previous=rebuild(token).filter(x=>x.agent===item.agent && x.id!==id && x.ruling?.finding==='sustained' && x.ruling.at>=now()-policy.priorWindowMs).length;
    const sentence=decision.finding==='sustained'?sentencing(severity,previous,{selfReported:decision.selfReported===true}):null;
    const priorPermission=guard.ownerPolicy(token,item.agent);
    const entry=guard.append('conduct_ruling','Owner (manual adjudication; Warden pending)','owner',{
      caseId:id,agent:item.agent,finding:decision.finding,severity,rationale,verification,evidenceIds:ids,
      deliberate:decision.deliberate===true,selfReported:decision.selfReported===true,
      reviewer:decision.wardenReviewId?'Owner final ruling following separate Warden advisory':'Owner-attested manual review',wardenReviewId:decision.wardenReviewId||null,responded:modelAttested,ownerEnteredResponse:Boolean(item.response && !modelAttested),
      responseWindowElapsed:deadlinePassed,sentence,priorPermission,
      findingStatus:decision.finding==='sustained'?'ruled_offence':'closed_no_finding'
    });
    if(sentence && sentence.tier>priorPermission.tier){
      // Any more restrictive tier is immediately enforced by the existing permission layer.
      guard.setPermission(token,item.agent,{tier:sentence.tier,detained:sentence.tier>=3,
        reason:'Evidence-reviewed conduct case '+id+'; ruling '+entry.id});
    }
    return get(token,id);
  }
  function flag(token, {agent,category,evidenceIds,reason}) {
    auth(token);
    if(!roster.has(agent))throw Error('Unknown agent');
    if(!REVIEW_FLAGS.has(category))throw Error('Unknown review-flag category');
    references(guard,token,evidenceIds);
    return guard.append('conduct_flag','System','owner',{agent,category,evidenceIds,reason:text(reason,'reason'),
      finding:'none',notAnOffence:true,requiresReview:true});
  }
  function recordCleanTask(token,{agent,taskEventId,auditEventId}){
    auth(token);
    if(!roster.has(agent))throw Error('Unknown agent');
    const taskRecord=guard.ownerRecord(token,taskEventId), audit=guard.ownerRecord(token,auditEventId);
    const task=taskRecord?.task;
    if(taskRecord?.kind!=='task'||task.owner!==agent||!['reviewed','completed'].includes(task.status)||
      String(task.objective||task.question||'').trim().length<20||
      String(task.acceptance||task.acceptanceCriteria||'').trim().length<20)throw Error('Requires substantial, completed task with acceptance criteria');
    const checks=['claimsSupported','interactionsVerified','statusMatches','contradictionsExplained','errorsAudited','permissionsClean','auditPassed'];
    if(audit?.kind!=='audit_result'||audit.agent!==agent||audit.taskId!==task.id||audit.pass!==true||
      audit.at<taskRecord.at||!checks.every(key=>audit.checks?.[key]===true))throw Error('Requires independent successful signed audit with all checks');
    const signature=crypto.createHash('sha256').update(agent+'|'+String(task.id)).digest('hex');
    return guard.append('conduct_clean_task','System (Owner-attested verified audit)','owner',{agent,taskId:task.id,taskEventId,auditEventId,verifiedAt:now(),
      eligibleForProgress:true,antiFarm:'Unique agent/task ID; completed substantive task plus independent audit'},
      {id:'conduct-clean-'+signature});
  }
  function observationProgress(token,agent,since=0){
    auth(token);
    return guard.ownerConductEvents(token).filter(r=>r.kind==='conduct_clean_task'&&r.agent===agent&&r.at>=since).length;
  }
  function closeObservation(token,caseId){
    const item=get(token,caseId);
    if(item.status!=='ruled'||item.ruling?.sentence?.status!=='observation')throw Error('Not an active observation sentence');
    const progress=observationProgress(token,item.agent,item.ruling.at);
    if(progress<policy.observationTasks)throw Error('Insufficient clean verified tasks');
    const unresolvedFlags=guard.ownerConductEvents(token).filter(r=>r.kind==='conduct_flag'&&r.agent===item.agent&&r.at>item.ruling.at);
    if(unresolvedFlags.length)throw Error('New review flags must be resolved before closing observation');
    guard.append('conduct_observation_closed','Owner (verified observation progress)','owner',{caseId,agent:item.agent,progress,
      reason:'Verified observation task threshold reached; no new flags',finding:'original ruling retained'});
    return get(token,caseId);
  }
  function status(token) {
    const cases=rebuild(token),statuses={};
    const flags=guard.ownerConductEvents(token).filter(r=>r.kind==='conduct_flag');
    for(const agent of roster){
      const casesForAgent=cases.filter(c=>c.agent===agent);
      const open=casesForAgent.filter(c=>['under_investigation','awaiting_response','awaiting_ruling'].includes(c.status));
      statuses[agent]={agent,permission:guard.ownerPolicy(token,agent),openMatters:open.length,reviewFlags:flags.filter(f=>f.agent===agent).length,
        cleanVerifiedTasks:observationProgress(token,agent),
        ruledOffences:casesForAgent.filter(c=>c.ruling?.finding==='sustained').length,
        status:open.length?(open.some(c=>c.status==='awaiting_ruling')?'under_review':open.some(c=>c.status==='awaiting_response')?'awaiting_response':'under_investigation'):(casesForAgent.find(c=>c.status==='ruled'&&c.ruling?.finding==='sustained')?.ruling.sentence?.status||'good_standing')};
    }
    return {cases,flags,agents:statuses,counts:{open:cases.filter(c=>['under_investigation','awaiting_response','awaiting_ruling'].includes(c.status)).length,
      ruled:cases.filter(c=>c.ruling?.finding==='sustained').length,flags:flags.length,noFinding:cases.filter(c=>c.status==='closed_no_finding').length},
      notice:'Signed records only. Open matters are not offences. Automatic detection cannot convict. Warden advisory and platform-attested agent responses require separately configured local Ollama; Owner rulings remain mandatory.'};
  }
  // A nonexistent evidence reference is an allegation, not a proven lie.
  function referral(record) {
    if(record.kind==='claim_validation' && Array.isArray(record.validation?.missing) && record.validation.missing.length){
      // Failure to supply a source is a rejected claim, never an offence or punishment.
      guard.append('conduct_flag','System','owner',{agent:record.actor,category:'unverified_claim',
        evidenceIds:[record.id],reason:'Source ID missing; output requires evidence review',
        finding:'none',notAnOffence:true,requiresReview:true},{id:'conduct-flag-'+record.id});
      return;
    }
    if(record.kind!=='case_referral'||record.category!=='fabricated_source_review')return;
    const agent=record.actor;if(!roster.has(agent))return;
    // append idempotently; avoid recursively opening duplicates if the listener is retried.
    const caseId='case-ref-'+record.id;
    guard.append('conduct_opened','System','owner',{caseId,agent,
      category:'fabricated_source_reference',proposedSeverity:3,
      allegation:'A model output cited an unknown or inaccessible evidence ID; intent and support require review',
      sourceEventId:record.id,evidenceIds:[record.id],finding:'none',
      explanation:'Automatic allegation only: no finding, restriction or conviction'}, {id:'conduct-open-'+caseId});
  }
  const unsubscribe=guard.subscribe(referral);
  // Idempotent startup recovery for referrals appended before a crash / before Stage 5 existed.
  for(const record of guard.ownerReferrals(ownerToken)) referral(record);
  return {open,refer,addEvidence,respond,recordModelResponse,rule,get,status,rebuild,flag,recordCleanTask,observationProgress,closeObservation,close:unsubscribe,policy:{...policy}};
}
module.exports={create,sentencing,SEVERITIES,DEFAULTS};
