'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {inspect,local,attach}=require('../institution/step5Readiness');
function req(extra={}){return {socket:{remoteAddress:'127.0.0.1'},hostname:'127.0.0.1',protocol:'http',headers:{host:'127.0.0.1:3020'},...extra};}
function res(){return {headers:{},code:200,setHeader(k,v){this.headers[k]=v;return this;},status(n){this.code=n;return this;},json(x){this.payload=x;return this;},sendStatus(n){this.code=n;return this;}};}
test('preflight preserves 14 legacy seats and validates 29 institution seats',()=>{
 const s=inspect();
 assert.equal(s.legacySeats,14);assert.equal(s.institutionalSeats,29);assert.equal(s.ordinaryMessagingSeats,28);
 assert.equal(s.checks.legacyNamespacePreserved,true);assert.equal(s.checks.institutionalDirectoryValid,true);
 assert.equal(s.checks.distinctIdentityNamespaces,true);assert.equal(s.checks.pilotRolesAvailable,true);assert.equal(s.checks.haleIsolated,true);
});
test('preflight does not claim unimplemented delegation',()=>{
 const s=inspect({hermesEnabled:true});assert.equal(s.checks.HermesMessagingConfigured,true);
 for(const name of ['readyForLiveAgentDelegation','liveDispatch','ownerApprovalWriteEnabled','agentProposeWriteEnabled','researchHandoffWriteEnabled','autoRetry','legacyQueueMutated'])assert.equal(s[name],false,name);
 for(const name of ['authenticatedRachelOriginVerified','ownerCredentialsRotatedAndVerified','signedApprovalsWired','internalTaskChannelWired','realHermesTaskAdmissionVerified','sigmaHandoffAdmissionVerified','windowsEndToEndPilotVerified'])assert.equal(s.checks[name],false,name);
 assert.equal(s.trading,'OFF');
});
test('Hermes environment flag absent reports not configured, not error',()=>{
 assert.equal(inspect().checks.HermesMessagingConfigured,false);
});
test('legacy count mismatch is visible and does not silently map names',()=>{
 const s=inspect({legacyProfiles:[{name:'Elon'}]});assert.equal(s.checks.legacyNamespacePreserved,false);assert.equal(s.readyForLiveAgentDelegation,false);
});
test('institutional role missing reports directory failure',()=>{
 const s=inspect({institutionalRoster:require('../institution/contextBuilder').roster.filter(r=>r.agentId!=='alpha')});
 assert.equal(s.checks.institutionalDirectoryValid,false);assert.equal(s.checks.pilotRolesAvailable,false);
});
test('local exact loopback IPv4 allowed',()=>assert.equal(local(req()),true));
test('local exact loopback IPv6 allowed',()=>assert.equal(local(req({socket:{remoteAddress:'::1'},hostname:'[::1]',headers:{host:'[::1]:3020',origin:'http://[::1]:3020'}})),true));
test('nonlocal network address refused',()=>assert.equal(local(req({socket:{remoteAddress:'192.168.1.2'}})),false));
test('host header injection and loopback hostname trick refused',()=>{
 assert.equal(local(req({headers:{host:'127.0.0.1.evil:3020'}})),false);
 assert.equal(local(req({headers:{host:'127.0.0.1:3020', 'x-forwarded-host':'evil.example'}})),false);
 assert.equal(local(req({hostname:'localhost.evil'})),false);
});
test('cross origin request refused',()=>assert.equal(local(req({headers:{host:'127.0.0.1:3020',origin:'http://evil.example'}})),false));
test('read-only route integrates with Express-style app and shows disabled actions',()=>{
 const routes={};const fake={get(u,fn){routes[u]=fn;}};
 const mounted=attach(fake,{env:{LUNA_HERMES_PROBE:'1'}});
 assert.equal(mounted.liveDispatch,false);
 const r=res();routes['/api/institution/v14/preflight'](req(),r);
 assert.equal(r.code,200);assert.equal(r.payload.institutionalSeats,29);assert.equal(r.payload.liveDispatch,false);
 assert.equal(r.payload.checks.HermesMessagingConfigured,true);
 assert.equal(r.headers['Cache-Control'],'no-store');
});
test('read-only route rejects remote request before any work',()=>{
 const routes={};attach({get(u,fn){routes[u]=fn;}});const r=res();routes['/api/institution/v14/preflight'](req({socket:{remoteAddress:'10.0.0.3'}}),r);assert.equal(r.code,403);assert.equal(r.payload,undefined);
});
test('no state writing or network calls in preflight module',()=>{
 const src=fs.readFileSync(path.join(__dirname,'..','institution','step5Readiness.js'),'utf8');
 for(const term of ['fetch(','fs.write','https.request','converse(','\.owner'])assert.equal(src.includes(term),false,term);
});

test('malformed legacy data cannot crash readiness endpoint',()=>{const s=inspect({legacyProfiles:null});assert.equal(s.checks.legacyNamespacePreserved,false);assert.equal(s.readyForLiveAgentDelegation,false);});
