'use strict';
/* Observes a running local trial. Makes read-only requests and never commissions work. */
const fs=require('node:fs'),path=require('node:path'),{performance}=require('node:perf_hooks');
const [url,file,hoursText='24']=process.argv.slice(2);
if(!url||!file||!['http://127.0.0.1','http://localhost'].includes(new URL(url).protocol+'//'+new URL(url).hostname)||new URL(url).pathname!=='/')throw Error('Usage: node observe-living-world.cjs http://127.0.0.1:3020 report.json [hours]');
const hours=Number(hoursText);if(!Number.isFinite(hours)||hours<=0||hours>24)throw Error('Choose a duration above zero and up to 24 hours.');
const start=performance.now(),stopAt=start+hours*3600000,report=path.resolve(file),source=new URL('/api/world',url),polls=[];let cookie;
function save(complete,reason){
 const results={startedAt:started,asOf:new Date().toISOString(),elapsedSeconds:Math.round((performance.now()-start)/1000),targetHours:hours,complete,reason,successfulSamples:polls.filter(x=>x.ok).length,failedSamples:polls.filter(x=>!x.ok).length,polls};
 fs.mkdirSync(path.dirname(report),{recursive:true});const tmp=report+'.tmp';fs.writeFileSync(tmp,JSON.stringify(results,null,2));fs.renameSync(tmp,report);
}
const started=new Date().toISOString();let timer;
async function check(){let sample={at:new Date().toISOString()};try{const r=await fetch(source,{headers:cookie?{Cookie:cookie}:{},cache:'no-store',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('HTTP '+r.status);if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];const x=await r.json();if(x.version!=='GD11')throw Error('Expected a GD11 server');Object.assign(sample,{ok:true,colleagues:x.seats.length,meeting:x.meeting.status,worldIssue:x.issue,environmentObjects:Object.keys(x.environment).length});}catch(e){Object.assign(sample,{ok:false,error:e.message});}polls.push(sample);
 const done=performance.now()>=stopAt;save(done,done?'Observation window elapsed':'Observation in progress');if(!done)timer=setTimeout(check,Math.min(60000,Math.max(1,stopAt-performance.now())));else process.exitCode=polls.some(x=>!x.ok)?1:0;
}
process.on('SIGINT',()=>{clearTimeout(timer);save(false,'Stopped by operator');process.exit(0);});check();
