'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const profiles=require('./boardProfiles');
const {roles}=require('./boardWork');
function create(directory){
 const file=path.join(directory,'work-tasks.json');
 let tasks=[];try{tasks=JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 // An interrupted inference is not completed work.
 for(const task of tasks)if(task.status==='working'){task.status='queued';task.failureKind='interrupted_worker';task.blocker='Previous worker process ended before completion; task needs retry';}
 const save=()=>{require('./persistJSON').write(file,tasks);const guard=require('./governance').current();if(guard)for(const task of tasks)guard.append('task',task.owner,'shared',{task},{id:'task-'+crypto.createHash('sha256').update(JSON.stringify(task)).digest('hex')});};
 function assign(input,by='Board',now=Date.now()){
  if(profiles.some(p=>p.name===by))require('./governance').current()?.permission(by,'assign');
  if(!profiles.some(p=>p.name===input.owner)||typeof input.objective!=='string'||!input.objective.trim()||typeof input.acceptance!=='string'||!input.acceptance.trim())return null;
  const existing=tasks.find(t=>t.owner===input.owner&&t.objective===input.objective&&t.status!=='completed');if(existing)return existing;
  if(tasks.filter(t=>t.owner===input.owner&&t.status!=='completed').length>=6)return null;
  const task={id:crypto.randomUUID(),owner:input.owner,assignedBy:by,objective:input.objective.slice(0,1000),acceptance:input.acceptance.slice(0,700),symbol:/^[A-Z0-9.^=-]{1,18}$/.test(input.symbol||'')?input.symbol:null,caseId:input.caseId||null,priority:input.priority==='urgent'?'urgent':'normal',createdAt:now,dueAt:now+3600000,nextRunAt:now,status:'queued',attempts:0,history:[]};
  tasks.push(task);save();return task;
 }
 function ensureGoals(context,now=Date.now()){
  const readings=context.research?.decisions||[];
  for(const [index,p] of profiles.entries()){
   if(tasks.some(t=>t.owner===p.name&&t.status!=='completed'))continue;
   const asset=readings.filter(d=>d.last)[index%Math.max(1,readings.filter(d=>d.last).length)];
   assign({owner:p.name,symbol:asset?.symbol,objective:(asset?asset.symbol+': ':'Current stock and crypto watchlist: ')+roles[p.name]+' Evaluate the next several days to weeks. Choose your next research action and report what changed since the last review.',acceptance:'Supply a dated observation or tool result, explain its investment implication, name the strongest counterargument and an observable next check. Explicitly identify unavailable evidence.'},'Hourly mandate',now);
  }
 }
 function next(now=Date.now(),eligible=()=>true){
  return tasks.filter(t=>eligible(t)&&['queued','blocked','in_progress'].includes(t.status)&&t.nextRunAt<=now).sort((a,b)=>Number(b.priority==='urgent'&&!b.attempts)-Number(a.priority==='urgent'&&!a.attempts)||(a.lastAttemptAt||0)-(b.lastAttemptAt||0)||a.createdAt-b.createdAt)[0]||null;
 }
 function begin(id,now=Date.now()){const t=tasks.find(t=>t.id===id);if(!t||t.status==='completed')return null;t.status='working';t.lastAttemptAt=now;t.attempts++;save();return t;}
 function record(id,entry,error,now=Date.now()){
  const t=tasks.find(t=>t.id===id);if(!t)return;
  const update=entry?.taskUpdate;
  if(['no_record','unavailable','unknown'].includes(entry?.governance?.answer_status)){t.status='blocked';t.blocker=entry.text;t.nextAction='Resolve the recorded evidence gap';t.nextRunAt=now+600000;t.history.push({at:now,status:'blocked',answer_status:entry.governance.answer_status,summary:entry.text,protectedUncertainty:true});save();return;}
  const evidence=(entry?.tools||[]).filter(x=>x.result&&!x.result.unavailable);
  const hasEvidence=evidence.some(x=>x.result.source||x.result.articles?.length||x.result.decisions?.some(d=>d.source&&d.last));
  t.status=!entry?'blocked':update?.status==='ready_for_review'&&hasEvidence?'ready_for_review':update?.status==='blocked'?'blocked':'in_progress';
  t.failureKind=!entry?'execution_error':null;
  t.nextRunAt=now+(t.status==='blocked'?600000:300000);
  t.lastResult=entry?.text||null;t.blocker=!entry?error||'No model contribution':update?.status==='ready_for_review'&&!hasEvidence?'Completion claim lacks a recorded source; research remains open':update?.blocker||null;
  if(t.status==='in_progress'&&t.attempts>=2&&!hasEvidence&&!entry?.assignments?.length){t.status='blocked';t.blocker='No new sourced research or queued action was produced; repeated commentary is not progress.';t.nextRunAt=now+600000;}
  t.nextAction=update?.nextAction||entry?.nextCheck||'Retry when local inference and sources are available';
  t.history.push({at:now,status:t.status,summary:t.lastResult,error:t.blocker,tools:evidence,model:entry?.model});t.history=t.history.slice(-12);save();
 }
 function review(id,by,accepted,reason,now=Date.now()){
  const t=tasks.find(t=>t.id===id);if(!t||t.status!=='ready_for_review'||!['Bobby','Elon','Dalio'].includes(by)||by===t.owner||typeof reason!=='string'||!reason.trim())return false;
  t.status=accepted?'completed':'in_progress';if(accepted)t.failureKind=null;t.review={by,accepted,reason:reason.slice(0,1000),at:now};t.nextRunAt=now+300000;save();return true;
 }
 function resume(id,message,retry){const t=tasks.find(t=>t.id===id);if(!t)return;t.humanReply={at:Date.now(),text:message};if(retry&&t.status==='blocked'){t.status='queued';t.nextRunAt=Date.now();}save();}
 function snapshot(){return tasks.slice(-250);}
 return {assign,ensureGoals,next,begin,record,review,snapshot,resume};
}
module.exports={create};
