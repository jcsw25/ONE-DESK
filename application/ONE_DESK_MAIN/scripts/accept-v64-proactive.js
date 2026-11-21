'use strict';
/** v6.4 read-only Windows acceptance. Never starts paid research or changes schedules. */
const http=require('node:http');const base=process.env.LUNA_ACCEPT_URL||'http://127.0.0.1:3020';
function get(url){return new Promise((resolve,reject)=>{const r=http.get(new URL(url,base),response=>{let data='';response.setEncoding('utf8');response.on('data',chunk=>{data+=chunk;if(data.length>1800000)r.destroy(Error('response too large'));});response.on('end',()=>resolve({status:response.statusCode,body:data}));});r.setTimeout(8000,()=>r.destroy(Error('local server timeout')));r.on('error',reject);});}
(async()=>{
 const [page,service,roster,room,desk]=await Promise.all([get('/proactive-agents-v64.html'),get('/api/proactive-agents-v64/status'),get('/api/luna-messenger/agents'),get('/hourly-meeting-room.html'),get('/trading-desk-v63.html')]);
 if([page,service,roster,room,desk].some(x=>x.status!==200))throw Error('Required v6.4 app/API unavailable. Stop old server on port 3020 first.');
 if(!page.body.includes('An institution that')||!page.body.includes('Hourly Meeting'))throw Error('New Agent Initiative or Hourly Meeting link missing');
 const s=JSON.parse(service.body),r=JSON.parse(roster.body);
 if(s.version!=='6.4'||s.eligibleAgents.length!==30||!s.doctrineVersion||s.enabled!==false)throw Error('Wrong app version or unexpected paid scheduler state');
 if(r.agents.length<29||!r.agents.some(a=>a.name==='Hale'&&a.chatAvailable===false))throw Error('Institutional roster/isolation gate missing');
 if(!room.body.includes('v63CenterAgenda')||!desk.body.includes('pdAgentLog'))throw Error('Previous Hourly Meeting or Trading Desk missing');
 console.log('PASS: v6.4 Agent Initiative, v6.3 boardroom/trading and 28+2 roster are live in local UI.');
 console.log('Owner-paid recurring research PAUSED as expected; Hermes configured:',s.modelReady,'; recorded research jobs:',s.jobs.length);
 console.log('NOTE: This acceptance did not call any model, read external sources or place any paper trade. To test real agency, explicitly enable the schedule in Agent Initiative and run one approved cycle.');
})().catch(e=>{console.error('FAIL: '+e.message);process.exitCode=1;});
