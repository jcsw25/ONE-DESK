'use strict';
const marketModule=require('./terminalMarketV691');
const paperModule=require('./terminalPaperV691');
const agentModule=require('./terminalAgentsV691');
function attach(app,{market=marketModule.create(),paper=paperModule.create(),agents=null,timerEnabled=true}={}){
 agents||=agentModule.create({market,paper});
 app.use('/api/terminal-v691',require('./hermesGatewayProbe').localOnly);
 const safe=fn=>async(req,res)=>{try{res.set('Cache-Control','no-store').json(await fn(req));}catch(e){res.status(400).json({error:String(e.message||e).slice(0,260)});}};
 app.get('/api/terminal-v691/status',safe(()=>({release:'v6.9.2',paper:paper.summary(),agents:agents.state(),markets:marketModule.COINS,exchangeExecution:'DISABLED',source:'Coinbase Exchange PUBLIC market data, no credentials, no Binance or Coinbase account connection'})));
 app.get('/api/terminal-v691/quote/:symbol',safe(req=>market.quote(req.params.symbol,{force:true})));
 app.get('/api/terminal-v691/candles/:symbol',safe(req=>market.candles(req.params.symbol,req.query.period||3600)));
 app.get('/api/terminal-v691/book/:symbol',safe(req=>market.book(req.params.symbol)));
 app.get('/api/terminal-v691/stats/:symbol',safe(req=>market.stats(req.params.symbol)));
 app.post('/api/terminal-v691/paper/control',safe(req=>{if(req.body?.acknowledge!=='SIMULATION ONLY')throw Error('SIMULATION_ONLY_ACKNOWLEDGEMENT_REQUIRED');return paper.toggle(req.body.enabled);}));
 app.post('/api/terminal-v691/paper/order',safe(async req=>{if(req.body?.confirm!=='PAPER ORDER')throw Error('PAPER_ORDER_CONFIRMATION_REQUIRED');const q=await market.quote(req.body.symbol,{force:true});return paper.submit(req.body,q);}));
 app.post('/api/terminal-v691/paper/close',safe(async req=>{if(req.body?.confirm!=='CLOSE PAPER POSITION')throw Error('CLOSE_CONFIRMATION_REQUIRED');const q=await market.quote(req.body.symbol,{force:true});return {closed:paper.close(req.body.symbol,q),summary:paper.summary()};}));
 app.post('/api/terminal-v691/paper/cancel',safe(req=>{if(req.body?.confirm!=='CANCEL PAPER ORDER')throw Error('CANCEL_CONFIRMATION_REQUIRED');return paper.cancel(req.body.id);}));
 app.post('/api/terminal-v691/agents/trade',safe(req=>agents.start(req.body)));
 app.post('/api/terminal-v691/paper/observe',safe(async req=>{if(req.body?.confirm!=='OBSERVE PAPER QUOTES')throw Error('PAPER_OBSERVATION_CONFIRMATION_REQUIRED');return paper.monitor(s=>market.quote(s,{force:true}));}));
 const timer=timerEnabled?setInterval(()=>void paper.monitor(s=>market.quote(s,{force:true})).catch(()=>{}),30000):null;timer?.unref?.();
 return {market,paper,agents,stop:()=>clearInterval(timer)};
}
module.exports={attach};
