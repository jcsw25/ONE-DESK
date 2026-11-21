'use strict';
// Source-only first Chairman increment. Keep the 14 existing internal agent IDs stable;
// Dimon is a separate role, not a 15th research voter. Hale is outside this hierarchy.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const roster=require('./boardProfiles');
const EXECUTIVES=Object.freeze({Elon:{title:'Chief Executive Officer',function:'research operations, prioritisation and coordination'},Dalio:{title:'Chief Investment Officer',function:'investment process, macro risk and research standards'}});
const SPECIALISTS=roster.filter(p=>!Object.hasOwn(EXECUTIVES,p.name)).map(p=>p.name);
if(SPECIALISTS.length!==12||roster.length!==14)throw Error('Unexpected research roster: preserve 2 executives and 12 specialists');
const CAPABILITIES=Object.freeze({Dimon:['read_shared_research','question_research_agents','independent_quality_review','recommend_to_owner'],Elon:['coordinate_research','assign_research_tasks','review_progress'],Dalio:['set_research_standards','review_investment_cases','challenge_assumptions'],Hale:['audit_records','report_to_owner']});
function role(name){
 if(name==='Owner')return {name,title:'Owner',tier:0};
 if(name==='Dimon')return {name,title:'Independent Non-Executive Chairman',tier:1};
 if(Object.hasOwn(EXECUTIVES,name))return {name,title:EXECUTIVES[name].title,tier:2,mandate:EXECUTIVES[name].function};
 if(SPECIALISTS.includes(name))return {name,title:'Investment Research Specialist',tier:3};
 if(name==='Hale')return {name,title:'Independent Compliance Officer',tier:null,independent:true};
 return null;
}
function canCommunicate({from,to,channel='shared',ownerAuthorizedRoom=false}={}){
 const a=role(from),b=role(to);if(!a||!b)return false;
 if(from==='Hale'||to==='Hale')return (from==='Owner'||to==='Owner') || (channel==='owner_private_room'&&ownerAuthorizedRoom===true);
 if(from==='Dimon'&&to==='Dimon')return false;
 if(from==='Dimon'&&to!=='Owner'&&!SPECIALISTS.includes(to)&&!Object.hasOwn(EXECUTIVES,to))return false;
 return true;
}
function mayPerform(actor,action){
 if(!role(actor))return false;
 if(actor==='Owner')return true;
 if(actor==='Dimon')return CAPABILITIES.Dimon.includes(action);
 if(actor==='Hale')return CAPABILITIES.Hale.includes(action);
 return (CAPABILITIES[actor]||[]).includes(action);
}
function orgSnapshot(){return {generatedAt:Date.now(),owner:role('Owner'),chairman:{...role('Dimon'),operationalStatus:'not_started',capabilities:CAPABILITIES.Dimon,limitations:'Chairman LLM and autonomous check-in dispatcher not yet connected'},executives:Object.keys(EXECUTIVES).map(role),specialists:SPECIALISTS.map(role),independentOfficer:{...role('Hale'),communications:'Owner only; explicit Owner-authorised private room exception'},trading:'OFF',researchAgentCount:14,allAgentRolesIncludingChairmanAndHale:16};}
function reviewLiveState(meetingState={}){
 // Only facts in the supplied live snapshot are counted. No generated performance claims.
 const agentState=meetingState.agents||{};
 const tasks=Array.isArray(agentState.workQueue)?agentState.workQueue:[];
 const statuses={};for(const task of tasks){const s=String(task.status||'unknown').toLowerCase();statuses[s]=(statuses[s]||0)+1;}
 const stalled=tasks.filter(t=>String(t.status||'').toLowerCase()==='blocked').map(t=>({id:t.id||null,owner:t.owner||null,blocker:t.blocker||'not recorded'}));
 const reviewers=roster.map(p=>({agent:p.name,title:role(p.name).title,pending:tasks.filter(t=>t.owner===p.name&&!['completed','done','reviewed'].includes(String(t.status||'').toLowerCase())).length}));
 return {asOf:Date.now(),source:'current_meeting_state',modelAssessmentPerformed:false,taskCount:tasks.length,taskStatuses:statuses,blockedTasks:stalled,agents:reviewers,limitations:tasks.length?'Task status does not prove research quality or profitability':'No tasks present in supplied state; organisation quality cannot be inferred',suggestedFocus:stalled.length?'Review recorded blocked tasks and actual evidence':'Review a completed evidence-backed investigation before evaluating leadership effectiveness'};
}
function create({directory=path.join(__dirname,'.owner','chairman'),clock=Date.now}={}){
 fs.mkdirSync(directory,{recursive:true,mode:0o700});const file=path.join(directory,'owner-checkin-requests.json');
 function list(){if(!fs.existsSync(file))return [];const value=JSON.parse(fs.readFileSync(file,'utf8'));if(!Array.isArray(value))throw Error('Chairman request store corrupted');return value;}
 function requestCheckin({agent,question,reason}={}){
  if(!roster.some(p=>p.name===agent))throw Error('Chairman check-ins must target one of the 14 research agents');
  if(typeof question!=='string'||question.trim().length<12||question.length>600)throw Error('A specific 12–600 character question is required');
  if(typeof reason!=='string'||reason.trim().length<8||reason.length>300)throw Error('Explain the reason for the check-in');
  const existing=list();const entry={id:crypto.randomUUID(),requestedAt:clock(),requestedBy:'Owner',forChairman:'Dimon',agent,question:question.trim(),reason:reason.trim(),status:'pending_dispatch',response:null};
  // Never represent this as an actual agent conversation until a dispatcher runs it.
  fs.writeFileSync(file,JSON.stringify([...existing,entry],null,2),{mode:0o600});return entry;
 }
 return {list,requestCheckin};
}
function attach(app,{meetings,store=create()}={}){
 // These routes inherit /api/governance Owner authentication, loopback + Origin guards.
 app.get('/api/governance/chairman',(_req,res)=>{try{res.json({...orgSnapshot(),overview:reviewLiveState(meetings?.state?.()||{}),checkinRequests:store.list()});}catch(e){res.status(503).json({error:'Chairman snapshot unavailable'});}});
 app.post('/api/governance/chairman/checkins',(req,res)=>{try{res.status(202).json(store.requestCheckin(req.body||{}));}catch(e){res.status(400).json({error:e.message});}});
}
module.exports={role,orgSnapshot,canCommunicate,mayPerform,reviewLiveState,create,attach,SPECIALISTS};
