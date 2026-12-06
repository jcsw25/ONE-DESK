'use strict';
// Independent loopback-only Officer Hale HTTP service. No main app imports.
const http=require('node:http');
const path=require('node:path');
const {create}=require('./officerCore');
const {assessIsolation}=require('./officerIsolation');
const discovery=require('./officerStationGD10');
const deskPort=Number(process.env.PORT||3020);
const allowedPorts=[3020,3024,...(Number.isInteger(deskPort)&&deskPort>0&&deskPort<=65535?[deskPort]:[])];
const parents=[...new Set(allowedPorts.flatMap(p=>['http://localhost:'+p,'http://127.0.0.1:'+p]))];
const PORT=Number(process.env.LUNA_OFFICER_PORT||3041);
const ADDRESS='127.0.0.1';
const ORIGINS=new Set(['http://127.0.0.1:3020','http://localhost:3020']);
function chooseNextSpotAt(now,lastCheckAt=null,randomInt=require('node:crypto').randomInt){
 const hour=Math.floor(now/3600000),checkedHour=lastCheckAt?Math.floor(Date.parse(lastCheckAt)/3600000):-1;
 const targetHour=checkedHour>=hour?checkedHour+1:hour;
 const start=Math.max(now,targetHour*3600000),end=(targetHour+1)*3600000;
 return start+randomInt(0,Math.max(1,end-start));
}
function service({core,port=PORT}={}){
 const privateDirectory=process.env.LUNA_OFFICER_DATA_DIR||path.join(__dirname,'..','.luna-officer');
 const ledgerPath=process.env.LUNA_GOVERNANCE_LEDGER||path.join(__dirname,'data','governance','ledger.sqlite');
 // Even when a test injects its own core, secure mode checks still run.
 const isolation=assessIsolation({privateDirectory,ledgerPath,projectDirectory:process.env.LUNA_DESK_PROJECT_ROOT||path.join(__dirname,'..')});
 const engine=core||create({privateDirectory,ledgerPath,isolation});
 let scanner,heartbeat,spotTimer,closed=false,server;
 const send=(res,status,body)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(body));};
 const handler=async(req,res)=>{
  const origin=req.headers.origin;
  // CORS never grants an unrelated website access to the Officer token.
  if(origin&&origin!=='http://'+req.headers.host&&!ORIGINS.has(origin))return send(res,403,{error:'Origin not permitted'});
  if(origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');}
  if(req.method==='OPTIONS'){res.statusCode=204;return res.end();}
  if(!['127.0.0.1','::ffff:127.0.0.1','::1'].includes(req.socket.remoteAddress))return send(res,403,{error:'Loopback only'});
  if(!['127.0.0.1','localhost'].includes(String(req.headers.host||'').split(':')[0]))return send(res,403,{error:'Local Host required'});
  if(req.method==='GET'&&req.url===discovery.endpoint)return send(res,200,discovery.marker);
  const assets={'/':['hale-station.html','text/html'],'/station.css':['hale-station.css','text/css'],'/flight.css':['public/flightdeck-gd08.css','text/css'],'/officer.js':['public/officer-client.js','application/javascript'],'/hale.webp':['public/agent-avatars/hale.webp','image/webp']};
  if(req.method==='GET'&&Object.hasOwn(assets,req.url)){
   const [file,mime]=assets[req.url];res.setHeader('Content-Type',mime);res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors "+parents.join(" ")+"; base-uri 'none'; form-action 'self'");return res.end(require('node:fs').readFileSync(path.join(__dirname,file)));
  }
  if(!req.url.startsWith('/api/officer/'))return send(res,404,{error:'Unknown endpoint'});
  try{engine.requireOwner(String(req.headers.authorization||'').replace(/^Bearer /,''));}catch{return send(res,401,{error:'Independent Officer Owner token required'});}
  try{
   if(req.method==='GET'&&req.url.split('?')[0]==='/api/officer/research-cases')return send(res,200,require('./institution/world/officer-case-read').inspect(path.join(__dirname,'data/gd06/research.sqlite'),new URL(req.url,'http://localhost').searchParams.get('case')));
   if(req.method==='GET'&&req.url==='/api/officer/conversation')return send(res,200,{messages:engine.conversation()});
   if(req.method==='GET'&&req.url==='/api/officer/status')return send(res,200,{...engine.status(),world:engine.worldAudit?engine.worldAudit(path.join(__dirname,'data/gd11/world.sqlite')):require('./institution/world/officer-read').inspect(path.join(__dirname,'data/gd11/world.sqlite'))});
   if(req.method==='GET'&&req.url.startsWith('/api/officer/activity'))return send(res,200,{entries:engine.activity()});
   if(req.method==='POST'&&['/api/officer/chat','/api/officer/verify','/api/officer/check'].includes(req.url)){
    let raw='';for await(const chunk of req){raw+=chunk;if(raw.length>5000)return send(res,413,{error:'Request too large'});}
    let body;try{body=JSON.parse(raw||'{}');}catch{return send(res,400,{error:'Invalid JSON'});}
    if(req.url==='/api/officer/chat')return send(res,200,await engine.chat({text:body?.text}));
    if(req.url==='/api/officer/verify')return send(res,200,engine.verifyClaim({agent:body?.agent,phrase:body?.phrase}));
    if(req.url==='/api/officer/check')return send(res,200,{check:engine.spotCheck()});
   }
   return send(res,404,{error:'Unknown endpoint'});
  }catch(error){return send(res,400,{error:String(error.message).slice(0,220)});}
 };
 server=http.createServer((req,res)=>{handler(req,res).catch(()=>{if(!res.writableEnded)send(res,500,{error:'Officer request failed'});});});
 // Randomly choose an offset *within every wall-clock hour*; no schedule
 // is published to the research application, Warden or agents.
 function scheduleNextSpot(){
  if(closed)return;
  // One unpredictable retrospective check per UTC wall-clock hour while running.
  // Read last signed check time so restarting mid-hour cannot announce the next check.
  const time=Date.now();
  const due=chooseNextSpotAt(time,engine.status().lastCheckAt);
  spotTimer=setTimeout(()=>{
   if(closed)return;
   engine.spotCheck();scheduleNextSpot();
  },Math.max(1,due-time));
  spotTimer.unref?.();
 }
 return {
  engine,
  async start(){
   await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,ADDRESS,()=>{server.removeListener('error',reject);resolve();});});
   engine.scan();
   scanner=setInterval(()=>engine.scan(),15000);scanner.unref?.();
   // Service heartbeat is a live HTTP response; an absent process cannot fake it.
   heartbeat=setInterval(()=>{const verified=engine.verifyLog();if(verified.healthy&&engine.worldAudit)engine.worldAudit(path.join(__dirname,'data/gd11/world.sqlite'));},30000);heartbeat.unref?.();
   scheduleNextSpot();
   return {address:server.address(),engine};
  },
  async stop(){closed=true;clearInterval(scanner);clearInterval(heartbeat);clearTimeout(spotTimer);await new Promise(resolve=>server.close(resolve));},
  address(){return server.address();}
 };
}
if(require.main===module){
 const instance=service();instance.start().then(({address})=>{
  console.log('Officer Hale separate security service listening on http://127.0.0.1:'+address.port);
  console.log('Dedicated Owner token: OPEN_HALE_TOKEN.bat (never share your token)');
  console.log('Hale isolation:',instance.engine.status().isolation,'(independent Windows acceptance still required)');
 }).catch(error=>{console.error('Officer failed to start:',error.message);process.exitCode=1;});
 for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>instance.stop().finally(()=>process.exit()));
}
module.exports={service,chooseNextSpotAt};
