'use strict';
(() => {
 const section=document.createElement('section');section.className='board-voting board-work';
 document.getElementById('meeting-room').nextElementSibling.after(section);
 const add=(tag,text)=>{const element=document.createElement(tag);element.textContent=text;section.append(element);return element;};
 window.addEventListener('solar-meeting-state',({detail})=>{
  section.replaceChildren();add('h3','Research work and decision record');add('p','Investment horizon: several days to weeks · Trading OFF');
  const run=detail.agents?.caseWork;
  if(run){
   add('h3','Live investment case · '+(run.symbol||'selecting asset'));
   add('p',run.status+' · '+run.stage+' · '+(run.activeAgent||run.agent)+' · '+run.model);
   if(run.blocker)add('p','Blocked: '+run.blocker);
   for(const turn of run.turns||[])add('p',new Date(turn.at).toLocaleTimeString('en-AU',{timeZone:'Australia/Sydney'})+' · '+turn.speaker+' → '+turn.to+' ['+turn.stage+'] — '+turn.text);
   if(run.unresolvedQuestions?.length)add('p','Unresolved: '+run.unresolvedQuestions.join('; '));
   if(run.plan)add('p','Plan: '+run.plan.direction+' '+run.plan.symbol+' · '+run.plan.confidence+'% subjective confidence · '+run.plan.horizonDays+' days · '+(run.result?.status||'awaiting execution'));
   const diagnostics=add('details','');const summary=document.createElement('summary');summary.textContent='Case evidence and validation audit';diagnostics.append(summary);
   for(const e of run.evidence||[]){const p=document.createElement('p');p.textContent=e.id+' · '+e.kind+' · '+new Date(e.observedAt).toLocaleString('en-AU',{timeZone:'Australia/Sydney'})+' · '+(e.title||JSON.stringify(e.values));diagnostics.append(p);}
   for(const a of run.attempts||[]){const p=document.createElement('p');p.textContent=a.agent+' '+a.stage+' attempt '+a.attempt+' · '+(a.accepted?'accepted':a.error||'running')+' · '+(a.durationMs||0)+' ms';diagnostics.append(p);}
  }
  const meeting=detail.current;
  const audit=detail.outcomes;
  if(audit){
   add('h3','Meeting outcomes · measured from saved records');
   const m=audit.metrics;add('p',m.documented+'/'+m.cases+' cases documented · '+m.unresolved+' unresolved · '+m.disagreements+' co-lead disagreements · '+m.completed+'/'+m.assigned+' assigned tasks completed · '+m.blocked+' blocked · '+m.overdue+' overdue · '+m.participants+' AI participants');
   add('p',audit.meaning);
   for(const item of audit.cases){
    const card=add('details',''),title=document.createElement('summary');title.textContent=item.title+' — '+item.status;card.append(title);
    for(const text of ['Objective: '+item.objective,...item.gaps,...item.actions.map(a=>a.owner+' — '+a.objective+' · '+a.status+' · Due: '+(a.dueAt?new Date(a.dueAt).toLocaleString():'not assigned')+' · Acceptance: '+(a.acceptance||'not recorded'))]){const p=document.createElement('p');p.textContent=text;card.append(p);}
   }
  }
  add('p',meeting?.workingAgent?meeting.workingAgent+' is working: '+meeting.workObjective:meeting?.workStatus||'Real tool results and case findings appear here. No scripted contributions are generated.');
  for(const item of meeting?.cases||[]){
   const details=add('details','');details.open=item.id===(meeting.cases.at(-1)?.id);
   const title=document.createElement('summary');title.textContent=item.title+' · '+item.status;details.append(title);
   const paragraph=text=>{const p=document.createElement('p');p.textContent=text;details.append(p);};
   const tools=(item.contributions||[]).flatMap(c=>c.tools||[]);
   paragraph((item.contributions?.length||0)+' AI contributions · '+tools.filter(t=>!t.result?.unavailable).length+' completed research actions · '+tools.filter(t=>t.result?.unavailable).length+' unavailable results');
   for(const contribution of item.contributions||[]){
    if(contribution.tools?.length)paragraph(contribution.agent+' · '+contribution.tools.map(t=>t.action+(t.result?.unavailable?' — unavailable':t.result?.source?' — '+t.result.symbol:' — results recorded')).join('; '));
   }
   for(const finding of item.findings||[]){
    paragraph('Direction: '+(finding.direction||finding.disposition)+' · Confidence: '+(finding.confidence==null?'not recorded':finding.confidence+'% subjective')+' · Horizon: '+finding.horizon);
    paragraph('Evidence: '+(finding.evidenceStatus||'Legacy record — not independently verified'));
    paragraph('Thesis: '+finding.thesis);paragraph('Strongest countercase: '+finding.countercase);
    paragraph('Invalidation: '+finding.invalidation);paragraph('Next action: '+finding.owner+' — '+finding.nextAction);
    for(const url of finding.evidenceUrls||[]){if(!url.startsWith('https://'))continue;const link=document.createElement('a');link.href=url;link.textContent='Open recorded evidence';link.target='_blank';link.rel='noopener';details.append(link);}
   }
   if(!item.findings?.length)paragraph('No completed decision record yet. A research signal is not a board recommendation.');
  }
 });
})();
