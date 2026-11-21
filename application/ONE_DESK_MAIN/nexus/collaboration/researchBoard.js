'use strict';
// Recovery of missing Increment-7 collaboration adapter. This is a STRICTLY
// evidence-honest proposal ledger, not an autonomous quant experiment runner.
// It preserves the old board API without inventing backtests, fills or reviews.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('../persistJSON');
function create({directory=path.join(__dirname,'..','data','quant-research'),getDesk,monitor,now=Date.now}={}){
 fs.mkdirSync(directory,{recursive:true});const file=path.join(directory,'research-board.json');
 let state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{schema:1,meetings:[],pending:[],reviews:[],artifacts:[]};
 if(state.schema!==1||!Array.isArray(state.meetings)||!Array.isArray(state.pending)||!Array.isArray(state.artifacts))throw Error('Research-board record invalid; existing source preserved');
 const listeners=new Set();let started=false;
 const methods=Object.freeze(['Hypothesis preregistration','Leakage checks','Baseline comparison','Out-of-sample validation','Independent rerun']);
 function save(){write(file,state);for(const fn of listeners)try{fn(snapshot());}catch{}}
 function snapshot(){const unfinished=state.pending.filter(x=>!['reviewed','rejected'].includes(x.status));return {status:'PROPOSAL_LEDGER_ONLY',trading:'OFF',methods,previousMeeting:state.meetings.at(-1)||null,pending:state.pending.map(x=>({...x})),unfinished,requiredReviews:[],completedExperiments:0,observedLiveBacktests:0,lastUpdateAt:state.meetings.at(-1)?.at||null,limitations:'No historical datasets, tools, validated backtests or real inference run by this compatibility adapter. Strategy Lab is separate.'};}
 async function applyMeeting(input){
  if(!input||typeof input.id!=='string'||input.id.length>160)throw Error('Meeting identifier required');
  if(state.meetings.some(x=>x.id===input.id))return {duplicate:true};
  const item={id:input.id,at:now(),agenda:(Array.isArray(input.agenda)?input.agenda:[]).slice(0,35).map(x=>({id:String(x.id||'').slice(0,100),title:String(x.title||'').slice(0,150)})),summary:String(typeof input.summary==='string'?input.summary:'Meeting handoff').slice(0,1500)};
  state.meetings.push(item);if(state.meetings.length>300)state.meetings=state.meetings.slice(-300);
  for(const assignment of (Array.isArray(input.assignments)?input.assignments:[]).slice(0,20)){
   if(!assignment||typeof assignment!=='object')continue;
   const description=String(assignment.objective||assignment.question||assignment.title||'').slice(0,500);if(!description.trim())continue;
   state.pending.push({id:crypto.randomUUID(),owner:String(assignment.owner||'Unassigned').slice(0,80),description,createdAt:now(),fromMeeting:item.id,status:'proposed_unverified',result:null});
  }
  if(state.pending.length>500)state.pending=state.pending.slice(-500);
  save();return {recorded:true,proposalCount:state.pending.filter(x=>x.fromMeeting===item.id).length};
 }
 async function reviewBatch(reviews,sessionId){
  if(!Array.isArray(reviews)||!sessionId)return {recorded:0};let recorded=0;
  for(const r of reviews.slice(0,20)){
   const id=String(r?.id||r?.assignmentId||'');const task=state.pending.find(x=>x.id===id);
   if(!task)continue;const note=String(r?.reason||r?.critique||r?.review||'').slice(0,2500);if(!note.trim())continue;
   state.reviews.push({id:crypto.randomUUID(),at:now(),sessionId:String(sessionId).slice(0,150),assignmentId:id,note,verification:'unverified_model_review'});recorded++;
  }
  if(recorded)save();return {recorded};
 }
 function artifact(id){const record=state.artifacts.find(x=>x.id===id);if(!record)throw Error('Artifact unavailable — no reproducible run was recorded');return record;}
 return {snapshot,applyMeeting,reviewBatch,artifact,start(){started=true;},stop(){started=false;},subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);}};
}
module.exports={create};
