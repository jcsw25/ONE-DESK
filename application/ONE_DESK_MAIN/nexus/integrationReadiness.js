'use strict';
/** Luna Desk integration acceptance status. All probes read-only; never submit a model prompt. */
const path=require('node:path');
const fs=require('node:fs');
const hermes=require('./hermesGatewayProbe');
const market=require('./deskMarketFeed');
const {messengerRoster}=require('./hermesMessaging');
const VERSION='2.4.0';
const STARTED_AT=new Date().toISOString();
const CHECKS=Object.freeze([
 {id:'H0',name:'Backup / rollback / provenance',status:'partial',reason:'Release checksums exist; private Windows restore has not been certified.'},
 {id:'H1A',name:'Hermes gateway read-only attach',status:'requires_live_probe',reason:'Requires installed Hermes Desktop and a configured local attach.'},
 {id:'H1B',name:'GPT provider / model / budget',status:'requires_live_test',reason:'Model UI settings are not upstream provider attestation or a configured spend limit.'},
 {id:'H1C',name:'Model tools and failure boundaries',status:'partial',reason:'Tool receipts were observed in Desktop, not yet attested in the integrated application.'},
 {id:'H2',name:'Authenticated Hermes research task / ledger',status:'partial',reason:'Direct and group research sessions exist; signed end-to-end task provenance is unfinished.'},
 {id:'H3',name:'Evidence-based model comparison',status:'not_accepted',reason:'Pre-registered comparative scoring and negative controls are outstanding.'},
 {id:'H4',name:'Multi-agent rollout / identity',status:'partial',reason:'Agent roster and scoped sessions exist, but 28 individual live response trials are not certified.'},
 {id:'H5',name:'Strategy laboratory',status:'partial',reason:'Local deterministic lab exists; independent multi-regime data validation remains open.'},
 {id:'H6',name:'Paper account and reconciliation',status:'partial',reason:'Paper simulation exists; venue testnet lifecycle and deterministic reconciliation are not certified.'},
 {id:'LIVE',name:'Real money automated execution',status:'disabled',reason:'Explicitly outside current authorisation. No live order APIs or wallet signing.'}
]);
const clock=()=>new Date().toISOString();
function plain(status,detail){return {status,detail};}
function gatewayEnabled(){return process.env.LUNA_HERMES_PROBE==='1';}
function safeError(error){return typeof error?.stage==='string'?error.stage:'gateway_unavailable';}
async function gatewayProbe({discover=hermes.discover,readCapabilities=hermes.readCapabilities,enabled=gatewayEnabled(),configured=hermes.hasAttachConfig()}={}){
 if(!enabled)return plain('disabled','Start using START_LUNADESK_HERMES.bat; no gateway commands executed.');
 if(!configured)return plain('not_configured','The approved attach executable has not been configured for this Luna Desk installation.');
 try {
  const found=await discover();if(found.state!=='attached')return plain('not_configured','Gateway attach did not supply a connection.');
  const info=await readCapabilities(found.connection);
  const pass=info.state==='reachable'&&info.sessionCreateAdvertised;
  return {status:pass?'reachable':'degraded',protocol:info.protocol||null,sessionCreateAdvertised:!!info.sessionCreateAdvertised,capabilities:Array.isArray(info.advertisedCapabilities)?info.advertisedCapabilities:[],detail:pass?'Authenticated gateway capability check passed; no model session or prompt was created.':'Gateway connected, but required session capability not advertised.'};
 } catch(error){return {status:'unavailable',stage:safeError(error),detail:'Read-only Hermes attach / capability check failed; no model request made.'};}
}
function staticStatus(){
 const names=messengerRoster.filter(a=>a.chatAvailable!==false&&a.name!=='Hale');
 const institution=names.filter(a=>!a.deskPilot).length,quant=names.filter(a=>a.deskPilot).length;
 return {version:VERSION,generatedAt:clock(),startedAt:STARTED_AT,host:'127.0.0.1',orderExecution:'OFF',
  scope:'LOCAL WINDOWS INTEGRATION CHECK — read-only',
  components:{server:plain('running','Luna Desk HTTP server responded.'),
    messenger:plain('source_available',`${institution} institutional shared-chat seats and ${quant} desk-only specialists are registered. This is not live response proof.`),
    community:plain('source_available','Local forum data and group APIs are present; live Hermes commentary is conditional.'),
    lab:plain('source_available','Deterministic local research runner exists; market-backed model validation is not complete.'),
    tradingview:plain('requires_browser','Embedded TradingView rendering and entitlement must be checked in this browser, not by a server filesystem test.'),
    broker:plain('disabled','No order endpoint, exchange signer or autonomous execution permission.')},gates:CHECKS};
}
async function measure({full=false,gatewayFn=gatewayProbe,quote=market.quote,news=market.news}={}){
 const report=staticStatus();report.checkedAt=clock();report.components.hermes=await gatewayFn();
 report.components.modelInference=plain('not_verified','Gateway reachability is not an OpenAI model or agent-reply receipt. Send ONE authorised test message in Messenger.');
 report.components.groupReplies=plain('not_verified','Group/API source is present; verify actual completed agent replies in Messenger.');
 if(full){
   const checks=await Promise.allSettled([quote('btc'),news('btc')]);
   const q=checks[0].status==='fulfilled'?checks[0].value:{status:'unavailable'},n=checks[1].status==='fulfilled'?checks[1].value:{status:'unavailable'};
   report.components.btcReferenceQuote={status:q.status==='observed'?'observed':'unavailable',source:q.provider||'Coinbase Exchange public ticker',sourceAt:q.sourceAt||null,fetchedAt:q.fetchedAt||null,detail:q.status==='observed'?'Read-only public BTC reference observed; not an execution quote.':'BTC price not confirmed; no simulated replacement.'};
   report.components.btcHeadlines={status:n.status==='observed'?'observed':n.status==='empty'?'empty':'unavailable',source:n.source||'Google News RSS',fetchedAt:n.fetchedAt||null,detail:'Unverified headlines; independent claim validation required.'};
 } else report.components.externalFeeds=plain('not_checked','Choose Run live checks to request public BTC quote and headlines; no automatic paid calls.');
 report.acceptance={verdict:'NOT FULLY ACCEPTED',reason:'Live chat, provider attestation, data licensing, secured restoration and end-to-end signed research are not certified on this installation.',trading:'OFF',modelCalls:0,exchangeOrders:0};
 return report;
}
function attach(app,{measureFn=measure}={}){
 const local=hermes.localOnly;
 app.get('/api/integration-center/status',local,async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  try{res.json(await measureFn({full:req.query.full==='1'}));}
  catch{res.status(503).json({status:'unavailable',error:'Integration check could not complete',orderExecution:'OFF'});}
 });
 return {version:VERSION};
}
module.exports={VERSION,CHECKS,staticStatus,measure,gatewayProbe,attach};
