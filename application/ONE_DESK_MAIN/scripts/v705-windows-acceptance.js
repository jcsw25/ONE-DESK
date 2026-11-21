'use strict';
/** Actual running localhost + public provider readiness. Never sends a paid model call or a paper order.
 * To validate genuine Hermes and paper execution use the Owner-controlled UI and audit manual receipts.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const BASE='http://127.0.0.1:3020';
const digest=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
async function get(route){const r=await fetch(BASE+route,{signal:AbortSignal.timeout(14000)});const body=await r.json();if(!r.ok||body?.error)throw Error(body?.error||'HTTP '+r.status);return body;}
async function post(route,body={}){const r=await fetch(BASE+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(14000)});const data=await r.json();if(!r.ok||data?.error)throw Error(data?.error||'HTTP '+r.status);return data;}
async function main(){
 const report={version:'v7.0.5',host:BASE,startedAt:new Date().toISOString(),paperOnly:true,exchangeOrders:'DISABLED',
  verdict:'PENDING',checks:[],pendingLiveGates:['32 genuine Owner-approved Hermes committee completions on Windows',
   'Live Meridian and Circuit completions, with model spending permission','Separate Owner paper order authorisation and audit of one fictional ledger trade',
   'Manual browser interaction tests on Owner Windows','Restart and private history migration comparison']};
 async function check(label,fn){try{const details=await fn();report.checks.push({label,status:'LIVE_VERIFIED_READ_ONLY',details});console.log('PASS [REAL SERVICE]',label);}
  catch(e){const msg=String(e.message||e);report.checks.push({label,status:'PENDING_OR_FAILED',error:msg});console.log('PENDING / FAIL',label,msg);}}
 await check('v7.0.5 local runtime and separate $100,000 accounts',async()=>{
  const x=await get('/api/v705/status');if(x.release!=='v7.0.5'||x.liveExchangeOrders!=='DISABLED'||!x.accounts?.modeB||x.accounts?.totalCombinedBalance!==null)throw Error('Unexpected service version or merged-account state');
  return {release:x.release,modeAExists:!!x.accounts.modeA,modeB:x.accounts.modeB.id,candidates:x.candidates.length};});
 await check('actual public BTC perpetual quote with valid provider and timestamp',async()=>{
  const x=await get('/api/derivatives-v704/quote/BTC');
  if(x.symbol!=='BTC'||x.marketType!=='PERPETUAL'||x.provider!=='Hyperliquid public perpetuals'||x.status!=='OBSERVED_PUBLIC_PERP_SNAPSHOT'||!Number.isFinite(x.markPx)||Date.now()-Date.parse(x.at)>25000)throw Error('Market provider identity/freshness is unverified');
  return {provider:x.provider,at:x.at,marketType:x.marketType,sourceDigest:x.sourceDigest,markProviderSourceTimestamp:x.markProviderSourceTimestamp};});
 await check('actual completed perpetual OHLCV candles',async()=>{
  const x=await get('/api/derivatives-v704/candles/BTC?interval=1m');if(x.marketType!=='PERPETUAL'||!Array.isArray(x.bars)||!x.bars.length||x.bars.some(b=>!Number.isFinite(b.close)))throw Error('Completed candle data invalid');
  return {bars:x.bars.length,asOf:x.asOf,provider:x.provider};});
 await check('derivatives ledger reconciliation and provisional performance',async()=>{
  const x=await get('/api/derivatives-v704/audit');if(x.reconciliation?.status!=='RECONCILED')throw Error('Paper ledger cannot reconcile');
  return {stateHash:x.stateHash,accountBalance:x.reconciliation.balanceUsd,ordersChecked:x.reconciliation.ordersChecked,exchangeVerifiedClosedTrades:0};});
 await check('research/decision/paper performance separation',async()=>{
  const x=await get('/api/v705/performance');if(x.derivativesPaper?.confirmedExchangeFills!==0||x.legacySpotPaper?.combinedReturns!==null||x.derivativesPaper?.provisionalOnly!==true)throw Error('Performance is not clearly provisional/separated');
  return {forecastTotal:x.research.forecastTotal,paperCandidates:x.decisionQuality.candidates,source:'DISTINCT_PAPER_AND_RESEARCH'};});
 await check('readiness distinguishes configuration from real Hermes completion',async()=>{
  const x=await get('/api/v705/readiness');if(!x.hermes||!x.agentCompletion||x.hermes.status==='LIVE_VERIFIED'||x.agentCompletion.status==='LIVE_VERIFIED')throw Error('False positive Hermes status');
  return {hermes:x.hermes.status,agentCompletion:x.agentCompletion.status,account:x.account.status};});
 report.completedAt=new Date().toISOString();report.verdict=report.checks.every(x=>x.status==='LIVE_VERIFIED_READ_ONLY')?'READ_ONLY_PREFLIGHT_PASSED_FULL_ACCEPTANCE_PENDING':'READ_ONLY_PREFLIGHT_FAILED';
 const dir=path.resolve(__dirname,'..','ACCEPTANCE_REPORTS');fs.mkdirSync(dir,{recursive:true});
 const full={...report,reportSha256:digest(report)};const output=path.join(dir,'V705_WINDOWS_READ_ONLY_ACCEPTANCE_'+new Date().toISOString().replaceAll(':','-')+'.json');
 fs.writeFileSync(output,JSON.stringify(full,null,2));console.log('\nAudit report:',output);console.log('FINAL:',report.verdict);console.log('No paid Hermes request, paper order, or real exchange order was sent by this script.');
 if(report.verdict!=='READ_ONLY_PREFLIGHT_PASSED_FULL_ACCEPTANCE_PENDING')process.exitCode=1;
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={main};
