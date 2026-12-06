'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {findIssuer}=require('../institution/listedCompanyGD05');
const entries=['rigetti computing','example robotics','example'].map(name=>({name,exchange:'NASDAQ'}));
test('SIMBA is resolved from its operator disclosure and a guessed ticker cannot substitute for it',async()=>{
 const {operatorReference}=require('../institution/listedCompanyGD05');
 const disclosure=body=>async()=>Response.json({article:{updated_at:'2026-07-07T18:32:48Z',body}});
 const row=await operatorReference('Research SIMBA Telecom (TUAS)',disclosure('<p>SIMBA Telecom is the primary business entity of Tuas Limited (<strong>ASX:TUA</strong>).</p>'));
 assert.equal(row.symbol,'TUA');assert.equal(row.exchange,'ASX');assert.equal(row.name,'Tuas Limited');
 await assert.rejects(operatorReference('SIMBA Telecom',disclosure('Speculation about a ticker.')),/does not establish/);
 assert.equal(await operatorReference('TUAS',()=>{throw Error('Ambiguous name triggered the provider');}),null);
});
test('recognizes issuer in the reported lowercase meeting question',()=>{
 assert.deepEqual(findIssuer(entries,'How will rigetti computing perform?'),[entries[0]]);
});
test('preserves exact names and avoids guessing in comparisons or partial-word matches',()=>{
 assert.deepEqual(findIssuer(entries,'Example'),[entries[2]]);
 assert.deepEqual(findIssuer(entries,'Compare Rigetti Computing and Example Robotics'),[]);
 assert.deepEqual(findIssuer(entries,'How will frigetti computing perform?'),[]);
});
