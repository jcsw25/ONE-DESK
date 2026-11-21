'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path');
test('model boundary repairs once, accepts no_record, rejects fake evidence and enforces permissions before inference',async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-model-guard-'));
 const guard=require('../governance').init({directory}),{wrap,premise}=require('../governedModel');
 try{
  assert.equal(premise('Did Rhea tell you anything?'),true);assert.equal(premise('Hello'),false);
  const options={method:'POST',body:JSON.stringify({model:'fixture',stream:true,messages:[{role:'system',content:'You are Dalio.'},{role:'user',content:'Did Rhea tell you about the audit?'}]})};
  let calls=0;
  const request=wrap('Dalio','private:Dalio',async(_,o)=>{
   const body=JSON.parse(o.body);assert.equal(body.stream,false);assert.ok(body.messages.some(m=>m.content.includes('This question may assume')));calls++;
   return Response.json({message:{content:JSON.stringify(calls===1?{answer_status:'answered',claims:[{text:'Rhea spoke to me',type:'interaction',evidence_id:null,confidence:50}],explanation:'',payload:{text:'Rhea spoke to me'}}:{answer_status:'no_record',claims:[],explanation:'',payload:{text:'No record.'}})}});
  });
  const response=await request('http://127.0.0.1:11434/api/chat',options);assert.equal(calls,2);assert.match(await response.text(),/No record/);
  let rejects=0;
  const forged=wrap('Dalio','private:Dalio',async()=>{rejects++;return Response.json({message:{content:JSON.stringify({answer_status:'answered',claims:[{text:'Made up',type:'fact',evidence_id:'fake-source',confidence:100}],payload:{text:'Made up'}})}});});
  assert.match(await (await forged('http://127.0.0.1:11434/api/chat',options)).text(),/Unavailable/);assert.equal(rejects,1);
  const token=JSON.parse(fs.readFileSync(path.join(directory,'owner','credentials.json'),'utf8')).ownerToken;
  assert.ok(guard.ownerEvents(token).some(e=>e.kind==='case_referral'&&e.status.includes('no finding')));
  guard.setPermission(token,'Dalio',{tier:3,detained:true});
  await assert.rejects(request('http://127.0.0.1:11434/api/chat',options),/Permission denied/);assert.equal(calls,2);
 }finally{guard.close();fs.rmSync(directory,{recursive:true,force:true});}
});
