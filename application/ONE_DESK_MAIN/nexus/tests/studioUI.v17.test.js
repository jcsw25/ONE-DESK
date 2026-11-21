'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const publicDir=path.resolve(__dirname,'../public');
const read=name=>fs.readFileSync(path.join(publicDir,name),'utf8');
test('premium Studio pages exist, have scripts and present full app workspaces',()=>{
 for(const [page,css,js] of [
  ['mission-control.html','studio.css','studio.js'],
  ['community.html','community-studio.css','community-studio.js'],
  ['strategy-lab.html','strategy-lab.css','strategy-lab.js']
 ]){
  const content=read(page);assert.match(content,/<!doctype html>/i);assert(content.includes('/'+css),`${page}: CSS link`);assert(content.includes('/'+js),`${page}: JS link`);
  assert(fs.statSync(path.join(publicDir,css)).size>3000);assert(fs.statSync(path.join(publicDir,js)).size>4000);
 }
 assert.match(read('mission-control.html'),/strategy-lab\.html/);
 assert.match(read('mission-control.html'),/community\.html/);
 assert.match(read('mission-control.html'),/mission-control-classic\.html/);
 assert(fs.existsSync(path.join(publicDir,'mission-control-classic.html')));
});
test('visible top-level Studio links resolve to shipped local pages',()=>{
 for(const name of ['mission-control.html','community.html','strategy-lab.html']){
  const html=read(name);const pages=[...html.matchAll(/href="\/(?!api\/)([^"#?]+\.html)(?:#[^"]*)?"/g)].map(x=>x[1]);
  for(const target of pages)assert(fs.existsSync(path.join(publicDir,target)),`${name} links to missing ${target}`);
 }
});
test('no fake agent introductions in delivered UI and no Hale in public community queue',()=>{
 const page=read('community.html'),client=read('community-studio.js'),server=fs.readFileSync(path.resolve(__dirname,'../socialHub.js'),'utf8');
 assert.match(page,/Start introductions/);assert.match(client,/hermes-observed/);assert.match(server,/introDone/);assert.match(server,/allow_standard_hermes_profile|chatAvailable/);
 assert.match(server,/safeResearchOnly:true/);assert.match(server,/intro.*job.kind|'intro'/);
 assert(!page.includes('I am Rachel, your CIO!'));assert(!page.includes('fake agent post'));
});
