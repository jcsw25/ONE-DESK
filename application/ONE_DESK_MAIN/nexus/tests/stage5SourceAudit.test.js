'use strict';const {test}=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {create:ledger}=require('../governance');const {inspect,create}=require('../sourceAudit');
const request=(body,status=200,contentType='text/html')=>async()=>({ok:status>=200&&status<300,status,headers:{get:k=>k==='content-type'?contentType:null},text:async()=>body});
test('source checker requires public Owner-allowed HTTPS and reports exact textual provenance not meaning',async()=>{
 const r=await inspect({url:'https://www.sec.gov/test',quote:'Total revenue 100 million',hosts:['www.sec.gov'],fetcher:request('<html><p>Total revenue 100 million</p></html>')});
 assert.equal(r.status,'quote_present_review_required');assert.match(r.reason,/contextual support/);
 const bad=await inspect({url:'https://www.sec.gov/test',quote:'total revenue 200 million',hosts:['www.sec.gov'],fetcher:request('<p>Total revenue 100 million</p>')});
 assert.equal(bad.status,'quote_not_found_review_required');
 await assert.rejects(inspect({url:'http://127.0.0.1/private',quote:'source content abcdefghij'}),/public HTTPS/);
 await assert.rejects(inspect({url:'https://evil.example/file',quote:'source content abcdefghij'}),/Owner-approved/);
});
test('source checking signs an audit result only for a URL within the cited evidence',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'solar-source-audit-'));const guard=ledger({directory:dir});
 try{
  const token=JSON.parse(fs.readFileSync(path.join(dir,'owner/credentials.json'),'utf8')).ownerToken;
  const ev=guard.append('evidence','System','owner',{url:'https://www.sec.gov/test',observedAt:'2026-11-16',note:'Raw SEC primary excerpt'});
  const audit=create({guard,ownerToken:token,hosts:['www.sec.gov'],fetcher:request('<html>Gross profit increased by 10 percent</html>')});
  await assert.rejects(audit.audit('invalid',{evidenceId:ev.id,url:'https://www.sec.gov/test',quote:'Gross profit increased'}),/authentication/);
  await assert.rejects(audit.audit(token,{evidenceId:ev.id,url:'https://www.sec.gov/other',quote:'Gross profit increased'}),/already occur/);
  const result=await audit.audit(token,{evidenceId:ev.id,url:'https://www.sec.gov/test',quote:'Gross profit increased by 10 percent'});
  assert.equal(result.status,'quote_present_review_required');assert.equal(guard.ownerRecord(token,result.recordId).notAnOffence,true);
  assert.ok(guard.verify().healthy);
 }finally{guard.close();fs.rmSync(dir,{recursive:true,force:true});}
});
