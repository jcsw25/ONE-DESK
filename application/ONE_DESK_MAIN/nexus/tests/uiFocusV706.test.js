'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const pub=path.join(__dirname,'..','public');
const read=name=>fs.readFileSync(path.join(pub,name),'utf8');
const routes=['mission-control.html','institutional-intelligence-v70.html','hourly-meeting-room.html','institutional-execution-v705.html','derivatives-terminal-v704.html','messaging.html','community.html','integration-center.html'];
test('all eight primary destinations exist and every primary page loads v706 CSS and JS',()=>{
 for(const page of routes){const html=read(page);assert.match(html,/core-ui-v706\.css\?v=706/);assert.match(html,/core-ui-v706\.js\?v=706/);assert.ok(fs.existsSync(path.join(pub,page)),page);}
 const home=read('mission-control.html');
 for(const page of routes) assert.ok(home.includes('href="/'+page+'"'),`missing ${page}`);
});
test('main dashboard has fewer core links and retains all live controller node IDs',()=>{
 const h=read('mission-control.html');const primary=h.match(/<nav class="menu" aria-label="Core workspaces">([\s\S]*?)<\/nav>/)[1];
 assert.equal((primary.match(/class="nav-item/g)||[]).length,8);
 for(const id of ['navChatCount','metricHermes','metricWork','metricIntros','metricPosts','agentPreview','recentPosts','priorityItems','serviceHermes','refreshStatus','marketTape'])assert.ok(h.includes('id="'+id+'"'),id);
 assert.doesNotMatch(h,/style="position:fixed;right:15px;bottom:15px/);
 assert.match(read('core-ui-v706.css'),/\.card\.evidence\{display:none/);
});
test('unused or duplicated workspaces are discoverable under optional advanced archive, not deleted',()=>{
 const h=read('mission-control.html');
 assert.match(h,/<summary>Advanced &amp; archives<\/summary>/);
 for(const f of ['trading-terminal-v691.html','grey-performance-v69.html','strategy-lab.html','trade-integrity-v703.html'])assert.ok(h.includes('href="/'+f+'"')&&fs.existsSync(path.join(pub,f)),f);
});
test('core trading, meeting, messaging and Hermes controls remain connected to existing controllers',()=>{
 for(const [f,ids] of [
  ['institutional-execution-v705.html',['create','review','paper','reconcile','refresh','meeting','mode','auditDetail','readiness','performance']],
  ['derivatives-terminal-v704.html',['candles','volume','orderForm','place','audit','observe','positions','orders']],
  ['messaging.html',['msgForm','msgSend','msgText','msgContactList','msgNewGroup','msgMessages']],
  ['institutional-intelligence-v70.html',['startMeeting','meetingPicker','executionMonitor','retryFailed','resumeMeeting','forecastRows']],
  ['hourly-meeting-room.html',['vRun','vRefresh','vDirective','recommendedTopics','vToggle']],
  ['trading-terminal-v691.html',['runAgents','orderLeverage','priceCanvas','asks','bids','orderForm']]
 ]){const html=read(f);for(const id of ids)assert.ok(html.includes('id="'+id+'"'),`${f}: ${id}`);}
});
test('v705 button lifecycle restores controls after an unsuccessful action and handles absent Mode B status',async()=>{
 const allIds=['toast','spotCash','spotDetail','perpCash','perpDetail','ledger','ledgerDetail','readiness','performance','candidates','candidateTotal','selectedStatus','selectedInfo','auditDetail','review','paper','reconcile','export','refresh','perfRefresh','create','meeting','mode','probeMarket','state'];
 class Elem{constructor(){this.disabled=false;this.textContent='';this.value='';this.listeners={};this.children=[];this.classList={toggle(){}};}addEventListener(k,f){this.listeners[k]=f;}replaceChildren(...nodes){this.children=nodes;}append(...nodes){this.children.push(...nodes);}}
 const nodes=Object.fromEntries(allIds.map(x=>{const el=new Elem();el.id=x;return [x,el];}));nodes.meeting.value='';nodes.mode.value='MODE_B_DERIVATIVES';
 let statusCalls=0;
 const context={
  document:{getElementById:id=>nodes[id]||null,createElement:tag=>new Elem(),visibilityState:'hidden'},
  window:{addEventListener(){}},
  fetch:async u=>{if(u==='/api/v705/status'){statusCalls++;return {ok:true,json:async()=>({readiness:{account:{status:'DEGRADED'}},accounts:{modeA:{balanceUsd:100000,enabled:false,equityUsd:100000}},candidates:[]})};}
    if(u==='/api/v705/performance')return {ok:true,json:async()=>({research:{forecastTotal:0,settled:0},decisionQuality:{candidates:0}})};
    return {ok:false,status:404,json:async()=>({error:'EXPECTED_OFFLINE_FAILURE'})};},
  setInterval:()=>1,clearInterval(){},setTimeout(){},Blob:function(){},URL:{},console
 };
 vm.runInNewContext(read('institutional-execution-v705.js'),context);
 await new Promise(resolve=>setTimeout(resolve,30));
 assert.equal(nodes.perpCash.textContent,'—');assert.equal(nodes.ledger.textContent,'UNVERIFIED');
 assert.equal(nodes.create.disabled,false);assert.equal(nodes.refresh.disabled,false);
 const cb=nodes.create.listeners.click;assert.equal(typeof cb,'function');
 await cb();await new Promise(resolve=>setTimeout(resolve,10));
 assert.equal(nodes.create.disabled,false,'Create must be usable again after validation error');
 assert.match(nodes.toast.textContent,/Enter a completed committee meeting ID/);
 assert.ok(statusCalls>=2,'UI should reconcile after action');
});
