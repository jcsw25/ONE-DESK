'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const pub=path.join(__dirname,'../public');
const read=name=>fs.readFileSync(path.join(pub,name),'utf8');
const html=read('one-desk.html');
const pageNames=['messaging.html','hourly-meeting-room.html','derivatives-terminal-v704.html'];

test('twenty grouped primary shortcuts including GD04-C Watchlist and fixed shared nav',()=>{
 const nav=html.match(/<nav id="primaryNav"[^>]*>([\s\S]*?)<\/nav>/)?.[1];assert.ok(nav);
 assert.equal((nav.match(/<a /g)||[]).length,21);
 for(const [name,href] of [['Command Center','#command'],['Research Committee','#research'],['Watchlist','#watchlist'],['Hourly Meeting Room','#meeting'],['Agent Messenger','#agents'],['JARVIS','#messenger'],['Hale','#hale'],['Community','#community'],['Trading Terminal','#trading']]){
  assert.ok(nav.includes(name));assert.ok(nav.includes(`href="${href}"`));
 }
 assert.match(nav,/Performance (?:&amp;|&) Learning/);assert.equal((nav.match(/class="nav-group"/g)||[]).length,5);assert.doesNotMatch(nav,/Legacy/);
 assert.equal((html.match(/id="primaryNav"/g)||[]).length,1);
});
test('research and meeting are two views of the same durable institution, not duplicate services',()=>{
 const research=html.indexOf('id="view-research"'),main=html.indexOf('id="researchMain"'),meeting=html.indexOf('id="researchMeeting"'),next=html.indexOf('id="view-messenger"');
 assert.ok(research>=0&&main>research&&meeting>main&&next>meeting);
 assert.equal((html.match(/id="researchRunForm"/g)||[]).length,1);
 assert.equal((html.match(/id="committeeFrame"/g)||[]).length,1);
 assert.match(html,/data-src="\/hourly-meeting-room\.html\?embed=one-desk"/);
 const js=read('one-desk-v800.js');assert.match(js,/view==='meeting'/);assert.match(js,/researchMain/);
});
test('existing actual Hermes meeting controls and schedule persist in mounted service',()=>{
 const room=read('hourly-meeting-room.html');const service=read('investment-committee-v60.js');
 for(const id of ['vRun','vToggle','vDirective','recommendedTopics','vHistory','v63LiveScroll','vRefresh'])assert.ok(room.includes(`id="${id}"`),id);
 for(const endpoint of ['\/status','\/meeting/','\/control','\/run'])assert.ok(service.includes(endpoint),endpoint);
 assert.ok(service.includes("BASE='/api/investment-committee-v60'"));
});
test('Messenger mounts existing backend and same agent identities, not synthetic message runtime',()=>{
 assert.match(html,/data-src="\/messaging\.html\?embed=one-desk"/);
 const messenger=read('messaging.html');for(const id of ['msgForm','msgContactList','msgMessages','msgText','msgSend'])assert.ok(messenger.includes(`id="${id}"`),id);
 assert.match(messenger,/messaging\.js/);assert.match(read('messaging.js'),/\/api\/luna-messenger/);
});
test('ONE DESK dark teal theme replaces the v8.4 light regression',()=>{
 assert.ok(html.indexOf('/one-desk-v840.css')>html.indexOf('/one-desk-v800.css'));
 const css=read('one-desk-v840.css');assert.match(css,/--od-teal:#50ddce/);assert.match(css,/--od-bg:#07141d/);assert.doesNotMatch(css,/color-scheme:light/);assert.match(css,/\.ld8 \.rail\{position:fixed/);
 assert.match(css,/\.ld8 \.nav a\.active/);assert.match(css,/@media\(max-width:900px\)/);
 assert.equal((html.match(/class="nav"/g)||[]).length,1);
});
test('approved slogans are removed from core command and research pages',()=>{
 assert.doesNotMatch(html,/One institution\.<br><em>One command center/);
 assert.doesNotMatch(html,/Evidence before conviction/);
 assert.match(html,/<h1 id="commandTitle">Command Center<\/h1>/);
 assert.match(html,/<h1 id="researchTitle">Research Committee<\/h1>/);
});
test('seven shortcuts share client-side routing and browser history',()=>{
 const js=read('one-desk-v800.js');for(const view of ['meeting','messenger','agents','community','trading','research','command'])assert.ok(js.includes(view));
 assert.match(js,/hashchange/);assert.match(js,/aria-current/);assert.match(js,/mobile-expanded/);
 assert.match(read('one-desk-v840.js'),/window\.addEventListener\('hashchange',sync\)/);
});
test('lazy meeting/messenger/community/trading frames each mount only once, no duplicate backend sessions',()=>{
 const js=read('one-desk-v840.js');assert.match(js,/const loaded=new Set\(\)/);assert.match(js,/loaded\.has\(key\)/);assert.match(js,/iframe\.src=src/);
 for(const frame of ['committeeFrame','messengerFrame','communityFrame','tradingFrame'])assert.match(html,new RegExp('id="'+frame+'"'));
});
test('primary retained routes enter unified shell while archival mode preserves full specialist interfaces',()=>{
 const entries=[['hourly-meeting-room.html','#meeting'],['messaging.html','#agents'],['derivatives-terminal-v704.html','#trading']];
 for(const [name,dest] of entries){const s=read(name);assert.ok(s.includes("!new URLSearchParams(location.search).has('embed')"));assert.ok(s.includes("!new URLSearchParams(location.search).has('archive')"));assert.ok(s.includes(`/one-desk.html${dest}`));assert.match(s,/one-desk-embedded-v840\.css/);}
});
test('secondary archived specialist tools use a strict allowlist and same shell',()=>{
 const js=read('one-desk-v840.js');assert.match(js,/const toolUrls=/);assert.match(js,/toolUrls\[id\]/);
 for(const id of ['execution','alpha','auditor','community'])assert.ok(js.includes(id));
 assert.ok(html.includes('id="view-tool"'));
});
test('backend approvals, paper engines and Hermes remain the existing services',()=>{
 const js=read('one-desk-v800.js');assert.match(js,/\/api\/v810\/workflows/);assert.match(js,/\/api\/v705\/candidates/);
 assert.match(read('investment-committee-v60.js'),/investment-committee-v60/);
 assert.match(read('derivatives-terminal-v704.html'),/id="orderForm"/);
 assert.doesNotMatch(read('one-desk-v840.js'),/\/api\//);
});
test('embedded pages do not show a competing legacy sidebar, direct same-origin route',()=>{
 const css=read('one-desk-embedded-v840.css');assert.match(css,/od840-embed :is\(\.st-header,\.st-sidebar/);assert.match(css,/\.od840-embed \.msg-inbox/);
 assert.match(css,/\.od840-embed \.hc-body/);assert.match(css,/\.od840-embed \.app/);
 for(const f of pageNames)assert.ok(read(f).includes('od840-embed'));
});
test('syntax of all replaced browser scripts',()=>{
 for(const f of ['one-desk-v800.js','one-desk-nav-v800.js','one-desk-v840.js','one-desk-autonomy-v830.js'])new vm.Script(read(f),{filename:f});
});

test('Community uses original backend, is primary, and direct visits route into ONE DESK',()=>{
 const community=read('community.html');
 assert.match(html,/data-src="\/community\.html\?embed=one-desk"/);
 assert.match(community,/community-studio\.js/);
 assert.match(community,/one-desk\.html#community/);
 assert.match(read('one-desk-v840.js'),/community:'communityFrame'/);
});
test('charcoal dashboard and amber accents apply to the shell and embedded workspaces',()=>{
 const main=read('one-desk-v840.css'),embedded=read('one-desk-embedded-v840.css'),evolution=read('one-desk-evolution-v850.css');
 assert.match(html,/name="theme-color" content="#202427"/);
 assert.match(main,/color-scheme:dark/);
 assert.match(embedded,/color-scheme:dark/);
 assert.match(embedded, /--msg-accent:#edb740/);
 assert.match(embedded, /--hc-gold:#edb740/);
 assert.doesNotMatch(main,/background:#fff/);
 assert.doesNotMatch(embedded,/background:#fff/);
 assert.doesNotMatch(evolution,/background:white/);
 for(const file of ['messaging.html','hourly-meeting-room.html','community.html','derivatives-terminal-v704.html'])assert.ok(read(file).includes('one-desk-embedded-v840.css?v=851'));
});
