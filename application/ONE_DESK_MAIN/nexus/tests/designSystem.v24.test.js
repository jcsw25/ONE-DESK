'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const pub=path.resolve(__dirname,'../public');
const read=f=>fs.readFileSync(path.join(pub,f),'utf8');
const pages=['mission-control.html','messaging.html','community.html','trading-desk.html','quant-team.html','strategy-lab.html','integration-center.html','research-ops.html'];
test('historical v24 design remains preserved, and ONE DESK 8.4 consistently overrides Messenger on active route',()=>{
 const css=read('luna-design-v24.css');
 assert.match(css,/--ld-bg:#0a0e13/);assert.match(css,/prefers-reduced-motion/);assert.match(css,/focus-visible/);
 assert.match(css,/@media\(max-width:760px\)/);
 for(const f of pages){const html=read(f);assert.match(html,/data-luna-ui="v24"/);assert.match(html,/href="\/luna-design-v24\.css\?v=24"/);const styles=[...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)].map(match=>match[0]);
   assert.match(styles.at(-1),/institution-gd10\.css/,'The cumulative institutional theme loads last on '+f);
   if(html.includes('one-desk-embedded-v840.css')) assert(html.indexOf('luna-design-v24.css')<html.indexOf('one-desk-embedded-v840.css'));
 }
});
test('Mission Control retains core services and keeps non-primary workspaces available via More tools',()=>{
 const html=read('mission-control.html');
 for(const u of ['/messaging.html','/trading-desk.html','/strategy-lab.html','/community.html','/integration-center.html','/requests.html','/mission-control-classic.html'])assert(html.includes(u),u);
 assert.match(html,/<details class="sidebar-extras">/);assert.doesNotMatch(html,/class="card workspaces"/);
 for(const id of ['metricHermes','metricIntros','metricWork','metricPosts','serviceCalls','serviceHermes','recentPosts','navChatCount'])assert(html.includes(`id="${id}"`),id);
});
test('Messenger retains all real conversation hooks, saved groups and controls',()=>{
 const html=read('messaging.html');
 for(const id of ['msgContactList','msgMessages','msgText','msgSend','msgNewGroup','msgGroupMembers','msgGroupSave','msgCheckinOpen','msgCheckinEnable','msgModelState','msgSync','msgFileInput','msgForm'])assert(html.includes(`id="${id}"`),id);
 assert(html.includes('messaging.js'));assert(html.includes('legacy archive')||html.includes('Legacy archive'));
});
test('Trading Desk keeps five-market content modules and paper-only execution gates',()=>{
 const html=read('trading-desk.html');
 for(const id of ['assetTabs','chartWrap','newsFeed','meridianReport','circuitReport','dossier','execution','readinessItems','paperEnabled','paperPositions'])assert(html.includes(`id="${id}"`),id);
 for(const id of ['charts','news','analysts'])assert(html.includes(`id="${id}"`),id);
 assert.match(html,/LIVE ORDERS OFF/);
});
test('no decorative UI text asserts live agent replies or broker execution',()=>{
 const trading=read('trading-desk.html'),messaging=read('messaging.html');
 assert.match(trading,/NO LIVE EXECUTION|LIVE ORDERS OFF/);
 assert.match(messaging,/Actual replies require an attached Hermes gateway/);
});
