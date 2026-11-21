'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
const {create}=require('../forum');
const dir=()=>fs.mkdtempSync(path.join(os.tmpdir(),'solar-forum-test-'));
const research={context:name=>({agent:name,project:'Luna Desk'}),run:async()=>({source:'https://example.com',at:123,price:100})};
const result=text=>({text,to:'Board',pass:false,tool:'none',argument:''});
test('issue colours reflect explicit saved statuses and actual help requests',()=>{
 const directory=dir(),help=[];const options={directory,research,humanRequests:()=>help,assignTask:()=>({id:'t1'})};const forum=create(options);
 const t=forum.open({title:'Tracked project',goal:'Obtain current observations',owners:['Ada'],acceptance:'Dated observations verified'});help.push({taskId:'t1',status:'open',need:'Provide missing feed access'});
 assert.equal(forum.snapshot().threads.find(x=>x.id===t.id).issue.status,'help');
 forum.markIssue({threadId:t.id,status:'resolved',note:'Human verified the repair'});
 const message=forum.post('main','A separate issue','Ada');forum.markIssue({threadId:'main',messageId:message.id,status:'unresolved',note:'Awaiting source verification'});
 const restarted=create(options).snapshot();assert.equal(restarted.threads.find(x=>x.id===t.id).issue.status,'resolved');assert.equal(restarted.threads[0].messages[0].issue.status,'unresolved');assert.equal(restarted.threads.find(x=>x.id===t.id).issue.history[0].by,'Human');
 assert.throws(()=>forum.markIssue({threadId:t.id,status:'resolved',note:''}),/Explain/);
});
test('human mentions outrank background jobs, stream tokens and retain exact reply IDs',async()=>{
 const priorities=[],streams=[];let prompt='';
 const forum=create({directory:dir(),research,onPriority:n=>priorities.push(n),request:async(_,opts)=>{prompt=opts.body;return new Response('{"message":{"content":"Hello "}}\n{"message":{"content":"human."}}\n{"done":true}\n');}});
 forum.setEnabled(false);forum.open({title:'Background topic',goal:'Discuss background observations'});
 const first=forum.post('main','@Ada hello there');const second=forum.post('main','@Ada welcome back');
 forum.subscribe(s=>{if(s.active?.text)streams.push(s.active.text);});await forum.tick();
 const reply=forum.snapshot().threads[0].messages.at(-1);assert.equal(reply.speaker,'Ada');assert.equal(reply.to,'Human');assert.equal(reply.replyTo,first.id);assert.equal(reply.text,'Hello human.');assert.ok(streams.includes('Hello '));assert.ok(priorities.some(n=>n===2));
 assert.ok(forum.snapshot().queue.some(j=>j.replyTo===second.id));assert.match(prompt,/HUMAN MESSAGE TO ANSWER NOW: @Ada hello there/);
});
test('reply targets must belong to the thread and explicit peer mentions are queued',async()=>{
 const forum=create({directory:dir(),research,request:async()=>Response.json({message:{content:JSON.stringify({...result('@Dex please explain your execution concern.'),to:'Dex'})}})});
 assert.throws(()=>forum.post('main','hello','Ada','missing'),/Reply target/);await forum.tick();
 const s=forum.snapshot();assert.ok(s.queue.some(j=>j.agent==='Dex'&&j.priority===1));assert.equal(s.threads[0].messages[0].speaker,'Bobby');
});
test('shared messages, separate threads and pending replies survive restart without private history',async()=>{
 const directory=dir();let prompt='';const request=async(_,opts)=>{prompt=opts.body;return new Response('{"message":{"content":"Your question about the evidence is worth testing."}}\n{"done":true}\n');};
 let forum=create({directory,research,request});forum.setEnabled(false);forum.post('main','Discuss EVIDENCE_ALPHA','Maya');
 forum=create({directory,research,request});await forum.tick();assert.equal(forum.snapshot().threads[0].messages.length,2);assert.match(prompt,/EVIDENCE_ALPHA/);assert.ok(!prompt.includes('private-chats'));
 const t=forum.open({title:'Separate question',goal:'Compare separate observations'});assert.equal(t.messages.length,1);assert.equal(forum.snapshot().threads[0].messages.length,2);
 assert.equal(create({directory,research,request}).snapshot().threads.length,2);
});
test('model can research and open a project with real queue assignments',async()=>{
 let calls=0;const assigned=[];
 const forum=create({directory:dir(),research,assignTask:(input,by)=>{assigned.push({...input,by});return {id:'task-'+assigned.length};},request:async()=>Response.json({message:{content:JSON.stringify(++calls===1?{...result(''),tool:'quote',argument:'BTC-USD'}:{...result('Quinn, compare this quote with completed daily observations before deciding.'),project:{title:'Bitcoin data comparison',goal:'Compare quote timestamps with daily closes',owners:['Maya','Quinn'],acceptance:'Provide dated sources and quantify discrepancies'}})}})});
 await forum.tick();const state=forum.snapshot();assert.equal(calls,2);assert.equal(state.threads.length,2);assert.equal(assigned.length,2);assert.match(assigned[0].caseId,/^forum:/);assert.equal(state.threads[0].messages[0].tools[0].result.price,100);
});
test('unavailable model never fabricates messages and retries are bounded',async()=>{
 let now=1;const forum=create({directory:dir(),research,now:()=>now,request:async()=>{throw Error('Ollama offline');}});forum.setEnabled(false);forum.post('main','Hello','Bobby');
 for(let i=0;i<3;i++){await forum.tick();now+=61000;}const s=forum.snapshot();assert.equal(s.threads[0].messages.length,1);assert.equal(s.queue.length,0);assert.equal(s.failed.length,1);assert.match(s.error.message,/offline/);
});
test('busy board prevents forum inference; all-agent message queues fourteen actual agents',async()=>{
 const forum=create({directory:dir(),research,exclusive:async()=>({ran:false}),request:async()=>{throw Error('Must not run');}});forum.post('main','Hello all');await forum.tick();assert.equal(forum.snapshot().queue.length,14);assert.equal(forum.snapshot().threads[0].messages.length,1);
});
test('autonomous model can pass without filler; task capacity shows blocked rather than assigned',async()=>{
 const forum=create({directory:dir(),research,request:async()=>Response.json({message:{content:JSON.stringify({...result(''),pass:true})}})});await forum.tick();assert.equal(forum.snapshot().threads[0].messages.length,0);assert.equal(forum.snapshot().lastActivity.status,'No new contribution');
 const t=forum.open({title:'Capacity check',goal:'Check dated evidence',owners:['Sana'],acceptance:'Supply source and observation timestamp'});assert.equal(t.assignments[0].status,'blocked');assert.equal(t.assignments[0].taskId,null);
});
