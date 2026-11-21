'use strict';
// Limited advisory observer. No task assignment, veto, trading, conduct permissions,
// agent tool access or authority to decide a research question.
const modelConfig=require('./modelConfig.json');
const allowedPhases=new Set(['news','stocks','crypto']);
const schema={type:'object',properties:{contribute:{type:'boolean'},text:{type:'string',maxLength:500}},required:['contribute','text'],additionalProperties:false};
async function consider({phase,agenda,messages,model=process.env.LUNA_CHAIRMAN_MODEL||process.env.OLLAMA_MODEL||modelConfig.model,request=fetch,timeoutMs=60000}={}){
 if(!allowedPhases.has(phase?.id))return {status:'skipped',reason:'Chairman observer only comments on material research phases'};
 if(!Array.isArray(messages)||!messages.some(m=>m.method?.startsWith('Local AI')))return {status:'skipped',reason:'No actual model contributions to review'};
 const packet={phaseId:phase.id,question:String(agenda?.question||phase.title||'').slice(0,220),goal:String(agenda?.objective||phase.goal||'').slice(0,400),
   contributions:messages.filter(m=>m.method?.startsWith('Local AI')).slice(-9).map(m=>({speaker:m.speaker,text:String(m.text||'').slice(0,750),topic:m.agendaQuestion||null}))};
 // Caller supplies only the just-closed phase's actual transcript, not agent-private data.
 const instructions='You are Dimon, an original fictional independent non-executive investment chairman inspired by public financial-institution leadership principles. You are NOT Jamie Dimon. Do not claim to be him, know his private views, or cite unprovided news. Your role is strategic oversight, not investment analysis, supervision, sanctions or orders. Ask at most one useful cross-desk question about the EXACT agenda. If discussion has already covered the key strategic question, return contribute:false and text:"". No new market facts or fake dialogue. Do not claim a task was completed unless the record says so. Return only the defined JSON.';
 try{
  const response=await request('http://127.0.0.1:11434/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({model,stream:false,format:schema,options:{temperature:.25,num_predict:240,num_ctx:4096},messages:[{role:'system',content:instructions},{role:'user',content:JSON.stringify(packet)}]}),signal:AbortSignal.timeout(timeoutMs)});
  if(!response.ok)return {status:'unavailable',reason:'Chairman Ollama HTTP '+response.status};
  const raw=await response.json();let output;
  try{output=JSON.parse(raw.message?.content||'{}');}catch{return {status:'unavailable',reason:'Chairman response was not structured JSON'};}
  if(typeof output.contribute!=='boolean'||typeof output.text!=='string')return {status:'unavailable',reason:'Chairman response did not match the schema'};
  const text=output.text.trim();
  if(!output.contribute)return {status:'no_intervention',model};
  if(text.length<15||text.length>500)return {status:'unavailable',reason:'Chairman contribution length invalid'};
  return {status:'contributed',speaker:'Dimon',to:'Board',text,model,phaseId:phase.id,caseId:agenda?.caseId||null,method:'Local AI chairman · '+model,claimStatus:'Advisory opinion, not independently verified'};
 }catch(error){return {status:'unavailable',reason:'Chairman model unreachable or timed out: '+error.message};}
}
module.exports={consider,allowedPhases,schema};
