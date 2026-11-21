'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),{errors}=require('../boardValidation');
test('contradictory arithmetic direction is rejected without changing investment opinions',()=>{assert.equal(errors({text:'A price increase from 70.18 to 69.94.'}).length,1);assert.equal(errors({text:'A decrease from 70.18 to 69.94.'}).length,0);assert.equal(errors({text:'A decline from 1,000 to 1,100.'}).length,1);});
test('Ada must assign actual work or identify a blocker',()=>{const c={agentName:'Ada',assignedTask:{id:'a'}};assert.equal(errors({text:'More research needed',taskUpdate:{status:'in_progress'}},c).length,1);assert.equal(errors({text:'No feed',taskUpdate:{status:'blocked',blocker:'Feed unavailable'}},c).length,0);});
