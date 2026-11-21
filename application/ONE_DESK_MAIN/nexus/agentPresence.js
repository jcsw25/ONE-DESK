'use strict';
// A LIVE status is a computed projection of actual process activity and durable task state.
// No animation, assignment alone, self-reported model text or historic completed work can turn green.
const roster=require('./boardProfiles');
const FINISHED=new Set(['completed','reviewed','done']);
const MAX_ACTIVE_AGE_MS=7*60*1000;
const OFFLINE=new Set(['unavailable','error','fired','disabled']);
function project({agents={},activity={},now=Date.now()}={}) {
  const jobs=Array.isArray(agents.workQueue)?agents.workQueue:[];
  const runtimes=Array.isArray(agents.agents)?agents.agents:[];
  const runs=Array.isArray(activity.runs)?activity.runs:[];
  const issues=activity.issues||{};
  const lastFinished=activity.lastFinished||{};
  return roster.map(person=>{
    const name=person.name, runtime=runtimes.find(a=>a.name===name);
    const unfinished=jobs.filter(t=>t.owner===name&&!FINISHED.has(String(t.status||'').toLowerCase()));
    // Executing work first, then blocked work, then highest priority oldest assignment.
    const priority=t=>t.status==='working'?0:t.status==='blocked'?1:t.priority==='urgent'?2:3;
    const primary=[...unfinished].sort((a,b)=>priority(a)-priority(b)||(a.createdAt||0)-(b.createdAt||0))[0]||null;
    const active=runs.filter(r=>r.name===name).sort((a,b)=>b.startedAt-a.startedAt)[0];
    const inferred=runtime && /^(reviewing evidence|researching news|selecting investment case|case )/i.test(runtime.status||'');
    const inferredStarted=runtime?.startedAt;
    const liveStarted=active?.startedAt??(inferred&&Number.isFinite(inferredStarted)?inferredStarted:null);
    const hasActive=Number.isFinite(liveStarted)&&liveStarted>0&&now>=liveStarted&&now-liveStarted<=MAX_ACTIVE_AGE_MS;
    const overrun=(Number.isFinite(liveStarted)&&now-liveStarted>MAX_ACTIVE_AGE_MS)||
      (primary?.status==='working'&&Number.isFinite(primary.lastAttemptAt)&&now-primary.lastAttemptAt>MAX_ACTIVE_AGE_MS);
    let state='idle',reason='No verified inference or task currently executing';
    let fix=null;
    if((!agents.connected || (Number.isFinite(agents.checkedAt)&&agents.checkedAt>0&&now-agents.checkedAt>75000&&!hasActive)) || !runtime || OFFLINE.has(String(runtime.status||'').toLowerCase())){
      state='error';reason=runtime?.lastError||(!agents.connected?'Local AI model is unavailable':(now-agents.checkedAt>75000?'AI model connection check is stale':'Agent unavailable'));
      fix='Start Ollama and check the chosen model with RUN_FIRST_LAUNCH_CHECK.bat';
    }else if(overrun){
      state='error';reason='A running operation exceeded the status freshness window; verify or restart the worker';
      fix='Open agent activity; inspect terminal errors and retry the interrupted task';
    }else if(hasActive){
      state='working';reason=active?.kind||runtime.status||'Model inference executing';
    }else if(primary?.failureKind){
      state='error';reason=primary.blocker||'Recorded worker failure requires retry';
      fix=primary.nextAction||'Check the agent task and restart the failed research operation';
    }else if(issues[name]){
      state='error';reason=issues[name].message||'Recorded execution failure';
      fix='Inspect this agent’s latest task or chat failure and retry it';
    }else if(primary?.status==='blocked'){
      state='blocked';reason=primary.blocker||'Primary immediate task is blocked';
      fix=primary.nextAction||'Open the agent’s task and resolve its blocker';
    }else if(primary?.status==='working'){
      // A persisted working tag without proof of a live operation must NEVER show green.
      state='error';reason='Task marked working but no live execution was verified';
      fix='Check the worker process and retry the task';
    }
    return {
      name, state, reason:String(reason).slice(0,280),fix:fix?String(fix).slice(0,300):null,
      taskId:primary?.id||null, taskStatus:primary?.status||null,
      taskTitle:primary?.objective?.slice(0,240)||null,
      blockedOn:state==='blocked'?String(primary?.blocker||'Task blocker not recorded').slice(0,250):null,
      startedAt:hasActive?liveStarted:null, lastFinishedAt:lastFinished[name]||runtime?.lastCompletedAt||null,
      observedAt:now, source:hasActive?'runtime execution ledger':primary?'persisted task queue':'model/worker status'
    };
  });
}
module.exports={project,MAX_ACTIVE_AGE_MS};
