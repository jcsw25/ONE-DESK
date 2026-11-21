'use strict';

(() => {

 const panel=document.createElement('section');panel.className='board-voting';

 document.getElementById('meeting-agenda').before(panel);

 window.addEventListener('solar-meeting-state',({detail})=>{

  panel.replaceChildren();

  const heading=document.createElement('h3');heading.textContent='Live AI agents · learning and reflection';panel.append(heading);

  const info=document.createElement('p');info.textContent=(detail.agents?.connected?'Local Ollama connected':'Local model unavailable')+' · Separate persistent memories · Bounded research cycles · No model retraining · Trading OFF';panel.append(info);

  const work=document.createElement('section');
  const workTitle=document.createElement('h3');workTitle.textContent='Hourly goals and active assignments';work.append(workTitle);
  const goal=document.createElement('p');goal.textContent=detail.current?.status==='live'?(detail.current.phase?.goal||'Review the current case and its outstanding evidence gaps.'):'Between meetings: work assigned research, record evidence and prepare findings for the next hourly review.';work.append(goal);
  const scheduling=document.createElement('p');scheduling.textContent=detail.agents?.scheduler||'Waiting for task scheduler';work.append(scheduling);
  const tasks=detail.agents?.workQueue||[];
  for(const task of tasks.filter(t=>t.status!=='completed')){
   const card=document.createElement('details');card.open=task.status==='working';
   const label=document.createElement('summary');label.textContent=task.owner+' · '+task.status.replaceAll('_',' ')+' · '+task.objective;card.append(label);
   for(const value of ['Assigned by: '+task.assignedBy,'Required result: '+task.acceptance,'Due: '+new Date(task.dueAt).toLocaleString('en-AU',{timeZone:'Australia/Sydney'}),task.lastResult?'Latest result: '+task.lastResult:null,task.blocker?'Blocker: '+task.blocker:null,task.nextAction?'Next action: '+task.nextAction:null,'Attempts: '+task.attempts]){if(!value)continue;const p=document.createElement('p');p.textContent=value;card.append(p);}
   work.append(card);
  }
  if(!tasks.length){const p=document.createElement('p');p.textContent='No assignments recorded yet. Tasks appear when the scheduler initializes.';work.append(p);}
  const completed=document.createElement('p');completed.textContent=tasks.filter(t=>t.status==='completed').length+' tasks accepted after lead review. A scheduled action is not completed work.';work.append(completed);panel.append(work);
  const inbox=document.createElement('a');inbox.href='/requests.html';inbox.textContent='Requests for you · '+(detail.agents?.humanRequests||[]).filter(r=>r.status==='open').length+' open';panel.append(inbox);

  for(const agent of detail.agents?.agents||[]){

   const button=document.createElement('button');button.type='button';button.style.margin='4px';

   button.textContent=agent.name+' · '+agent.status+' · '+agent.entries+' reviews';

   button.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('solar-open-profile',{detail:agent.name})));panel.append(button);

  }

 });

})();

