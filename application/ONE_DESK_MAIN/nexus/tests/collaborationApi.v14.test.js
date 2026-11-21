'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {create}=require('../institution/collaborationLedger');
const {createApi,PREFIX}=require('../institution/collaborationApi');
const mk=()=>fs.mkdtempSync(path.join(os.tmpdir(),'ld-step2-api-'));
const validProof={identityNamespace:'institution-v1.3',agentId:'rachel',attested:true,sessionId:'attested-session'};
const ownerProof={role:'Owner',verified:true};
const data=()=>({question:'Can a hypothetical cooling retrofit programme create measurable cash flow?',rationale:'Use a controlled synthetic dataset for a research pilot.',workstreams:[{agentId:'alpha',objective:'Draft a falsifiable hypothesis',acceptance:'List assumptions and negative controls'},{agentId:'sigma',objective:'Test the hypothesis independently',acceptance:'Publish reproducible sensitivity calculations'}]});
const ledgerOpts={authorizeProposer:({agentId,proof})=>agentId==='rachel'&&proof===validProof,authorizeOwner:proof=>proof===ownerProof};
function setup({enabled=true,signed=true,agent=true,owner=true,csrf=true}={}){
 const dir=mk();const ledger=create({directory:dir,...ledgerOpts});const events=[];
 const api=createApi({ledger,enabled,authenticateOwnerRequest:owner?()=>ownerProof:()=>null,resolveAgentPrincipal:agent?()=>validProof:()=>null,verifyCsrfRequest:()=>csrf,appendSignedIntent:()=>signed?{id:'signed-'+(events.push('attested'))}:null});
 const routes=new Map();api.attach({get:(path,handler)=>routes.set('GET '+path,handler),post:(path,handler)=>routes.set('POST '+path,handler)});
 const request=(method,url,body=null,{headers={},remoteAddress='127.0.0.1',hostname='127.0.0.1'}={})=>{
  let capture={};const fn=routes.get(method+' '+(url.includes('/LD-CR-')?PREFIX+'/proposals/:id/decision':url));
  assert.ok(fn,'Missing route '+method+' '+url);
  const req={method,body,params:url.includes('/LD-CR-')?{id:url.split('/').at(-2)}:{},hostname,protocol:'http',socket:{remoteAddress},headers:{host:'127.0.0.1:3020',...(method==='POST'?{origin:'http://127.0.0.1:3020','content-type':'application/json','idempotency-key':'request-key-000000001'}:{}),...headers}};
  const res={setHeader(){},status(code){capture.status=code;return this;},json(value){capture.body=value;return this;}};
  fn(req,res);return capture;
 };
 return {api,ledger,dir,events,request};
}
test('Off by default: not mounted by server and disabled instance reveals no proposals',()=>{
 const dir=mk(),ledger=create({directory:dir,...ledgerOpts}),api=createApi({ledger});
 const r={status(c){this.code=c;return this;},json(b){this.body=b;return this;},setHeader(){}};
 api.propose({method:'POST',socket:{remoteAddress:'127.0.0.1'},hostname:'127.0.0.1',protocol:'http',headers:{host:'127.0.0.1:3020',origin:'http://127.0.0.1:3020','content-type':'application/json','idempotency-key':'request-key-000000001'}},r);
 assert.equal(r.code,503);assert.equal(r.body.dispatchEnabled,false);assert.equal(ledger.list().length,0);
});
test('Explicit enablement refuses missing authenticated callbacks and signed audit',()=>{
 const ledger=create({directory:mk(),...ledgerOpts});
 assert.throws(()=>createApi({ledger,enabled:true}),/adapters are required/);
});
test('Verified Rachel can propose Alpha and Sigma work; intent is signed but nothing dispatched',()=>{
 const x=setup(),r=x.request('POST',PREFIX+'/proposals',data());
 assert.equal(r.status,201);assert.equal(r.body.proposal.status,'pending_owner_approval');assert.equal(r.body.dispatchEnabled,false);
 assert.equal(r.body.proposal.auditId,'signed-1');assert.deepEqual(r.body.proposal.workstreams.map(s=>s.agentId),['alpha','sigma']);
 assert.equal(x.ledger.status().dispatchEnabled,false);assert.equal(x.events.length,1);
});
test('Owner sees real pending proposals; unauthenticated caller cannot see them',()=>{
 const x=setup();x.request('POST',PREFIX+'/proposals',data());
 const listed=x.request('GET',PREFIX+'/proposals');
 assert.equal(listed.status,200);assert.equal(listed.body.proposals.length,1);
 const noOwner=setup({owner:false});
 assert.equal(noOwner.request('GET',PREFIX+'/proposals').status,401);
});
test('Owner approval records owner decision and explicitly does not dispatch to Hermes',()=>{
 const x=setup(),p=x.request('POST',PREFIX+'/proposals',data()).body.proposal;
 const r=x.request('POST',PREFIX+'/proposals/'+p.id+'/decision',{decision:'approved',reason:'Approve charter only, not execution'},{headers:{'idempotency-key':'owner-decision-00001'}});
 assert.equal(r.status,200);assert.equal(r.body.proposal.status,'approved_not_dispatched');
 assert.equal(r.body.proposal.executionAuthorised,false);
 assert.equal(x.events.length,2);
 const restarted=create({directory:x.dir,...ledgerOpts});assert.equal(restarted.get(p.id).status,'approved_not_dispatched');
});
test('Owner rejection is persistent and never turns into execution',()=>{
 const x=setup(),p=x.request('POST',PREFIX+'/proposals',data()).body.proposal;
 const r=x.request('POST',PREFIX+'/proposals/'+p.id+'/decision',{decision:'rejected',reason:'Not a priority'},{headers:{'idempotency-key':'owner-decision-00002'}});
 assert.equal(r.body.proposal.status,'rejected');
 assert.equal(create({directory:x.dir,...ledgerOpts}).get(p.id).status,'rejected');
});
test('Missing verified Rachel session and Owner proof fail closed',()=>{
 const a=setup({agent:false});assert.equal(a.request('POST',PREFIX+'/proposals',data()).status,401);assert.equal(a.ledger.list().length,0);
 const b=setup({owner:false}),p=b.request('POST',PREFIX+'/proposals',data()).body.proposal;
 assert.equal(b.request('POST',PREFIX+'/proposals/'+p.id+'/decision',{decision:'approved',reason:'Forged'}).status,401);
 assert.equal(b.ledger.get(p.id).status,'pending_owner_approval');
});
test('Foreign origin, remote connection, forged Host and proxy headers denied',()=>{
 for(const params of [{headers:{origin:'https://evil.example'}},{remoteAddress:'192.0.2.9'},{hostname:'evil.example'},{headers:{'x-forwarded-host':'evil.example'}}]){
  const x=setup();assert.equal(x.request('POST',PREFIX+'/proposals',data(),params).status,403);assert.equal(x.events.length,0);
 }
});
test('No or invalid CSRF attestation prevents mutations',()=>{
 const x=setup({csrf:false});assert.equal(x.request('POST',PREFIX+'/proposals',data()).status,403);assert.equal(x.events.length,0);
});
test('Untrusted body cannot specify proposer, proof, status or execution permission',()=>{
 const x=setup();
 for(const key of ['by','proposerProof','status','executionAuthorised','ownerProof']){
  assert.equal(x.request('POST',PREFIX+'/proposals',{...data(),[key]:'rachel'}).status,400);
 }
 assert.equal(x.ledger.list().length,0);assert.equal(x.events.length,0);
});
test('Reject invalid/unknown worker seats and empty research charters before signing intent',()=>{
 for(const value of [{...data(),question:''},{...data(),workstreams:[{agentId:'alpha',objective:'x',acceptance:'y'},{agentId:'hale',objective:'x',acceptance:'y'}]},{...data(),workstreams:[]}]){
  const x=setup();assert.equal(x.request('POST',PREFIX+'/proposals',value).status,400);assert.equal(x.events.length,0);
 }
});
test('Signed audit failure blocks proposal and decision without writing disposition',()=>{
 const x=setup({signed:false});assert.equal(x.request('POST',PREFIX+'/proposals',data()).status,503);assert.equal(x.ledger.list().length,0);
 const y=setup(),p=y.request('POST',PREFIX+'/proposals',data()).body.proposal;
 const failed=createApi({ledger:y.ledger,enabled:true,authenticateOwnerRequest:()=>ownerProof,resolveAgentPrincipal:()=>validProof,verifyCsrfRequest:()=>true,appendSignedIntent:()=>null});
 const res={setHeader(){},status(v){this.code=v;return this;},json(v){this.body=v;return this;}};
 failed.decide({method:'POST',hostname:'127.0.0.1',socket:{remoteAddress:'127.0.0.1'},protocol:'http',headers:{host:'127.0.0.1:3020',origin:'http://127.0.0.1:3020','content-type':'application/json','idempotency-key':'owner-decision-00003'},params:{id:p.id},body:{decision:'approved',reason:'approve'}},res);
 assert.equal(res.code,503);assert.equal(y.ledger.get(p.id).status,'pending_owner_approval');
});
test('Exact replay returns same proposal without new signed intent; conflicting replay denied',()=>{
 const x=setup(),r1=x.request('POST',PREFIX+'/proposals',data()),r2=x.request('POST',PREFIX+'/proposals',data());
 assert.equal(r2.status,200);assert.equal(r1.body.proposal.id,r2.body.proposal.id);
 assert.equal(x.events.length,1);assert.equal(x.ledger.list().length,1);
 const bad=x.request('POST',PREFIX+'/proposals',{...data(),rationale:'Different request'});
 assert.equal(bad.status,400);assert.equal(x.events.length,1);
});
test('Owner decision retries are idempotent across restarts but different decisions are denied',()=>{
 const x=setup(),p=x.request('POST',PREFIX+'/proposals',data()).body.proposal;
 const url=PREFIX+'/proposals/'+p.id+'/decision',headers={'idempotency-key':'owner-decision-00004'};
 const one=x.request('POST',url,{decision:'approved',reason:'Approved charter'}, {headers});
 const two=x.request('POST',url,{decision:'approved',reason:'Approved charter'}, {headers});
 assert.equal(one.body.proposal.status,'approved_not_dispatched');assert.equal(two.status,200);assert.equal(x.events.length,2);
 assert.equal(x.request('POST',url,{decision:'rejected',reason:'Changed'}, {headers}).status,400);
 const restored=create({directory:x.dir,...ledgerOpts});assert.equal(restored.get(p.id).status,'approved_not_dispatched');
});
test('Unknown proposal, unexpected decision field or missing request ID do not create signed audit',()=>{
 const x=setup(),p=x.request('POST',PREFIX+'/proposals',data()).body.proposal;
 const baseline=x.events.length;
 assert.equal(x.request('POST',PREFIX+'/proposals/LD-CR-0000000000000000/decision',{decision:'approved',reason:'Yes'}).status,404);
 assert.equal(x.request('POST',PREFIX+'/proposals/'+p.id+'/decision',{decision:'approved',reason:'Yes',ownerToken:'leak'}).status,400);
 assert.equal(x.request('POST',PREFIX+'/proposals/'+p.id+'/decision',{decision:'approved',reason:'Yes'},{headers:{'idempotency-key':''}}).status,400);
 assert.equal(x.events.length,baseline);
});
test('Auth proofs are never recorded in the plain persistence file or response',()=>{
 const x=setup(),p=x.request('POST',PREFIX+'/proposals',data()).body.proposal;
 x.request('POST',PREFIX+'/proposals/'+p.id+'/decision',{decision:'approved',reason:'Proceed with no dispatch'},{headers:{'idempotency-key':'owner-decision-00005'}});
 const stored=fs.readFileSync(path.join(x.dir,'collaboration-proposals-v1.json'),'utf8');
 assert.ok(!stored.includes('attested-session'));assert.ok(!stored.includes('ownerToken'));
 assert.ok(!stored.includes('"verified":true'));
});
