'use strict';
/**
 * v1.5 Owner-only evidence notebook. Durable local provenance is NOT an
 * independent signature and NOT a verification of the claims stored inside.
 * Routes must be mounted under the existing authenticated /api/governance gate.
 */
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const FORMAT='ld-owner-research-journal-v1';
const hash=v=>crypto.createHash('sha256').update(JSON.stringify(v),'utf8').digest('hex');
const MAX_ENTRIES=2000;
const KINDS=new Set(['observation','hypothesis','research_note','tool_receipt','failure','review']);
function err(code){const e=new Error(code);e.code=code;throw e;}
function string(v,max,{required=true}={}){
 if(v==null&&!required)return '';
 if(typeof v!=='string'||v.length>max||/\x00|[\x01-\x08\x0B\x0C\x0E-\x1F]/.test(v)|| (required&&!v.trim()))err('INVALID_RESEARCH_FIELD');
 return v.trim();
}
function validUrl(value){
 if(!value)return '';
 let url;try{url=new URL(value);}catch{err('INVALID_SOURCE_URL');}
 if(url.protocol!=='https:'||url.username||url.password||url.href.length>1800)err('INVALID_SOURCE_URL');
 return url.href;
}
function validateInput(input){
 if(!input||typeof input!=='object'||Array.isArray(input))err('INVALID_RESEARCH_INPUT');
 const kind=string(input.kind,40);
 if(!KINDS.has(kind))err('INVALID_RESEARCH_KIND');
 return Object.freeze({kind,title:string(input.title,150),question:string(input.question,1500,{required:false}),
  finding:string(input.finding,8000),method:string(input.method,2500,{required:false}),
  limitations:string(input.limitations,2500),sourceUrl:validUrl(string(input.sourceUrl,1800,{required:false})),
  // Owner-provided research is never automatically source-attested.
  verification:'owner_recorded_unverified',trading:'OFF'});
}
function createJournal({file=path.join(__dirname,'..','data','research','owner-journal.json'),now=()=>new Date().toISOString()}={}){
 const store=path.resolve(file);
 function read(){
  if(!fs.existsSync(store))return [];
  const stat=fs.statSync(store);
  if(!stat.isFile()||stat.size>10*1024*1024)err('RESEARCH_JOURNAL_UNAVAILABLE');
  let doc;try{doc=JSON.parse(fs.readFileSync(store,'utf8'));}catch{err('RESEARCH_JOURNAL_CORRUPTED');}
  if(doc?.format!==FORMAT||!Array.isArray(doc.entries)||doc.entries.length>MAX_ENTRIES)err('RESEARCH_JOURNAL_CORRUPTED');
  let previous='GENESIS';
  doc.entries.forEach((e,i)=>{
   if(e.sequence!==i+1||e.previous!==previous||!e.payload||
      e.digest!==hash([e.sequence,e.at,e.payload,e.previous]))err('RESEARCH_JOURNAL_HASH_MISMATCH');
   previous=e.digest;
  });
  return doc.entries;
 }
 function append(input){
  const payload=validateInput(input),entries=read();
  if(entries.length>=MAX_ENTRIES)err('RESEARCH_JOURNAL_FULL');
  const sequence=entries.length+1,at=now(),previous=entries.at(-1)?.digest||'GENESIS';
  if(!Number.isFinite(Date.parse(at)))err('INVALID_CLOCK');
  const entry=Object.freeze({sequence,at,previous,payload,digest:hash([sequence,at,payload,previous])});
  const updated={format:FORMAT,entries:[...entries,entry]};
  fs.mkdirSync(path.dirname(store),{recursive:true,mode:0o700});
  const temp=store+'.'+process.pid+'.tmp';
  try{
   fs.writeFileSync(temp,JSON.stringify(updated,null,2),{mode:0o600,flag:'wx'});
   fs.renameSync(temp,store);
  }finally{if(fs.existsSync(temp))fs.rmSync(temp,{force:true});}
  return entry;
 }
 function status(){const entries=read();return {format:FORMAT,count:entries.length,chainVerified:true,
  latestDigest:entries.at(-1)?.digest||null,trading:'OFF',sourceAttested:false,ownerSigned:false,
  note:'Local content hash chain, not an authenticated signature or confirmation that sources are true.'};}
 return Object.freeze({read,append,status,store});
}
function attach(app,{journal=createJournal()}={}){
 // MUST be called only after governanceRuntime installs its Owner-token middleware.
 app.get('/api/governance/research-journal',(_req,res)=>{
  try{res.set('Cache-Control','no-store');res.json({status:journal.status(),entries:journal.read().slice(-100).reverse()});}
  catch{res.status(503).json({error:'RESEARCH_JOURNAL_UNAVAILABLE'});}
 });
 app.post('/api/governance/research-journal',(req,res)=>{
  try{res.set('Cache-Control','no-store');res.status(201).json({entry:journal.append(req.body||{}),status:journal.status()});}
  catch(e){res.status(400).json({error:e.code||'RESEARCH_RECORD_REJECTED'});}
 });
 return journal;
}
module.exports={createJournal,attach,validateInput,FORMAT};
