'use strict';
const http=require('node:http');
const base=process.env.LUNA_ACCEPT_URL||'http://127.0.0.1:3020';
async function get(route){return new Promise((resolve,reject)=>{http.get(new URL(route,base),r=>{let body='';r.on('data',b=>body+=b);r.on('end',()=>resolve({status:r.statusCode,body}));}).on('error',reject);});}
(async()=>{
 const [page,pipe,committee,legacy]=await Promise.all([get('/research-pipeline-v61.html'),get('/api/research-pipeline-v61/status'),get('/api/investment-committee-v60/status'),get('/messaging.html')]);
 if(page.status!==200||!page.body.includes('Find the signal'))throw Error('v6.1 source pipeline page missing');
 if(pipe.status!==200||committee.status!==200||legacy.status!==200)throw Error('v6.1 API or existing application missing');
 const p=JSON.parse(pipe.body),c=JSON.parse(committee.body);
 if(p.version!=='6.1'||c.version!=='6.1'||!c.pipeline?.enabled||c.trading!=='OFF'||c.rosterSize!==28)throw Error('Wrong server build: close old Luna Desk and restart v6.1');
 if(p.rules.requestsPerReview!==4||p.rules.trading!=='OFF'||!p.rules.scheduledMeetingsUsePreparedQueue)throw Error('v6.1 research governance policy missing');
 console.log('PASS: v6.1 UI and API routes live.');
 console.log('Hermes discovery configured (not a completed model call):',p.readiness);
 console.log('Official-source watch enabled:',p.settings.scanEnabled,'; proposals:',p.proposals.length,'; ready for committee:',p.proposals.filter(x=>x.status==='prepared').length);
 console.log('Today meeting usage:',c.limits.usedTodayMeetings,'/',c.limits.dayLimit,'; execution:',c.trading);
 console.log('READ-ONLY: no paid calls, new proposals, meetings, scan, watches, or broker orders occurred.');
})().catch(e=>{console.error('FAIL: '+e.message);process.exitCode=1;});
