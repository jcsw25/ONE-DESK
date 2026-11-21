'use strict';
/** Trading Desk composition root: read-only market research, safe supervised analyst calls,
 * optional explicitly enabled PAPER simulator. There are no live order endpoints. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const feed=require('./deskMarketFeed'),venues=require('./deskVenues'),paperModule=require('./deskPaper'),analysts=require('./deskAgents'),dossiers=require('./deskDossiers');
const quantProfiles=require('./quantDeskProfiles'),tradeRisk=require('./quantTradeRisk');
const {write}=require('./persistJSON');
const noteFile=path.join(__dirname,'data','trading-desk','owner-notes.json');
function makeNotes(file=noteFile){let data=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{schema:1,notes:[]};if(data.schema!==1||!Array.isArray(data.notes))throw Error('Desk owner note archive invalid — original preserved');
 return {list:id=>data.notes.filter(n=>n.assetId===id).slice(-20).reverse(),add({assetId,text,sourceUrl}){if(!feed.ASSETS[assetId])throw Error('Unknown asset');if(typeof text!=='string'||!text.trim()||text.length>3500)throw Error('Note must be 1–3500 characters');if(sourceUrl!==undefined&&sourceUrl!==''&&(!/^https:\/\//.test(sourceUrl)||sourceUrl.length>500))throw Error('Source link must be HTTPS');if(data.notes.length>=300)throw Error('Archive notes before adding more');const note={id:crypto.randomUUID(),assetId,author:'Owner',text:text.trim(),sourceUrl:sourceUrl||null,createdAt:new Date().toISOString(),kind:'owner_note',verification:'OWNER AUTHORED, NOT AI RESEARCH'};data.notes.push(note);write(file,data);return note;}};
}
function attach(app,{market=feed,venue=venues,paper=paperModule.create(),agent=analysts.create(),notes=makeNotes()}={}){
 const local=require('./hermesGatewayProbe').localOnly;
 app.use('/api/trading-desk',local);
 const protect=fn=>async(req,res)=>{try{res.json(await fn(req,res));}catch(e){res.status(400).json({error:String(e.message).slice(0,220)});}};
 app.get('/api/trading-desk',protect(()=>({release:'v2.2 QUANT RESEARCH DESK',assets:market.allAssets(),dossierCoverage:Object.keys(dossiers.DOSSIERS),agents:analysts.AGENTS,venues:venue.VENUES,venueApi:venue.docs,paper:paper.snapshot(),agentStatus:agent.overview(),liveExecution:'OFF',paperOnly:true,limitations:['Market references and perpetual contracts differ','TradingView widget requires internet and its own data entitlements','AI reports require a configured supervised Hermes gateway','No automated orders, signing keys, wallet connection or live broker endpoints']})));
 app.get('/api/trading-desk/asset/:id',protect(async(req)=>{
  if(!market.ASSETS[req.params.id])throw Error('Unknown desk asset');const [quote,news,indicators]=await Promise.all([market.quote(req.params.id),market.news(req.params.id),market.indicators(req.params.id)]);
  return {asset:market.allAssets().find(a=>a.id===req.params.id),dossier:dossiers.get(req.params.id),quote,news,indicators,reports:agent.latest(req.params.id),notes:notes.list(req.params.id),paper:paper.snapshot()};
 }));
 app.get('/api/trading-desk/quant-team',protect(()=>({release:'2.2',profiles:quantProfiles.profiles,standards:quantProfiles.standards,principle:quantProfiles.principle,coverage:Object.keys(market.ASSETS),reports:agent.overview(),paper:paper.snapshot(),trading:'LIVE OFF',configured:process.env.LUNA_HERMES_PROBE==='1',profilesCertified:false,canonicalInstitutionalSeats:29})));
 app.post('/api/trading-desk/quant-risk/preview',protect(async(req)=>{
  const body=req.body||{};if(!market.ASSETS[body.assetId])throw Error('Choose a supported asset');
  // Only observed server-fetched market data, never a caller-supplied quote.
  let observedQuote;try{observedQuote=await market.quote(body.assetId,{force:true});}catch{observedQuote={status:'unavailable'};}
  return tradeRisk.validate(body,{quote:observedQuote,paper:paper.snapshot()});
 }));
 app.get('/api/trading-desk/reports',protect(()=>agent.overview()));
 app.get('/api/trading-desk/reports/:id',protect(req=>agent.get(req.params.id)));
 app.post('/api/trading-desk/reports/start',protect(async(req)=>{
  const {kind='asset',assetId,agents:who,confirmCost}=req.body||{};
  if(confirmCost!==true)throw Error('Explicit confirmation of model calls required');
  if(process.env.LUNA_HERMES_PROBE!=='1')throw Error('Hermes is not enabled; use the existing Hermes gateway configuration');
  const asset=kind==='asset'?market.ASSETS[assetId]:null;
  if(kind==='asset'&&!asset)throw Error('Select a supported asset');
  const context=asset?{quote:await market.quote(asset.id),news:await market.news(asset.id)}:{};
  return {accepted:true,jobIds:agent.queue({agentIds:who,asset,context,kind}),status:'queued',cost:'May invoke paid OpenAI API models; billing controlled by your Hermes provider, not Luna Desk',trading:'OFF'};
 }));
 app.get('/api/trading-desk/venues/check',protect(async(req)=>{const environment=req.query.environment||'mainnet';return venue.inspect({environment});}));
 app.get('/api/trading-desk/paper',protect(()=>paper.snapshot()));
 app.post('/api/trading-desk/paper/mode',protect(req=>{if(req.body?.acknowledge!=='SIMULATION ONLY')throw Error('Type acknowledgement SIMULATION ONLY');return paper.toggle(req.body?.enabled);}));
 app.post('/api/trading-desk/paper/order',protect(async(req)=>{const {assetId,action,side,notionalUsd,confirm}=req.body||{};
  if(confirm!=='PAPER ORDER')throw Error('Paper order confirmation required');if(!market.ASSETS[assetId])throw Error('Unknown asset');const quote=await market.quote(assetId,{force:true});return paper.order({assetId,action,side,notionalUsd},quote);
 }));
 app.post('/api/trading-desk/notes',protect(req=>notes.add(req.body||{})));
 // Intentionally: NO /exchange endpoint; NO signature/wallet API; NO live brokerage or autonomous execution. 
 return {paper,agent,notes};
}
module.exports={attach,makeNotes};
