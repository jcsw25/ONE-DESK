'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const J=require('../institution/jarvisV016');
function env(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'od-jarvis-'));
 fs.mkdirSync(path.join(root,'nexus','tests'),{recursive:true});
 for(const name of ['OD_GENESIS_015_IMPLEMENTATION_AND_ACCEPTANCE.md','OD_GENESIS_015_ARCHITECTURE.md'])fs.writeFileSync(path.join(root,name),'# Historical evidence — pending live acceptance');
 let now=Date.parse('2026-11-20T06:00:00Z');
 const calls=[];
 const gen={enabled:false,base:'fixture-git-sha',osSandbox:false,tasks:[],mandate:null,
  status(){return {...this,tasks:this.tasks.map(x=>structuredClone(x))};},
  observe(arg){calls.push(['observe',arg]);return {id:'real-test-observation',result:{exitCode:0,outputHash:'signed-output'}};},
  propose(arg){calls.push(['propose',arg]);return {id:'g-task-1'};},
  approve(id,opts){calls.push(['approve',id,opts]);},
 };
 const make=()=>J.create({root,genesis:gen,now:()=>now,directory:path.join(root,'nexus','data','jarvis-v016'),tests:['nexus/tests/unit.test.js']});
 return {root,gen,calls,make,setNow:v=>now=v,close:()=>fs.rmSync(root,{recursive:true,force:true})};
}
test('historical audit distinguishes reports from unavailable full directives',()=>{const e=env();try{const s=e.make();const a=s.historicalAudit();assert.equal(a.sources.filter(x=>x.accessible).length,2);assert.equal(a.directives.length,15);assert.ok(a.directives.every(x=>x.completeOriginalVerified===false));assert.ok(s.status().issues.length>=4);s.stop();}finally{e.close();}});
test('messenger stores genuine messages and never invents code changes',()=>{const e=env();try{const s=e.make();const r=s.send('Jarvis, investigate why the sidebar flickers');assert.match(r.message.text,/Created tracked request JD-/);assert.equal(r.status.messages.length,2);assert.equal(r.status.genesis.reviewReady,0);assert.equal(e.calls.length,0);const t=e.make();assert.equal(t.status().messages.length,2);t.stop();s.stop();}finally{e.close();}});
test('release check creates no package when there are no verified commits',()=>{const e=env();try{const s=e.make();const r=s.releasePreview();assert.equal(r.tasks.length,0);assert.equal(r.packaged,false);assert.equal(s.status().releases.length,0);s.stop();}finally{e.close();}});
test('release manifests contain only real Genesis REVIEW_READY candidates',()=>{const e=env();try{e.gen.tasks=[{id:'genesis-1',state:'REVIEW_READY',objective:'Fix layout',review:{candidateCommit:'real-commit',changedFiles:['nexus/public/layout.css'],independentTestHash:'abc',productionApplied:false}},{id:'not-ready',state:'RUNNING'}];const s=e.make();const r=s.releasePreview();assert.equal(r.tasks.length,1);assert.equal(r.stage,'REVIEW_CANDIDATE_ONLY');assert.equal(r.packaged,false);assert.equal(s.releasePreview().tasks.length,0);s.stop();}finally{e.close();}});
test('owner-approved low risk source-scoped issue may be passed to existing bounded Genesis',()=>{const e=env();try{const s=e.make();const issue=s.addIssue({title:'Correct CSS contrast',description:'Source-backed visual contrast defect',risk:'LOW',allowedPaths:['nexus/public/layout.css']});
 assert.equal(s.plan().queued,0);e.gen.enabled=true;assert.equal(s.plan().queued,0);s.setIssue(issue.id,'APPROVED');assert.equal(s.plan().queued,1);assert.deepEqual(e.calls.map(x=>x[0]),['propose','approve']);assert.equal(s.status().issues.find(x=>x.id===issue.id).status,'DELEGATED');s.stop();}finally{e.close();}});
test('scheduled release evaluates Sydney Friday afternoon without publishing',()=>{const e=env();try{const s=e.make();const result=s.cycle();assert.ok(result.done.includes('weekly'));assert.equal(s.status().cycles.weekly,'2026-11-20');assert.equal(s.status().releases.length,0);assert.equal(e.calls.length,1);s.stop();}finally{e.close();}});
test('passive monitoring can be paused without changing Genesis authorization',()=>{const e=env();try{const s=e.make();assert.equal(s.send('Jarvis, pause background monitoring').status.enabled,false);assert.equal(s.cycle().state,'PAUSED');assert.equal(e.gen.enabled,false);assert.equal(s.send('Jarvis, resume monitoring').status.enabled,true);s.stop();}finally{e.close();}});
test('input validation and protected source paths cannot route into engineering',()=>{const e=env();try{const s=e.make();assert.throws(()=>s.addIssue({title:'Unsafe',description:'Do not touch',risk:'LOW',allowedPaths:['nexus/data/credentials.json']}),/SCOPE/);assert.throws(()=>s.send(' '),/EMPTY/);assert.throws(()=>s.setIssue('JD-NOTFOUND','APPROVED'),/NOT_FOUND/);s.stop();}finally{e.close();}});
test('pinned Jarvis is mounted into existing Messenger without replacing historical service',()=>{
 const root=path.resolve(__dirname,'../..');const html=fs.readFileSync(path.join(root,'nexus/public/one-desk.html'),'utf8');
 for(const id of ['jarvisMessenger','jarvisChatForm','jarvisMessages','jarvisTickets','jarvisRelease','messengerFrame'])assert.ok(html.includes(`id="${id}"`),id);
 assert.match(html,/messaging\.html\?embed=one-desk/);assert.match(html,/jarvis-avatar-v016\.svg/);assert.match(html,/one-desk-jarvis-v016\.js/);
 const js=fs.readFileSync(path.join(root,'nexus/public/one-desk-jarvis-v016.js'),'utf8');assert.match(js,/\/api\/jarvis\//);assert.ok(!js.includes('innerHTML='),'chat text is not directly interpolated into HTML');
});
test('server binds Jarvis to existing Genesis and localhost-only API',()=>{
 const root=path.resolve(__dirname,'../..');const server=fs.readFileSync(path.join(root,'nexus/server.js'),'utf8'),svc=fs.readFileSync(path.join(root,'nexus/institution/jarvisV016.js'),'utf8');
 assert.match(server,/genesis:genesisV900Service/);assert.match(server,/jarvisV016\.attach/);
 assert.match(svc,/app\.use\('\/api\/jarvis',localOnly\)/);assert.doesNotMatch(svc,/placeLiveOrder|broker\.sendOrder|walletSigner|privateKey/);
});
test('JARVIS local provider selects only locally installed weights and includes conversation context',async()=>{
 const adapter=require('../institution/jarvisConversationGD10');const seen=[];
 const service=adapter.create({fetchFn:async(url,opt)=>{const b=opt.body&&JSON.parse(opt.body);seen.push([url,b]);
  return {ok:true,json:async()=>url.endsWith('/tags')?{models:[{name:'m:local',size:123},{name:'m:cloud',size:123},{name:'remote',remote_host:'https://example.com',size:123}]}:url.endsWith('/show')?{model_info:{'general.architecture':'test'}}:{model:'m:local',done:true,done_reason:'stop',message:{content:'Evidence grounded reply'},eval_count:10}};
 }});
 assert.deepEqual(await service.list(),['m:local']);await assert.rejects(service.chat({model:'m:cloud'}),/Select an installed/);
 const a=await service.chat({model:'m:local',context:{openIssues:[]},history:[{role:'OWNER',text:'first question'},{role:'JARVIS',text:'first answer'}],text:'follow-up'});assert.equal(a.model,'m:local');assert.equal(a.usage.inputTokens,null);assert.equal(a.usage.outputTokens,10);
 assert.deepEqual(seen.at(-1)[1].messages.slice(1).map(m=>m.content),['first question','first answer','follow-up']);assert.ok(seen.every(([url])=>new URL(url).hostname==='127.0.0.1'));
});
test('JARVIS records an explicitly requested local turn once and restores history after restart',async()=>{
 const e=env();try{let calls=0;const make=()=>J.create({root:e.root,genesis:e.gen,localConversation:{list:async()=>['local'],chat:async({context})=>{calls++;assert.ok(context.openIssues.length>0);return {model:'local',text:'A recorded local reply.',usage:{inputTokens:10,outputTokens:6}};}}});
 const s=make(),req={text:'Tell me your top priority',model:'local',requestId:require('node:crypto').randomUUID()};const result=await s.localChat(req);assert.equal(result.message.actualModel,'local');assert.equal(result.status.messages.length,2);s.stop();const next=make();assert.equal((await next.localChat(req)).message.id,result.message.id);assert.equal(calls,1);await assert.rejects(next.localChat({...req,text:'changed'}),/conflict/);assert.equal(next.status().messages.length,2);next.stop();
 }finally{e.close();}
});
