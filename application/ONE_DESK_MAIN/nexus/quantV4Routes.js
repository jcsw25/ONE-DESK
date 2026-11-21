'use strict';
/** Local-only quantitative research & fictional paper-replay API. Never connects to any exchange order endpoint. */
const data=require('./quantDataV4'),research=require('./quantResearchV4'),paperEngine=require('./quantPaperV4');
const localOnly=require('./hermesGatewayProbe').localOnly;
function attach(app,{catalog,researchEngine,book,btcfetch=data.hyperliquidBTC}={}){
 let startupError=null;
 try {catalog ||= data.create();researchEngine ||= research.create({catalog});book ||=paperEngine.create({catalog});}
 catch(e){startupError=String(e.message||e).slice(0,220);}
 app.use('/api/quant-v4',localOnly);
 if(startupError){app.use('/api/quant-v4',(_req,res)=>res.status(503).json({state:'degraded',error:'Quant v4 archive unavailable — existing files were preserved',detail:startupError,trading:'OFF'}));return {degraded:true,startupError};}
 const h=fn=>async(req,res)=>{try{res.setHeader('Cache-Control','no-store');res.json(await fn(req));}catch(e){res.status(400).json({error:String(e.message||e).slice(0,250)});}};
 app.get('/api/quant-v4',h(()=>({release:'LD-QUANT-DESK-v4.0',assets:data.ASSETS,strategies:research.RULES,limits:paperEngine.LIMITS,datasets:catalog.list(),experiments:researchEngine.list(),paper:book.list(),dataRights:'User-provided and public BTC perpetual candles are not independently licensed/adjusted.',execution:'LIVE ORDERS OFF; NO BROKER OR WALLET CONNECTION',providerScope:'BTC/ETH/SOL/DOGE Hyperliquid public daily candles, subject to venue history and instrument availability; other markets support user CSV'})));
 app.get('/api/quant-v4/health',h(()=>({dataArchiveValid:catalog.check(),experimentsValid:researchEngine.verifyArchive(),paperJournalValid:book.check(),brokerConnections:0,liveExecutionEnabled:false})));
 app.post('/api/quant-v4/datasets',h(req=>catalog.add(req.body)));
 app.post('/api/quant-v4/datasets/demo',h(req=>catalog.add(data.sample(req.body?.assetId||'btc'))));
 app.post('/api/quant-v4/datasets/btc-public',h(async req=>{if(req.body?.confirm!=='FETCH PUBLIC BTC CANDLES')throw Error('Explicit public data retrieval confirmation required');return catalog.add(await btcfetch(),{trustedProvider:true});}));
 app.post('/api/quant-v4/datasets/public-perpetual',h(async req=>{if(req.body?.confirm!=='FETCH PUBLIC PERPETUAL CANDLES')throw Error('Explicit public data retrieval confirmation required');return catalog.add(await data.hyperliquidCandles({assetId:req.body.assetId}),{trustedProvider:true});}));
 app.get('/api/quant-v4/datasets/:id',h(req=>catalog.get(req.params.id)));
 app.get('/api/quant-v4/experiments/:id',h(req=>researchEngine.get(req.params.id)));
 app.post('/api/quant-v4/experiments',h(req=>researchEngine.run(req.body)));
 app.post('/api/quant-v4/paper',h(req=>book.start(req.body)));
 app.get('/api/quant-v4/paper/:id',h(req=>book.get(req.params.id)));
 app.post('/api/quant-v4/paper/:id/advance',h(req=>book.advance({...req.body,id:req.params.id})));
 return {catalog,researchEngine,book};
}
module.exports={attach};
