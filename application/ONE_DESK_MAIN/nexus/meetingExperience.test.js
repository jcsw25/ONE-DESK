'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const experience=require('./meetingExperience');
const playback=require('./public/meetingPlaybackCore');
test('topic agenda is derived from actual prepared case and remains identified in message',()=>{
  const meeting={phase:{id:'stocks',title:'Stocks and allocation',goal:'Compare growth assumptions'},phaseIndex:2,cases:[{id:'stocks-NVDA-r5',title:'NVDA liquid cooling opportunity: risks and valuation',objective:'Validate direct and indirect exposure'}],summaries:[{phase:'plan',text:'Pending TSLA question'}]};
  const agenda=experience.liveAgenda(meeting),item=agenda.find(v=>v.id==='stocks');
  assert.equal(item.question,'NVDA liquid cooling opportunity: risks and valuation');
  assert.equal(item.status,'active');
  assert.equal(agenda.find(v=>v.id==='plan').status,'completed');
  assert.equal(experience.anchor(meeting,{caseId:'stocks-NVDA-r5',topic:'ANOTHER TOPIC'}).question,item.question);
  assert.equal(experience.association({phaseId:'stocks',agendaQuestion:item.question},meeting).question,item.question);
});
test('meeting roster selects relevant speakers, keeps Bobby in control, and maintains actual co-lead decisions',()=>{
  for(const phase of ['plan','news','stocks','crypto','tools']){
    const names=experience.speakersFor(phase);
    assert.equal(names[0],'Bobby');assert.equal(names.at(-1),'Bobby');
    assert.ok(names.length<14,'No automatic 14-person roll call');
    assert.ok(names.includes('Elon')&&names.includes('Dalio'));
    assert.equal(new Set(names.slice(1,-1)).size,names.length-2);
  }
  for(const phase of ['stocks','crypto']){
    const names=experience.speakersFor(phase);
    assert.deepEqual(names.slice(-3),['Elon','Dalio','Bobby']);
  }
});
test('off-case asset detection creates review flag, not a finding or censorship',()=>{
  const a=experience.crossAssetDrift({symbol:'NVDA',text:'TSLA will go up based on my opinion'});
  assert.equal(a.needsReview,true);assert.ok(a.unrelated.includes('TSLA'));
  assert.equal(experience.crossAssetDrift({symbol:'NVDA',text:'NVDA is more attractive than TSLA'}).needsReview,false);
});
test('meeting playback is non-blocking, readable, navigable, and has honest queue depth',()=>{
  const p=playback.create();
  const m=[{id:'a',speaker:'Bobby',phaseId:'plan',text:'Begin first agenda'},
    {id:'b',speaker:'Sana',phaseId:'news',text:'Verified release'},
    {id:'c',speaker:'Dalio',phaseId:'news',text:'Financing scenario'}];
  p.ingest(m.slice(0,1));assert.equal(p.current().id,'a');assert.equal(p.pending(),0);
  p.ingest(m);assert.equal(p.current().id,'a');assert.equal(p.pending(),2);
  p.setPaused(true);assert.equal(p.isPaused(),true);
  assert.equal(p.step().id,'b');assert.equal(p.pending(),1);
  assert.equal(p.jump(0).id,'a');assert.equal(p.pending(),2);
  assert.equal(p.catchUp().id,'c');assert.equal(p.pending(),0);assert.equal(p.isPaused(),false);
  assert.ok(playback.readingDelay({text:'slow human readable speech'},.7)>playback.readingDelay({text:'slow human readable speech'},2));
});
