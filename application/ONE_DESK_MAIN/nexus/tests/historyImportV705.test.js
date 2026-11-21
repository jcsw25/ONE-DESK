'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const importer=require('../../scripts/import-v705-history');const {create}=require('../derivativesPaperV704');const feed=require('../derivativesMarketV704');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function fixture(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v705-copy-'));t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));return dir;}
test('read-only validation of existing v704 derivatives paper ledger leaves file bytes unchanged',t=>{
 const dir=fixture(t),file=path.join(dir,'perp.json'),now=Date.now(),paper=create({file,now:()=>now});paper.control(true);
 const snap=feed.validateSnapshot([{universe:[{name:'BTC',szDecimals:4,maxLeverage:40}]},[{markPx:'100',oraclePx:'100.01',funding:'0.000012',openInterest:'10',dayNtlVlm:'15000'}]],
  {coin:'BTC',time:now-1000,levels:[[{px:'99.9',sz:'1000'}],[{px:'100.1',sz:'1000'}]]},'BTC',now);
 paper.submit({symbol:'BTC',side:'LONG',type:'MARKET',notionalUsd:1000,leverage:5,stopPct:1,takePct:2,clientOrderId:'import-fixture-order-001'},snap);
 const before=sha(fs.readFileSync(file));const x=importer.inspectPerpLedger(file);assert.equal(x.readOnly,true);assert.equal(x.balanceUsd,paper.summary().balanceUsd);assert.equal(x.orders,1);assert.equal(sha(fs.readFileSync(file)),before);
});
test('import preflight rejects tampered derivatives event and altered cash without rewriting evidence',t=>{
 const dir=fixture(t),file=path.join(dir,'ledger.json'),paper=create({file});paper.control(true);const raw=JSON.parse(fs.readFileSync(file));raw.balanceUsd=123;fs.writeFileSync(file,JSON.stringify(raw));const hash=sha(fs.readFileSync(file));assert.throws(()=>importer.inspectPerpLedger(file),/BALANCE_REPLAY|STATE_DIGEST/);assert.equal(hash,sha(fs.readFileSync(file)));
});
test('nonexistent source lifecycle is reported missing without manufacturing it',t=>{
 const dir=fixture(t),p=path.join(dir,'missing.json');assert.deepEqual(importer.inspectLifecycle(p),{exists:false});assert(!fs.existsSync(p));
});
