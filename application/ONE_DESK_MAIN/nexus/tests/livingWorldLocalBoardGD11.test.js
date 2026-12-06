'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const local=require('../institution/world/local-board');
const {create,exportTranscript}=require('../institution/investmentCommitteeV60');
test('Local recovery excludes remote weights and rejects missing, partial or substituted model output',async t=>{
 const real=global.fetch;t.after(()=>{global.fetch=real;});
 let mode='remote';const model='local-chat:7b';
 global.fetch=async url=>({ok:true,json:async()=>url.endsWith('/tags')?{models:[{name:model},{name:'paid:cloud',remote_host:'elsewhere'}]}:url.endsWith('/show')?
  {model_info:{'general.parameter_count':12},...(mode==='remote'?{remote_host:'outside'}:{})}:{model:mode==='substitute'?'different':model,done:true,done_reason:mode==='clipped'?'length':'stop',message:{content:JSON.stringify({floor:'The filing documents a release date only.'})},prompt_eval_count:34,eval_count:16}});
 assert.deepEqual(await local.models(),[model]);await assert.rejects(local.verifyInstalled(model),/local model weights/);
 mode='ready';await local.verifyInstalled(model);const events=[];await local.respond(model,'Chairman','Evidence',e=>events.push(e),{rebuttal:true});
 assert.equal(events.at(-1).message.status,'complete');assert.match(events.at(-1).message.content,/^FLOOR: The filing/);assert.equal(events[1].receipt.promptTokens,34);
 for(mode of ['clipped','substitute'])await assert.rejects(local.respond(model,'Dimon','Evidence',()=>{}),/complete response/);
});
test('A local recovery cannot invent a meeting or recover an ordinary paper order',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'local-board-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const svc=create({directory:dir,autoTimer:false});
 await assert.rejects(svc.run({manual:true,debate:true,paperSymbol:'BTC',resumeLocal:{id:'missing',model:'irrelevant'}}),/blocked eight-member/);
 await assert.rejects(svc.reviseClosing('missing'),/not eligible/);
 assert.equal(svc.status().recent.length,0);
});
test('Published exports preserve an initial closing contribution as well as the local revised one',()=>{
 const row={id:'test',createdAt:1,status:'complete',agenda:{},participants:['Dimon'],localRecovery:{model:'local',originalAttempts:[{}],previousError:'gateway stopped'},turns:[{name:'Dimon',order:2,text:'Second',status:'complete',messageId:'receipt2'}],closingRevisions:[{name:'Dimon',order:1,text:'First',status:'complete',messageId:'receipt1'}],rebuttals:[]};
 const report=JSON.parse(exportTranscript(row,'json'));assert.equal(report.provider,'Ollama on this PC');assert.equal(report.recovery.previousAttempts,1);assert.deepEqual(report.turns.map(t=>t.visibleResponse),['First','Second']);
});
