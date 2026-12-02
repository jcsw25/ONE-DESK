'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {findIssuer}=require('../institution/listedCompanyGD05');
const entries=['rigetti computing','example robotics','example'].map(name=>({name,exchange:'NASDAQ'}));
test('recognizes issuer in the reported lowercase meeting question',()=>{
 assert.deepEqual(findIssuer(entries,'How will rigetti computing perform?'),[entries[0]]);
});
test('preserves exact names and avoids guessing in comparisons or partial-word matches',()=>{
 assert.deepEqual(findIssuer(entries,'Example'),[entries[2]]);
 assert.deepEqual(findIssuer(entries,'Compare Rigetti Computing and Example Robotics'),[]);
 assert.deepEqual(findIssuer(entries,'How will frigetti computing perform?'),[]);
});
