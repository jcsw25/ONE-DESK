'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const {resolveSubject}=require('../institution/meetingSubjectGD13');
const {createVisits}=require('../institution/world/visits');
const {appearance}=require('../institution/world/store');
const notices=require('../institution/world/market-notices');
test('Free-text subjects distinguish market identity from available paper instruments',async()=>{
 const feeds={list:async()=>[],operator:async()=>null,search:async()=>({items:[]})};
 for(const [text,symbol,paper] of [['Research Bitcoin','COINBASE:BTCUSD','BTC'],['Discuss spot gold','OANDA:XAUUSD',null],['Research NASDAQ:AAPL','NASDAQ:AAPL',null],['Compare Bitcoin and Ethereum',null,null],['Bitcoin futures', 'COINBASE:BTCUSD',null]]){
  const r=await resolveSubject(text,feeds);assert.equal(r.symbol,symbol,text);assert.equal(r.paperSymbol,paper,text);
 }
});
test('A checked or previewed guest pass remains available until Join town, and a lost address fails recheck',async t=>{
 let down=false;
 const visits=createVisits({publicRoot:path.resolve(__dirname,'../public'),directory:os.tmpdir(),networks:()=>['127.0.0.1'],probeFetch:(url,opts)=>down?Promise.reject(Error('unavailable')):fetch(url,opts)});
 t.after(()=>visits.shutdown());
 const v=await visits.start('owner',{created:true,look:appearance,pos:{room:'town',x:555,y:277}},{mode:'lan',name:'Host'});
 const u=new URL(v.link),post=endpoint=>fetch(u.origin+'/visit/'+endpoint,{method:'POST',headers:{Origin:u.origin,'Content-Type':'application/json'},body:JSON.stringify({invite:u.hash.slice(1)})});
 assert.equal((await visits.checkInvite('owner')).link,v.link);assert.equal((await post('inspect')).status,200);assert.equal((await post('inspect')).status,200);
 down=true;await assert.rejects(visits.checkInvite('owner'),/could not reach/);assert.equal(visits.view('owner').guestJoined,false);
 assert.equal((await post('join')).status,200);assert.equal((await post('join')).status,403);
});
test('An unsupported paper request completes all ten debate turns and records the office notice',async t=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'od-coverage-'));
 t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
 t.mock.method(require('../institution/globalHistoryGD05'),'history',async()=>{throw Error('feed offline');});
 t.mock.method(require('../institution/agentLookupGD05'),'lookup',async()=>({hits:[]}));
 let calls=0;const svc=require('../institution/investmentCommitteeV60').create({directory,autoTimer:false,connectionReady:()=>true,fetchEvidence:async()=>{throw Error('source offline');},sendAgent:async(name,prompt,notify)=>{
  calls++;notify({type:'start'});notify({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:'THESIS: Conditional research on the oil market from '+name+'.\nCOUNTERCASE: Demand may fall.\nINVALIDATION: Independent evidence of a demand shift.\nHORIZON: one month\nUNCERTAINTY: Missing observations\nDIRECTIONAL VOTE: LONG\nVOTE CONFIDENCE: 41%'+(name==='Dimon'?'\nCEO FINAL DIRECTION: LONG\nCEO DECISION RATIONALE: After Rachel and the strongest demand countercase, supply uncertainty supports a conditional research lean.':'')}});
 }});
 const r=await svc.run({manual:true,oneTimeOwner:true,debate:true,researchBrief:'Examine NYMEX:CL1!',requestedPaperMode:'ticket',ownerBracket:{notionalUsd:500,stopPct:2,targetPct:4,holdHours:24}});
 const m=svc.get(r.id);assert.equal(calls,10,m.error);assert.equal(m.turns.length,8);assert.equal(m.rebuttals.length,2);assert.equal(m.evidence.length,0);
 assert.equal(m.paperMandate,null);assert.equal(m.paperTradeId,undefined);assert.equal(m.tradeCoverageNotice.code,'NO_PAPER_MARKET');
 assert.equal(notices(svc.records)[0].id,r.id);assert.deepEqual(notices(svc.records,{meetingPosition:()=>({trade:{id:'later-fill'}})}),[]);
});
