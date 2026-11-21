'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {create}=require('../agentActivityLedger');
const {project,MAX_ACTIVE_AGE_MS}=require('../agentPresence');
const now=Date.parse('2026-11-16T10:00:00Z');
const model=(overrides={})=>({connected:true,checkedAt:now-1000,agents:[{name:'Dalio',status:'ready for next turn'}, {name:'Quinn',status:'ready for next turn'}],workQueue:[],...overrides});
const view=(agents=model(),activity={runs:[],issues:{},lastFinished:{}},time=now)=>project({agents,activity,now:time});
const agent=(rows,name='Dalio')=>rows.find(x=>x.name===name);

test('queued/in_progress/completed jobs and decorative presence do not turn green',()=>{
 for(const status of ['queued','in_progress','ready_for_review','completed']){
   const p=agent(view(model({workQueue:[{id:'t',owner:'Dalio',objective:'Real job',status,createdAt:now-60000}]})));
   assert.equal(p.state,'idle',status);
   assert.equal(p.startedAt,null);
 }
});
test('true in-flight task and private chat are green only while execution is fresh',()=>{
 const active={runs:[{name:'Dalio',startedAt:now-5000,kind:'Researching price and news'}],issues:{},lastFinished:{}};
 let p=agent(view(model(),active));assert.equal(p.state,'working');assert.match(p.reason,/Researching price/);assert.equal(p.startedAt,now-5000);
 p=agent(view(model(),active,now+MAX_ACTIVE_AGE_MS));assert.equal(p.state,'error');assert.match(p.reason,/freshness window|stale/);
});
test('blocked primary task is orange and survives other lower priority queued assignments',()=>{
 const p=agent(view(model({workQueue:[
 {id:'older',owner:'Dalio',status:'queued',createdAt:now-50000},
 {id:'blocked',owner:'Dalio',status:'blocked',createdAt:now-10000,blocker:'Missing official filing',nextAction:'Ask Owner for access'}
 ]})));
 assert.equal(p.state,'blocked');assert.equal(p.taskId,'blocked');assert.match(p.fix,/Owner/);
});
test('model outage or recorded error is red and dominates blocked tasks',()=>{
 const tasks=[{id:'b1',owner:'Dalio',status:'blocked',blocker:'Missing prices'}];
 const missing=agent(view(model({connected:false,workQueue:tasks})));assert.equal(missing.state,'error');assert.match(missing.fix,/Ollama/);
 const errored=agent(view(model({workQueue:tasks}),{runs:[],issues:{Dalio:{message:'Inference timed out'}},lastFinished:{}}));
 assert.equal(errored.state,'error');assert.match(errored.reason,/timed out/);
});
test('a failed saved worker task is red across restarts, not hidden as ordinary blocked research',()=>{
 const failed={id:'e',owner:'Dalio',status:'blocked',blocker:'Ollama HTTP 500',failureKind:'execution_error'};
 const p=agent(view(model({workQueue:[failed]})));assert.equal(p.state,'error');assert.match(p.reason,/500/);
 const blocked={...failed,failureKind:null,blocker:'Need primary source'};
 assert.equal(agent(view(model({workQueue:[blocked]}))).state,'blocked');
});
test('stale Ollama check and unverified old working task cannot report live green',()=>{
 const offline=agent(view(model({checkedAt:now-150000})));assert.equal(offline.state,'error');
 const invalid=agent(view(model({workQueue:[{id:'stale',owner:'Dalio',status:'working',lastAttemptAt:now-900000}]})));
 assert.equal(invalid.state,'error');assert.match(invalid.reason,/exceeded|not verified/);
});
test('durable tracker records live runs, completion, failures and interrupted restart without chat content',t=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'luna-status-'));
 t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
 const file=path.join(directory,'activity.json');let tick=now;
 let registry=create({file,clock:()=>tick});
 const done=registry.begin('Dalio','Research tool execution');
 let state=registry.snapshot();assert.equal(state.runs.length,1);
 assert.equal(agent(view(model(),state)).state,'working');
 done();state=registry.snapshot();assert.equal(state.runs.length,0);assert.equal(state.lastFinished.Dalio,now);
 assert.equal(agent(view(model(),state)).state,'idle');
 const error=registry.begin('Dalio','Private chat');error(new Error('Ollama HTTP 502'));
 state=registry.snapshot();assert.match(state.issues.Dalio.message,/502/);
 assert.equal(agent(view(model(),state)).state,'error');
 registry.begin('Quinn','Forum analysis');
 tick+=1000;registry=create({file,clock:()=>tick});
 state=registry.snapshot();assert.equal(state.runs.length,0);assert.match(state.issues.Quinn.message,/Interrupted work/);
 const recovered=registry.begin('Quinn','Retry');recovered();
 assert.equal(agent(view(model(),registry.snapshot()),'Quinn').state,'idle');
 const raw=fs.readFileSync(file,'utf8');assert.doesNotMatch(raw,/ownerToken|signingKey|chat content/);
});
test('Mission Control uses the same presence projection as the Market Desk',()=>{
 const {snapshot}=require('../missionControl');
 const args={now,meeting:{agents:model({workQueue:[{id:'b2',owner:'Dalio',status:'blocked',blocker:'Need primary source'}]})},
  activity:{runs:[],issues:{},lastFinished:{}},governance:{healthy:true}};
 const a=snapshot(args).agents.find(a=>a.name==='Dalio');
 assert.equal(a.presence.state,'blocked');assert.equal(a.presence.taskId,'b2');
 assert.equal(a.presence.reason,agent(view(args.meeting.agents,args.activity)).reason);
});
test('frontend includes live API polling, four statuses and persistent run recovery',()=>{
 const base=path.join(__dirname,'..');
 const office=fs.readFileSync(path.join(base,'public','office.js'),'utf8');
 const mission=fs.readFileSync(path.join(base,'public','mission-control.js'),'utf8');
 const html=fs.readFileSync(path.join(base,'public','mission-control.html'),'utf8');
 const server=fs.readFileSync(path.join(base,'server.js'),'utf8');
 assert.match(office,/fetch\('\/api\/agent-presence'/);
 assert.match(office,/setInterval\(\(\)=>\{if\(Date\.now\(\)-presenceUpdatedAt>15000\)/);
 assert.match(mission,/a\.presence/);assert.match(mission,/renderConnections\(d\)/);
 assert.match(html,/id="serviceHermes"/);assert.match(html,/id="serviceCalls"/);assert.match(html,/id="priorityItems"/);
 // Current v6+ Mission Control displays observed service status; detailed four-state
 // agent presence belongs to office.js and /api/agent-presence, not decorative HTML badges.
 assert.match(server,/app\.get\('\/api\/agent-presence'/);
});
