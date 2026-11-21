'use strict';
// Windows operator diagnostic: only the user's existing localhost Luna Desk server.
// Read-only, no browser secrets, no Hermes paid calls, no exchange orders.
const port=process.env.PORT||'3020';
const base=`http://127.0.0.1:${port}`;
const timeout=AbortSignal.timeout(27000);
let hermesLiveStatus='not_checked';
const paths=[
 ['/mission-control.html','Mission Control HTML'],
 ['/messaging.html','Messenger HTML'],
 ['/community.html','Community HTML'],
 ['/trading-desk.html','Trading Desk HTML'],
 ['/quant-team.html','Quant Team HTML'],
 ['/strategy-lab.html','Strategy Laboratory HTML'],
 ['/integration-center.html','Integration Center HTML'],
 ['/api/luna-messenger/agents','Agent roster'],
 ['/api/luna-messenger/groups','Custom groups'],
 ['/api/luna-messenger/health','Messenger receipts'],
 ['/api/integration-center/status?full=1','Read-only live integrations']
];
async function main(){let failed=0;console.log('LUNA DESK v2.4 — WINDOWS LOCAL ACCEPTANCE CHECK');
 console.log('Mode: NO MODEL REQUESTS / NO ORDERS / NO PRIVATE FILE READS');
 for(const [p,name] of paths){
  try {const r=await fetch(base+p,{signal:timeout,headers:{Accept:p.includes('/api/')?'application/json':'text/html'}});if(!r.ok)throw Error('HTTP '+r.status);
   let detail='HTTP '+r.status;
   if(p.endsWith('/agents')){const d=await r.json();detail+=` · ${d.agents?.length||0} roster entries · no live response certification`;}
   else if(p.endsWith('/groups')){const d=await r.json();detail+=` · ${d.groups?.length||0} saved custom groups`;}
   else if(p.endsWith('/health')){const d=await r.json();detail+=` · ${d.transcriptEvidence?.completed||0} saved completed direct replies · Hermes configured=${Boolean(d.configured)}`;}
   else if(p.includes('integration-center/status')){const d=await r.json();detail+=` · Hermes ${d.components?.hermes?.status||'unknown'} · BTC reference ${d.components?.btcReferenceQuote?.status||'not_checked'}`;
    hermesLiveStatus=d.components?.hermes?.status||'unknown';
    console.log('   ACCEPTANCE: '+(d.acceptance?.verdict||'unknown')+'; live order execution '+(d.acceptance?.trading||'unknown'));
   }
   console.log('PASS '+name+': '+detail);
  }catch(e){failed++;console.log('FAIL '+name+': '+String(e.message||e).slice(0,180));}
 }
 console.log(`RESULT: ${paths.length-failed}/${paths.length} local HTTP/diagnostic checks passed.`);
 if(hermesLiveStatus!=='reachable')console.log('CHAT BLOCKER: Hermes '+hermesLiveStatus+'; real agent replies will NOT work until gateway attach is configured and reachable.');
 else console.log('Gateway transport reachable; STILL NOT CERTIFIED: GPT reply or correct session identity.');
 console.log('IMPORTANT: A passing endpoint check does NOT certify GPT replies. Send ONE real model message and inspect a completed receipt.');
 if(failed){console.log('Verify correct version is running and Hermes Desktop is configured as instructed.');process.exitCode=1;}
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
