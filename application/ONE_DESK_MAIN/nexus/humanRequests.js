'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
function create(directory){
 const file=path.join(directory,'human-requests.json');let requests=[];
 try{requests=JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 const save=()=>require('./persistJSON').write(file,requests);
 function submit(agent,input,tasks){
  const task=tasks.find(t=>t.id===input?.taskId&&t.owner===agent&&t.status==='blocked'&&t.attempts>0);
  if(!task)throw Error('Human request must reference your actual attempted, blocked task');
  for(const field of ['title','need','why','tried','buildPrompt','acceptanceTest'])if(typeof input[field]!=='string'||input[field].trim().length<12)throw Error('Human request needs a specific '+field);
  if(!['data','tool','clarification','access'].includes(input.kind))throw Error('Unknown help category');
  if(/(?:should|must|needs? to)\s+(?:show|produce|find|demonstrate).*statistically significant|p[- ]?value\s*[<≤]/i.test(input.acceptanceTest))throw Error('Acceptance cannot require a predetermined statistical result');
  const existing=requests.find(r=>r.taskId===task.id&&r.requestedBy===agent);if(existing)return existing;
  const item={id:crypto.randomUUID(),version:2,requestedBy:agent,taskId:task.id,task:task.objective,blocker:task.blocker||task.nextAction,createdAt:Date.now(),status:'open',kind:input.kind,replies:[]};
  for(const field of ['title','need','why','tried','buildPrompt','acceptanceTest'])item[field]=input[field].trim().slice(0,field==='buildPrompt'?4000:1200);
  requests.push(item);save();return item;
 }
 function respond(id,{action,message}){
  const item=requests.find(r=>r.id===id);if(!item)throw Error('Request not found');
  if(!['reply','dismiss'].includes(action))throw Error('Unknown action');
  if(typeof message!=='string'||!message.trim()||message.length>5000)throw Error('Provide a reply or dismissal reason (up to 5000 characters)');
  item.replies.push({at:Date.now(),author:'Human',text:message.trim()});item.status=action==='dismiss'?'dismissed':'answered';item.updatedAt=Date.now();save();return item;
 }
 return {submit,respond,list:()=>requests};
}
module.exports={create};
