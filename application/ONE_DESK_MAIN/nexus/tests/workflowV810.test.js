'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create,attach}=require('../institution/workflowV810');
const {humanPrompt}=require('../institution/committeeV70');
const {roster}=require('../institution/contextBuilder');
const temp=()=>fs.mkdtempSync(path.join(os.tmpdir(),'lunadesk-v810-'));
const opts={requestId:'fixed-request-00111',agendaId:'btc-liquidity',directive:'Analyse independent market evidence',mode:'MODE_B_DERIVATIVES',autoHandoff:true,maxCalls:32,
 approval:'AUTHORISE V7 32 RESEARCH CALLS',candidateApproval:'CREATE V705 RESEARCH CANDIDATE'};
function fixture({dir=temp(),runError=null,failCandidate=null}={}){
 const counts={committeeCalls:0,candidates:0,paidTradeCalls:0,orders:0};let state='running';
 const meeting={id:'meeting-actual-01',participants:['Michael Saylor','Chloe','Delta','Alpha','Axiom','Vega','Rachel','Dimon'],status:'running',error:null,decision:null};
 const committee={status(){return {agendas:[{id:'btc-liquidity',symbol:'BTC',question:'Current BTC liquidity and direction?',horizon:'1-7 days'}]};},
  async run(args){counts.committeeCalls++;if(runError)throw Error(runError);assert.equal(args.maxCalls,32);assert.match(args.directive,/Analyse independent market evidence/);return {accepted:true,id:meeting.id};},
  get(id){return id===meeting.id?structuredClone(meeting):null;}};
 const candidates=[];
 const execution={async review(id,{approval,mode}){counts.paidTradeCalls++;assert.equal(approval,'AUTHORISE V705 TWO HERMES CALLS');assert.equal(mode,'MODE_B_DERIVATIVES');const c=candidates.find(x=>x.id===id);if(!c)throw Error('NO_CANDIDATE');c.status='RUNNING';return {accepted:true,status:'RUNNING'};},
  async executePaper(id,{approval,mode}){counts.orders++;assert.equal(approval,'AUTHORISE V705 DERIVATIVES PAPER ORDER');assert.equal(mode,'MODE_B_DERIVATIVES');const c=candidates.find(x=>x.id===id);if(!c)throw Error('NO_CANDIDATE');c.status='PAPER_FILLED';c.orderId='paper-order-1';return {status:'PAPER_FILLED'};},
  async propose({meetingId,mode,approval}){counts.candidates++;assert.equal(meetingId,meeting.id);assert.equal(mode,'MODE_B_DERIVATIVES');assert.equal(approval,'CREATE V705 RESEARCH CANDIDATE');if(failCandidate)throw Error(failCandidate);
  const old=candidates.find(c=>c.meetingId===meetingId);if(old)return {id:old.id,duplicate:true};const c={id:'cand-01',meetingId,mode,status:'READY'};candidates.push(c);return {original:{id:c.id}};},candidateList(){return structuredClone(candidates);}};
 const legacyExecution={candidates(){return [];}};
 const paper={summary(){return {orders:[],positions:[],balanceUsd:100000,equityUsd:100000};},submit(){counts.orders++;throw Error('NO_TRADES');}};
 const file=path.join(dir,'journal.json');
 const service=create({committee,execution,legacyExecution,spotPaper:paper,perpPaper:paper,autoTimer:false,file,now:()=>Date.parse('2026-11-20T10:00:00Z')});
 const complete=()=>{meeting.status='complete';meeting.decision={ceoReceiptId:'ceo-authenticated',cioReceiptId:'cio-authenticated',direction:'LONG'};};
 return {counts,committee,execution,service,file,dir,complete,candidates,meeting,paper};
}
test('one explicit paid meeting request generates a durable workflow and specialist assignments',async()=>{
 const f=fixture(),r=await f.service.start(opts);assert.equal(r.accepted,true);assert.equal(f.counts.committeeCalls,1);assert.equal(r.workflow.stage,'COMMITTEE_IN_PROGRESS');assert.equal(r.workflow.assignedSpecialists.length,8);
 assert.equal(r.workflow.approvals.paperExecution,false);assert.equal(r.workflow.meetingId,'meeting-actual-01');assert.equal(f.service.get(r.workflow.id).events.length,2);
 assert.equal(f.counts.candidates,0);assert.equal(f.counts.orders,0);f.service.stop();
});
test('stable client request id prevents repeated 32 paid calls',async()=>{
 const f=fixture(),a=await f.service.start(opts),b=await f.service.start(opts);assert.equal(b.duplicate,true);assert.equal(a.workflow.id,b.workflow.id);assert.equal(f.counts.committeeCalls,1);f.service.stop();
});
test('no explicit consent means no research candidate after completed committee',async()=>{
 const f=fixture();const r=await f.service.start({...opts,autoHandoff:false,candidateApproval:''});f.complete();await f.service.syncAll();
 assert.equal(f.service.get(r.workflow.id).stage,'RESEARCH_COMPLETED_AWAITING_HANDOFF');assert.equal(f.counts.candidates,0);f.service.stop();
});
test('explicit pre-consented candidate handoff occurs once, with zero agent reviews and orders',async()=>{
 const f=fixture(),r=await f.service.start(opts);f.complete();await f.service.syncAll();
 assert.equal(f.service.get(r.workflow.id).candidate.id,'cand-01');assert.equal(f.service.get(r.workflow.id).stage,'TRADING_AGENT_REVIEW_REQUIRED');
 await f.service.syncAll();assert.equal(f.counts.candidates,1);assert.equal(f.counts.orders,0);assert.equal(f.counts.paidTradeCalls,0);f.service.stop();
});
test('manual research candidate still requires explicit consent at the transition',async()=>{
 const f=fixture(),r=await f.service.start({...opts,autoHandoff:false,candidateApproval:''});f.complete();
 await f.service.sync(r.workflow.id);await assert.rejects(()=>f.service.sync(r.workflow.id,{createCandidate:true}),/CANDIDATE_APPROVAL/);
 const c=await f.service.sync(r.workflow.id,{createCandidate:true,approval:'CREATE V705 RESEARCH CANDIDATE'});assert.equal(c.candidate.id,'cand-01');f.service.stop();
});
test('research task requires authorisation and supported market agenda',async()=>{
 const f=fixture();await assert.rejects(()=>f.service.start({...opts,approval:'YES'}),/APPROVAL/);
 await assert.rejects(()=>f.service.start({...opts,agendaId:'unknown'}),/AGENDA/);
 await assert.rejects(()=>f.service.start({...opts,mode:'LIVE_BROKER'}),/ACCOUNT_MODE/);
 await assert.rejects(()=>f.service.start({...opts,candidateApproval:''}),/HANDOFF_CONSENT/);
 await assert.rejects(()=>f.service.start({...opts,maxCalls:31}),/APPROVAL/);
 assert.equal(f.counts.committeeCalls,0);f.service.stop();
});
test('missing Hermes readiness does not falsely produce a completed research task',async()=>{
 const f=fixture({runError:'V70_HERMES_NOT_READY'}),r=await f.service.start(opts);assert.equal(r.accepted,false);
 assert.equal(r.workflow.stage,'MEETING_DISPATCH_UNCERTAIN');assert.equal(r.workflow.status,'NEEDS_REVIEW');
 const dup=await f.service.start(opts);assert.equal(dup.duplicate,true);assert.equal(f.counts.committeeCalls,1);f.service.stop();
});
test('interrupted source committee propagates needs-review, with no paid retry',async()=>{
 const f=fixture(),r=await f.service.start(opts);f.meeting.status='interrupted';f.meeting.error='Unknown model outcome';await f.service.syncAll();
 assert.equal(f.service.get(r.workflow.id).status,'NEEDS_REVIEW');assert.match(f.service.get(r.workflow.id).error,/Unknown model/);assert.equal(f.counts.committeeCalls,1);f.service.stop();
});
test('failed candidate creation is uncertain and not repeatedly sent',async()=>{
 const f=fixture({failCandidate:'PROVIDER_TIMEOUT'}),r=await f.service.start(opts);f.complete();await f.service.syncAll();
 assert.equal(f.service.get(r.workflow.id).stage,'CANDIDATE_DISPATCH_UNCERTAIN');await f.service.syncAll();assert.equal(f.counts.candidates,1);f.service.stop();
});
test('restart preserves workflow progress, original references, and no duplicate model dispatch',async()=>{
 const f=fixture(),r=await f.service.start({...opts,autoHandoff:false,candidateApproval:''});f.complete();await f.service.syncAll();f.service.stop();
 const reloaded=create({committee:f.committee,execution:f.execution,legacyExecution:{candidates(){return []; }},spotPaper:f.paper,perpPaper:f.paper,file:f.file,autoTimer:false});
 assert.equal(reloaded.get(r.workflow.id).meetingId,'meeting-actual-01');assert.equal(reloaded.get(r.workflow.id).stage,'RESEARCH_COMPLETED_AWAITING_HANDOFF');
 await reloaded.syncAll();assert.equal(f.counts.committeeCalls,1);assert.equal(f.counts.candidates,0);reloaded.stop();
});
test('journal tampering blocks new research before a paid dispatch',async()=>{
 const f=fixture();await f.service.start(opts);f.service.stop();let data=JSON.parse(fs.readFileSync(f.file,'utf8'));data.records[0].originalRequest.question='TAMPERED';fs.writeFileSync(f.file,JSON.stringify(data));
 const corrupt=create({committee:f.committee,execution:f.execution,file:f.file,autoTimer:false});
 assert.throws(()=>corrupt.list(),/PERSISTENCE_BLOCKED|TAMPERED/);await assert.rejects(()=>corrupt.start({...opts,requestId:'new-request-22022'}),/PERSISTENCE_BLOCKED|TAMPERED/);corrupt.stop();
});
test('startup with unresolved meeting dispatch cannot initiate another paid call',()=>{
 const f=fixture(),file=f.file;fs.writeFileSync(file,JSON.stringify({schema:1,createdAt:'2026-11-20T00:00:00Z',records:[{id:'x',requestId:'r',status:'CREATED',stage:'RESEARCH_DISPATCH_INTENT',mode:'NONE',meetingId:null,updatedAt:'x'}],events:[]}));f.service.stop();
 const s=create({committee:f.committee,execution:f.execution,file,autoTimer:false});assert.equal(s.list().workflows[0].status,'NEEDS_REVIEW');assert.equal(f.counts.committeeCalls,0);s.stop();
});
test('read-only workflow status is not a paper-trading or paid-model operation',async()=>{
 const f=fixture();await f.service.start(opts);for(let i=0;i<10;i++){f.service.list();f.service.diagnostic();}
 assert.equal(f.counts.committeeCalls,1);assert.equal(f.counts.candidates,0);assert.equal(f.counts.orders,0);f.service.stop();
});
test('registered API separates read-only queries, explicit paid meetings, and candidate-only requests',()=>{
 const f=fixture(),routes=[];attach({use:(p,m)=>routes.push(['USE',p]),get:(p,fn)=>routes.push(['GET',p]),post:(p,fn)=>routes.push(['POST',p])},{service:f.service});
 assert.ok(routes.some(x=>x[0]==='POST'&&x[1]==='/api/v810/workflows'));assert.ok(routes.some(x=>x[0]==='POST'&&x[1].endsWith('/:id/candidate')));
 assert.ok(routes.some(x=>x[0]==='GET'&&x[1].endsWith('/diagnostics')));assert.equal(routes.filter(x=>x[0]==='USE').length,1);f.service.stop();
});
test('independent specialist committee prompts now use named roster expertise without inventing evidence',()=>{
 const specialist=roster.find(x=>x.name==='Chloe');assert.ok(specialist);
 const row={agenda:{question:'BTC risk',symbol:'BTC',horizon:'1-7 days'},rounds:{opening:[],challenge:[],response:[],final:[]},directive:'Understand risk',sharedEvidence:'Verified source I70-1'};
 const prompt=humanPrompt(row,'Chloe','opening');assert.match(prompt,/ASSIGNED SPECIALISM/);assert.ok(prompt.includes(specialist.expertise));assert.match(prompt,/PRIVATE BLIND ROUND/);
});

test('Meridian and Circuit paid review requires explicit approval, and duplicate UI dispatch never repeats model calls',async()=>{
 const f=fixture(),r=await f.service.start(opts);f.complete();await f.service.syncAll();const id=r.workflow.id;
 await assert.rejects(()=>f.service.reviewCandidate(id,{requestId:'review-01234567890',mode:'MODE_B_DERIVATIVES',approval:'YES'}),/PAID_REVIEW_APPROVAL/);
 assert.equal(f.counts.paidTradeCalls,0);
 const a=await f.service.reviewCandidate(id,{requestId:'review-01234567890',mode:'MODE_B_DERIVATIVES',approval:'AUTHORISE V705 TWO HERMES CALLS'});
 assert.equal(a.accepted,true);assert.equal(f.counts.paidTradeCalls,1);
 const b=await f.service.reviewCandidate(id,{requestId:'review-01234567890',mode:'MODE_B_DERIVATIVES',approval:'AUTHORISE V705 TWO HERMES CALLS'});
 assert.equal(b.duplicate,true);assert.equal(f.counts.paidTradeCalls,1);f.service.stop();
});
test('review request never automatically authorises a fictional paper order',async()=>{
 const f=fixture(),r=await f.service.start(opts);f.complete();await f.service.syncAll();await f.service.reviewCandidate(r.workflow.id,{requestId:'review-01234567890',mode:'MODE_B_DERIVATIVES',approval:'AUTHORISE V705 TWO HERMES CALLS'});
 assert.equal(f.counts.orders,0);assert.equal(f.service.get(r.workflow.id).paperIntent,undefined);f.service.stop();
});
test('explicit Mode B paper approval delegates once to existing risk-checked engine',async()=>{
 const f=fixture(),r=await f.service.start(opts);f.complete();await f.service.syncAll();f.candidates[0].status='RISK_APPROVED';
 await assert.rejects(()=>f.service.submitPaper(r.workflow.id,{requestId:'paper-01234567890',mode:'MODE_B_DERIVATIVES',approval:'YES'}),/ORDER_APPROVAL/);
 assert.equal(f.counts.orders,0);
 const a=await f.service.submitPaper(r.workflow.id,{requestId:'paper-01234567890',mode:'MODE_B_DERIVATIVES',approval:'AUTHORISE V705 DERIVATIVES PAPER ORDER'});
 assert.equal(a.accepted,true);assert.equal(f.counts.orders,1);
 const b=await f.service.submitPaper(r.workflow.id,{requestId:'paper-01234567890',mode:'MODE_B_DERIVATIVES',approval:'AUTHORISE V705 DERIVATIVES PAPER ORDER'});
 assert.equal(b.duplicate,true);assert.equal(f.counts.orders,1);f.service.stop();
});
test('restart never replays a completed paid review or paper submission',async()=>{
 const f=fixture(),r=await f.service.start(opts);f.complete();await f.service.syncAll();
 await f.service.reviewCandidate(r.workflow.id,{requestId:'review-01234567890',mode:'MODE_B_DERIVATIVES',approval:'AUTHORISE V705 TWO HERMES CALLS'});
 f.candidates[0].status='RISK_APPROVED';await f.service.submitPaper(r.workflow.id,{requestId:'paper-01234567890',mode:'MODE_B_DERIVATIVES',approval:'AUTHORISE V705 DERIVATIVES PAPER ORDER'});
 f.service.stop();const next=create({committee:f.committee,execution:f.execution,file:f.file,perpPaper:f.paper,autoTimer:false});
 assert.equal(next.get(r.workflow.id).paperIntent.status,'ACKNOWLEDGED');
 const repeat=await next.submitPaper(r.workflow.id,{requestId:'paper-01234567890',mode:'MODE_B_DERIVATIVES',approval:'AUTHORISE V705 DERIVATIVES PAPER ORDER'});
 assert.equal(repeat.duplicate,true);assert.equal(f.counts.paidTradeCalls,1);assert.equal(f.counts.orders,1);next.stop();
});
test('inconsistent Mode B candidate status blocks order without triggering a paper operation',async()=>{
 const f=fixture(),r=await f.service.start(opts);f.complete();await f.service.syncAll();
 await assert.rejects(()=>f.service.submitPaper(r.workflow.id,{requestId:'paper-01234567890',mode:'MODE_B_DERIVATIVES',approval:'AUTHORISE V705 DERIVATIVES PAPER ORDER'}),/CIRCUIT_AND_DETERMINISTIC_RISK/);
 assert.equal(f.counts.orders,0);f.service.stop();
});


test('existing copy-only history importer validates and preserves new v8.1 workflow journal',async()=>{
 const f=fixture();await f.service.start(opts);f.service.stop();
 const base=temp(),src=path.join(base,'old'),dst=path.join(base,'new');
 for(const d of [src,dst]){fs.mkdirSync(path.join(d,'nexus','data'),{recursive:true});fs.writeFileSync(path.join(d,'nexus','terminalPaperV691.js'),'// fixture marker');}
 const source=path.join(src,'nexus','data','v810-workflows','journal.json');fs.mkdirSync(path.dirname(source),{recursive:true});fs.copyFileSync(f.file,source);
 const {importHistory}=require('../../scripts/import-v70-history');
 const dry=importHistory(src,dst,{dryRun:true});assert.ok(dry.files.includes('v810-workflows/journal.json'));
 assert.equal(fs.existsSync(path.join(dst,'nexus','data','v810-workflows','journal.json')),false);
 const completed=importHistory(src,dst,{dryRun:false});assert.equal(completed.copied,1);
 const dest=path.join(dst,'nexus','data','v810-workflows','journal.json');assert.equal(fs.readFileSync(dest,'utf8'),fs.readFileSync(source,'utf8'));
 const repeat=importHistory(src,dst,{dryRun:false});assert.equal(repeat.copied,0);
 const invalid=temp(),bad=path.join(invalid,'nexus','data','v810-workflows','journal.json');fs.mkdirSync(path.dirname(bad),{recursive:true});fs.mkdirSync(path.join(invalid,'nexus'),{recursive:true});fs.writeFileSync(path.join(invalid,'nexus','terminalPaperV691.js'),'// fixture marker');
 const altered=JSON.parse(fs.readFileSync(source,'utf8'));altered.records[0].stage='TAMPERED';fs.writeFileSync(bad,JSON.stringify(altered));
 const another=temp();fs.mkdirSync(path.join(another,'nexus','data'),{recursive:true});fs.writeFileSync(path.join(another,'nexus','terminalPaperV691.js'),'// fixture marker');
 assert.throws(()=>importHistory(invalid,another,{dryRun:true}),/V810_WORKFLOW_JOURNAL_STATE_TAMPERED/);
});

test('frontend has a single workflow form and source-linked status controls',()=>{
 const dir=path.join(__dirname,'..','public');const html=fs.readFileSync(path.join(dir,'one-desk.html'),'utf8');const js=fs.readFileSync(path.join(dir,'one-desk-v800.js'),'utf8');
 for(const id of ['institutionalWorkflowList','researchWorkflowList','workflowAccount','workflowHandoff','workflowFocus'])assert.ok(html.includes('id="'+id+'"'),id);
 assert.ok(js.includes("post('/api/v810/workflows'"));assert.match(js,/candidateWorkflow/);assert.doesNotMatch(js,/\.innerHTML\s*=/);
});
