'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {create}=require('../boardAgents');
test('separate persistent agent memories, read-only tools and failed output handling',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-agent-test-'));
 let calls=0,invalid=false;
 const request=async(url,options)=>{
  if(url.endsWith('/api/tags'))return {ok:true,json:async()=>({models:[{name:'test'}]})};
  const body=JSON.parse(options.body);assert.equal(body.stream,false);
  calls++;
  const output=invalid?{action:'execute_trade'}:calls===1?{action:'market_evidence'}:{text:'Sana, the evidence is insufficient.',to:'Sana',reflection:'No prior prediction has a verified outcome.',changedMind:'No verified change.',nextCheck:'Check the next hourly price report.'};
  return {ok:true,json:async()=>({message:{content:JSON.stringify(output)}})};
 };
 const runtime=create({directory,model:'test',request});
 const result=await runtime.turn('Elon',{topic:'Evidence review',research:{decisions:[]}});
 assert.equal(result.tools.length,1);assert.equal(runtime.profile('Elon').memory.length,1);assert.equal(runtime.profile('Dalio').memory.length,0);
 const restarted=create({directory,model:'test',request});assert.equal(restarted.profile('Elon').memory.length,1);
 invalid=true;assert.equal(await runtime.turn('Dalio',{topic:'Test'}),null);assert.equal(runtime.profile('Dalio').status,'error');assert.equal(runtime.profile('Dalio').memory.length,0);
});
test('mature forecasts are scored from fresh evidence and returned to reflection',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-outcome-test-'));
 const memory=[{at:Date.now()-90000000,text:'Test forecast',forecast:{symbol:'BTC',direction:'LONG',entryPrice:100,dueAt:Date.now()-1000,outcome:null}}];
 fs.writeFileSync(path.join(directory,'Maya.json'),JSON.stringify({memory}));
 let prompt;
 const request=async(url,options)=>url.endsWith('/api/tags')?{ok:true,json:async()=>({models:[{name:'test'}]})}:{ok:true,json:async()=>{prompt=JSON.parse(JSON.parse(options.body).messages[1].content);return {message:{content:JSON.stringify({text:'The forecast direction was wrong.',reflection:'Price fell rather than rising.',changedMind:'Review the failed directional assumption.',nextCheck:'Check fresh evidence next hour.'})}};}};
 const runtime=create({directory,model:'test',request});
 await runtime.turn('Maya',{research:{decisions:[{symbol:'BTC',last:90,observedAt:Date.now()}]}});
 assert.equal(prompt.evaluatedForecasts[0].outcome.correct,false);assert.equal(prompt.evaluatedForecasts[0].outcome.changePct.toFixed(1),'-10.0');
 assert.equal(runtime.profile('Maya').memory.length,2);
});
test('legacy tool suggestions are archived and new generic suggestions do not enter the human inbox',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-tools-test-'));
 const request=async(url)=>url.endsWith('/api/tags')?{ok:true,json:async()=>({models:[{name:'test'}]})}:{ok:true,json:async()=>({message:{content:JSON.stringify({text:'Bobby, we need a source audit.',reflection:'Source coverage remains incomplete.',changedMind:'No verified change.',nextCheck:'Audit next hour.',toolRequest:{title:'Source audit',why:'Identify coverage gaps',buildPrompt:'Build a source coverage dashboard; keep trading off.',acceptanceTest:'Show stale and missing sources.',priority:'high'}})}})};
 const runtime=create({directory,model:'test',request});await runtime.turn('Sana',{phase:{id:'tools'},topic:'Tools'});
 assert.equal(runtime.status().toolRequests.length,0);assert.equal(runtime.status().humanRequests.length,0);
 fs.writeFileSync(path.join(directory,'tool-requests.json'),JSON.stringify([{title:'Old generic suggestion',supporters:['Sana']} ]));
 const restarted=create({directory,model:'test',request});assert.equal(restarted.humanRequests().archived[0].status,'archived');assert.equal(restarted.status().toolRequests.length,0);
 const phases=require('../boardAgenda').phases;assert.equal(phases.at(-1).id,'tools');assert.equal(phases.reduce((total,p)=>total+p.minutes,0),55);
});
test('urgent human action requires a supplied recent source; stale claims cannot escalate',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-urgent-test-'));
 const url='https://example.com/report';
 const request=async(endpoint)=>endpoint.endsWith('/api/tags')?{ok:true,json:async()=>({models:[{name:'test'}]})}:{ok:true,json:async()=>({message:{content:JSON.stringify({text:'Review the current report.',reflection:'Event impact is unverified.',changedMind:'No verified change.',nextCheck:'Verify the primary response now.',actionRequest:{title:'Review disruption',action:'Verify affected exposure',whyNow:'Fresh disruption report',sourceUrl:url}})}})};
 const runtime=create({directory,model:'test',request});
 await runtime.turn('Sana',{research:{articles:[{url,publishedAt:Date.now()-7200000}]}});assert.equal(runtime.status().humanActions.length,0);
 await runtime.turn('Sana',{research:{articles:[{url,publishedAt:Date.now()-1000}]}});assert.equal(runtime.status().humanActions.length,1);assert.match(runtime.status().humanActions[0].status,/not a passed trade vote/);
});
test('connection failure never masquerades as a completed AI turn',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-offline-test-'));
 const runtime=create({directory,request:async()=>{throw Error('offline');}});
 assert.equal(await runtime.turn('Bobby',{topic:'Review'}),null);
 assert.equal(runtime.status().connected,false);assert.equal(runtime.status().busy,false);
 assert.equal(runtime.status().agents.length,14);assert.ok(runtime.status().agents.every(a=>a.entries===0&&a.status==='unavailable'));
});
test('new agenda schedules actual research objectives, never scripted speeches or simulated approvals',async()=>{
 const current={id:'test',cases:[],decisions:[{symbol:'NVDA',stance:'LONG WATCHLIST'}]};
 const work=require('../boardWork');
 const plan=await work.build({id:'plan',title:'Agenda'},{current,previous:null,mandate:null});
 assert.ok(plan.lines.every(line=>line.objective&&!line.text));assert.equal(plan.workflowVersion,3);
 const vote=await work.build({id:'vote'},{current,mandate:{status:()=>({latest:{finishedAt:Date.now(),rankedCandidates:[{symbol:'NVDA',stance:'LONG WATCHLIST'}]}})}});
 assert.equal(vote.ballots.length,0);
});
test('real case research becomes a directional ballot without scripted choices',async()=>{
 const reading={symbol:'SOL-USD',last:75,stance:'SHORT WATCHLIST',observedAt:Date.now()-3600000,source:'https://query1.finance.yahoo.com/v8/finance/chart/SOL-USD',reason:'Recorded price evidence',invalidation:'Reassess thesis'};
 const current={id:'vote-test',decisions:[],cases:[{id:'crypto-SOL-USD-r5',symbol:'SOL-USD',contributions:[{tools:[{result:reading}]}]}]};
 const work=require('../boardWork');const result=await work.build({id:'vote'},{current,mandate:null});
 assert.equal(result.ballots.length,1);assert.equal(result.ballots[0].votes.length,0);assert.equal(result.lines.filter(line=>line.kind==='vote-cast').length,14);assert.ok(result.lines.filter(line=>line.kind==='vote-cast').every(line=>line.choice.yes===null));
});
