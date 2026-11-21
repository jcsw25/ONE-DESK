'use strict';
const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const path=require('node:path');
const pub=path.resolve(__dirname,'../public');
const read=name=>fs.readFileSync(path.join(pub,name),'utf8');
test('Stage 4.5 shared shell is wired to Workbench, Market Desk, Council, Research, Data, Evidence and Owner Requests',()=>{
 for(const name of ['investments.html','desk.html','forum.html','research.html','pipeline.html','knowledge.html','requests.html']){
  const content=read(name);
  assert.match(content,/href="\/solar-shell\.css"/);
  assert.match(content,/src="\/solar-shell\.js"/);
 }
 const shell=read('solar-shell.js');
 assert.match(shell,/mission-control\.html#security/);
 assert.match(shell,/st-unified-nav/);
 assert.match(shell,/No real trade execution/);
 assert.doesNotMatch(shell,/localStorage|sessionStorage|fetch\(/);
});
test('Redesigned financial/data pages retain IDs required by existing controllers',()=>{
 for(const [page,ids] of Object.entries({
  'investments.html':['asset','status','metrics','graph','performance','token','cards'],
  'pipeline.html':['sources','briefs','optional','token','config','load-config','save-config','config-status','status'],
  'knowledge.html':['actions','read','url','margin','days','documents','status','stress-result','catalog','access','search','records'],
  'forum.html':['threads','new-thread','participants','messages','compose','message'],
  'desk.html':['agents','chart','ticker'],
  'research.html':['workspace','curve']
 })){
   const html=read(page);
   for(const id of ids)assert.match(html,new RegExp(`id="${id}"`),`${page}: ${id}`);
 }
});
test('Profile dialog keeps privacy limits, accessible tabs and mission-to-profile deep link',()=>{
 const profiles=read('meetings.js');
 for(const text of ['st-profile-tabs','aria-selected','role\',\'tabpanel','solar-open-profile','new URLSearchParams','Owner-only conduct details'])assert.ok(profiles.includes(text),text);
 const mission=read('mission-control.js');assert.match(mission,/desk\.html\?agent=/);assert.match(mission,/encodeURIComponent\(a\.name\)/);
});
