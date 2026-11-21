'use strict';
const fs=require('fs'),path=require('path');
function attach(app,meetings){
 const contactFile=path.join(__dirname,'.owner','pipeline-contact.json');
 const secContact=fs.existsSync(contactFile)?JSON.parse(fs.readFileSync(contactFile,'utf8')).secContact:'';
 const guard=require('./governance').current();
 const pipeline=require('./dataPipeline').init({guard,secContact,canSummarise:()=>{const s=meetings.state();return s.agents.connected&&!s.agents.busy&&!s.agents.interactivePending&&!(require('./privateChat').activeCount?.()||0);},summarise:async records=>{
  const execution=await meetings.forumExclusive(async()=>{
   const model=pipeline.config().briefModel||meetings.state().agents.model;
   return require('./pipelineBrief').generate(records,{model,guard});
  },'Sana');if(!execution.ran)throw Error('Local inference busy; brief deferred');return execution.value;
 }});
 guard.append('config_loaded','System','owner',{component:'data_pipeline',config:pipeline.config(),secContactConfigured:Boolean(secContact)});
 app.use('/api/pipeline',(req,res,next)=>{res.setHeader('Cache-Control','no-store');if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||!['localhost','127.0.0.1','[::1]'].includes(req.hostname)||req.headers.origin&&req.headers.origin!==`${req.protocol}://${req.headers.host}`)return res.sendStatus(403);next();});
 app.get('/api/pipeline',(_req,res)=>res.json(pipeline.snapshot()));
 app.get('/api/pipeline/lookup',(req,res)=>res.json(pipeline.lookup({kind:req.query.kind,asset:req.query.asset,id:req.query.id})));
 app.get('/api/pipeline/evidence/:id',(req,res)=>{try{res.json(pipeline.raw(req.params.id));}catch(e){res.status(404).json({error:e.message});}});
 app.get('/api/pipeline/stream',(req,res)=>{res.setHeader('Content-Type','text/event-stream');res.flushHeaders();res.write('data: '+JSON.stringify(pipeline.snapshot())+'\n\n');const off=pipeline.subscribe(state=>res.write('data: '+JSON.stringify(state)+'\n\n'));req.on('close',off);});
 // These routes inherit the Owner authentication middleware registered by governanceRuntime.
 app.get('/api/governance/pipeline-config',(_req,res)=>res.json(pipeline.config()));
 app.post('/api/governance/pipeline-config',(req,res)=>{try{pipeline.update(req.body);guard.append('config_update','Owner','owner',{component:'data_pipeline',config:req.body});res.json({saved:true});}catch(e){res.status(400).json({error:e.message});}});
 return pipeline;
}
module.exports={attach};
