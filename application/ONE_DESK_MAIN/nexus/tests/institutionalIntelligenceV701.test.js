'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {EventEmitter}=require('node:events');
const hermes=require('../hermesMessaging');
const intel=require('../institution/marketIntelligenceV70');
const journal=require('../institution/forecastJournalV70');
const committee=require('../institution/committeeV70');
const d=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-v701-'));
const NOW=Date.UTC(2026,10,19,6,0,0);
const FIELDS=['model','toolsets','safe_mode','ignore_user_config','yolo','accept_hooks','max_turns','checkpoints'];
class AuthenticatedHermesTestSocket extends EventEmitter{
  constructor(){super();this.readyState=1;this.session='mock-v701-session';this.submittedPrompt='';}
  send(raw){const req=JSON.parse(raw);let result={};if(req.method==='runtime.describe')result={session_create:{parameters:FIELDS}};
    if(req.method==='session.create')result={session_id:this.session,info:{enabled_toolsets:['web']}};
    if(req.method==='prompt.submit'){result={accepted:true};this.submittedPrompt=req.params.text;}
    queueMicrotask(()=>this.emit('message',JSON.stringify({jsonrpc:'2.0',id:req.id,result})));
    if(req.method==='prompt.submit')setTimeout(()=>this.emit('message',JSON.stringify({jsonrpc:'2.0',method:'event',params:{session_id:this.session,type:'message.complete',payload:{status:'complete',text:'A completed, gateway-reported research conclusion.','model':'test-model'}}})),5);
  }
  close(){} terminate(){}
}
test('real Hermes converse adapter admits 10K bounded trusted committee prompt without second source preflight; normal user cap unchanged',async()=>{
  const storage=d(),old=process.env.LUNA_HERMES_PROBE,events=[],socket=new AuthenticatedHermesTestSocket();process.env.LUNA_HERMES_PROBE='1';
  try{
    const message='V7 VERIFIED EVIDENCE SNAPSHOT [I70-1] — '+('source context; '.repeat(700));
    assert.ok(message.length>6000&&message.length<35000);
    const delegate=()=>hermes.converse('Alpha',message,[],event=>events.push(event),{
      gatewayDiscover:async()=>({state:'attached',connection:{test:true}}),gatewayConnect:async()=>socket,
      safeResearchOnly:true,initiator:'scheduled',trustedInstitutionalResearch:true,storageDirectory:storage,
      liveEvidence:{required:false,status:'not-needed',items:[],at:new Date(NOW).toISOString()},
      liveSourceService:{gather:async()=>{throw Error('UNEXPECTED_SECOND_NETWORK_PREFLIGHT');}}
    });
    await assert.rejects(()=>hermes.converse('Alpha',message,[],()=>{},{safeResearchOnly:true,initiator:'scheduled',storageDirectory:storage}),/6000 characters/);
    await delegate();
    assert.ok(socket.submittedPrompt.includes('[I70-1]'));
    assert.ok(events.some(x=>x.type==='start'));
    assert.ok(events.some(x=>x.type==='done'&&x.message.status==='complete'));
  }finally{if(old===undefined)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=old;fs.rmSync(storage,{recursive:true,force:true});}
});

test('all five required directional research fields and real I70 citation are enforced',()=>{
 const text='THESIS: In my research [I70-1] is an observed spot price.\nCOUNTERCASE: Alternative scenario.\nINVALIDATION: Price crosses threshold.\nUNCERTAINTY: Unobserved macro.\nDIRECTIONAL VOTE: LONG\nVOTE CONFIDENCE: 1%\nCHANGE REASON: Unchanged.';
 const r={observations:[{status:'VERIFIED'}]};assert.equal(committee.ballot(text,r).confidence,1);
 assert.equal(committee.ballot(text.replace('COUNTERCASE:', 'INCOMPLETE:'),r),null);
 assert.equal(committee.ballot(text.replace('LONG','ABSTAIN'),r),null);
 assert.equal(committee.ballot(text.replace('[I70-1]','[I70-88]'),r),null);
});
test('method change is never silently activated; owner reviews append immutable new record',()=>{
 const folder=d();try{const j=journal.create({directory:folder,now:()=>NOW});const p=j.proposeMethod({ownerApproval:'RECORD REVIEW PROPOSAL',agent:'Alpha',problem:'High error in trending regime',method:'Test simple null baseline against trend model'});assert.equal(p.status,'pending-owner-approval');assert.throws(()=>j.reviewMethod({id:p.id,decision:'approve',rationale:'Good'}),/OWNER_APPROVAL/);
 const x=j.reviewMethod({ownerApproval:'APPROVE V7 METHODOLOGY REVIEW',id:p.id,decision:'approve',rationale:'Approved as a methodology review only'});assert.equal(x.activation,'MANUAL_ONLY_NO_PROMPT_AUTOMATICALLY_CHANGED');assert.equal(j.dashboard().methodReviews.length,1);assert.throws(()=>j.reviewMethod({ownerApproval:'APPROVE V7 METHODOLOGY REVIEW',id:p.id,decision:'reject',rationale:'Changed'}),/ALREADY_REVIEWED/);
 const loaded=journal.create({directory:folder,now:()=>NOW});assert.equal(loaded.dashboard().methodReviews[0].decision,'approve');
 }finally{fs.rmSync(folder,{recursive:true,force:true});}
});
test('unreported derivatives metrics are unavailable, not falsely VERIFIED at zero',async()=>{
 const now=NOW;const svc=intel.create({now:()=>now,marketService:{quote:async()=>({price:100,at:new Date(now).toISOString()}),candles:async()=>({period:3600,bars:Array.from({length:60},(_,i)=>({time:now-(60-i)*3600000,close:101+i,volume:10}))}),book:async()=>({bids:[{price:99,size:1}],asks:[{price:101,size:1}],at:new Date(now).toISOString()}),stats:async()=>({volume24h:null,at:new Date(now).toISOString()})},legacyService:{gather:async()=>({items:[]})},fetchFn:async()=>({ok:true,json:async()=>[{universe:[{name:'BTC'}]},[{funding:null,openInterest:null,markPx:'100'}]]})});
 const rep=await svc.gather({symbol:'BTC'});
 for(const f of ['funding_rate','open_interest','trading_volume'])assert.equal(rep.observations.find(x=>x.field===f).status,'UNAVAILABLE');
});
test('BLS official macro release is recognized with dated provenance, and old releases explicitly marked STALE',async()=>{
 const make=(date)=>intel.create({now:()=>NOW,marketService:{quote:async()=>{throw Error('no spot');},candles:async()=>{throw Error('no OHLCV');},book:async()=>{throw Error('no book');},stats:async()=>{throw Error('no volume');}},fetchFn:async()=>{throw Error('no derivatives');},legacyService:{gather:async()=>({items:[{provider:'US Bureau of Labor Statistics',id:'BLS-1',kind:'official-data',reportedAt:date,sha256:'c'.repeat(64),observations:{series:'CUUR0000SA0',points:[{year:date.slice(0,4),period:'M10',value:300}]}}]})}});
 const cur=await make('2026-10').gather({symbol:'BTC',question:'BTC macro'});
 assert.equal(cur.observations.find(x=>x.field==='macro_releases').status,'VERIFIED');
 const old=await make('2020-10').gather({symbol:'BTC',question:'BTC macro'});
 assert.equal(old.observations.find(x=>x.field==='macro_releases').status,'STALE');
});
