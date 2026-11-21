'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {consider}=require('./chairmanContribution');
const base={phase:{id:'stocks',title:'Stocks'},agenda:{caseId:'stocks-nvda',question:'NVDA cooling investment thesis',objective:'Test business risk'},messages:[{speaker:'Maya',method:'Local AI · llama',text:'I found relevant source evidence',at:10}]};
test('Chairman never invents contributions without actual model turns',async()=>{
 let called=false;const result=await consider({...base,messages:[],request:async()=>{called=true;throw Error('should not be reached');}});
 assert.equal(result.status,'skipped');assert.equal(called,false);
});
test('Chairman can produce a real bounded advisory comment, no operational powers',async()=>{
 let seen;const request=async(url,opts)=>{seen=JSON.parse(opts.body);return {ok:true,json:async()=>({message:{content:JSON.stringify({contribute:true,text:'Which supplier has a measurable margin benefit from these cooling changes?'})}})};};
 const result=await consider({...base,request,model:'test-local-model'});
 assert.equal(result.status,'contributed');assert.equal(result.speaker,'Dimon');assert.equal(result.caseId,'stocks-nvda');assert.match(result.method,/Local AI chairman/);
 assert.equal(seen.messages[1].content.includes('NVDA cooling investment thesis'),true);
 assert.equal(result.authority,undefined);
});
test('Chairman off, malformed and missing model output remain silent, never scripted',async()=>{
 const err=await consider({...base,request:async()=>({ok:false,status:500})});assert.equal(err.status,'unavailable');
 const off=await consider({...base,request:async()=>({ok:true,json:async()=>({message:{content:'{"contribute":false,"text":""}'}})})});assert.equal(off.status,'no_intervention');
});
