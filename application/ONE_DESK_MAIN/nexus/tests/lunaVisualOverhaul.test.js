'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const publicDir = path.resolve(__dirname, '../public');
const html = name => fs.readFileSync(path.join(publicDir,name),'utf8');

test('Luna Desk v8 root opens ONE DESK and preserves previous Mission Control', () => {
  const server = fs.readFileSync(path.resolve(__dirname,'../server.js'),'utf8');
  assert.match(server,/app\.get\('\/',[^\n]*response\.redirect\(302, '\/one-desk\.html'\)/);
  assert.match(html('index.html'),/mission-control\.html/);
  assert.match(html('one-desk.html'),/Command Center/);
});

test('current Mission Control uses live data/status panels and no fake financial returns', () => {
 const page=html('mission-control.html');
 for(const id of ['marketTape','serviceHermes','serviceCalls','serviceData','priorityItems','agentPreview','recentPosts','systemNote'])
  assert.match(page,new RegExp(`id="${id}"`),`missing ${id}`);
 assert.match(page,/System status/i);
 assert.doesNotMatch(page,/\+9\.4%|\+4\.1%|All agents active/);
});

test('Mission Control desktop named grid is rectangular and uses twelve columns', () => {
  const css=html('mission-control.css');
  const block=css.match(/\.st-command-grid\{[^}]*grid-template-areas:([^;]+);gap:/);
  assert.ok(block,'Grid areas declaration exists');
  const rows=[...block[1].matchAll(/'([^']+)'/g)].map(m=>m[1].trim().split(/\s+/));
  assert.equal(rows.length,4);
  rows.forEach(row=>assert.equal(row.length,12));
  const areas=new Set(rows.flat());
  for(const name of ['focus','feeds','live','evidence','outcomes','flow','team','govern','board'])assert.ok(areas.has(name));
  for(const name of areas){
    const points=[];
    rows.forEach((row,r)=>row.forEach((v,c)=>{if(v===name)points.push([r,c]);}));
    const minr=Math.min(...points.map(x=>x[0])),maxr=Math.max(...points.map(x=>x[0]));
    const minc=Math.min(...points.map(x=>x[1])),maxc=Math.max(...points.map(x=>x[1]));
    for(let r=minr;r<=maxr;r++)for(let c=minc;c<=maxc;c++)assert.equal(rows[r][c],name,`Non-rectangular ${name}`);
  }
});

test('All core research views load the unified Luna Desk platform sheet', () => {
  for(const page of ['investments','desk','forum','research','pipeline','knowledge','requests']) {
    assert.match(html(page+'.html'),/href="\/luna-platform\.css"/,`${page} not unified`);
  }
  assert.match(html('solar-shell.js'),/st-unified-nav/);
});

test('current canonical Hermes launcher refuses an occupied port and opens ONE DESK', () => {
 const root=path.resolve(__dirname,'../..');
 const startup=fs.readFileSync(path.join(root,'START_LUNADESK_HERMES.bat'),'utf8');
 const delegates=fs.readFileSync(path.join(root,'START_LUNA_DESK.bat'),'utf8');
 assert.match(startup,/Get-NetTCPConnection -LocalPort 3020/);
 assert.match(startup,/http:\/\/127\.0\.0\.1:3020\/one-desk\.html/);
 assert.match(delegates,/call.*START_ONE_DESK_V800\.bat/i);
});
