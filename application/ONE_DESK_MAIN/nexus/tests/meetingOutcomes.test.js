'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {audit}=require('../meetingOutcomes');
const finding=agent=>({agent,caseId:'case',direction:'LONG',confidence:60,thesis:'Evidence supports demand',countercase:'Demand may reverse',invalidation:'Demand declines',horizon:'7 days',evidenceUrls:['https://example.com'],nextAction:'Check fresh demand',owner:'Sana'});
const base=()=>({id:'m1',cases:[{id:'case',symbol:'NVDA',title:'NVDA decision'}],caseFindings:[finding('Elon'),finding('Dalio')],messages:[]});
const task={id:'t1',caseId:'case',owner:'Sana',objective:'Check fresh demand',acceptance:'Compare dated evidence',status:'blocked',dueAt:10};
test('empty discussion and unqueued promises never count as documented outcomes',()=>{
 const m=base();m.caseFindings=[];assert.equal(audit(m).metrics.documented,0);
 m.caseFindings=[finding('Elon'),finding('Dalio')];assert.match(audit(m).cases[0].gaps.join(' '),/Unqueued action/);
});
test('disagreement is carried explicitly; queued work and due times are real records',()=>{
 const m=base();m.caseFindings[1].direction='SHORT';const a=audit(m,[task],100);
 assert.equal(a.metrics.disagreements,1);assert.equal(a.metrics.overdue,1);assert.equal(a.cases[0].actions[0].taskId,'t1');assert.equal(a.cases[0].status,'unresolved');
});
test('complete records are distinguished from investment correctness and survive serialization',()=>{
 const result=audit(base(),[task],100);assert.equal(result.metrics.documented,1);assert.equal(result.metrics.completed,0);assert.equal(result.metrics.blocked,1);assert.match(result.meaning,/not that the thesis is correct/);
 assert.deepEqual(JSON.parse(JSON.stringify(result)),result);
});
