'use strict';const test=require('node:test'),assert=require('node:assert/strict');const quality=require('../institution/researchQualityV54');
test('quality assessment is structural and cannot declare predictive accuracy',()=>{
 const mission={id:'demo',status:'complete',evidence:{id:'EVID123',source:{retrievedAt:'2026-11-18T00:00:00Z'}},responses:[
  {agent:'Lucas',stage:'independent_macro',text:'EVID123 '+'.'.repeat(60),messageId:'1',gatewayAdmitted:true},
  {agent:'Ethan',stage:'independent_quant',text:'EVID123 '+'.'.repeat(60),messageId:'2',gatewayAdmitted:true},
  {agent:'Victor',stage:'adversarial_review',text:'EVID123 '+'.'.repeat(60),messageId:'3',gatewayAdmitted:true},
  {agent:'Rachel',stage:'cio_synthesis',text:'EVID123 '+'.'.repeat(60),messageId:'4',gatewayAdmitted:true}]};
 const a=quality.grade(mission);assert.equal(a.passed,a.total);assert.equal(a.readyForStrategyPromotion,false);
 mission.responses[1].text='No actual citation provided';const b=quality.grade(mission);assert.equal(b.flags.allEvidenceCited,false);
});
