'use strict';
// Descriptive checks for Stage 4. These describe whether discussion changed a
// recommendation, NOT whether discussion improved predictive performance.
const crypto = require('node:crypto');
const hash = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const sorted = value => Array.isArray(value) ? [...new Set(value)].sort() : [];
const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);

function compareDraftToDecision(draft,final) {
  if (!draft || !final) return {available:false,reason:'Original proposal or reviewed proposal unavailable'};
  const keyFields = ['action','horizonDays','confidence','probabilityUpPct','thesis','confidenceReason','changesMind'];
  const changedFields = keyFields.filter(field => !equal(draft[field]??null,final[field]??null));
  const initialEvidence = sorted(draft.evidenceIds),finalEvidence = sorted(final.evidenceIds);
  const initialRisks = sorted(draft.risks),finalRisks=sorted(final.risks);
  const evidenceAdded=finalEvidence.filter(id=>!initialEvidence.includes(id));
  const evidenceRemoved=initialEvidence.filter(id=>!finalEvidence.includes(id));
  return {available:true,changed:changedFields.length>0 || evidenceAdded.length>0 || evidenceRemoved.length>0 || !equal(initialRisks,finalRisks),
    changedFields,evidenceAdded,evidenceRemoved,
    risksChanged:!equal(initialRisks,finalRisks),
    initialAction:draft.action,finalAction:final.action,
    initialProbabilityUpPct:draft.probabilityUpPct??null,finalProbabilityUpPct:final.probabilityUpPct??null,
    initialConfidence:draft.confidence,finalConfidence:final.confidence,
    limitation:'Descriptive change only. Debate may be helpful, neutral or harmful; this is not an agent skill score or measured forecast improvement.'};
}
function proposalIntegrity(decision) {
  if (!decision) return {status:'not_applicable'};
  if (!decision.reviewedProposal || typeof decision.proposalHash!=='string' || !/^[a-f0-9]{64}$/.test(decision.proposalHash)) {
    return {status:'unverifiable',reason:'Missing stored proposal or fingerprint; legacy records cannot be certified'};
  }
  const matches=hash(decision.reviewedProposal)===decision.proposalHash;
  // Older records contain only the final proposal fingerprint; preserve their
  // compatibility. New records also protect the archived independent draft.
  const hasDraft='initialProposal' in decision || 'initialProposalHash' in decision;
  const validDraft=!hasDraft || (decision.initialProposal && typeof decision.initialProposalHash==='string' &&
    /^[a-f0-9]{64}$/.test(decision.initialProposalHash));
  if(!validDraft)return {status:'unverifiable',reason:'Archived independent draft or its fingerprint is missing.'};
  const draftMatches=!hasDraft || hash(decision.initialProposal)===decision.initialProposalHash;
  return {status:matches&&draftMatches?'self_consistent':'hash_mismatch',
    reason:matches&&draftMatches?'SHA-256 matches saved draft and reviewed proposal (when present). NOT a signed tamper-proof audit.':'Saved independent draft or Owner-reviewed proposal differs from its recorded SHA-256 fingerprint.'};
}
function summarize(cards) {
  const decided=cards.filter(c=>c.decision);
  const eligible=decided.filter(c=>c.decision.discussion?.available);
  const mismatches=decided.filter(c=>proposalIntegrity(c.decision).status==='hash_mismatch');
  return {decided:decided.length,compared:eligible.length,
    changed:eligible.filter(c=>c.decision.discussion.changed).length,
    actionChanged:eligible.filter(c=>c.decision.discussion.initialAction!==c.decision.discussion.finalAction).length,
    evidenceChanged:eligible.filter(c=>c.decision.discussion.evidenceAdded.length||c.decision.discussion.evidenceRemoved.length).length,
    hashMismatches:mismatches.length,
    limitation:'Discussion changes are descriptive only; not proof of improvement or agent skill. A local SHA-256 check is not signed provenance.'};
}
module.exports={hash,compareDraftToDecision,proposalIntegrity,summarize};
