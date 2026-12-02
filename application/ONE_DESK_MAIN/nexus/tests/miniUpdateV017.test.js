'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const pub=path.resolve(__dirname,'../public'),read=n=>fs.readFileSync(path.join(pub,n),'utf8');
const {present}=require('../public/meeting-spotlight-v017.js');
const shell=read('one-desk.html'),nav=shell.match(/<nav id="primaryNav"[^>]*>([\s\S]*?)<\/nav>/)?.[1];

test('separate main nav entries preserve Jarvis and original agent messaging',()=>{
 assert.ok(nav);assert.equal((nav.match(/<a /g)||[]).length,8);
 for(const [route,label] of [['watchlist','Watchlist'],['agents','Agent Messenger'],['messenger','JARVIS'],['meeting','Hourly Meeting Room']]){
  assert.match(nav,new RegExp(`href="#${route}" data-view="${route}"`));assert.match(nav,new RegExp(label));
 }
 assert.match(shell,/id="view-agents"/);assert.match(shell,/id="view-messenger"/);
 assert.equal((shell.match(/id="messengerFrame"/g)||[]).length,1,'Never double-load the live chat iframe');
 assert.match(shell,/data-src="\/messaging\.html\?embed=one-desk"/);
 assert.match(read('one-desk-v840.js'),/agents:'messengerFrame'/);
 assert.match(read('one-desk-v840.js'),/hash==='agents'/);
 assert.match(read('one-desk-v800.js'),/agents:'Agent Messenger'/);
 assert.match(read('messaging.html'),/one-desk\.html#agents/);
 assert.match(read('messaging.js'),/\/api\/luna-messenger/);
});

test('existing boardroom layout and animations are preserved; optional overlays are additive',()=>{
 const room=read('hourly-meeting-room.html'),js=read('investment-committee-v60.js');
 for(const id of ['vOrbit','v63CenterAgenda','v63LiveScroll','vDirective','recommendedTopics','vRun','vToggle','vStages','vHistory'])assert.ok(room.includes(`id="${id}"`),id);
 for(const text of ['hourly-meetings-v59.css','investment-committee-v60.css','investment-committee-v60.js'])assert.ok(room.includes(text));
 assert.match(room,/meeting-spotlight-v017\.js/);assert.match(room,/meeting-spotlight-v017\.css/);
 assert.match(js,/od:committee-v60-observed/);
 assert.match(js,/paintStatus\(\);paintStages\(\);paintAgenda\(\);paintDecision\(\);paintLiveTranscript\(\);paintTranscript\(\);paintHistory\(\);/);
 assert.match(read('investment-committee-v60.css'),/hc-breathe/);
 assert.match(read('meeting-spotlight-v017.css'),/prefers-reduced-motion/);
 const overlay=read('meeting-spotlight-v017.js');
 assert.doesNotMatch(overlay,/\/api\/|\/run\b|\/control\b|eval\(|innerHTML\s*=/,'Spotlight must never dispatch model calls or inject HTML');
});

test('research recommendation uses only source-backed approved dossier',()=>{
 const s={enabled:true,agenda:[{id:'fixed',symbol:'BTC',question:'Manual topic'},{id:'opp-42',symbol:'ETH',question:'Review current sourced liquidity'}],pipeline:{next:'opp-42'}};
 let p=present(s,null,-1);
 assert.match(p.topic,/ETH · Review current sourced liquidity/);assert.match(p.topicMeta,/approved/i);
 assert.equal(p.speech,'');
 p=present({...s,pipeline:{next:null}},null,-1);
 assert.match(p.topic,/No approved research dossier/);assert.match(p.topicMeta,/skips/);
 assert.match(p.stage,/Awaiting an approved/);
});

test('real visible drafts are labelled unverified and completed replies are distinct',()=>{
 const meeting={id:'m1',status:'running',phase:'adversarial',participants:['Sophia','Victor'],turns:[
  {name:'Sophia',status:'complete',text:'Observed source-backed assessment.',phase:'independent'},
  {name:'Victor',status:'running',draftText:'Live draft, subject to authentication',phase:'adversarial'}
 ]};
 const s={enabled:true,running:true,agenda:[],pipeline:{next:null}};
 let p=present(s,meeting,-1);
 assert.equal(p.speaker,'Victor');assert.equal(p.provisional,true);assert.equal(p.active,true);
 assert.match(p.speech,/subject to authentication/);assert.match(p.stage,/1\/2 authenticated replies/);
 p=present(s,meeting,0);assert.equal(p.speaker,'Sophia');assert.equal(p.provisional,false);
 p=present(s,{...meeting,status:'complete'},1);assert.equal(p.archived,true);assert.equal(p.active,false);
 p=present(s,{...meeting,turns:[{name:'Victor',status:'running',text:'private not verified'}]},-1);
 assert.equal(p.speech,'','Do not present unverified text field as live draft');
 p=present({enabled:false,running:false,agenda:[],pipeline:{next:null}},null,-1);
 assert.match(p.stage,/Schedule paused/);assert.equal(p.speech,'');
});

test('new and preserved scripts parse without syntax errors',()=>{
 for(const f of ['one-desk-v800.js','one-desk-v840.js','one-desk-jarvis-v016.js','meeting-spotlight-v017.js','investment-committee-v60.js'])new vm.Script(read(f),{filename:f});
});
