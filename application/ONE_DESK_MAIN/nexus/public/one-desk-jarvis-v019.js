/* Directive 019 — backup-verified autonomous strategic / coding loop UI. */
'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 if(!$('j019Loop'))return;
 const request=async(route,body)=>{
  const response=await fetch('/api/jarvis-autoloop/'+route,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json'},cache:'no-store',body:body===undefined?undefined:JSON.stringify(body)});
  const data=await response.json();if(!response.ok||data.error)throw Error(data.error||`HTTP ${response.status}`);return data;
 };
 const say=x=>{$('j019Message').textContent=String(x);};
 function render(s){
  $('j019Status').textContent=s.enabled?'AUTONOMOUS LOOP ACTIVE':'PAUSED / NOT AUTHORIZED';
  $('j019Status').classList.toggle('active',!!s.enabled);
  $('j019Backup').textContent=s.backup.verified?`VERIFIED V018 BACKUP · ${s.backup.bytes?.toLocaleString('en-AU')} bytes · SHA-256 ${s.backup.actualSha256.slice(0,16)}…`:`BACKUP INVALID: ${s.backup.reason||'unknown'}`;
  $('j019Mandates').textContent=`Strategic AI: ${s.strategicMandateActive?'ACTIVE':'NEEDS APPROVAL'} · Coding permission: ${s.lowRiskCodingMandate?'ACTIVE':'NEEDS APPROVAL'} · Genesis: ${s.genesisMandateActive?'ACTIVE':'NEEDS APPROVAL'}`;
  $('j019Progress').textContent=`Autonomous cycles: ${s.createdCycles}/${s.mandate?.maxNewCycles||0} · Steps: ${s.stepsExecuted} · Last action: ${s.lastResult?.strategicStatus||'none'} / ${s.lastResult?.engineeringStatus||'none'} · Last tick: ${s.lastTick||'not started'}`;
  $('j019Queue').replaceChildren();
  const note=(value)=>{const p=document.createElement('p');p.textContent=value;$('j019Queue').append(p);};
  for(const t of s.developmentTasks||[]){note(`${t.id} · ${t.state} · ${t.objective||''} · ${(t.changedFiles||[]).length} changed source files`);}
  if(!s.developmentTasks.length)note('No AI coding task has produced a tracked Genesis worktree yet.');
  if(s.gd02){note(s.gd02.sandbox.ready?'GD02 ISOLATED VERIFIER AVAILABLE — pinned local container image':'GD02 SANDBOX BLOCKED — '+(s.gd02.sandbox.reason||'not verified'));for(const t of s.gd02.stagedTasks||[])note('STAGED CANDIDATE · '+t.taskId+' · OWNER APPROVAL REQUIRED · '+t.stagingCommit);for(const id of s.gd02.stageFailures||[])note('STAGING NEEDS REVIEW · '+id);}
  if(s.pendingOwnerReview?.length)note(`OWNER REVIEW REQUIRED: ${s.pendingOwnerReview.map(t=>`${t.id} (${t.state})`).join(', ')}`);
  if(s.lastError)note(`Last blocker: ${s.lastError}`);
 }
 async function refresh(){try{render(await request('status'));}catch(e){say('Loop service unavailable: '+e.message);}}
 async function action(fn){try{say('Checking backed-up development workspace…');await fn();await refresh();say('Operation recorded in the autonomous development journal.');}catch(e){say('Cannot continue: '+e.message);}}
 $('j019Enable').addEventListener('click',()=>{
  if(!$('j019Consent').checked)return say('Tick the owner authorization checkbox first.');
  if(!confirm('Authorise capped model calls and isolated code writing? The existing three mandates must already be active. No production changes or unapproved tests.'))return;
  const hours=Number($('j019Hours').value),maxNewCycles=Number($('j019Cycles').value);
  if(!Number.isInteger(hours)||hours<1||hours>168||!Number.isInteger(maxNewCycles)||maxNewCycles<1||maxNewCycles>20)return say('Invalid hours or cycle budget.');
  void action(()=>request('arm',{enabled:true,approval:'AUTHORISE JARVIS BACKED UP AUTONOMOUS DEVELOPMENT',expiresAt:new Date(Date.now()+hours*3600000).toISOString(),maxNewCycles}));
 });
 $('j019StartAll').addEventListener('click',()=>{
  if(!$('j019Consent').checked)return say('Tick the authorisation checkbox first.');
  const strategicCalls=Number($('j019StrategicCalls').value),genesisModelCalls=Number($('j019GenesisCalls').value),codingTasks=Number($('j019CodeTasks').value),hours=Number($('j019Hours').value),newCycles=Number($('j019Cycles').value),allowBackend=$('j019AllowBackend').checked;
  if(!Number.isInteger(hours)||hours<1||hours>24||!Number.isInteger(newCycles)||newCycles<1||newCycles>3)return say('Complete loop expires within 24 hours and allows up to three new cycles.');
  if(!confirm(`AUTHORISE JARVIS AUTO DEVELOPMENT? Up to ${strategicCalls+genesisModelCalls} model calls (${strategicCalls} strategy + ${genesisModelCalls} Genesis), ${codingTasks} frontend coding tasks, ${newCycles} strategic cycles over ${hours} hours. MODEL CALLS MAY INCUR CHARGES. ${allowBackend?'Nonfinancial backend code writing allowed (without test execution).':'Frontend-only code writing.'} Source edits occur only in isolated Git worktrees. Tests of modified executable source require either owner approval or a preflighted pinned OS-isolated worker. Production deployment remains owner-gated.`))return;
  void action(()=>request('arm-all',{approval:'AUTHORISE COMPLETE BACKED UP JARVIS AUTO LOOP',hours,strategicCalls,genesisModelCalls,genesisSteps:60,codingTasks,newCycles,allowBackend,backendApproval:allowBackend?'AUTHORISE ISOLATED BACKEND CODE WRITING':null}));
 });
 $('j019PauseAll').addEventListener('click',()=>void action(()=>request('pause-all',{})));
 $('j019Pause').addEventListener('click',()=>void action(()=>request('arm',{enabled:false})));
 $('j019Advance').addEventListener('click',()=>void action(()=>request('tick',{})));
 $('j019Refresh').addEventListener('click',refresh);
 const interval=setInterval(()=>{if(!document.hidden&&location.hash.slice(1)==='messenger')void refresh();},30000);
 window.addEventListener('pagehide',()=>clearInterval(interval));
 let seen=false;function onView(){if(location.hash.slice(1)==='messenger'&&!seen){seen=true;void refresh();}}
 window.addEventListener('hashchange',onView);onView();
})();
