'use strict';
const test=require('node:test'), assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {create,exportTranscript,validateRecord}=require('../institution/investmentCommitteeV60');
const dir=()=>fs.mkdtempSync(path.join(os.tmpdir(),'luna-hourly-v63-'));
const source=async()=>({required:true,status:'covered',at:'2026-11-19T01:00:00Z',items:[{id:'nvidia-sec',provider:'SEC EDGAR',kind:'filing',url:'https://www.sec.gov/',retrievedAt:'2026-11-19T01:00:00Z',reportedAt:'2026-11-12',sha256:'a'.repeat(64),verifiedFact:true,excerpt:'Verified source fixture for controlled test.'}],errors:[]});
const response=name=>`THESIS: [LIVE-1] ${name} states the directional research case.\nCOUNTERCASE: Research findings are not certainty.\nINVALIDATION: Actual new evidence changes the conclusion.\nHORIZON: 1–4 weeks\nUNCERTAINTY: Missing current price.\nDIRECTIONAL VOTE: SHORT\nVOTE CONFIDENCE: 54%${name==='Dimon'?'\nCEO FINAL DIRECTION: SHORT\nCEO DECISION RATIONALE: Considering all opinions, this is my final paper-only research decision.':''}`;
test('Owner sees source-backed visible text for all eight contributors and exports full ordered record',async()=>{
 const directory=dir();let clock=Date.UTC(2026,10,19,1,0);
 const svc=create({directory,now:()=>clock,fetchEvidence:source,connectionReady:()=>true,autoTimer:false,sendAgent:async(name,prompt,emit)=>{emit({type:'start'});emit({type:'delta',text:'Draft from '+name+' (unverified)'});emit({type:'done',message:{status:'complete',id:crypto.randomUUID(),content:response(name)}});}});
 svc.configure({enabled:true,dayLimit:4,acknowledgement:'AUTHORISE V6 HOURLY RESEARCH'});
 const res=await svc.run({manual:true,agendaId:'nvda-leadership'}),row=svc.get(res.id);
 assert.equal(row.status,'complete');assert.equal(row.turns.length,8);assert.equal(row.turns.filter(t=>t.status==='complete').length,8);
 assert.ok(row.turns.every(t=>t.text.includes('COUNTERCASE:')&&t.messageId&&t.replySha256&&t.draftText===''));
 assert.equal(validateRecord(row),row);
 const markdown=exportTranscript(row,'md'),txt=exportTranscript(row,'txt'),json=JSON.parse(exportTranscript(row,'json'));
 assert.match(markdown,/Jensen Huang/);assert.match(markdown,/Dimon/);assert.match(markdown,/FINAL RECORDED DECISION/);
 assert.equal(txt.includes('SOURCE'),true);assert.equal(json.turns.length,8);assert.equal(json.turns[0].name,'Jensen Huang');assert.equal(json.turns[7].name,'Dimon');assert.equal(json.decision.stance,'SHORT');assert.equal(json.turns[0].provisionalVisibleText,null);
 const back=create({directory,now:()=>clock,fetchEvidence:source,connectionReady:()=>true,autoTimer:false});assert.equal(exportTranscript(back.get(res.id),'json'),exportTranscript(row,'json'));
 });
test('export refuses unknown format and never asserts hidden model reasoning is available',()=>{
 assert.throws(()=>exportTranscript({turns:[],evidence:[]},'pdf'),/UNSUPPORTED/);
 const payload=exportTranscript({id:'abc',createdAt:Date.now(),status:'blocked',turns:[],evidence:[],agenda:{name:'Test'},participants:[]},'json');assert.match(payload,/never contains private model internal chain-of-thought/);
});
test('the actual new navigation, centre-table agenda, and owner exports appear in the canonical meeting room',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../public/hourly-meeting-room.html'),'utf8');
 for(const v of ['Hourly Meeting','v63-board-table','v63CenterAgenda','v63LiveScroll','v63Follow','v63ExportMd','v63ExportTxt','v63ExportJson','hc-seat-7','vAgendaName'])assert.ok(html.includes(v),v);
 const js=fs.readFileSync(path.join(__dirname,'../public/investment-committee-v60.js'),'utf8');assert.match(js,/paintLiveTranscript/);assert.match(js,/v63CenterAgenda/);
 const css=fs.readFileSync(path.join(__dirname,'../public/investment-committee-v60.css'),'utf8');assert.match(css,/prefers-reduced-motion/);
 for(const page of ['mission-control.html','messaging.html','research-pipeline-v61.html','trading-desk-v63.html'])assert.match(fs.readFileSync(path.join(__dirname,'../public',page),'utf8'),/hourly-meeting-room\.html/);
});
test('provisional streamed agent text is visible in live record but cannot become a verified vote before completion',async()=>{
 const directory=dir();let release;const gate=new Promise(r=>release=r),clock=Date.UTC(2026,10,19,1,0);
 const svc=create({directory,now:()=>clock,fetchEvidence:source,connectionReady:()=>true,autoTimer:false,sendAgent:async(name,prompt,emit)=>{
  emit({type:'start'});emit({type:'delta',text:`PUBLIC DRAFT ${name}`});if(name==='Jensen Huang')await gate;
  emit({type:'done',message:{status:'complete',id:crypto.randomUUID(),content:response(name)}});
 }});
 svc.configure({enabled:true,dayLimit:2,acknowledgement:'AUTHORISE V6 HOURLY RESEARCH'});
 const job=svc.run({manual:true,agendaId:'nvda-leadership'});
 for(let i=0;i<60;i++){const id=svc.status().currentId; if(id&&svc.get(id)?.turns?.[0]?.draftText)break; await new Promise(r=>setTimeout(r,2));}
 const current=svc.get(svc.status().currentId);
 assert.equal(current.turns[0].status,'running');assert.equal(current.turns[0].draftText,'PUBLIC DRAFT Jensen Huang');assert.equal(current.turns[0].vote,null);
 const json=JSON.parse(exportTranscript(current,'json'));assert.equal(json.turns[0].provisionalVisibleText,'PUBLIC DRAFT Jensen Huang');assert.equal(json.turns[0].visibleResponse,'');
 release();const result=await job;const final=svc.get(result.id);assert.equal(final.status,'complete');assert.equal(final.turns[0].draftText,'');assert.equal(final.turns[0].vote.direction,'SHORT');
});
