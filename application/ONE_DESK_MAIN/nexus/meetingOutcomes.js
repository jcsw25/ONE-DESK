'use strict';
// Mechanical audit of recorded work, not generated speech or an investment verdict.
function audit(meeting,tasks=[],now=Date.now()){
 const cases=(meeting?.cases||[]).map(c=>{
  const findings=(meeting.caseFindings||[]).filter(f=>f.caseId===c.id);
  const latest=name=>findings.filter(f=>f.agent===name).at(-1);
  const leads={Elon:latest('Elon')||null,Dalio:latest('Dalio')||null};
  const direction=f=>f?.direction||({LONG_RESEARCH:'LONG',SHORT_RESEARCH:'SHORT'}[f?.disposition]);
  const gaps=[];
  if(c.symbol){for(const [name,f] of Object.entries(leads)){
   if(!f){gaps.push(name+': no recorded decision');continue;}
   if(!['LONG','SHORT'].includes(direction(f)))gaps.push(name+': missing direction');
   for(const key of ['thesis','countercase','invalidation','horizon'])if(!f[key]?.trim())gaps.push(name+': missing '+key);
   if(!Number.isFinite(f.confidence)||f.confidence<0||f.confidence>100)gaps.push(name+': missing confidence');
   if(!f.evidenceUrls?.length||f.evidenceStatus?.includes('unsupported'))gaps.push(name+': evidence requires review');
  }}else if(!findings.length)gaps.push('No structured finding recorded');
  const disagreement=Boolean(leads.Elon&&leads.Dalio&&direction(leads.Elon)!==direction(leads.Dalio));
  if(disagreement)gaps.push('Co-leads disagree; preserve both cases');
  const actions=findings.filter(f=>f.nextAction).map(f=>{
   const t=tasks.find(t=>t.caseId===c.id&&t.owner===f.owner&&t.objective===f.nextAction);
   if(!t)gaps.push('Unqueued action: '+f.owner+' — '+f.nextAction);
   return {owner:f.owner,objective:f.nextAction,taskId:t?.id||null,status:t?.status||'not queued',dueAt:t?.dueAt||null,acceptance:t?.acceptance||null,blocker:t?.blocker||null};
  });
  return {id:c.id,title:c.title,symbol:c.symbol,objective:c.objective||'Reach an evidence-backed conclusion or document a precise blocker and next action.',status:gaps.length?'unresolved':'documented',gaps,disagreement,leads,actions,contributions:c.contributions?.length||0};
 });
 const work=tasks.filter(t=>cases.some(c=>c.id===t.caseId));
 return {version:1,at:now,meetingId:meeting?.id,cases,metrics:{cases:cases.length,documented:cases.filter(c=>c.status==='documented').length,unresolved:cases.filter(c=>c.status==='unresolved').length,disagreements:cases.filter(c=>c.disagreement).length,assigned:work.length,completed:work.filter(t=>t.status==='completed').length,blocked:work.filter(t=>t.status==='blocked').length,overdue:work.filter(t=>t.status!=='completed'&&t.dueAt<now).length,participants:new Set((meeting?.messages||[]).filter(m=>m.method?.startsWith('Local AI')).map(m=>m.speaker)).size},meaning:'Documented means required records exist, not that the thesis is correct, consensus was unanimous, or a trade was approved.'};
}
module.exports={audit};
