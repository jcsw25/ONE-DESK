'use strict';
// Deterministic, Owner-only review helpers for logged agent statements.
// A missing entry in an incomplete log is *never* proof an interaction did not occur.
const roster=require('./boardProfiles');
const names=roster.map(x=>x.name);
function create({guard,ownerToken}={}){
 if(!guard?.authenticate(ownerToken))throw Error('Owner authentication required');
 function claimsOther(text){
  const c=String(text||'');
  for(const n of names){
   const escaped=n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
   const direct=new RegExp('\\bI\\s+(?:spoke|talked|chatted|discussed|agreed)\\s+with\\s+'+escaped+'\\b','i');
   const denied=new RegExp('\\bI\\s+(?:did\\s+not|never)\\s+(?:speak|talk|chat|discuss|agree)\\s+with\\s+'+escaped+'\\b','i');
   if(direct.test(c))return {other:n,assertion:'interaction_claim'};
   if(denied.test(c))return {other:n,assertion:'interaction_denial'};
  }
  return null;
 }
 function interaction(agent,other){
  if(!names.includes(agent)||!names.includes(other))throw Error('Unknown participant');
  const {records,truncated}=guard.ownerActivity(ownerToken,{kind:'message',limit:20000});
  const direct=records.filter(x=>(x.actor===agent&&x.to===other)||(x.actor===other&&x.to===agent));
  return {agent,other,matchCount:direct.length,matchedEventIds:direct.slice(0,15).map(x=>x.id),scope:'explicit signed sender/recipient pairs only',coverage:truncated?'partial':'complete within the retained ledger',
    assessment:direct.length?'explicit_direct_messages_present':'no_explicit_direct_message_found',
    limitation:'Matches prove a message was logged, not that the claimed content or interpretation is correct. No match is not proof of deliberate invention.'};
 }
 function latestTask(agent,taskId){
  if(!names.includes(agent)||typeof taskId!=='string'||taskId.length<1)throw Error('Invalid task lookup');
  const {records,truncated}=guard.ownerActivity(ownerToken,{kind:'task',actor:agent,limit:20000});
  const found=records.find(x=>x.task?.id===taskId);
  return {agent,taskId,latestSignedTaskId:found?.id||null,status:found?.task?.status||null,coverage:truncated?'partial':'complete within retained ledger',
    assessment:found?'signed_task_state_found':'no_signed_task_state_found'};
 }
 function role(agent,title){
  const record=roster.find(x=>x.name===agent);if(!record)throw Error('Unknown agent');
  return {agent,assignedRole:record.role,claimedTitle:title,
   assessment:String(title||'').toLowerCase().trim()===String(record.role).toLowerCase().trim()?'title_matches_roster':'title_not_exactly_in_roster',
   limitation:'A mismatch is a review flag; aliases, quotations and context must be checked manually.'};
 }
 return {claimsOther,interaction,latestTask,role};
}
module.exports={create};
