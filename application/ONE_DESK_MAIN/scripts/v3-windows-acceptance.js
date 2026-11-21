'use strict';
// Diagnostic only: no prompts, Hermes sessions, external trading, signing keys or files read.
const fs=require('node:fs'),path=require('node:path');
const base='http://127.0.0.1:3020';
const checks=[
 ['Mission Control','/mission-control.html','page'],
 ['Messenger','/messaging.html','page'],
 ['Community','/community.html','page'],
 ['Trading Desk','/trading-desk.html','page'],
 ['Strategy Laboratory','/strategy-lab.html','page'],
 ['Institutional Operations','/operations-v3.html','page'],
 ['Institutional task API','/api/institutional-v3','json'],
 ['Institutional archive verification','/api/institutional-v3/verify','json'],
 ['Quant validation API','/api/quant-v3','json'],
 ['Quant review integrity','/api/quant-v3/verify','json'],
 ['Messenger history and receipts','/api/luna-messenger/health','json'],
 ['Hermes gateway capability','/api/hermes/connection-check','json']
];
(async()=>{
 const results=[];
 for(const [label,endpoint,type] of checks){let result={label,endpoint,status:'FAILED'};
  try{const res=await fetch(base+endpoint,{signal:AbortSignal.timeout(6000),headers:{'Accept':type==='json'?'application/json':'text/html'}});if(!res.ok)throw Error('HTTP '+res.status);
   if(type==='page'){const html=await res.text();if(!html.toLowerCase().includes('<html'))throw Error('Not an HTML page');result.status='PASS';}
   else{const data=await res.json();if(endpoint.includes('connection-check')){result.status=data.state==='reachable'?'REACHABLE':'NOT_ACCEPTED';result.state=data.state||'unknown';result.note='Read-only authenticated connection, not a complete real model conversation';}
    else if(endpoint.includes('luna-messenger')){result.status='PASS';result.configured=Boolean(data.configured);result.completedSavedReplies=data.transcriptEvidence?.completed||0;}
    else{result.status='PASS';if(endpoint==='/api/institutional-v3')result.signedOwnerApproval=Boolean(data.ownerSigned);}}
  }catch(e){result.reason=String(e.message||e).slice(0,160);}
  results.push(result);
  console.log((result.status==='PASS'?'[PASS]':result.status==='REACHABLE'?'[REACHABLE]':'[NOT READY]')+' '+label+(result.reason?' — '+result.reason:''));
 }
 const count=results.filter(x=>x.status==='PASS').length,reach=results.find(x=>x.label==='Hermes gateway capability');
 const report={format:'ld-v3-windows-local-acceptance',date:new Date().toISOString(),endpoint:'localhost:3020',checks:results,
  httpPassCount:count,totalChecks:checks.length,hermesReachable:reach?.status==='REACHABLE',
  oneAgentLiveCompletionVerified:false,allAgentsLiveVerified:false,trading:'OFF',
  important:'This diagnostic runs NO model requests. A separate real-agent reply and receipt test is still required.'};
 const dest=path.join(__dirname,'..','V3_WINDOWS_ACCEPTANCE_REPORT.json');
 fs.writeFileSync(dest,JSON.stringify(report,null,2));
 console.log('\nReport written: '+dest+'\nDo not interpret an open page or gateway reachability as proof that agent chats are working.');
 if(count<checks.length-1)process.exitCode=1;
})().catch(e=>{console.error('Diagnostic failed: '+e.message);process.exitCode=1;});
