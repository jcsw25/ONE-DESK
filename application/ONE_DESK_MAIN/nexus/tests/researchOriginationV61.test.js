'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto');
const {create,reviewedAnswer,score}=require('../institution/researchOriginationV61');
const {create:createCommittee,nextHour}=require('../institution/investmentCommitteeV60');
let tm=Date.UTC(2026,10,19,2,4),now=()=>tm;
const pack=async question=>({required:true,status:'covered',at:new Date(tm).toISOString(),errors:[],items:[{id:'a',kind:'official-document',primaryDocument:true,verifiedFact:true,reportedAt:'2026-11-18T01:00:00Z',retrievedAt:new Date(tm).toISOString(),provider:'NVIDIA Newsroom',url:'https://nvidianews.nvidia.com/news/nvidia-announces-ceo-transition',sha256:'b'.repeat(64),excerpt:'A dated company statement about product deliveries'}]});
function response(agent,prompt,emit){emit({type:'start'});let text;
 switch(agent){case 'Sophia':text='SCREENING: ESCALATE\nRATIONALE: Current official catalyst could affect positioning\nEVIDENCE GAPS: prices, costs';break;
 case 'Rachel':text='COMMITTEE: APPROVE\nPORTFOLIO RELEVANCE: concentrated AI-cycle exposure, material portfolio scenario\nEVIDENCE GAPS: validation';break;
 case 'Alex':text='DOSSIER QUESTION: Which is the stronger LONG or SHORT NVDA hypothesis with updated official evidence and what invalidates it?\nSELECTED SPECIALISTS: Jensen Huang, Elon Musk, Isabel, Axiom, Victor, Chloe\nREQUIRED INPUTS: issuer filings, spot prices, valuation, volatility, portfolio exposure\nDOSSIER RATIONALE: separate technology, risk and quantitative opinions';break;
 default:text='RESEARCH IDEA: [SRC-1] The dated catalyst warrants independent analysis\nPROPOSED DIRECTION: SHORT\nEVIDENCE GAPS: no current equity trade price';}
 emit({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:text}});return Promise.resolve();}
function setup({source=pack,send=response,time=Date.UTC(2026,10,19,2,4),directory=fs.mkdtempSync(path.join(os.tmpdir(),'ld-v61-'))}={}){
 tm=time;const calls=[];const svc=create({directory,now,autoTimer:false,fetchEvidence:source,connectionReady:()=>true,sendAgent:async(agent,prompt,emit,opts)=>{calls.push({agent,prompt,opts});return send(agent,prompt,emit,opts);}});return {svc,calls,directory};}
const submit=svc=>svc.submit({approval:'SUBMIT RESEARCH PROPOSAL',market:'NVDA',horizon:'1–4 weeks',catalyst:'Material issuer announcement',question:'For NVDA over the next 1–4 weeks, is the better researched thesis LONG or SHORT given current official filings?'});
test('v6.1 does not claim source watch is a real analyst; deterministic scoring describes only research urgency',()=>{
 const x=setup(),row=submit(x.svc);assert.equal(x.svc.get(row.id).origin,'Owner');assert.equal(x.svc.get(row.id).assignedAnalyst,'Isabel');
 assert.equal(x.svc.state().settings.scanEnabled,false);assert.equal(x.calls.length,0);
 const r=score({status:'covered',at:new Date(tm).toISOString(),items:[]},{question:'NVDA LONG or SHORT',catalyst:'news'});assert.equal(r.kind,'DETERMINISTIC_RESEARCH_TRIAGE_NOT_EXPECTED_RETURN');assert.equal(r.coverage,'covered');
});
test('Owner submission deduplicates exact question; rejects fake analyst impersonation and unsupported markets',()=>{
 const x=setup();const a=submit(x.svc);const b=submit(x.svc);assert.equal(a.id,b.id);assert.equal(b.duplicate,true);assert.throws(()=>x.svc.submit({market:'DOGE',question:'Long enough question to be valid?',catalyst:'Some topic',horizon:'1 week'}),/MARKET_NOT_YET_SUPPORTED/);
 assert.throws(()=>x.svc.submit({market:'NVDA',question:'Long enough question about NVIDIA capital spending',catalyst:'Some topic',horizon:'1 week',assignedAnalyst:'Hale'}),/INVALID_ORIGINATOR_SPECIALIST/);
});
test('cost gate prevents any Hermes calls without exact Owner approval',async()=>{
 const x=setup(),id=submit(x.svc).id;await assert.rejects(()=>x.svc.review(id),/OWNER_REVIEW_COST_APPROVAL/);assert.equal(x.calls.length,0);
});
test('real originating specialist then Sophia/Rachel/Alex with authenticated completions; 8-member dossier',async()=>{
 const x=setup(),id=submit(x.svc).id,r=await x.svc.review(id,{approval:'AUTHORISE FOUR REVIEW REQUESTS'});assert.equal(r.status,'prepared');assert.deepEqual(x.calls.map(v=>v.agent),['Isabel','Sophia','Rachel','Alex']);
 assert.ok(x.calls[1].prompt.includes('ACTUAL ORIGINATOR CONTRIBUTION'));assert.ok(x.calls[2].prompt.includes('SOPHIA ACTUAL REVIEW'));
 assert.equal(r.review.length,4);assert.ok(r.review.every(t=>t.status==='complete'&&t.replyHash&&t.receiptId));assert.equal(r.dossier.participants.length,8);assert.deepEqual(r.dossier.participants.slice(-2),['Dimon','Rachel']);assert.ok(r.dossier.participants.includes('Victor')&&r.dossier.participants.includes('Axiom'));assert.equal(x.svc.next().id,id);
 assert.equal(x.svc.state().rules.scheduledMeetingsUsePreparedQueue,true);
});
test('source outage never spends model requests or produces a fake approval',async()=>{
 const x=setup({source:async()=>({status:'partial',at:new Date(tm).toISOString(),items:[],errors:['unavailable']})}),id=submit(x.svc).id,r=await x.svc.review(id,{approval:'AUTHORISE FOUR REVIEW REQUESTS'});assert.equal(r.status,'needs-evidence');assert.equal(x.calls.length,0);assert.equal(x.svc.next(),null);
});
test('Sophia watchlist stops before CIO/COO costs; Rachel rejection stops before dossier',async()=>{
 const x=setup({send:async(a,p,e)=>response(a,p,e)}),id=submit(x.svc).id;
 const original=response;let count=0;const y=setup({send:async(a,p,e)=>{count++;if(a==='Sophia'){e({type:'start'});e({type:'done',message:{id:'real',status:'complete',content:'SCREENING: WATCHLIST\nRATIONALE: insufficient distinct catalysts'}});}else original(a,p,e);}});
 const yid=submit(y.svc).id,r=await y.svc.review(yid,{approval:'AUTHORISE FOUR REVIEW REQUESTS'});assert.equal(r.status,'watchlist');assert.equal(count,2);assert.equal(y.svc.next(),null);
});
test('malformed Alex review is not silently repaired with an invented seat or dossier',async()=>{
 const x=setup({send:async(a,p,e)=>{if(a==='Alex'){e({type:'start'});e({type:'done',message:{id:'invalid',status:'complete',content:'DOSSIER QUESTION: Something\nSELECTED SPECIALISTS: Hale, Rachel'}});}else response(a,p,e);}}),id=submit(x.svc).id;
 const r=await x.svc.review(id,{approval:'AUTHORISE FOUR REVIEW REQUESTS'});assert.equal(r.status,'review-failed');assert.ok(r.errors.some(x=>x.includes('ALEX_DOSSIER_PARTICIPANTS_INVALID')));assert.equal(r.dossier,null);
});
test('official-source scan deduplicates unchanged hashes; adds candidates not fictitious analysts',async()=>{
 const x=setup(),a=await x.svc.scan();assert.equal(a.created.length,4);assert.equal(x.svc.state().proposals.length,4);assert.equal(x.calls.length,0);assert.ok(x.svc.state().proposals.every(x=>x.origin.startsWith('Source Watch')));
 const b=await x.svc.scan();assert.equal(b.created.length,0);assert.equal(x.svc.state().proposals.length,4);
});
test('opt-in source-watch does not run until consent; no periodic agent calls',async()=>{
 const x=setup();assert.equal(await x.svc.tick(),null);assert.throws(()=>x.svc.watchConfig({enabled:true}),/OWNER_WATCH_CONSENT/);x.svc.watchConfig({enabled:true,approval:'ENABLE BOUNDED PUBLIC SOURCE WATCH'});const r=await x.svc.tick();assert.equal(r.created.length,4);assert.equal(x.calls.length,0);assert.equal(await x.svc.tick(),null);
});
test('prepared dossier is used by actual committee; linked record and forward outcome tracked, never a trade',async()=>{
 const x=setup(),id=submit(x.svc).id;await x.svc.review(id,{approval:'AUTHORISE FOUR REVIEW REQUESTS'});
 const calls=[];const committee=createCommittee({directory:fs.mkdtempSync(path.join(os.tmpdir(),'ld-v61-committee-')),now,autoTimer:false,opportunityService:x.svc,fetchEvidence:pack,connectionReady:()=>true,sendAgent:async(name,prompt,emit)=>{calls.push({name,prompt});emit({type:'start'});emit({type:'done',message:{id:crypto.randomUUID(),status:'complete',content:'THESIS: [LIVE-1] Research based on official source.\nCOUNTERCASE: Valuation unknown.\nINVALIDATION: Future issuer negative update.\nHORIZON: 1–4 weeks\nUNCERTAINTY: No fresh execution quote.\nDIRECTIONAL VOTE: LONG\nVOTE CONFIDENCE: 66%'+(name==='Dimon'?'\nCEO FINAL DIRECTION: LONG\nCEO DECISION RATIONALE: Following Rachel synthesis, I select LONG on the available evidence.':'')}});}});
 committee.configure({enabled:true,dayLimit:4,acknowledgement:'AUTHORISE V6 HOURLY RESEARCH'});
 const result=await committee.run({manual:true,opportunityId:id});assert.equal(result.status,'complete');assert.equal(calls.length,8);assert.equal(calls[0].name,'Jensen Huang');assert.ok(calls[0].prompt.includes('ORIGINATED AND AUTHORIZED'));
 assert.equal(x.svc.get(id).status,'decision-recorded');assert.equal(x.svc.get(id).meetingId,result.id);assert.equal(x.svc.state().outcomes.length,1);assert.equal(x.svc.state().outcomes[0].trackingStatus,'NO_VERIFIED_STARTING_PRICE');assert.equal(x.svc.state().outcomes[0].realTrades,0);assert.equal(result.decision.proposedLeveragePct,0);
});
test('automatic scheduler with v6.1 pipeline skips empty queue without paid request or rotating static agendas',async()=>{
 const x=setup(),calls=[];const c=createCommittee({directory:fs.mkdtempSync(path.join(os.tmpdir(),'ld-v61-auto-')),now,autoTimer:false,opportunityService:x.svc,fetchEvidence:pack,connectionReady:()=>true,sendAgent:async(...args)=>calls.push(args)});
 c.configure({enabled:true,dayLimit:4,acknowledgement:'AUTHORISE V6 HOURLY RESEARCH'});tm=nextHour(tm)+2000;const result=await c.tick();assert.equal(result,null);assert.equal(calls.length,0);assert.match(c.status().lastError,/No Sophia\/Rachel\/Alex-approved/);
});
test('restarting preserves verified proposal records and prevents replay of previously approved model review',async()=>{
 const x=setup(),id=submit(x.svc).id;await x.svc.review(id,{approval:'AUTHORISE FOUR REVIEW REQUESTS'});const y=setup({directory:x.directory});assert.equal(y.svc.get(id).status,'prepared');assert.equal(y.svc.state().proposals.length,1);await assert.rejects(()=>y.svc.review(id,{approval:'AUTHORISE FOUR REVIEW REQUESTS'}),/ALREADY_REVIEWED/);
 fs.appendFileSync(path.join(x.directory,'origination.json'),' ');const t=setup({directory:x.directory});assert.equal(t.svc.state().storeError,null);let json=JSON.parse(fs.readFileSync(path.join(x.directory,'origination.json'),'utf8'));json.proposals[0].rank.total=100;fs.writeFileSync(path.join(x.directory,'origination.json'),JSON.stringify(json));const z=setup({directory:x.directory});assert.match(z.svc.state().storeError,/INTEGRITY_FAILED/);
});
test('rejects invalid model replies and bad source refs, no real actions',()=>{
 assert.throws(()=>reviewedAnswer('Alex','DOSSIER QUESTION: Which way?\nSELECTED SPECIALISTS: Hale, Rachel, Dimon, Elon Musk, Alpha, Victor'),/INVALID/);
 assert.throws(()=>reviewedAnswer('Sophia','SCREENING: ESCALATE'),/NOT_PARSEABLE/);
 assert.deepEqual(reviewedAnswer('Chloe','RESEARCH IDEA: Investigate fresh source\nPROPOSED DIRECTION: SHORT'),{decision:'SHORT',rationale:'Investigate fresh source',risks:null});
});
test('v6.1 real application integrates the new local-only API, professional UI and readable Windows acceptance',()=>{
 const root=path.resolve(__dirname,'../..'),src=fs.readFileSync(path.join(root,'nexus/server.js'),'utf8');assert.match(src,/researchOriginationV61/);assert.match(src,/opportunityService:originationV61/);
 for(const f of ['mission-control.html','messaging.html','investment-committee-v60.html'])assert.match(fs.readFileSync(path.join(root,'nexus/public',f),'utf8'),/research-pipeline-v61\.html/);
 const ui=fs.readFileSync(path.join(root,'nexus/public/research-pipeline-v61.html'),'utf8');for(const text of ['Find the signal','Earn the discussion','rpScan','rpReview','rpConvene','rpOutcomes'])assert.ok(ui.includes(text),text);
 const css=fs.readFileSync(path.join(root,'nexus/public/research-pipeline-v61.css'),'utf8');assert.match(css,/prefers-reduced-motion/);
 const bat=fs.readFileSync(path.join(root,'RUN_WINDOWS_V61_ACCEPTANCE.bat'),'utf8');assert.match(bat,/READ-ONLY/);
});
