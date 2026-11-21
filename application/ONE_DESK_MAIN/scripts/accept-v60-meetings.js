'use strict';
const http=require('node:http');
const base=process.env.LUNA_ACCEPT_URL||'http://127.0.0.1:3020';
async function get(route){return new Promise((resolve,reject)=>{http.get(new URL(route,base),r=>{let body='';r.on('data',b=>body+=b);r.on('end',()=>resolve({status:r.statusCode,body}));}).on('error',reject);});}
(async()=>{
 const [html,api]=await Promise.all([get('/investment-committee-v60.html'),get('/api/investment-committee-v60/status')]);
 if(html.status!==200||!html.body.includes('From evidence'))throw Error('Version 6.0 committee page missing');
 if(api.status!==200)throw Error('Version 6.0 API unavailable');
 const s=JSON.parse(api.body);
 if(s.version!=='6.0'||s.trading!=='OFF'||s.rosterSize!==28||s.limits.scheduleCallsPerMeeting!==8)throw Error('Wrong server version, roster or trading mode');
 console.log('PASS: v6.0 UI and verified local API available.');
 console.log('Hermes attach configured (not a model completion):',s.providerReady);
 console.log('Scheduler enabled:',s.enabled,'; active meeting:',s.running);
 console.log('Next Sydney meeting slot:',s.nextLocal);
 console.log('Owner daily scheduled meeting cap:',s.limits.dayLimit);
 console.log('Today automatic meetings:',s.limits.usedTodayMeetings,'; model calls recorded:',s.limits.usedTodayCalls);
 console.log('Meeting records:',s.recent.length,'; real-money execution:',s.trading);
 console.log('READ-ONLY: no source fetching, paid AI model requests, new meetings or schedule changes.');
})().catch(e=>{console.error('FAIL: '+e.message);process.exitCode=1;});
