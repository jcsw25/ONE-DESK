'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {snapshot} = require('../missionControl');
const now = Date.parse('2026-11-16T00:00:00Z');
function example() {
  return {
    now,
    meeting:{agents:{connected:true, agents:[{name:'Bobby',status:'idle'},{name:'Maya',status:'idle'}],workQueue:[
      {owner:'Bobby',id:'t1',objective:'Look at the evidence',status:'working'},
      {owner:'Maya',id:'t2',objective:'Old completed task',status:'completed'},
    ]},current:{status:'live',messages:[{id:'m1',speaker:'Bobby',text:'Recorded board note',at:now}]},nextAt:now+3600000},
    pipeline:{enabled:true,sourceHealth:[{id:'btc',asset:'BTC',status:'available',lastSuccessAt:now,evidenceId:'data-abc'}]},
    investments:{cards:[{id:'r1',asset:'TSLA',action:'watch',status:'Ready for Owner',confidence:66,risks:['Value risk'],keyEvidence:['e1'],createdAt:now}],performance:{evaluated:0,pending:1},worker:{}},
    governance:{healthy:true},
  };
}
test('projects only observed work; does not reuse stale completed descriptions',()=>{
  const s=snapshot(example());
  assert.equal(s.agents.find(a=>a.name==='Bobby').status,'active');
  assert.equal(s.agents.find(a=>a.name==='Maya').status,'idle');
  assert.equal(s.agents.find(a=>a.name==='Maya').currentTask,null);
  assert.equal(s.decisions.pending,1);assert.equal(s.health.sourcesAvailable,1);
  assert.equal(s.systemStatus,'operational');assert.equal(s.trading,'OFF');
  assert.equal(s.security.chatAvailable,false);assert.equal(s.security.independentProcessVerified,false);
});
test('flags missing services and never fabricates agent activity',()=>{
  const s=snapshot({now,governance:{healthy:true}});
  assert.equal(s.systemStatus,'degraded');
  assert.equal(s.tasks.completedToday,0);
  assert.equal(s.decisions.outcomes.evaluated,null);
  assert.ok(s.agents.every(a=>a.status==='unavailable'));
  assert.equal(s.activity.length,0);
});
test('unknown completed-task timestamps are not reported as zero',()=>{
  const s=snapshot({...example(), meeting:{agents:{connected:true,agents:[],workQueue:[{status:'completed',owner:'Bobby'}]}}});
  assert.equal(s.tasks.completedToday,null);
});
test('recommendation details are not silently treated as measured probabilities',()=>{
  const s=snapshot(example());assert.equal(s.decisions.cards[0].confidence,66);
  assert.ok(!Object.prototype.hasOwnProperty.call(s.decisions.cards[0],'probability'));
});
test('verified ledger, model connection and fresh sources determine operational status',()=>{
  const s=snapshot({...example(),pipeline:{enabled:true,sourceHealth:[{id:'btc',status:'stale'}]}});
  assert.equal(s.systemStatus,'degraded');
  assert.equal(s.alerts[0].kind,'source');
});

test('failed ledger integrity cannot be displayed as operational',()=>{
  const s=snapshot({...example(), governance:{healthy:false}});
  assert.equal(s.systemStatus,'critical');
  assert.equal(s.alerts[0].kind,'integrity');
});
