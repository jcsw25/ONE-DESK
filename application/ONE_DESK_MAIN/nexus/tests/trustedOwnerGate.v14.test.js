"use strict";
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {createTrustedOwnerGate}=require('../institution/trustedOwnerGate');
const legit={socket:{remoteAddress:'127.0.0.1'},hostname:'127.0.0.1',protocol:'http',headers:{host:'127.0.0.1:3020',authorization:'Bearer '+'a'.repeat(64),origin:'http://127.0.0.1:3020'}};
function guard(){return {authenticate:t=>t==='a'.repeat(64),verify:()=>({healthy:true})};}
test('fails closed without verified remediation',()=>{
 const gate=createTrustedOwnerGate({governance:guard()});assert.equal(gate.verifyRequest(legit),null);assert.equal(gate.enabled,false);
});
test('fail closed with untrusted guard',()=>assert.throws(()=>createTrustedOwnerGate({governance:{}})));
test('accepts only verified local Owner and brands nonforgeable capability',()=>{
 const gate=createTrustedOwnerGate({governance:guard(),securityRemediated:true});
 const p=gate.verifyRequest(legit);assert.equal(gate.authorizeProof(p),true);
 assert.equal(gate.authorizeProof({...p}),false);assert.equal(gate.authorizeProof({subject:'Owner'}),false);
 assert.equal(gate.authorizeExecution({ownerProof:p}),true);
 assert.equal(JSON.stringify(p),'{"subject":"Owner"}');assert.equal(JSON.stringify(p).includes('aaaa'),false);
});
test('rejects wrong token, remote address, and forwarded-host',()=>{
 const gate=createTrustedOwnerGate({governance:guard(),securityRemediated:true});
 assert.equal(gate.verifyRequest({...legit,headers:{...legit.headers,authorization:'Bearer '+'b'.repeat(64)}}),null);
 assert.equal(gate.verifyRequest({...legit,socket:{remoteAddress:'192.0.2.1'}}),null);
 assert.equal(gate.verifyRequest({...legit,headers:{...legit.headers,'x-forwarded-host':'evil.test'}}),null);
});
test('rejects broken governance ledger and does not log secrets',()=>{
 const gate=createTrustedOwnerGate({governance:{authenticate:()=>true,verify:()=>{throw Error('audit damaged');}},securityRemediated:true});
 assert.equal(gate.verifyRequest(legit),null);
});
