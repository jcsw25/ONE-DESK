'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {create}=require('../institution/oneDeskV800');
function make({spot,perp,legacy=null,perpAudit=null,now=null}={}){
 const c={status(){return {agendas:[{id:'BTC'}],running:false,recent:[{id:'meet-1',status:'complete',createdAt:'2026-11-19T00:00:00Z'}]};}};
 const e={status(){return {candidates:[{id:'b1',mode:'MODE_B_DERIVATIVES',meetingId:'meet-1',market:'BTC',direction:'LONG',status:'RISK_APPROVED',createdAt:'2026-11-19T00:01:00Z'}]};}};
 const a={overview(){return {strategies:[],experiments:[],shadow:[]};}};
 const s={state(){return {actions:[],mandates:[],reviews:[]};}};
 const j={list(){return {jobs:[]};}};
 const sp={summary(){return spot||{balanceUsd:100000,paperEquityUsd:100000,positions:[],orders:[],enabled:true,events:[]};}};
 const dp={summary(){return perp||{balanceUsd:100000,paperEquityUsd:100000,positions:[],orders:[],enabled:true,events:[]};},audit(){return perpAudit||{reconciliation:{status:'RECONCILED'}};}};
 const le=legacy?{summary(){return legacy;}}:null;
 return create({committee:c,execution:e,legacyExecution:le,supervisor:s,alpha:a,agents:j,paperSpot:sp,paperPerp:dp,now:now||(()=>Date.parse('2026-11-19T00:20:00Z'))}).snapshot();
}
test('invalid missing equity fails closed instead of showing a ready green account',()=>{const v=make({spot:{balanceUsd:100000,positions:[],orders:[],enabled:true}});assert.equal(v.accounts[0].status,'BLOCKED');assert.match(v.accounts[0].error,/INVALID_FINANCIAL/);assert(v.attention.some(a=>a.label.includes('Mode A')));});
test('invalid missing order or position arrays fail closed instead of raising summary error',()=>{const v=make({perp:{balanceUsd:100000,equityUsd:100000,positions:[]}});assert.equal(v.accounts[1].status,'BLOCKED');assert.equal(v.accounts[0].status,'READY');});
test('account origins are not assumed manual when old journal lost original provenance',()=>{const v=make({spot:{balanceUsd:100000,paperEquityUsd:100000,positions:[{id:'historic',symbol:'BTC',orderId:'unavailable'}],orders:[]}});assert.equal(v.accounts[0].positions[0].origin,'UNVERIFIED_ORIGIN');});
test('both explicit recorded manual and verified research-linked trades retain source',()=>{const v=make({spot:{balanceUsd:100000,paperEquityUsd:100000,positions:[{id:'owner',orderId:'o1'},{id:'reviewed',researchLink:{candidateId:'c'}}],orders:[{id:'o1',source:'OWNER_MANUAL'}]}});assert.deepEqual(v.accounts[0].positions.map(p=>p.origin),['OWNER_MANUAL','INSTITUTIONAL_AGENT']);});
test('Mode A and B candidates both appear independently and with true account modes',()=>{const v=make({legacy:{candidates:[{id:'a1',meetingId:'meet-1',symbol:'ETH',direction:'SHORT',status:'READY',createdAt:'2026-11-19T00:02:00Z'}]}});assert.equal(v.execution.candidates.length,2);assert.deepEqual(new Set(v.workflows.map(w=>w.account)),new Set(['MODE_A_SPOT','MODE_B_DERIVATIVES']));assert.equal(v.workflows.find(w=>w.id==='a1').symbol,'ETH');});
test('RISK_APPROVED is explicitly approved for review but not a recorded paper execution',()=>{const v=make();const w=v.workflows.find(w=>w.id==='b1');assert.equal(w.steps[2].status,'APPROVED_OR_RECORDED');assert.equal(w.steps[3].status,'NOT_CONFIRMED');});
test('financial activity shows ONLY real recorded fictional ledger events with account labels',()=>{const v=make({perp:{balanceUsd:99998,equityUsd:99998,orders:[],positions:[],events:[{id:'ev1',kind:'OPEN',at:'2026-11-19T00:03:00Z'}]}});const activity=v.activity.filter(x=>x.kind==='FICTIONAL_FINANCIAL_EVENT');assert.equal(activity.length,1);assert.match(activity[0].description,/MODE_B_DERIVATIVES · OPEN/);assert.equal(activity[0].id,'ev1');});
test('missing Mode A bridge is visible as UNVERIFIED, never silently READY',()=>{const v=make();assert.equal(v.checks.find(x=>x.name==='Mode A research candidates').status,'UNVERIFIED');});
test('mobile menu has actual visible control and expandable nav CSS rather than a dead toggle',()=>{const css=fs.readFileSync(path.join(__dirname,'../public/one-desk-v800.css'),'utf8');assert.match(css,/@media\(max-width:900px\)/);assert.match(css,/\.mobile-menu\{display:inline-flex/);assert.match(css,/#primaryNav\.mobile-expanded\{display:flex/);});
test('native specialist nav highlights actual URL and not impossible pathname/hash string compare',()=>{const src=fs.readFileSync(path.join(__dirname,'../public/one-desk-nav-v800.js'),'utf8');assert.match(src,/new URL\(url,location.origin\)\.pathname/);});

test('replayed ledger does not get green READY if displayed derivatives financial source is invalid',()=>{const v=make({perp:{balanceUsd:100000,equityUsd:100000,positions:[]}});assert.equal(v.checks.find(c=>c.name==='Mode B ledger replay').status,'BLOCKED');});

test('Windows launcher fails closed if npm ci fails, without parse-time ERRORLEVEL expansion',()=>{const bat=fs.readFileSync(path.join(__dirname,'../../START_ONE_DESK_V801.bat'),'utf8');assert.match(bat,/call npm ci --no-audit --no-fund\s+if errorlevel 1 \(popd & goto NO_DEPS\)/);assert.doesNotMatch(bat,/set INSTALL_RESULT=%errorlevel%/);});
