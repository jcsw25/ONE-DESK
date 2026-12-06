'use strict';
/** Localhost-only, synthetic paper REST API. No broker or exchange order actions. */
const marketModule=require('./derivativesMarketV704');
const paperModule=require('./derivativesPaperV704');
function attach(app,{market=marketModule.create(),paper=paperModule.create(),timerEnabled=true}={}){
 app.use('/api/derivatives-v704',require('./hermesGatewayProbe').localOnly);
 const safe=fn=>async(req,res)=>{try{res.set('Cache-Control','no-store').json(await fn(req));}catch(e){res.status(400).json({error:String(e.message||e).slice(0,240)});}};
 app.get('/api/derivatives-v704/status',safe(()=>({release:'v7.0.4',paper:paper.summary(),markets:marketModule.COINS,
  quoteFeed:'Public Hyperliquid /info metadata+book; derivatives-referenced fictional orders',
  spotLedger:'UNCHANGED: v7.0.3 /api/terminal-v691; accounts are completely separate',
  exchangeOrders:'DISABLED',fundingSettlement:'NOT VERIFIED',riskModel:'ASSUMED NOT EXCHANGE EQUIVALENT'})));
 app.get('/api/derivatives-v704/markets',safe(()=>market.markets()));
 app.get('/api/derivatives-v704/quote/:symbol',safe(req=>market.quote(req.params.symbol,{force:true})));
 app.get('/api/derivatives-v704/candles/:symbol',safe(req=>market.candles(req.params.symbol,req.query.interval||'1m')));
 app.get('/api/derivatives-v704/audit',safe(()=>paper.audit()));
 app.post('/api/derivatives-v704/paper/control',safe(req=>{if(req.body?.acknowledge!=='SIMULATION ONLY')throw Error('V704_SIMULATION_ONLY_CONFIRMATION_REQUIRED');return paper.control(req.body.enabled);}));
 app.post('/api/derivatives-v704/paper/order',safe(async req=>{if(req.body?.confirm!=='PAPER ORDER')throw Error('V704_PAPER_ORDER_CONFIRMATION_REQUIRED');
  const q=await market.quote(req.body.symbol,{force:true});return paper.submit(req.body,q);}));
 app.post('/api/derivatives-v704/paper/close',safe(async req=>{
  const uncertain=req.body?.confirm==='CLOSE UNVERIFIED PAPER POSITION';
  if(!uncertain&&req.body?.confirm!=='CLOSE PAPER POSITION')throw Error('V704_CLOSE_CONFIRMATION_REQUIRED');
  const q=await market.quote(req.body.symbol,{force:true});return {close:paper.close(req.body.symbol,q,{acknowledgeUncertainty:uncertain}),summary:paper.summary()};}));
 app.post('/api/derivatives-v704/paper/cancel',safe(req=>{if(req.body?.confirm!=='CANCEL PAPER ORDER')throw Error('V704_CANCEL_CONFIRMATION_REQUIRED');return paper.cancel(req.body.id);}));
 app.post('/api/derivatives-v704/paper/observe',safe(async req=>{if(req.body?.confirm!=='OBSERVE DERIVATIVES PAPER')throw Error('V704_OBSERVE_CONFIRMATION_REQUIRED');return paper.observe(s=>market.quote(s,{force:true}));}));
 let busy=false;
 const timer=timerEnabled?setInterval(async()=>{if(busy)return;busy=true;try{await paper.observe(s=>market.quote(s,{force:true}));}catch{}finally{busy=false;}},8000):null;
 timer?.unref?.();return {market,paper,stop:()=>clearInterval(timer)};
}
module.exports={attach};
