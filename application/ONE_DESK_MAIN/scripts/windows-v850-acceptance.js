'use strict';
const http=require('node:http');
function fetch(url){return new Promise((resolve,reject)=>{const r=http.get(url,{timeout:3000,headers:{Host:'127.0.0.1:3020'}},res=>{let body='';res.on('data',x=>body+=x);res.on('end',()=>resolve({status:res.statusCode,body}));});r.on('error',reject);r.on('timeout',()=>r.destroy(Error('TIMEOUT')));});}
(async()=>{const base='http://127.0.0.1:3020';
 for(const pathname of ['/one-desk.html','/one-desk-evolution-v850.js','/one-desk-evolution-v850.css','/api/evolution/status']){
  const r=await fetch(base+pathname);if(r.status!==200)throw Error(pathname+' HTTP '+r.status);
  if(pathname.endsWith('/status')){const data=JSON.parse(r.body);if(data.liveTradingAuthority!==false||data.paperTradingAuthority!==false||!Array.isArray(data.tasks))throw Error('EVOLUTION_STATUS_CONTRACT_INVALID');console.log('Evolution status:',data.gitAvailable?'Git configured':'Git unavailable',data.enabled?'MANDATE ON':'MANDATE OFF',data.tasks.length+' tasks');}
  else console.log(pathname,'HTTP 200');
 }
 console.log('READ-ONLY WINDOWS ACCEPTANCE PASS. Does not validate Hermes or autonomously generated patches.');
})().catch(e=>{console.error('WINDOWS_EVOLUTION_ACCEPTANCE_FAIL',e.message);process.exitCode=1;});
