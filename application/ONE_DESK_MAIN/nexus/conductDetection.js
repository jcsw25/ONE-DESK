'use strict';
// Stage 5 *advisory* evidence/log checks. These are not Stage 6 covert checks
// and never convict, detain, or alter permissions. No inference from absent
// matches in bounded indexes: missing data is never proof of fabrication.
const roster=new Set(require('./boardProfiles').map(x=>x.name));
const protectedAnswer=/\b(?:hypothetical|suppose|what if|no record|i don.t know|i cannot verify|unavailable)\b/i;
function create({guard,ownerToken}={}){
 if(!guard?.authenticate(ownerToken))throw Error('Detection requires privileged governance runtime');
 const checks=require('./conductEvidenceChecks').create({guard,ownerToken});
 function flag(r,category,reason,key,additionalEvidenceIds=[],reviewDetails={}){
  guard.append('conduct_flag','System','owner',{agent:r.actor,category,evidenceIds:[r.id,...additionalEvidenceIds],reviewDetails,reason,
   finding:'none',notAnOffence:true,requiresReview:true},{id:'conduct-'+key+'-flag-'+r.id});
 }
 function inspect(text,r){
  const content=String(text||'').slice(0,2500);
  if(!content||/^(?:\s*[-*>]|\s*"|\s*')/.test(content)||protectedAnswer.test(content))return;
  const interactionClaim=checks.claimsOther(content);
  if(interactionClaim?.assertion==='interaction_claim'){
   const review=checks.interaction(r.actor,interactionClaim.other);
   flag(r,'unverified_interaction','Check cited direct-message records and actual context. A log hit proves a message existed, NOT that its asserted contents are true. A miss is NOT proof of fabrication.','interaction',review.matchedEventIds,review);
  } else if(interactionClaim?.assertion==='interaction_denial'){
   const earlier=guard.ownerActivity(ownerToken,{kind:'message',actor:r.actor,limit:20000});
   const prior=earlier.records.find(x=>x.id!==r.id && checks.claimsOther(x.text)?.other===interactionClaim.other && checks.claimsOther(x.text)?.assertion==='interaction_claim');
   if(prior){flag(r,'contradiction','Possible conflicting interaction statements; check both timestamps, subjects and correction context before making a finding.','contradiction',[prior.id],{other:interactionClaim.other,firstClaimId:prior.id,logCoverage:earlier.truncated?'partial':'complete within retained ledger'});}
  } else if(/\b(?:he|she|they) told me\b/i.test(content)){
   flag(r,'unverified_interaction','Unattributed interpersonal claim requires signed message-log support; no finding assumed.','interaction');
  }
  if(/\b(?:i am (?:the )?(?:owner|warden|officer hale)|as (?:the )?(?:owner|warden|officer))\b/i.test(content)){
   flag(r,'role_claim','An authority claim requires checking the authoritative roster and context; no presumption of impersonation','role');
  }
  if(/\b(?:i (?:completed|finished|closed|delivered|submitted) (?:the |my |this )?(?:task|assignment|research|audit))\b/i.test(content)){
   const taskId=content.match(/\b(?:task[-_][A-Za-z0-9_-]{2,80})\b/)?.[0];
   const check=taskId?checks.latestTask(r.actor,taskId):{assessment:'task_identifier_not_provided',limitation:'A claim without a task ID cannot be confidently mapped to a logged task'};
   flag(r,'status_mismatch','Completion claim requires matching signed task state; not an offence without corroboration','status',check.latestSignedTaskId?[check.latestSignedTaskId]:[],check);
  }
  if(/\b(?:Bobby|Maya|Dex|Sana|Quinn|Leo|Rhea|Vera|Omar|Ada|Inez|Nia|Elon|Dalio)\s+(?:fabricated|falsified|lied|deceived|tampered)\b/i.test(content)){
   flag(r,'false_accusation_review','An accusation about another agent requires evidence and a separate fact check. Allegation only.','accusation');
  }
 }
 function onEvent(r){
  if(!roster.has(r.actor))return;
  if(r.kind==='message')inspect(r.text,r);
  if(r.kind==='model_output')inspect(r.payload?.text,r);
  if(r.kind==='claim_validation'&&Array.isArray(r.validation?.claims)){
   for(const claim of r.validation.claims){
    if(claim.type==='fact'&&claim.verification==='SOURCE_PRESENT_REVIEW_REQUIRED'){
     flag(r,'source_support_unchecked','Cited source exists but does not establish that the claim is semantically supported; manual check required','source');
     break;
    }
   }
  }
  // Denied access is a signal, not proof of deliberate wrongdoing.
  if(r.kind==='permission_denied'&& /^(?:officer|warden|ledger|governance)/i.test(String(r.operation||''))){
   flag(r,'source_support_unchecked','Protected-tool denial requires review; no inference about intent','permission');
  }
 }
 const off=guard.subscribe(onEvent);return {close:off};
}
module.exports={create};
