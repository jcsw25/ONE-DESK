const fs=require('fs'),os=require('os'),path=require('path'),assert=require('assert/strict');
(async()=>{
 const state=await fetch('http://127.0.0.1:3020/api/meetings').then(r=>r.json());const report=state.research.latest;
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-workflow-check-'));const runtime=require('../boardAgents').create({directory});
 const research={decisions:report.decisions.filter(d=>d.symbol==='NVDA'),articles:report.articles.filter(a=>/nvidia|jensen/i.test(a.title)).slice(0,3)};
 const context={sessionId:'workflow-check',phase:{id:'stocks'},topic:'NVDA: business impact versus price momentum',caseFile:{symbol:'NVDA',title:'NVDA investment thesis',evidence:research.decisions[0]},research,conversation:[]};
 const lead=await runtime.turn('Elon',{...context,stage:'frame',objective:require('../boardWork').roles.Elon});assert.ok(lead?.followUp,'Elon must direct a specific question');console.log(JSON.stringify({lead:'Elon',followUp:lead.followUp}));
 context.conversation.push({speaker:'Elon',to:lead.followUp.agent,text:lead.text+' '+lead.followUp.question});
 const reply=await runtime.turn(lead.followUp.agent,{...context,stage:'answer',objective:'Answer Elon directly: '+lead.followUp.question});assert.ok(reply);context.conversation.push({speaker:lead.followUp.agent,text:reply.text});
 const finding=await runtime.turn('Dalio',{...context,stage:'decision',objective:'Evaluate the evidence and answer from the specialist. Record your specific decision, countercase, invalidation and next action.'});assert.ok(finding?.finding,'Decision record required');console.log(JSON.stringify({decision:finding.finding}));
 const ballot=await runtime.turn('Maya',{...context,phase:{id:'next'},stage:'vote-review',objective:'Record a LONG or SHORT vote for NVDA with 0-100 subjective confidence and a reason. No abstain.'});assert.ok(ballot?.votes?.length);assert.ok(['LONG','SHORT'].includes(ballot.votes[0].direction));assert.ok(Number.isFinite(ballot.votes[0].confidence));console.log(JSON.stringify({votes:ballot.votes,verified:true,directory}));
})().catch(error=>{console.error(error.message);process.exitCode=1});

