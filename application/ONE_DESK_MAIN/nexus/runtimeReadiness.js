'use strict';
const {probe}=require('./ollamaHealth');
const quotes=require('./publicQuotes');
const {URL}=require('node:url');
// Local-only, read-only readiness. Status is not a claim that a real model turn succeeded.
function local(req){
 const addr=req.socket.remoteAddress;
 return ['127.0.0.1','::1','::ffff:127.0.0.1'].includes(addr)
 && ['localhost','127.0.0.1','[::1]'].includes(req.hostname)
 && (!req.headers.origin||req.headers.origin===`${req.protocol}://${req.headers.host}`);
}
function attach(app,{checker=probe,quoteReader=quotes.read}={}){
 const middleware=(req,res,next)=>{res.setHeader('Cache-Control','no-store');if(!local(req))return res.sendStatus(403);next();};
 app.get('/api/runtime-readiness',middleware,async(req,res)=>{
  const demo=process.env.MOCK==='1';
  try{res.json({checkedAt:new Date().toISOString(),mode:demo?'DEMO':'LIVE',syntheticCandles:demo,
    scheduledData:!demo&&process.env.LUNA_DESK_OFFLINE!=='1',publicQuotePolling:!demo&&process.env.SOLAR_PUBLIC_QUOTES==='1',
    ollama:await checker({inference:false,timeoutMs:3500}),quotes:demo?[]:quoteReader(30000),
    trading:'OFF',note:'Installed model is not proof of working inference; use CHECK_AGENT_MODELS.bat or Run inference check.'});}
  catch(e){res.status(503).json({error:'Readiness check failed: '+e.message});}
 });
 app.post('/api/runtime-readiness/inference',middleware,async(req,res)=>{
  try{res.json(await checker({inference:true,timeoutMs:65000}));}
  catch(e){res.status(503).json({error:'Model inference could not be verified: '+e.message});}
 });
}
module.exports={attach,local};
