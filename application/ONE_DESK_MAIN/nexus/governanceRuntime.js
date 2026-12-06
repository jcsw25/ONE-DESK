'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
function attach(app){
 const guard=require('./governance').init({directory:path.join(__dirname,'data','governance'),ownerDirectory:path.join(__dirname,'.owner','governance')});
 const read=file=>fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null;
 // Conduct policy lives alongside Owner credentials, inaccessible through research tools.
 const ownerRoot=path.join(__dirname,'.owner','governance');
 const policyFile=path.join(ownerRoot,'conduct-policy.json');
 if(!fs.existsSync(policyFile))fs.writeFileSync(policyFile,JSON.stringify(require('./conductCases').DEFAULTS,null,2),{flag:'wx',mode:0o600});
 const ownerToken=read(path.join(ownerRoot,'credentials.json')).ownerToken;
 const conduct=require('./conductCases').create({guard,ownerToken,config:{...read(policyFile),requireWardenReview:true}});
 const warden=require('./wardenReview').create({guard,conduct,ownerToken});
 const detector=require('./conductDetection').create({guard,ownerToken});
 const sourceAuditor=require('./sourceAudit').create({guard,ownerToken,hosts:(process.env.SOLAR_SOURCE_AUDIT_HOSTS||'sec.gov,www.sec.gov,www.federalreserve.gov').split(',').map(x=>x.trim()).filter(Boolean)});
 for(const p of require('./boardProfiles'))for(const m of read(path.join(__dirname,'data','private-chats',p.name+'.json'))||[])if(['user','assistant'].includes(m.role))guard.message({id:m.id,sender:m.role==='user'?'Human':p.name,to:m.role==='user'?p.name:'Human',text:m.content,scope:'private:'+p.name,at:m.at,legacy:true});
 for(const t of read(path.join(__dirname,'data','forum','forum.json'))?.threads||[])for(const m of t.messages)guard.message({id:m.id,sender:m.speaker,to:m.to,text:m.text,at:m.at,legacy:true});
 const meetings=path.join(__dirname,'data','meetings');
 if(fs.existsSync(meetings))for(const file of fs.readdirSync(meetings).filter(f=>f.endsWith('.json'))){const m=read(path.join(meetings,file));for(const [index,line] of (m?.messages||[]).entries())guard.message({id:line.id||`${m.id||file}:${index}`,sender:line.speaker,to:line.to,text:line.text,at:line.at,legacy:true});}
 for(const task of read(path.join(__dirname,'data','agents','work-tasks.json'))||[])guard.append('task',task.owner,'shared',{task},{id:'task-'+crypto.createHash('sha256').update(JSON.stringify(task)).digest('hex')});
 for(const record of read(path.join(__dirname,'data','knowledge','library.json'))||[])guard.append('evidence','System','shared',{tool:'legacy_library',result:record,verification:'Legacy stored source; not independently verified'},{id:'library-'+record.id});
 const meetingSessions=require('./meetingSessionsGD8').meetingSessions(path.join(ownerRoot,'meeting-sessions-gd8.json'),ownerToken);
 app.use('/api/governance',(req,res,next)=>{
  res.setHeader('Cache-Control','no-store');
  if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||!['localhost','127.0.0.1','[::1]'].includes(req.hostname))return res.sendStatus(403);
  if(req.headers.origin&&req.headers.origin!==`${req.protocol}://${req.headers.host}`)return res.sendStatus(403);
  return meetingSessions.handle(req,res,next,value=>guard.authenticate(value));
 });
 // Step 6B: imported pilot transcript, GET-only and Owner authenticated.
 require('./institution/researchHandoffsViewer').attach(app,{authorize:owner=>guard.authenticate(owner)});
 // v1.5 Owner-only durable research notebook. Journal entries are unverified observations.
 require('./institution/researchJournal').attach(app);
 require('./institution/connectedResearchGD06').attach(app,guard);
 require('./institution/operatingGD07').attach(app,guard);
 require('./institution/institutionGD10').attach(app,guard);
 // Optional one-worker supervised pilot; off unless explicitly enabled.
 require('./institution/supervisedResearchService').attach(app);
 app.get('/api/governance',(_req,res)=>{try{res.json({...guard.verify(),stage:1,conductCases:'Stage 5: independent Warden model review available when SOLAR_WARDEN_MODEL configured; Owner ruling mandatory',officer:'not implemented',trading:'OFF',paperExecution:'OFF'});}catch(e){res.status(503).json({healthy:false,error:e.message});}});
 app.get('/api/governance/events',(req,res)=>res.json(guard.ownerEvents(req.headers.authorization.slice(7))));
 const token=req=>req.headers.authorization.slice(7);
 const route=(handler)=>(req,res)=>{try{res.json(handler(req));}catch(e){res.status(400).json({error:e.message});}};
 app.get('/api/governance/cases',route(req=>conduct.status(token(req))));
 app.post('/api/governance/cases',route(req=>conduct.open(token(req),req.body||{})));
 app.post('/api/governance/cases/:id/refer',route(req=>conduct.refer(token(req),req.params.id)));
 app.post('/api/governance/cases/:id/evidence',route(req=>conduct.addEvidence(token(req),req.params.id,req.body?.evidenceIds)));
 app.post('/api/governance/cases/:id/response',route(req=>conduct.respond(token(req),req.params.id,req.body?.response,req.body?.evidenceIds||[])));
 app.post('/api/governance/cases/:id/model-response',async(req,res)=>{try{res.json(await require('./conductAgentResponse').collect({guard,conduct,ownerToken,caseId:req.params.id}));}catch(e){res.status(503).json({error:e.message});}});
 app.post('/api/governance/cases/:id/warden-review',async(req,res)=>{try{res.json(await warden.review(req.params.id));}catch(e){res.status(503).json({error:e.message});}});

 app.post('/api/governance/cases/:id/ruling',route(req=>conduct.rule(token(req),req.params.id,req.body||{})));
 app.post('/api/governance/cases/:id/close-observation',route(req=>conduct.closeObservation(token(req),req.params.id)));
 app.post('/api/governance/conduct-flags',route(req=>conduct.flag(token(req),req.body||{})));
 app.post('/api/governance/source-audit',async(req,res)=>{try{res.json(await sourceAuditor.audit(token(req),req.body||{}));}catch(e){res.status(400).json({error:e.message});}});
 app.post('/api/governance/clean-tasks',route(req=>conduct.recordCleanTask(token(req),req.body||{})));
 app.get('/api/governance/stream',(req,res)=>{res.setHeader('Content-Type','text/event-stream');res.flushHeaders();res.write('data: '+JSON.stringify({type:'connected'})+'\n\n');const off=guard.subscribe(record=>res.write('data: '+JSON.stringify(record)+'\n\n'));req.on('close',off);});
 app.post('/api/governance/permissions',(req,res)=>{try{res.json(guard.setPermission(req.headers.authorization.slice(7),req.body.agent,req.body));}catch(e){res.status(400).json({error:e.message});}});
 return guard;
}
module.exports={attach};

