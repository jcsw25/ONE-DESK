'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create}=require('../institution/institutionGD10');
const {tables}=require('../institution/world/table-places');
const {seats}=require('../institution/world/store');
const {callBoard}=require('../institution/world/board-call');
const layout=require('../public/world/map');
function harness(t){
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'gd112-case-')),file=path.join(temp,'cases.sqlite');let time=Date.now(),healthy=true,inst,desk;
 const prompts=[],src={id:'S1',kind:'primary observation',provider:'Regression fixture',text:'Fixture observation dated for the deterministic test',url:'https://example.test/source',retrievedAt:new Date(time).toISOString()};
 const execute=async b=>{const p=JSON.parse(b.prompt);prompts.push(p);let text='Fixture assessment '+(p.stage||p.seat)+' citing S1 with uncertainty.';
  if(b.json)text=JSON.stringify(p.observations?{question:'Which new filing needs verification in the primary record?',objective:'Independently check the named filing.',sourceId:'S1'}:p.candidates?{partner:'isabel',reason:'The assignment lacks industry evidence',opening:'Isabel, does S1 identify company revenue?'}:{table:'research',reply:'We should examine the source and challenge its coverage.',followup:'Identify company revenue coverage in source S1.'});
  return {text,reported:b.model,usage:{prompt_tokens:23,completion_tokens:11,total_tokens:34}};};
 function reopen(){inst=create({file,execute,evidence:async()=>[src],healthy:()=>healthy});desk=inst.desk({now:()=>time,market:async(symbol,range)=>({source:'Fixture series',venue:'QA',interval:range,retrievedAt:new Date(time).toISOString(),bars:[{time,open:5,close:6,high:7,low:4,volume:18}]})});}
 reopen();t.after(()=>{inst.close();fs.rmSync(temp,{recursive:true,force:true});});
 const pos={room:'hq',x:400,y:310};const env={seats:seats.map((s,i)=>({...s,room:'hq',x:230+(i%5)*15,y:290})),meeting:false,busy:[],alerts:[],player:()=>({created:true,pos}),near:p=>({...p,x:p.x-24}),convene:r=>({id:'accepted-'+r.id})};
 const act=b=>desk.act(b,env,'local-owner'),tick=async(seconds=2)=>{time+=seconds*1000;await Promise.resolve();return desk.tick(env);};
 const start=(opts={})=>act({op:'start',request:crypto.randomUUID(),topic:'Which data would establish a change in revenue?',objective:'Determine which claims have primary support.',people:['rachel','isabel'],table:'research',symbol:'NASDAQ:AAPL',budget:10,model:'fixture:local',...opts});
 const beat=(opts={})=>act({op:'heartbeat',session:'visit-00000001',activity:'available',...opts});
 return {act,tick,start,env,beat,prompts,pos,file,get inst(){return inst;},get desk(){return desk;},block:()=>healthy=false,advance:n=>time+=n, restart(){inst.close();reopen();}};
}
test('GD112 seats are actual walkable chair coordinates and the unseated gallery is excluded',()=>{for(const t of tables){for(const [x,y] of t.seats)assert.equal(layout.blocked(t.room,x,y),false,t.name);}assert(!tables.some(t=>t.room==='hall'));});
test('GD112 autonomy selects a partner from real work, observes for free and joins the same conversation',async t=>{
 const h=harness(t),id='case-opening-one';h.act({op:'mandate',enabled:true,model:'fixture:local',cases:1,budget:11});await h.tick();assert.equal(h.prompts.length,0);
 h.inst.commission({id,question:'Is the evidence on revenue sufficient to close this assignment?',lead:'rachel',reviewer:'victor'});await h.tick();
 let c=h.act({op:'observe',id});assert.deepEqual(c.people,['rachel','isabel']);assert.deepEqual(c.messages,[]);assert.equal(c.state,'consulting');
 const first=h.beat().actors.rachel;await h.tick(3);assert.notEqual(first.x,h.beat().actors.rachel.x);await h.tick(7);await h.tick(7);
 c=h.act({op:'join',id});assert.equal(c.state,'planning');assert.equal(c.messages.filter(m=>m.kind==='consultation').length,2);assert.equal(c.tasks.length,1);assert(h.inst.snapshot().records.some(r=>r.id===c.tasks[0].id));
 const count=h.prompts.length;for(let i=0;i<20;i++)h.act({op:'observe',id});assert.equal(h.prompts.length,count);
 await h.tick(16);await h.tick(20);c=h.act({op:'observe',id});assert.equal(c.state,'review',c.error);assert.equal(c.reports.length,5);
 assert.deepEqual(h.prompts.filter(p=>p.stage==='independent findings').map(p=>p.prior),[[],[]]);
 const msg={op:'message',id,seat:'isabel',text:'Which source would resolve this uncertainty?',request:crypto.randomUUID()};h.act(msg);h.act(msg);await h.tick(3);
 assert.equal(h.act({op:'observe',id}).messages.filter(m=>m.kind==='reply').length,1);assert(h.prompts.at(-1).seat==='isabel');
});
test('GD13 a fresh, opted-in research room originates from evidence and preserves one case through its report',async t=>{
 const h=harness(t);await h.tick();assert.equal(h.prompts.length,0);
 assert.throws(()=>h.act({op:'mandate',enabled:true,model:'fixture:local',budget:7,cases:1,originate:true}),/eight/);
 h.act({op:'mandate',enabled:true,originate:true,model:'fixture:local',budget:12,cases:1,source:'sec-aapl-filings'});
 await h.tick();const entry=h.act({op:'index'}).cases[0],id=entry.id,c=h.act({op:'observe',id});
 assert.equal(c.origin.source,'https://example.test/source');assert.equal(c.used,2);assert.equal(c.people[0],'rachel');
 assert(h.inst.snapshot().records.some(r=>r.id===id&&r.question===c.topic));
 for(const seconds of [12,10,18,25])await h.tick(seconds);
 const report=h.act({op:'observe',id});assert.equal(report.state,'review',report.error);assert.equal(report.used,8);
 assert.equal(h.act({op:'index'}).cases.length,1);assert(h.beat().notices.some(n=>n.caseId===id&&n.type==='report'));
});
test('GD112 shared market context, participants, task, deadline, referral, memory and idempotency',async t=>{
 const h=harness(t),request=crypto.randomUUID(),c=h.start({request,budget:14});assert.equal(h.start({request,budget:14}).id,c.id);const id=c.id;
 await h.act({op:'market',id,symbol:'NASDAQ:MSFT',range:'5D'});h.act({op:'add',id,seat:'jarvis'});h.act({op:'deadline',id,deadline:new Date(Date.now()+40000).toISOString()});
 const task={op:'assign',id,seat:'jarvis',title:'Check the source retrieval timestamps and provenance.',request:crypto.randomUUID()};h.act(task);h.act(task);
 await h.tick(15);let d=h.act({op:'observe',id});assert.equal(d.reports.length,6);assert.equal(d.tasks.length,1);assert.equal(d.chart.symbol,'NASDAQ:MSFT');assert.equal(d.chart.bars[0].volume,18);
 assert(h.prompts.filter(p=>p.stage).every(p=>p.sharedTable.chart.symbol==='NASDAQ:MSFT'));assert.deepEqual(d.people,['rachel','isabel','jarvis']);
 h.act({op:'add',id,seat:'chairman'});await h.tick(3);d=h.act({op:'observe',id});assert(d.reports.some(r=>r.stage==='independent supplement'&&r.seat==='chairman'));
 const a=h.act({op:'refer',id}),b=h.act({op:'refer',id});assert.equal(a.id,b.id);assert.equal(a.caseId,id);assert.equal(a.evidence[0].id,'S1');assert(a.disagreements.length);assert(a.supplements.length);assert.equal(a.meeting,null);
 assert.throws(()=>h.act({op:'convene',id,approval:'paper'}),/Confirm/);
 const m=await h.act({op:'convene',id,approval:'CONVENE ONE RESEARCH DEBATE'});assert.equal(m.meeting,'accepted-'+a.id);
 assert.equal(h.inst.snapshot().memory.length,0);h.act({op:'approve',id,confirm:true});assert(h.inst.snapshot().memory.includes(d.report.id));h.act({op:'end',id});assert.throws(()=>h.act({op:'message',id,text:'Attempt'}),/closed/);
});
test('GD112 reports approach once, queue in private, DND, snooze across restart and defer until next visit',async t=>{
 const h=harness(t),c=h.start();await h.tick(15);const id=c.id,n=h.act({op:'index'}).notices.find(n=>n.caseId===id);assert.equal(n.type,'report');
 assert(!Object.values(h.beat({activity:'private'}).actors).some(a=>a.noticeId));h.act({op:'dnd',enabled:true});assert(!Object.values(h.beat().actors).some(a=>a.noticeId));h.act({op:'dnd',enabled:false});
 let feed=h.beat();assert.equal(Object.values(feed.actors).filter(a=>a.noticeId).length,1);h.advance(15000);assert.equal(h.beat().actors[n.seat].done,true);
 h.act({op:'snooze',id:n.id,when:'15m'});h.restart();assert(!h.beat().notices.some(q=>q.id===n.id));h.advance(900001);assert(h.beat().notices.some(q=>q.id===n.id));
 h.act({op:'snooze',id:n.id,when:'next'});assert(!h.beat().notices.some(q=>q.id===n.id));assert(h.beat({session:'visit-00000002'}).notices.some(q=>q.id===n.id));
 const count=h.prompts.length;assert.equal(h.act({op:'review',id:n.id}).source.report.id,h.act({op:'observe',id}).report.id);h.act({op:'discuss',id:n.id});assert.equal(h.prompts.length,count);
});
test('GD112 privacy, reserved roles, limited capacity, governance and costs',async t=>{
 const h=harness(t);assert.throws(()=>h.start({people:['rachel','hale']}),/eligible/);h.env.busy=['isabel'];assert.throws(()=>h.start(),/occupied/);h.env.busy=[];
 const c=h.start({budget:5});await h.tick(15);assert.throws(()=>h.act({op:'message',id:c.id,seat:'isabel',request:crypto.randomUUID(),text:'Can we continue?'}),/budget/);
 h.desk.note(null,'hale','risk','authorized-officer-1','Private Officer record',5,true);const n=h.act({op:'index'}).notices.find(n=>n.seat==='hale');assert(n);assert(!h.beat().actors.hale);assert(h.act({op:'review',id:n.id}).source.restricted);assert.throws(()=>h.act({op:'dismiss',id:n.id}),/Review/);
 h.block();assert.throws(()=>h.start(),/governance/);
});
test('GD112 the independent Officer can inspect only a granted case and revocation takes immediate effect',async t=>{
 const h=harness(t),c=h.start();await h.tick(20);const officer=require('../institution/world/officer-case-read');
 assert.deepEqual(officer.inspect(h.file).cases,[]);assert.throws(()=>officer.inspect(h.file,c.id),/grant/);
 h.act({op:'officer-access',id:c.id,enabled:true});assert.equal(officer.inspect(h.file).cases[0].id,c.id);
 assert.deepEqual(officer.inspect(h.file,c.id).messages.map(m=>m.text),h.act({op:'observe',id:c.id}).messages.map(m=>m.text));
 h.act({op:'officer-access',id:c.id,enabled:false});assert.throws(()=>officer.inspect(h.file,c.id),/grant/);
});
test('GD112 chart and specialists read the same observed close, timestamp and volume',async t=>{
 const h=harness(t),c=h.start();await h.act({op:'market',id:c.id,symbol:'NASDAQ:MSFT',range:'1M'});
 const s=await h.act({op:'chart-series',id:c.id,symbol:'NASDAQ:MSFT',range:'1M'}),d=h.act({op:'observe',id:c.id});
 assert.equal(s.bars.at(-1).close,d.chart.last);assert.equal(s.bars.at(-1).time,d.chart.asOf);assert.equal(s.bars.at(-1).volume,d.chart.bars.at(-1).volume);
 assert.throws(()=>h.act({op:'chart-series',id:c.id,symbol:'NASDAQ:AAPL',range:'1M'}),/differs/);assert.equal(h.prompts.length,0);
});
test('GD112 native board handoff has no execution authority and duplicates reuse one meeting',async()=>{
 const saved=new Map(),s={player:()=>({created:true}),get:k=>saved.get(k),set:(k,v)=>saved.set(k,v),tx:f=>f(),event:()=>{}};
 let params,started=false;const committee={status:()=>({running:false,currentId:started?'authentic-fixture-meeting':null}),run:b=>{params=b;started=true;return Promise.resolve({id:'authentic-fixture-meeting'});}};
 const ref={id:'board-case-123456',caseId:'case-123456',topic:'What evidence supports the decision?',findings:'Fixture',evidence:[],disagreements:[],questions:[]};const body={topic:ref.topic,request:ref.id,approval:'CONVENE ONE RESEARCH DEBATE',paperSymbol:'BTC'};
 const a=await callBoard(s,committee,'owner',body,ref),b=await callBoard(s,committee,'owner',body,ref);assert.deepEqual(a,b);assert.equal(params.tableReferral.caseId,ref.caseId);assert(params.oneTimeOwner&&params.debate&&params.manual);assert.equal(params.paperSymbol,undefined);
});
