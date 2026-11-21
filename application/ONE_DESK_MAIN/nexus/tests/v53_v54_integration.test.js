'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const v51=require('../institution/researchMissionsV51');
const base={title:'United States CPI annual indicators review',question:'Evaluate the source-backed annual US CPI inflation data and identify which present-day investment conclusions remain unsupported.',mode:'worldbank-us-inflation'};
const body=[{page:1,pages:1},[2022,2023,2024,2025].map((year,i)=>({date:String(year),value:[8,4.1,2.9,2.5][i],indicator:{id:'FP.CPI.TOTL.ZG'},country:{id:'US'}}))];
async function run(){
 const prev=process.env.LUNA_HERMES_PROBE,exe=process.env.LUNA_HERMES_ATTACH_EXE;
 process.env.LUNA_HERMES_PROBE='1';process.env.LUNA_HERMES_ATTACH_EXE='C:\\ExistingHermes\\hermes.exe';
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'ld-integration-v54-'));
 try{
  let requests=0;const fetcher=async url=>{requests++;const raw=Buffer.from(JSON.stringify(body));return {status:200,url,headers:{get:n=>n==='content-type'?'application/json':String(raw.length)},arrayBuffer:async()=>raw};};
  const observed=[];const modelRun=async(agent,prompt,_files,emit,opts)=>{
   assert.equal(opts.safeResearchOnly,true);assert.equal(opts.initiator,'owner');assert.match(prompt,/EVIDENCE ID/);
   observed.push({agent,prompt});emit({type:'start'});
   emit({type:'model_receipt',receipt:{provider:'simulated-gateway',model:'test-model',usage:{input_tokens:100,output_tokens:50,cost_usd:0.01},secret:'DO_NOT_RECORD'}});
   emit({type:'done',message:{id:'confirmed-'+observed.length,status:'complete',content:`${agent} analyzed evidence ID ${prompt.match(/EVIDENCE ID ([a-z0-9-]+)/i)[1]}; key limitations and uncertainty require Owner review.`}});
  };
  const svc=v51.create({directory,fetcher,modelRun});const draft=svc.createMission(base);
  const actual=await svc.start(draft.id,v51.APPROVAL);
  assert.equal(actual.status,'complete');assert.equal(requests,1);assert.deepEqual(observed.map(o=>o.agent),['Lucas','Ethan','Victor','Rachel']);
  assert.equal(actual.evidence.result.latestAvailableYear,2025);assert.equal(actual.receipt.actualProvider,'UNVERIFIED');
  assert.equal(actual.receipt.gatewayReportedCostUsd,.04);assert.equal(actual.receipt.verifiedBilling,false);
  assert.equal(JSON.stringify(actual).includes('DO_NOT_RECORD'),false);
  assert.ok(svc.verify().chainVerified);
  assert.equal(v51.create({directory}).get(draft.id).responses.length,4);
 }finally{
  fs.rmSync(directory,{recursive:true,force:true});
  if(prev===undefined)delete process.env.LUNA_HERMES_PROBE;else process.env.LUNA_HERMES_PROBE=prev;
  if(exe===undefined)delete process.env.LUNA_HERMES_ATTACH_EXE;else process.env.LUNA_HERMES_ATTACH_EXE=exe;
 }
}
test('v5.3 model metadata survives v5.4 World Bank four-agent mission without attestation or secrets',run);
