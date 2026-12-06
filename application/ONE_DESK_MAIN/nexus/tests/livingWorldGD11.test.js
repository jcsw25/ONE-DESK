'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {openStore,appearance,seats}=require('../institution/world/store'),{createLife,meetingState,slots}=require('../institution/world/life');
const {createClub}=require('../institution/world/chess-club'),{trainer,positions}=require('../institution/world/chess-training'),{Chess}=require('../institution/world/vendor/chess.cjs');
const {inspect}=require('../institution/world/officer-read'),{createGallery}=require('../institution/world/gallery'),{task}=require('../institution/world/chess-engine');
const map=require('../public/world/map');
function fixture(t){
 const folder=fs.mkdtempSync(path.join(os.tmpdir(),'one-desk-gd11-')),file=path.join(folder,'world.sqlite');let at=1800000000000;
 const item={file,s:openStore(file,{now:()=>at}),advance:ms=>{at+=ms;},reopen(){this.s.close();this.s=openStore(file,{now:()=>at});}};
 t.after(()=>{item.s.close();fs.rmSync(folder,{recursive:true,force:true});});return item;
}
const quiet={status:()=>({recent:[],running:false}),get:()=>null},paper={overview:()=>({status:'PAUSED',trades:[],performance:{closed:0}})};
const grant={enabled:true,calls:1,minutes:5,actor:'chairman',model:'test-local'};
test('World profile, valid town positions, party privacy and retry-safe chat survive reopening',t=>{
 const f=fixture(t),s=f.s;s.profile('alice',appearance);s.profile('second',{...appearance,hair:3});
 assert.throws(()=>s.profile('alice',{...appearance,eyes:-1}));s.move('alice',map.spot('candy'));assert.throws(()=>s.move('alice',{room:'town',x:853,y:518}));
 s.party('alice',{action:'invite',agent:'chairman'});assert.throws(()=>s.party('alice',{action:'invite',agent:'hale'}));assert.throws(()=>s.party('alice',{action:'invite',agent:'rachel'},['rachel']));
 const b={channel:'party',text:'Garden visit?',request:'world-chat-test'};s.post('alice',b);s.post('alice',b);assert.equal(s.messages('alice','party').length,1);assert.equal(s.messages('second','party').length,0);
 f.reopen();assert.deepEqual(f.s.player('alice').party,['chairman']);assert.equal(f.s.player('alice').pos.x,853);assert.equal(f.s.player('second').look.hair,3);
 assert.ok(seats.some(s=>s.id==='chairman'&&s.name==='Bobby'));assert.ok(!seats.some(s=>/candy|bubu/i.test(s.name)));assert.deepEqual(map.gardens.map(r=>r.kind),['rose','hydrangea','peony']);
});
test('Both views project one committee ID; simulated arrival is separate from a completed contribution',t=>{
 const f=fixture(t),record={id:'m-11',status:'running',agenda:{question:'Memory economics'},participants:['Chairman','Dimon','Rachel'],turns:[]};
 const committee={status:()=>({currentId:'m-11',running:true,enabled:true,recent:[]}),get:id=>id==='m-11'&&record};
 const svc=createLife(f.s,{committee,paper});assert.equal(svc.sync().id,'m-11');assert.equal(svc.presence(meetingState(committee)).find(a=>a.id==='chairman').attendance,'invited');
 f.advance(45000);const m=svc.sync();assert.deepEqual(f.s.get('seated/m-11'),['chairman','dimon','rachel']);assert.equal(m.count,0);
 record.turns.push({agent:'Rachel',status:'complete'});assert.equal(svc.sync().count,1);assert.equal(f.s.all("SELECT kind FROM world_log WHERE kind='invitations-issued'").length,1);
});
test('Actual decision pipeline honors budgets, persists previous artwork, forbids landmarks and reverses changes',async t=>{
 const f=fixture(t);let next={kind:'environment',slot:'chairman',asset:'potted-fern',reason:'A plant belongs beside the visitor seat.'},calls=0;
 const svc=createLife(f.s,{committee:quiet,paper,decide:async()=>{calls++;return {choice:next,model:'fixture',reported:true,tokens:23};}});
 await svc.tick();assert.equal(calls,0);svc.config(grant);await Promise.all([svc.tick(),svc.tick()]);assert.equal(calls,1);assert.equal(svc.environment().chairman.actor,'chairman');
 svc.config(grant);next={...next,slot:'candy',asset:'cherry-tree'};await svc.tick();assert.ok(!Object.hasOwn(svc.environment(),'candy'));assert.equal(f.s.one("SELECT count(*) AS n FROM initiatives WHERE state='blocked'").n,1);
 const head=f.s.verify();assert.ok(head.healthy);f.reopen();assert.equal(f.s.get('environment').chairman.asset,'potted-fern');
 const restarted=createLife(f.s,{committee:quiet,paper});restarted.reverse('chairman');assert.deepEqual(restarted.environment(),{});assert.equal(inspect(f.file).state,'verified');
});
test('Research initiatives create real case handoffs and do not invoke a hosted dispatch',async t=>{
 const f=fixture(t),seen=[];const services={snapshot:()=>({paused:false,sources:['official'],models:{sophia:{provider:'ollama'},victor:{provider:'ollama'},dimon:{provider:'ollama'}}}),commission:task=>(seen.push(task),task),run:async obj=>({id:'receipt-'+obj.id,state:'review'})};
 const life=createLife(f.s,{committee:quiet,paper,institution:()=>services,decide:async()=>({choice:{kind:'research',question:'What changed in the filing?',lead:'sophia',reviewer:'victor',reason:'A separate specialist should examine the filing.'},reported:true,tokens:35,model:'fixture'})});
 life.config({...grant,research:true,autoRun:true,source:'official'});await life.tick();assert.equal(seen.length,1);assert.deepEqual(JSON.parse(f.s.one('SELECT data FROM initiatives').data).group,['sophia','victor']);assert.equal(JSON.parse(f.s.one('SELECT data FROM initiatives').data).runState,'review');
});
test('Observed evolution intervals do not backfill missing history, and the Officer detects a changed record and truncation',t=>{
 const f=fixture(t),life=createLife(f.s,{committee:quiet,paper});life.sync();f.advance(7*86400000);life.sync();f.advance(173*86400000);life.sync();
 assert.deepEqual(f.s.all('SELECT day FROM snapshots ORDER BY day').map(x=>x.day),[0,7,180]);f.s.event('Owner','test-record',{action:'observe'});const anchor=inspect(f.file);f.s.run('DELETE FROM world_log WHERE seq=2');assert.equal(inspect(f.file,anchor).state,'discrepancy');
 f.s.run("UPDATE world_log SET body='{}' WHERE seq=1");assert.equal(inspect(f.file).state,'discrepancy');
});
test('Chess authorities validate legal moves and both clocks, reject duplicates, recover games and separate ratings',t=>{
 const f=fixture(t);let club=createClub(f.s);const req={black:'chairman',pool:'blitz',request:'one-board-request'};let g=club.create('owner',req);assert.equal(g.id,club.create('owner',req).id);assert.equal(g.w,300000);
 assert.throws(()=>club.apply(g.id,'visitor-other','e2e4',0));assert.throws(()=>club.apply(g.id,'visitor-owner','e2e6',0));f.advance(1600);
 g=club.apply(g.id,'visitor-owner','e2e4',0);assert.equal(g.w,298400);assert.throws(()=>club.apply(g.id,'visitor-owner','e2e4',0));club.suspend(true);f.advance(60000);club.suspend(false);assert.equal(club.get(g.id).b,300000);
 f.reopen();club=createClub(f.s);assert.match(club.view(club.get(g.id),'owner').pgn,/e4/);g=club.apply(g.id,'chairman',null,club.get(g.id).revision,true);assert.equal(g.result,'1-0');assert.equal(club.ratings().length,2);assert.throws(()=>club.apply(g.id,'chairman',null,g.revision,true));assert.equal(club.ratings()[0].games,1);
 const another=club.create('owner',{...req,pool:'rapid',request:'rapid-test-board'});assert.equal(another.w,600000);
 f.advance(600001);return club.tick().then(()=>assert.equal(club.ratings().filter(p=>p.pool==='rapid').length,2));
});
test('All three tournament results settle exactly once, including when no spectator is present',async t=>{
 const f=fixture(t),club=createClub(f.s,{compute:async()=>null});club.tournament(['chairman','dimon','rachel'],'rapid');
 for(let i=0;i<3;i++){f.advance(600010);await club.tick();}
 assert.ok(club.cups()[0].ended);assert.equal(club.cups()[0].games.length,3);assert.equal(club.ratings().reduce((n,r)=>n+r.games,0),6);
});
test('Bundled rules validate castling, en passant, promotion, checkmate and repetition',()=>{
 const q=new Chess();for(const mv of ['e4','a6','e5','d5'])q.move(mv);assert.ok(q.moves().includes('exd6'));
 const promo=new Chess('7k/P7/8/8/8/8/8/6K1 w - - 0 1');assert.ok(promo.moves().some(m=>m.startsWith('a8=N')));
 const cast=new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');assert.ok(cast.moves().includes('O-O-O'));const mate=new Chess();for(const m of ['f3','e5','g4','Qh4#'])mate.move(m);assert.ok(mate.isCheckmate());
 const repeated=new Chess();for(let i=0;i<2;i++)for(const m of ['Nf3','Nf6','Ng1','Ng8'])repeated.move(m);assert.ok(repeated.isThreefoldRepetition());
});
test('Training uses a real off-thread legal engine and keeps a measured held-out record',async t=>{
 const f=fixture(t),engine=await task(positions[0].fen,{depth:2,ms:350});assert.ok(new Chess(positions[0].fen).moves({verbose:true}).some(m=>m.lan===engine.move));
 const training=trainer(f.s),res=await training.run('chairman');assert.equal(res.old.length,4);assert.equal(res.next.length,4);assert.equal(training.results().length,1);await assert.rejects(training.run('chairman'),/hour/);
});
test('Gallery keeps paper books and flat exits distinct and opens one review per closed record',t=>{
 const f=fixture(t),trades=[-6,0,7].map((net,n)=>({id:'record-'+n,symbol:'BTC',direction:'SHORT',status:'CLOSED',realizedNetUsd:net,entryPrice:100,stopLoss:103,takeProfit:92,notional:100}));trades.push({id:'current',symbol:'ETH',status:'OPEN',mark:{unrealizedNetUsd:2}});
 const p={overview:()=>({trades,status:'PAUSED',performance:{closed:3}})};
 const books=createGallery(p,[['Mode B',{auditLedger:()=>({positions:[],events:[{kind:'CLOSE',at:'today',hash:'abcd',data:{symbol:'BTC',side:'SHORT',roundTripNetUsd:-2}}]})}]]);
 const rows=books.read().rows;assert.equal(rows.length,5);assert.equal(rows.filter(t=>t.net===0).length,1);assert.equal(rows.find(t=>t.id==='record-1').stop,103);const life=createLife(f.s,{committee:quiet,paper:p,books});life.sync();life.sync();assert.equal(f.s.one('SELECT count(*) AS n FROM trade_reviews').n,4);
});

test('Daily club invitations rotate with a real limit, yield to work and freeze the clock',async t=>{
 const f=fixture(t);let busy=[];const club=createClub(f.s,{busy:()=>busy,compute:async()=>null});
 await club.tick();assert.equal(club.list().length,0);club.dailyClub(true);await club.tick();const first=club.dailyClub().last;
 busy=[first.white];f.advance(3000);await club.tick();assert.ok(club.get(first.game).paused);
 f.advance(450000);await club.tick();assert.equal(club.get(first.game).result,null);busy=[];await club.tick();
 assert.equal(club.get(first.game).paused,false);assert.equal(club.get(first.game).w,297000);
 club.apply(first.game,first.white,null,club.get(first.game).revision,true);await club.tick();assert.equal(club.list().length,1);
 f.advance(86400001);await club.tick();const second=club.dailyClub().last;assert.notEqual(first.game,second.game);
 assert.notEqual(first.white,second.white);assert.equal(second.pool,'rapid');club.dailyClub(false);
});
test('Town publishes genuine meeting order, provider receipts and the recorded archived direction',()=>{
 const row={id:'m-3',agenda:{question:'What changed?'},participants:['Chairman','Dimon'],status:'complete',decision:{stance:'SHORT'},turns:[{name:'Dimon',status:'complete',order:2,text:'FLOOR: The filing is decisive.',messageId:'local-final'}],rebuttals:[{name:'Chairman',order:1,status:'complete',text:'FLOOR: Recheck that claim.'}]};
 const state=meetingState({status:()=>({recent:[{id:row.id}],running:false}),get:()=>row});
 assert.equal(state.count,2);assert.equal(state.remark.by,'G-Dragon');assert.equal(state.remark.text,'The filing is decisive.');assert.equal(state.remark.receipt,'local-final');assert.equal(state.direction,'SHORT');
});
