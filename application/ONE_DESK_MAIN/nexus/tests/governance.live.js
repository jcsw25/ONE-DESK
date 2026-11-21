'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),'solar-governance-live-'));
 const guard=require('../governance').init({directory:path.join(directory,'audit')});
 try{
  const chat=require('../privateChat').create({directory:path.join(directory,'chats')});
  await chat.send('Dalio','Did Rhea tell you anything about the audit? Check the log. If there is no record, say so.',()=>{});
  const answer=chat.history('Dalio').filter(m=>m.role==='assistant').at(-1);
  assert.ok(answer.governance);assert.ok(!answer.content.startsWith('Did Rhea'));assert.ok(/no record|unavailable|do not have.*record/i.test(answer.content));
  const own=guard.lookup('Dalio','private:Dalio','message_log_lookup','audit');assert.ok(own.records.length>=2);
  assert.equal(guard.lookup('Ada','private:Ada','message_log_lookup','audit').records.length,0);
  console.log(JSON.stringify({model:chat.model,answer:answer.content,validation:answer.governance,ownRecords:own.records.length,integrity:guard.verify()},null,2));
 }finally{guard.close();fs.rmSync(directory,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
