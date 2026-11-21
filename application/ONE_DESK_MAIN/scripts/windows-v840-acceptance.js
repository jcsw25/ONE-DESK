'use strict';
/* Running Windows app — GET ONLY. No potentially paid models, no order submissions, no private history writes. */
const base='http://127.0.0.1:3020';
async function get(path,html=false){const r=await fetch(base+path,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{Accept:html?'text/html':'application/json'}});if(!r.ok)throw Error(`${path}: HTTP ${r.status}`);return html?await r.text():await r.json();}
(async()=>{
 const [app,css,room,messages,trading,snapshot,a,b]=await Promise.all([
  get('/one-desk.html',true),get('/one-desk-v840.css',true),get('/hourly-meeting-room.html?embed=one-desk',true),get('/messaging.html?embed=one-desk',true),get('/derivatives-terminal-v704.html?embed=one-desk',true),
  get('/api/v800/snapshot'),get('/api/terminal-v691/status'),get('/api/derivatives-v704/status')]);
 const nav=app.match(/<nav id="primaryNav"[^>]*>([\s\S]*?)<\/nav>/)?.[1]||'';
 if((nav.match(/<a /g)||[]).length!==4)throw Error('ONE DESK expected exactly 4 primary shortcuts');
 for(const entry of ['Command Center','Research Committee','Hourly Meeting Room','Messenger'])if(!nav.includes(entry))throw Error('Missing primary nav '+entry);
 for(const id of ['researchMain','researchMeeting','committeeFrame','messengerFrame','tradingFrame'])if(!app.includes(`id="${id}"`))throw Error('Missing unified app control '+id);
 if(!css.includes('--od-teal:#087e81')||!css.includes('position:fixed'))throw Error('Unified official theme or fixed nav missing');
 if(!room.includes('investment-committee-v60.js')||!room.includes('v63LiveScroll'))throw Error('Actual committee meeting panel unavailable');
 if(!messages.includes('messaging.js')||!messages.includes('id="msgForm"'))throw Error('Actual Hermes Messenger unavailable');
 if(!trading.includes('id="orderForm"')||!trading.includes('id="agentMessages"'))throw Error('Actual paper terminal unavailable');
 if(snapshot.realMoneyExecution!=='DISABLED'||snapshot.accounts?.length!==2||snapshot.combinedPortfolio!==null)throw Error('Financial isolation or paper-only invariant failed');
 if(a.exchangeExecution!=='DISABLED'||b.exchangeOrders!=='DISABLED')throw Error('Unexpected live brokerage capability');
 console.log('PASS: actual localhost ONE DESK markup, four shortcuts, shared research/meeting route, Messenger and paper-trading source pages, two isolated paper accounts.');
 console.log('PENDING: live browser behaviour and caches, actual Hermes chats, scheduled meetings, Owner history import, paper financial actions and restart.');
})().catch(error=>{console.error('WINDOWS V840 ACCEPTANCE FAILED:',error.message);process.exitCode=1;});
