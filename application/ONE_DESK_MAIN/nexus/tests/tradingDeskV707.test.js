'use strict';
/** Offline authenticated-event fixtures; these cannot verify live Hermes connectivity. */
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const feed=require('../derivativesMarketV704'),paperModule=require('../derivativesPaperV704'),v707=require('../tradingAgentChatV707');
function fixture(t,opts={}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luna-v707-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));let n=Date.now(),calls=[],counter=0;
 function quote(s='BTC') {return feed.validateSnapshot([{universe:[{name:s,szDecimals:4,maxLeverage:40}]},[{markPx:'100',oraclePx:'100.01',funding:'0.000012',openInterest:'50000',dayNtlVlm:'50000'}]],
  {coin:s,time:n-800,levels:[[{px:'99.9',sz:'100000'},{px:'99.8',sz:'100000'}],[{px:'100.1',sz:'100000'},{px:'100.2',sz:'100000'}]]},s,n);}
 const paper=paperModule.create({file:path.join(dir,'derivatives.json'),now:()=>n});paper.control(true);
 const market={quote:async(s)=>opts.failProvider?Promise.reject(Error('PROVIDER_DOWN')):quote(s),candles:async()=>({provider:'Hyperliquid public perpetual candles',marketType:'PERPETUAL',bars:[],interval:'5m'})};
 const spotPaper={summary:()=>({startingUsd:100000,balanceUsd:99700,paperEquityUsd:99750,unrealizedUsd:50,positions:[{id:'spot-001',symbol:'ETH',side:'LONG',entry:2000,quantity:0.02,initialMarginUsd:20,source:'OWNER_MANUAL'}],orders:[],events:[]})};
 const respond=async(agent,prompt,_files,emit)=>{calls.push({agent,prompt});counter++;if(opts.failAt===counter)throw Error('FAKE_GATEWAY_DISCONNECT');
  let response='FIXTURE_READONLY: '+'This paper account has provisional funding and a documented PnL context. '+agent;
  if(agent==='Meridian'&&opts.mandate!==false)response=JSON.stringify({verdict:'TRADE_PROPOSED',side:'LONG',notionalUsd:500,leverage:2,stopPct:1,takePct:2,
   reason:'Fixture proposal only; available paper equity is at risk; no actual market edge is established.',evidenceRefs:[quote('BTC').sourceDigest]});
  if(agent==='Circuit'&&opts.mandate!==false)response=JSON.stringify({verdict:opts.circuitBlock?'BLOCK':'APPROVE',reason:'Fixture independent cross-margin review only; synthetic funding and market paths are uncertain.'});
  emit({type:'done',message:{status:'complete',content:response,id:'test-receipt-'+counter,at:new Date(n).toISOString(),modelEvidence:{fixture:true}}});};
 const service=v707.create({market,paper,spotPaper,converse:respond,now:()=>n,file:path.join(dir,'chat.json'),ready:()=>opts.offline!==true});
 const uid=()=>`v707-${crypto.randomUUID()}`;
 async function settled(id){for(let i=0;i<60;i++){const j=service.job(id);if(!['RUNNING','ORDER_SUBMITTING'].includes(j.status))return j;await new Promise(r=>setTimeout(r,8));}throw Error('WAIT_TIMED_OUT');}
 const chat=(agent='Dimon',text='Review all active paper positions')=>service.chat({clientRequestId:uid(),agent,text,symbol:'BTC',interval:'5m',approval:'AUTHORISE THIS CHAT MODEL COST'});
 const mandate=()=>service.mandate({clientRequestId:uid(),text:'For this synthetic BTC paper market, propose a conservative long if risk permits',symbol:'BTC',
  mode:'MODE_B_DERIVATIVES',maxNotionalUsd:1000,maxLeverage:3,modelApproval:'AUTHORISE TWO HERMES MODEL CALLS',paperApproval:'AUTHORISE ONE PAPER TRADE IF APPROVED'});
 return {dir,paper,service,spotPaper,calls,uid,quote,chat,mandate,settled};
}
test('CEO Dimon can discuss current server-derived whole-account P&L and manual origin, never act',async t=>{
 const f=fixture(t,{mandate:false});const q=f.quote('SOL');f.paper.submit({symbol:'SOL',side:'LONG',type:'MARKET',notionalUsd:500,leverage:2,stopPct:1,takePct:2,clientOrderId:'manual-order-sol001'},q);
 const c=await f.service.deskContext({symbol:'BTC'});assert.equal(c.modeB.positions.length,1);assert.equal(c.modeB.positions[0].origin,'OWNER_MANUAL');assert.equal(c.modeA.balanceUsd,99700);
 assert.equal(c.modeA.positions[0].id,'spot-001');assert.equal(c.modeB.orders[0].origin,'OWNER_MANUAL');
 const response=await f.chat();const j=await f.settled(response.id);assert.equal(j.status,'COMPLETE');assert.equal(f.paper.summary().orders.length,1);
 assert.equal(f.calls[0].agent,'Dimon');assert.match(f.calls[0].prompt,/CEO/);assert.match(f.calls[0].prompt,/SOL/);assert.match(f.calls[0].prompt,/99700/);assert.match(f.calls[0].prompt,/MANUAL/);
 assert.ok(j.receipts[0].source==='OFFLINE_FIXTURE'); // explicit test-only provenance
});
test('three-person chat delegates to Meridian, Circuit, Dimon without placing fictional orders',async t=>{
 const f=fixture(t,{mandate:false});const r=await f.chat('All','Give independent desk and CEO reviews');const j=await f.settled(r.id);
 assert.equal(j.receipts.length,3);assert.equal(f.paper.summary().orders.length,0);assert.equal(j.status,'COMPLETE');
 assert.deepEqual(f.calls.map(x=>x.agent),['Meridian','Circuit','Dimon']);assert.equal(f.service.list().turns.filter(x=>x.role==='agent').length,3);
});
test('owner-authorized one-shot paper trade is labeled AGENT in order, position and immutable researchLink; manual remains separate',async t=>{
 const f=fixture(t);f.paper.submit({symbol:'SOL',side:'SHORT',type:'MARKET',notionalUsd:500,leverage:2,stopPct:1,takePct:2,clientOrderId:'manual-sol-order-x1'},f.quote('SOL'));
 const r=await f.mandate(),j=await f.settled(r.id);assert.equal(j.status,'PAPER_FILLED');assert.equal(f.calls.length,2);
 const orders=f.paper.summary().orders;assert.equal(orders.length,2);const agent=orders.find(o=>o.source==='AUTHORISED_HERMES_DERIVATIVES_PAPER');
 assert.ok(agent);assert.equal(agent.researchLink.candidateId,r.id);assert.ok(agent.researchLink.meridianReceiptId);assert.ok(agent.researchLink.circuitReceiptId);
 assert.equal(orders.find(o=>o.source==='OWNER_MANUAL').researchLink,null);const p=f.paper.summary().positions.find(x=>x.symbol==='BTC');assert.equal(p.researchLink.candidateId,r.id);
 const ctx=await f.service.deskContext({symbol:'BTC'});assert.equal(ctx.modeB.orders.find(x=>x.id===agent.id).origin,'AGENT_MERIDIAN_CIRCUIT');
 assert.ok(ctx.modeB.positions.find(x=>x.symbol==='BTC').researchLink);assert.equal(f.spotPaper.summary().balanceUsd,99700);
});
test('Circuit may block a trade, without resulting paper order; no fictitious approval',async t=>{
 const f=fixture(t,{circuitBlock:true}),r=await f.mandate(),j=await f.settled(r.id);
 assert.equal(j.status,'BLOCKED');assert.equal(f.paper.summary().orders.length,0);assert.equal(j.review.verdict,'BLOCK');
});
test('Hermes disconnected becomes NEEDS_REVIEW; no retry after restart and owner records preserved',async t=>{
 const f=fixture(t,{mandate:false,failAt:1}),r=await f.chat('Dimon','Evaluate the downside of this account'),j=await f.settled(r.id);
 assert.equal(j.status,'NEEDS_REVIEW');assert.equal(f.calls.length,1);
 const reopened=v707.create({market:{quote:async()=>f.quote()},paper:f.paper,spotPaper:f.spotPaper,converse:async()=>{throw Error('SHOULD_NOT_RETRY');},
  file:path.join(f.dir,'chat.json'),ready:()=>true});assert.equal(reopened.job(r.id).status,'NEEDS_REVIEW');assert.equal(reopened.list().turns[0].role,'owner');
});
test('no paid requests or paper trades without explicit independent approvals',async t=>{
 const f=fixture(t);await assert.rejects(f.service.chat({clientRequestId:f.uid(),agent:'Dimon',text:'Review all orders'}),/APPROVAL/);
 await assert.rejects(f.service.mandate({clientRequestId:f.uid(),text:'Please trade BTC',symbol:'BTC',maxNotionalUsd:300,maxLeverage:2,mode:'MODE_B_DERIVATIVES'}),/AUTH/);
 assert.equal(f.calls.length,0);assert.equal(f.paper.summary().orders.length,0);
});
test('client-request idempotency never triggers duplicate Hermes calls or paper orders',async t=>{
 const f=fixture(t);const id=f.uid(),payload={clientRequestId:id,text:'Trade BTC only if there is a conservative defensible setup',symbol:'BTC',maxNotionalUsd:500,maxLeverage:3,
  mode:'MODE_B_DERIVATIVES',modelApproval:'AUTHORISE TWO HERMES MODEL CALLS',paperApproval:'AUTHORISE ONE PAPER TRADE IF APPROVED'};
 const result=await f.service.mandate(payload),done=await f.settled(result.id);assert.equal(done.status,'PAPER_FILLED');const response=await f.service.mandate(payload);
 assert.equal(response.duplicate,true);assert.equal(f.calls.length,2);assert.equal(f.paper.summary().orders.length,1);
});
test('page exposes a true CEO and attributed manual/agent paper trades without live broker paths',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/derivatives-terminal-v704.html'),'utf8'),ui=fs.readFileSync(path.join(__dirname,'../public/derivatives-terminal-v704.js'),'utf8');
 const chat=fs.readFileSync(path.join(__dirname,'../public/trading-desk-v707.js'),'utf8');
 assert.match(html,/Dimon/);assert.match(html,/reviewAllWithDimon/);assert.match(ui,/MANUAL · OWNER/);assert.match(ui,/AGENT · MERIDIAN/);
 assert.match(chat,/trading-agent-chat-v707/);assert.match(chat,/AUTHORISE ONE PAPER TRADE IF APPROVED/);
});
