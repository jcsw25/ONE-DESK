'use strict';
/** v6.3 read-only acceptance. No paid model, market calls, scheduler settings or trades. */
const http=require('node:http');const base=process.env.LUNA_ACCEPT_URL||'http://127.0.0.1:3020';
function get(path){return new Promise((resolve,reject)=>{const request=http.get(new URL(path,base),r=>{let data='';r.setEncoding('utf8');r.on('data',chunk=>{data+=chunk;if(data.length>1000000)request.destroy(Error('response too large'));});r.on('end',()=>resolve({status:r.statusCode,body:data}));});request.setTimeout(8000,()=>request.destroy(Error('local server timeout')));request.on('error',reject);});}
(async()=>{const [room,desk,meeting,paper,main]=await Promise.all([get('/hourly-meeting-room.html'),get('/trading-desk-v63.html'),get('/api/investment-committee-v60/status'),get('/api/paper-desk-v62/status'),get('/mission-control.html')]);
 if(room.status!==200||!room.body.includes('v63CenterAgenda')||!room.body.includes('v63LiveScroll'))throw Error('v6.3 Hourly Meeting room not served. Stop the old server and start v6.3.');
 if(desk.status!==200||!desk.body.includes('pdAgentLog'))throw Error('v6.3 Trading Desk not served.');
 if(meeting.status!==200||paper.status!==200||main.status!==200)throw Error('Required safe API routes missing');
 const m=JSON.parse(meeting.body),p=JSON.parse(paper.body);
 if(p.version!=='6.3'||m.decisionAuthority!=='Dimon final recorded LONG/SHORT after Rachel synthesis; no real broker execution')throw Error('Wrong or old server version');
 if(p.realTrades!==0||p.limits.modelCallsPerEntry!==3)throw Error('Expected CEO-sizing policy not enabled');
 console.log('PASS: v6.3 Hourly Meeting Room, agenda table, transcript and Trading Desk are served.');
 console.log('Read-only state: Hermes gateway',p.connected?'READY':'UNVERIFIED','| committee active',m.running,'| existing paper trades',p.trades.length);
 console.log('No model calls, market quote requests, scheduler changes or paper transactions were initiated by this script.');
 console.log('Further live acceptance requires real Windows Hermes meeting + CEO/agents and verified quotes.');
})().catch(e=>{console.error('FAIL: '+e.message);process.exitCode=1;});
