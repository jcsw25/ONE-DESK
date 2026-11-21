'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {extract,summarize}=require('../institution/modelProvenanceV53');
test('only whitelisted gateway metadata may be persisted; no credentials or arbitrary objects',()=>{
 assert.equal(extract({token:'PRIVATE',prompt:'SECRET'}),null);
 const rec=extract({provider:'openai',model:'gpt-6',request_id:'request_1',usage:{input_tokens:200,output_tokens:100,cost_usd:.003},api_key:'private'});
 assert.deepEqual(Object.keys(rec).sort(),['providerReported','modelReported','requestIdReported','inputTokensReported','outputTokensReported','costUsdReported','attribution','providerAttested','limitations'].sort());
 assert.equal(JSON.stringify(rec).includes('private'),false);assert.equal(rec.providerAttested,false);
 assert.equal(extract({provider:'Bearer SECRET',model:'\n',usage:{cost_usd:-2}}),null);
});
test('cost is unknown unless all four specialist receipts report billing; never inferred as zero',()=>{
 const a=summarize([{modelReceipt:{providerReported:'openai',modelReported:'gpt-6',costUsdReported:0.001}},{},{},{}]);
 assert.equal(a.gatewayReportedCostUsd,null);assert.equal(a.actualModel,'UNVERIFIED');assert.equal(a.costStatus,'unknown_not_zero');
 const b=summarize(Array.from({length:4},()=>({modelReceipt:{providerReported:'example',modelReported:'alpha',costUsdReported:.01}})));
 assert.equal(b.gatewayReportedCostUsd,.04);assert.equal(b.verifiedBilling,false);
});
