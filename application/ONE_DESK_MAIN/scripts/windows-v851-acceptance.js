// ONE DESK v8.5.1 read-only localhost UI and asset acceptance; no model or paper mutations.
'use strict';
const http=require('node:http');
const base='http://127.0.0.1:3020';
function get(path){return new Promise((ok,no)=>{const req=http.get(base+path,{timeout:4500},res=>{const parts=[];res.on('data',d=>parts.push(d));res.on('end',()=>ok({status:res.statusCode,text:Buffer.concat(parts).toString('utf8')}));});req.on('timeout',()=>req.destroy(Error('TIMEOUT '+path)));req.on('error',no);});}
(async()=>{
 const targets=['/one-desk.html','/one-desk-v800.css','/one-desk-v840.css?v=851','/one-desk-embedded-v840.css?v=851','/one-desk-evolution-v850.css?v=851','/one-desk-v800.js','/one-desk-v840.js?v=851','/community.html?embed=one-desk','/derivatives-terminal-v704.html?embed=one-desk','/messaging.html?embed=one-desk','/hourly-meeting-room.html?embed=one-desk','/api/v800/snapshot','/api/evolution/status'];
 const results=new Map();for(const path of targets){const r=await get(path);if(r.status!==200)throw Error(path+' HTTP '+r.status);results.set(path,r.text);console.log('PASS GET',path);}
 const snapshot=JSON.parse(results.get('/api/v800/snapshot'));
 if(snapshot.realMoneyExecution!=='DISABLED'||!Array.isArray(snapshot.accounts)||snapshot.accounts.length!==2||!Array.isArray(snapshot.checks))throw Error('INVALID_LIVE_LOCAL_FINANCIAL_STATE_CONTRACT');
 const evolution=JSON.parse(results.get('/api/evolution/status'));
 if(evolution.realMoneyExecution===true||evolution.liveTradingAuthority===true)throw Error('UNEXPECTED_LIVE_TRADING_AUTHORITY');
 console.log('PASS: actual running backend returned separate fictional accounts and Evolution status; neither proves Hermes completion.');
 const page=results.get('/one-desk.html'),theme=results.get('/one-desk-v840.css?v=851'),embedded=results.get('/one-desk-embedded-v840.css?v=851');
 for(const [name,hash] of [['Command Center','command'],['Research Committee','research'],['Hourly Meeting Room','meeting'],['Messenger','messenger'],['Community','community'],['Trading Desk','trading']])if(!page.includes('href="#'+hash+'" data-view="'+hash+'"'))throw Error('MISSING_PRIMARY_ROUTE_'+name);
 if(!page.includes('name="theme-color" content="#07141d"')||!theme.includes('--od-bg:#07141d')||theme.includes('color-scheme:light'))throw Error('DARK_TEAL_SHELL_NOT_ACTIVE');
 if(!embedded.includes('--msg-accent:#50ddce')||embedded.includes('background:#fff!important'))throw Error('EMBEDDED_THEME_REGRESSION');
 if(!page.includes('id="communityFrame"')||!page.includes('id="tradingFrame"'))throw Error('EMBEDDED_WORKSPACE_NOT_MOUNTED');
 console.log('PASS: six destinations, dark teal, embedded Hermes Messenger/Community/Trading assets served by actual local backend.');
 console.log('PENDING: live Hermes completions, interactive chart controls, paid model approval, paper financial acceptance.');
})().catch(e=>{console.error('ONE_DESK_V851_ACCEPTANCE_FAILED',e.message);process.exitCode=1;});
