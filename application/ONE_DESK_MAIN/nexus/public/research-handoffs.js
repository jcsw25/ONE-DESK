'use strict';
/* Step 6B. Uses DOM text nodes exclusively; agent text is never interpreted as HTML. */
(function(global){
 function add(root,tag,cls,value){const el=document.createElement(tag);if(cls)el.className=cls;
  if(value!==undefined&&value!==null)el.textContent=String(value);root.appendChild(el);return el;}
 const localTime=t=>{if(!t)return 'Timestamp not recorded';const d=new Date(t);
  return Number.isFinite(d.getTime())?d.toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short',hour12:false}):'Invalid timestamp';};
 const short=x=>typeof x==='string'?x.slice(0,14)+'…':'Not recorded';
 function render(data,{root=document}={}){
  const host=root.getElementById('researchHandoffsStages'),meta=root.getElementById('researchHandoffsDetails'),status=root.getElementById('researchHandoffsStatus');
  if(!host||!meta||!status)throw Error('Research Handoffs panel unavailable');
  host.replaceChildren();meta.replaceChildren();
  if(!data||data.schema!=='ld-step6b-owner-readonly-v1'||!Array.isArray(data.stages)||data.stages.length!==4||data.trading!=='OFF'||data.sourceVerified!==false){
   status.textContent='Record unavailable';add(host,'p','st-empty','Verified imported pilot record unavailable; no synthetic results shown.');return false;
  }
  status.textContent='4/4 model stages · READ-ONLY IMPORT';
  const head=add(meta,'div','st-handoffs-meta');
  const bits=[['Run ID',data.runId],['Completed',localTime(data.finishedAt)],['Elapsed',Math.round(data.durationMs/1000)+' sec'],['State','Completed, research unverified'],['Model/provider','Gateway text observed; identity not attested'],['Permissions','Manual pilot · trading OFF']];
  for(const [key,val] of bits){const c=add(head,'div','st-handoffs-fact');add(c,'small','',key);add(c,'strong','',val);}
  add(meta,'p','st-handoffs-topic','Research question: '+data.topic);
  add(meta,'p','st-handoffs-verdict',data.verdict);
  add(meta,'p','st-handoffs-footnote',data.provenance);
  const labels=['01 · CIO charter','02 · Research candidate','03 · Quantitative challenge','04 · CIO synthesis'];
  for(const [i,stage] of data.stages.entries()){
   const section=add(host,'details','st-handoff-stage');if(i===2||i===3)section.open=true;
   const summary=add(section,'summary','st-handoff-summary');
   const badge=add(summary,'span','st-handoff-number',String(i+1).padStart(2,'0'));
   const name=add(summary,'span','st-handoff-name',stage.name+' · '+labels[i].split(' · ')[1]);
   const at=add(summary,'time','st-handoff-time',localTime(stage.completedAt));at.dateTime=stage.completedAt;
   const box=add(section,'div','st-handoff-content');
   const trace=add(box,'div','st-handoff-trace');
   for(const [title,val] of [['Input digest',short(stage.inputSha256)],['Output digest',short(stage.responseSha256)],['Session',short(stage.sessionId)],['Receipt',short(stage.receiptId)]]){
    const line=add(trace,'div','st-handoff-trace-item');add(line,'small','',title);add(line,'code','',val);}
   add(box,'p','st-handoff-evidence','Text hash matches saved record. Input hash is recorded, not independently recomputed. Hermes receipt is locally observed, not independently attested.');
   const transcript=add(box,'pre','st-handoff-text',stage.text);transcript.setAttribute('aria-label',stage.name+' original response');
  }
  return true;
 }
 global.LunaResearchHandoffs=Object.freeze({render});
})(typeof window!=='undefined'?window:globalThis);
