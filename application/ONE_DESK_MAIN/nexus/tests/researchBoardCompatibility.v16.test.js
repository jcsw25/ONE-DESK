'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),os=require('node:os'),fs=require('node:fs'),path=require('node:path');
const {create}=require('../collaboration/researchBoard');
test('recovered board adapter preserves source app contract without invented empirical work',async t=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'luna-quant-ledger-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const board=create({directory:dir});board.start();const snap=board.snapshot();assert.deepEqual(snap.pending,[]);assert.equal(snap.completedExperiments,0);assert.equal(snap.observedLiveBacktests,0);assert.deepEqual(snap.requiredReviews,[]);assert.equal(snap.trading,'OFF');
 await board.applyMeeting({id:'m1',agenda:[{id:'a1',title:'Evaluate volatility'}],summary:'Unverified research discussion',assignments:[{owner:'Quinn',question:'Test baseline'}]});
 assert.equal(board.snapshot().pending.length,1);assert.equal(board.snapshot().pending[0].status,'proposed_unverified');assert.equal(board.snapshot().completedExperiments,0);
 assert.throws(()=>board.artifact('nonexistent'),/unavailable/);
 const again=create({directory:dir});assert.equal(again.snapshot().pending.length,1);
});
