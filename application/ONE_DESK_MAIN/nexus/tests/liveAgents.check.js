'use strict';
// Explicit local-model integration check. Does not write production memories or submit trades.
const fs=require('fs'),os=require('os'),path=require('path');
const {create}=require('../boardAgents');
(async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-live-agent-check-'));
 const runtime=create({directory});
 if(!await runtime.check())throw Error('Local model not ready');
 const state=await fetch('http://127.0.0.1:3020/api/meetings').then(r=>r.json());
 const research=state.research?.latest;
 let passed=0;
 for(const p of require('../boardProfiles')){
  const before=Date.now();
  const result=await runtime.turn(p.name,{sessionId:'local-integration-check',phase:{id:p.name==='Sana'?'tools':'plan'},topic:p.name==='Sana'?'Propose one concrete tool that addresses a real evidence gap; include a structured toolRequest':'Review the supplied current evidence from your role. Give a concise contribution and a falsifiable next check.',research:research?{finishedAt:research.finishedAt,decisions:research.decisions,articles:research.articles.slice(0,4)}:null,conversation:[]});
  console.log(JSON.stringify({name:p.name,ok:!!result,seconds:Math.round((Date.now()-before)/1000),tools:result?.tools.map(t=>t.action),error:runtime.profile(p.name).lastError,toolRequest:result?.toolRequest?.title}));
  if(result)passed++;
 }
 console.log(JSON.stringify({passed,total:14,toolRequests:runtime.status().toolRequests.length,directory}));
 if(passed!==14)process.exitCode=1;
})().catch(error=>{console.error(error.message);process.exitCode=1});
