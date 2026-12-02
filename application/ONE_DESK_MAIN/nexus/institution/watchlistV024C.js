'use strict';
/** GD04-C watchlist / leadership-gated research pipeline.
 * Additive to GD04: no duplicate trade engine, no autonomous paper orders.
 * Feed discovery is an UNVERIFIED lead, never proof of a company fact.
 * Only witnessed, receipt-backed Hermes completions can approve a research slot.
 * On cold boot every model mandate is OFF; uncertain attempts cannot be replayed.
 */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('../persistJSON');
const FORMAT='gd04c-watchlist-1';
const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const text=(x,n=2000)=>typeof x==='string'?x.trim().replace(/[\x00-\x1f]/g,' ').slice(0,n):'';
const copy=x=>structuredClone(x);
const APPROVAL='AUTHORISE GD04C LEADERSHIP RESEARCH';
const LEADERS=Object.freeze({Rachel:'CIO',Dimon:'CEO'}); // "Diamond" is Owner's label for the EXISTING Dimon CEO seat; not a 30th agent.
const AXES=Object.freeze({potential:25,evidence:25,riskReward:20,catalysts:15,liquidity:15});
function hostOf(link){try{const u=new URL(link);return u.protocol==='https:'?u.hostname.toLowerCase():null;}catch{return null;}}
function decodeXml(x){return String(x).replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/\s+/g,' ').trim();}
function parseFeed(xml,url){const value=String(xml||'').slice(0,600000);const pieces=[...value.matchAll(/<(?:item|entry)(?:\s[^>]*)?>([\s\S]*?)<\/(?:item|entry)>/gi)].slice(0,40);
 return pieces.map(m=>{const body=m[1];const title=decodeXml(body.match(/<title(?:\s[^>]*)?>([\s\S]*?)<\/title>/i)?.[1]||'');
  const link=decodeXml(body.match(/<link(?:\s[^>]*)?>([\s\S]*?)<\/link>/i)?.[1]||body.match(/<link[^>]*href=["']([^"']+)["']/i)?.[1]||'');
  const pub=decodeXml(body.match(/<(?:pubDate|published|updated)(?:\s[^>]*)?>([\s\S]*?)<\/(?:pubDate|published|updated)>/i)?.[1]||'');
  return {title:text(title,200),url:link,at:Number.isFinite(Date.parse(pub))?new Date(pub).toISOString():null,feed:url};
 }).filter(x=>x.title.length>=8&&hostOf(x.url));}
async function fetchFeed(url){const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
 try{const r=await fetch(url,{signal:controller.signal,redirect:'error',headers:{Accept:'application/rss+xml, application/atom+xml, application/xml, text/xml'}});
  if(!r.ok||Number(r.headers.get('content-length')||0)>600000)throw Error('FEED_UNAVAILABLE_OR_OVERSIZED');
  const buf=await r.text();if(buf.length>600000)throw Error('FEED_TOO_LARGE');return parseFeed(buf,url);
 }finally{clearTimeout(timeout);}}
function validateReview(reply,record){
 if(!reply||typeof reply!=='object'||Array.isArray(reply)||!reply.scores||typeof reply.approve!=='boolean')throw Error('GD04C_MODEL_REVIEW_SHAPE_INVALID');
 const score={};for(const [axis,max] of Object.entries(AXES)){
  const n=reply.scores[axis];if(!Number.isInteger(n)||n<0||n>max)throw Error('GD04C_SCORE_OUT_OF_RANGE:'+axis);score[axis]=n;
 }
 if(!text(reply.reasoning,2200)||!text(reply.risks,1800)||!Array.isArray(reply.sourceRefs)||reply.sourceRefs.length<1)throw Error('GD04C_REVIEW_EVIDENCE_MISSING');
 const refs=[...new Set(reply.sourceRefs)];if(refs.some(id=>!record.sources.some(x=>x.id===id)))throw Error('GD04C_REVIEW_FAKE_REFERENCE');
 return {scores:score,total:Object.values(score).reduce((s,n)=>s+n,0),approve:reply.approve,reasoning:text(reply.reasoning,2200),risks:text(reply.risks,1800),sourceRefs:refs,limitations:Array.isArray(reply.limitations)?reply.limitations.slice(0,10).map(x=>text(x,250)):[]};
}
function parseModel(raw){if(raw&&typeof raw==='object'&&!Array.isArray(raw))return raw;const value=String(raw||'').trim();try{return JSON.parse(value);}catch{const m=value.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);if(!m)throw Error('GD04C_EXPECTED_JSON');return JSON.parse(m[1]);}}
function create({directory,now=Date.now,model=null,feedReader=fetchFeed,feeds=[],research=null,autoTimer=true,intervalMs=900000}={}){
 if(!directory||typeof feedReader!=='function')throw Error('GD04C_REQUIRED_DEPENDENCIES');
 const file=path.join(directory,'watchlist-v024c.json');
 const fresh=()=>({format:FORMAT,items:[],events:[],scans:[],mandate:null});
 const db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fresh();
 const state=()=>({items:db.items,scans:db.scans,mandate:db.mandate});
 function verify(){
  if(fs.existsSync(file)&&sha(JSON.parse(fs.readFileSync(file,'utf8')))!==sha(db))throw Error('GD04C_CONCURRENT_CHANGE');
  if(db.format!==FORMAT||!Array.isArray(db.items)||!Array.isArray(db.scans)||!Array.isArray(db.events))throw Error('GD04C_SCHEMA');
  let prev='GENESIS';for(const [i,e] of db.events.entries()){const {hash,...body}=e;
   if(e.seq!==i+1||e.prev!==prev||hash!==sha(body))throw Error('GD04C_EVENT_CHAIN_TAMPERED');prev=e.hash;}
  if(db.events.length&&db.events.at(-1).stateHash!==sha(state()))throw Error('GD04C_STATE_CHAIN_TAMPERED');
  if(db.items.filter(i=>i.state==='ACTIVE_RESEARCH').length>3)throw Error('GD04C_ACTIVE_CAPACITY_BROKEN');
  return true;
 }
 verify();
 function commit(type,id,detail={}){const evt={seq:db.events.length+1,prev:db.events.at(-1)?.hash||'GENESIS',at:new Date(now()).toISOString(),type,id,detail:copy(detail),stateHash:sha(state())};
  evt.hash=sha(evt);db.events.push(evt);fs.mkdirSync(directory,{recursive:true});write(file,db);return evt;}
 // Explicitly pause paid model authority; do not repeat uncertain calls on restart.
 if(db.mandate)db.mandate.enabled=false;
 for(const row of db.items)for(const v of Object.values(row.attempts||{}))if(v.status==='DISPATCH_INTENT')v.status='NEEDS_REVIEW';
 if(fs.existsSync(file))commit('RESTART_MANDATE_PAUSED',null,{pendingModelCalls:'NEVER_RETRY_AUTOMATICALLY'});
 const byId=id=>{const i=db.items.find(i=>i.id===id);if(!i)throw Error('GD04C_ITEM_NOT_FOUND');return i;};
 const formatted=i=>({...copy(i),approvalState:i.reviews.Rachel?.approve&&i.reviews.Dimon?.approve?'UNANIMOUS':'NOT_UNANIMOUS'});
 function add({title,thesis,origin='OWNER',sources=[],caseId=null}={}){
  verify();const name=text(title,200),description=text(thesis,2000);
  if(name.length<8||description.length<12||!['OWNER','FEED_DISCOVERY','V830_RESEARCH'].includes(origin))throw Error('GD04C_INVALID_WATCHLIST_INTAKE');
  const cleanSources=sources.slice(0,12).filter(s=>s&&hostOf(s.url)&&text(s.title,200)).map(s=>({id:sha([s.url,s.title]),url:s.url,title:text(s.title,200),publisher:hostOf(s.url),publishedAt:s.at||null,verification:'ATTRIBUTED_ONLY_NOT_VERIFIED'}));
  const key=sha([name.toLowerCase().replace(/\s+/g,' '),caseId||'']);
  const old=db.items.find(i=>i.dedupe===key);if(old){let added=0;for(const s of cleanSources)if(!old.sources.some(x=>x.id===s.id)){old.sources.push(s);added++;}if(added)commit('WATCHLIST_EVIDENCE_ADDED',old.id,{count:added});return formatted(old);}
  if(db.items.length>=1000)throw Error('GD04C_WATCHLIST_CAPACITY_REACHED');
  const at=new Date(now()).toISOString(),item={id:'WL-'+crypto.randomUUID(),dedupe:key,title:name,thesis:description,origin,caseId:caseId||null,
   createdAt:at,updatedAt:at,state:'LONG_TERM_WATCH',sources:cleanSources,reviews:{Rachel:null,Dimon:null},attempts:{},reason:null,meetingId:null};
  db.items.push(item);commit('WATCHLIST_LEAD_SAVED',item.id,{origin,attributedSources:cleanSources.length});return formatted(item);
 }
 function addEvidence(id,source){verify();const i=byId(id);if(!source||!hostOf(source.url)||!text(source.title,200))throw Error('GD04C_INVALID_EVIDENCE');
  const row={id:sha([source.url,source.title]),url:source.url,title:text(source.title,200),publisher:hostOf(source.url),publishedAt:source.at||null,verification:'ATTRIBUTED_ONLY_NOT_VERIFIED'};
  if(!i.sources.some(x=>x.id===row.id)){i.sources.push(row);i.updatedAt=new Date(now()).toISOString();commit('WATCHLIST_EVIDENCE_ADDED',id,{sourceId:row.id});}
  return formatted(i);}
 function mandate({enabled,approval,maxCalls,expiresAt,autoReview=false}={}){
  verify();if(enabled===false){db.mandate=null;commit('LEADERSHIP_MODEL_MANDATE_DISABLED',null);return status();}
  if(enabled!==true||approval!==APPROVAL||!model||!Number.isInteger(maxCalls)||maxCalls<1||maxCalls>60||
    !Number.isFinite(Date.parse(expiresAt))||Date.parse(expiresAt)<=now()||Date.parse(expiresAt)>now()+7*864e5||typeof autoReview!=='boolean')throw Error('GD04C_EXPLICIT_FINITE_OWNER_MANDATE_REQUIRED');
  const used=db.mandate&&Date.parse(db.mandate.expiresAt)>now()?db.mandate.callsUsed:0;
  if(maxCalls<used)throw Error('GD04C_CANNOT_ERASE_RECORDED_SPEND');
  db.mandate={enabled:true,maxCalls,callsUsed:used,expiresAt,autoReview,financialAuthority:false};
  commit('LEADERSHIP_MODEL_MANDATE_GRANTED',null,{maxCalls,used,autoReview});return status();
 }
 const allowed=()=>db.mandate?.enabled&&Date.parse(db.mandate.expiresAt)>now()&&db.mandate.callsUsed<db.mandate.maxCalls;
 let processing=false;
 async function review(id,agent){verify();const item=byId(id);
  if(!Object.hasOwn(LEADERS,agent))throw Error('GD04C_ONLY_RACHEL_AND_EXISTING_DIMON_SEAT_CAN_REVIEW');
  if(!allowed())throw Error('GD04C_MODEL_MANDATE_PAUSED_OR_EXHAUSTED');
  if(processing)throw Error('GD04C_RESEARCH_MODEL_BUSY');
  if(item.attempts[agent])throw Error('GD04C_REVIEW_ALREADY_ATTEMPTED_NEEDS_EXPLICIT_SUPERVISED_RECOVERY');
  if(!item.sources.length)throw Error('GD04C_NO_ATTRIBUTABLE_EVIDENCE_FOR_REVIEW');
  processing=true;
  const attempt={id:crypto.randomUUID(),at:new Date(now()).toISOString(),status:'DISPATCH_INTENT'};
  item.attempts[agent]=attempt;db.mandate.callsUsed++;commit('LEADERSHIP_MODEL_DISPATCH_INTENT',id,{agent,attempt:attempt.id,remaining:db.mandate.maxCalls-db.mandate.callsUsed});
  const prompt=[`ONE DESK watchlist research-only independent assessment as ${agent} (${LEADERS[agent]}). This is a research PRIORITIZATION score, not a trade recommendation.`,
   `TOPIC: ${item.title}\nTHESIS (unverified): ${item.thesis}`,
   `SOURCE LEADS: ${JSON.stringify(item.sources).slice(0,12000)}`,
   'All sources are attributed *news leads*, NOT independently verified financial facts. Flag gaps and never invent citations or claims of tool/browser access. Independent opinion, no consensus pressure.',
   `Return ONLY JSON: {"scores":{"potential":0-25,"evidence":0-25,"riskReward":0-20,"catalysts":0-15,"liquidity":0-15},"approve":false,"reasoning":"explain","risks":"explain","sourceRefs":["exact source id from above"],"limitations":["unverified source material"]}.`,
   'Approval means READY TO SPEND A LIMITED RESEARCH SLOT, NOT approval for investment, paper orders, or truth certification. Lack of evidence justifies a low score or rejection.'
  ].join('\n');
  try{const output=await model(agent,prompt,{gd04c:true,caseId:id,attemptId:attempt.id});
   if(!output?.receiptId||!text(output.content,12000))throw Error('GD04C_AUTHENTIC_HERMES_COMPLETION_MISSING');
   const assessment=validateReview(parseModel(output.content),item);
   attempt.status='COMPLETED';attempt.receiptId=text(output.receiptId,150);
   item.reviews[agent]={...assessment,receiptId:attempt.receiptId,at:new Date(now()).toISOString(),modelOrigin:'HERMES_OBSERVED_COMPLETION'};
   item.updatedAt=new Date(now()).toISOString();commit('EVIDENCE_LINKED_LEADERSHIP_REVIEW_COMPLETED',id,{agent,receiptId:attempt.receiptId,score:assessment.total,approve:assessment.approve});
   return formatted(item);
  }catch(e){attempt.status='NEEDS_REVIEW';attempt.error=text(e.message,250);commit('LEADERSHIP_MODEL_UNCERTAIN_OR_INVALID',id,{agent,error:attempt.error});throw e;}
  finally{processing=false;}
 }
 function activate(id){verify();const i=byId(id);
  if(i.state==='ACTIVE_RESEARCH')return formatted(i);
  if(i.state!=='LONG_TERM_WATCH'&&!['QUEUED','READY_FOR_RESEARCH'].includes(i.state))throw Error('GD04C_INVALID_ACTIVATION_STATE');
  if(db.items.filter(x=>x.state==='ACTIVE_RESEARCH').length>=3)throw Error('GD04C_THREE_CASE_HARD_LIMIT');
  if(!i.reviews.Rachel?.approve||!i.reviews.Dimon?.approve||
    !i.reviews.Rachel?.receiptId||!i.reviews.Dimon?.receiptId)throw Error('GD04C_BOTH_RECEIPT_BACKED_APPROVALS_REQUIRED');
  const publishers=new Set(i.sources.filter(x=>i.reviews.Rachel.sourceRefs.includes(x.id)||i.reviews.Dimon.sourceRefs.includes(x.id)).map(s=>s.publisher));
  if(publishers.size<2)throw Error('GD04C_TWO_DISTINCT_ATTRIBUTED_SOURCES_REQUIRED');
  // A research case is just an intake until the existing V830 or an authorised engine executes it.
  if(research?.submit){const existing=research.submit({title:i.title,objective:i.thesis,priority:'NORMAL'},{origin:'OWNER'});i.caseId=existing.id;}
  i.state='ACTIVE_RESEARCH';i.updatedAt=new Date(now()).toISOString();commit('UNANIMOUSLY_ACTIVATED_RESEARCH_SLOT',id,{caseId:i.caseId,tradeAuthorised:false});return formatted(i);
 }
 function finish(id,{meetingId,reason}={}){verify();const i=byId(id);
  if(i.state!=='ACTIVE_RESEARCH'||!text(reason,500)||!meetingId)throw Error('GD04C_COMPLETION_REQUIRES_RECORDED_MEETING_AND_REASON');
  // The existing committee source-of-truth must be checked by caller; no synthetic meeting record may release a slot.
  if(!research?.meetingVerified?.(meetingId,i.caseId))throw Error('GD04C_ORIGINAL_MEETING_RECORD_UNVERIFIED_OR_CASE_UNLINKED');
  if(db.items.some(x=>x.id!==id&&x.meetingId===meetingId))throw Error('GD04C_MEETING_ALREADY_LINKED_TO_ANOTHER_CASE');
  i.state='MEETING_REVIEWED';i.meetingId=meetingId;i.reason=text(reason,500);commit('EXISTING_MEETING_REFERENCED_SLOT_RELEASED',id,{meetingId});return formatted(i);
 }
 const summaries=()=>db.items.slice().reverse().map(formatted);
 function report(){verify();const items=summaries();return {generatedAt:new Date(now()).toISOString(),title:'ONE DESK — Daily CEO Intelligence Brief (PREVIEW, NOT EMAILED)',
  total:items.length,active:items.filter(i=>i.state==='ACTIVE_RESEARCH'),watchlist:items.filter(i=>i.state!=='ACTIVE_RESEARCH'),
  meetingReviewed:items.filter(i=>i.state==='MEETING_REVIEWED'),
  discussions:items.filter(i=>(i.reviews.Rachel||i.reviews.Dimon)&&i.state!=='ACTIVE_RESEARCH'),
  note:'CEO score and CIO score originate from actual Hermes receipts when present. "Jamie independent assessment" is PENDING: existing CEO Dimon seat cannot independently audit itself. Email delivery not configured.',
  mailDelivery:'NOT_CONFIGURED',riskDecision:'NO_TRADE',researchOutputs:items.map(i=>({id:i.id,caseId:i.caseId,meetingId:i.meetingId,sourceReferences:i.sources.map(s=>s.id)}))};}
 function status(){verify();return {release:'GD04-C DEVELOPMENT',watchlist:db.items.length,active:db.items.filter(x=>x.state==='ACTIVE_RESEARCH').length,
  maxActive:3,scanCadenceMinutes:Math.round(intervalMs/60000),feedsConfigured:feeds.length,scans:db.scans.slice(-10),
  mandate:db.mandate?{enabled:!!allowed(),autoReview:db.mandate.autoReview,used:db.mandate.callsUsed,maxCalls:db.mandate.maxCalls,expiresAt:db.mandate.expiresAt}:null,
  leadership:LEADERS,meetingRoomTopicsAtOnce:1,mailDelivery:'NOT_CONFIGURED',liveTrade:'OFF',
  notice:'Scanned headlines are UNVERIFIED. Two separate authenticated leader assessments and two publisher sources required before research activation.'};}
 let scanning=false;
 async function scan(){verify();if(scanning)return {status:'ALREADY_RUNNING'};scanning=true;
  const cycle={id:crypto.randomUUID(),at:new Date(now()).toISOString(),status:'STARTED',seen:0,added:0,errors:[]};
  db.scans.push(cycle);if(db.scans.length>500)db.scans.shift();commit('MARKET_NEWS_SCAN_STARTED',null,{scanId:cycle.id,feeds:feeds.length});
  const errors=[];let seen=0,added=0;
  try{
   for(const url of feeds.slice(0,10)){
    if(!hostOf(url)){errors.push('INVALID_HTTPS_FEED');continue;}
    try{const records=await feedReader(url);if(!Array.isArray(records))throw Error('INVALID_FEED_RESPONSE');
     for(const record of records.slice(0,8)){
      seen++;if(!record?.title||!hostOf(record.url))continue;
      const exists=db.items.some(i=>i.sources.some(s=>s.url===record.url));if(exists)continue;
      if(db.items.length>=1000)break;
      add({title:record.title,thesis:`Unverified market/news lead from ${hostOf(record.url)}. Verify primary disclosures, market relevance and financial claims before action.`,origin:'FEED_DISCOVERY',sources:[record]});added++;
     }
    }catch(e){errors.push(text(e.message,100)||'FEED_FAILED');}
   }
   cycle.seen=seen;cycle.added=added;cycle.errors=errors;cycle.status=!feeds.length?'NO_FEEDS_CONFIGURED':errors.length?'DEGRADED':'COMPLETE';
   cycle.completedAt=new Date(now()).toISOString();commit('MARKET_NEWS_SCAN_FINISHED',null,{scanId:cycle.id,found:cycle.added,status:cycle.status});
   // At most one candidate per scan; only actually enabled, bounded Owner model mandate may spend.
   if(allowed()&&db.mandate.autoReview){const pending=db.items.find(x=>x.origin==='FEED_DISCOVERY'&&x.sources.length&&!x.reviews.Rachel&&!x.attempts.Rachel);
    if(pending){try{await review(pending.id,'Rachel');}catch(e){errors.push('RACHEL_REVIEW_BLOCKED');}
     if(allowed()&&pending.reviews.Rachel&&!pending.attempts.Dimon)try{await review(pending.id,'Dimon');}catch(e){errors.push('CEO_REVIEW_BLOCKED');}}
   }
   return copy(cycle);
  }finally{scanning=false;}
 }
 // On restart an interrupted scan is explicitly not marked completed.
 for(const c of db.scans)if(c.status==='STARTED'){c.status='INTERRUPTED';c.completedAt=null;}
 if(db.scans.some(c=>c.status==='INTERRUPTED'))commit('RESTART_INTERRUPTED_SCAN_RECORDED',null);
 const timer=autoTimer?setInterval(()=>void scan().catch(()=>{}),intervalMs):null;timer?.unref?.();
 return {add,addEvidence,activate,finish,review,mandate,list:summaries,detail:id=>formatted(byId(id)),report,status,scan,verify,stop:()=>clearInterval(timer),file};
}
function attach(app,{service}={}){if(!service)throw Error('GD04C_WATCHLIST_SERVICE_REQUIRED');const {localOnly}=require('../hermesGatewayProbe');app.use('/api/v024c',localOnly);
 const wrap=fn=>async(req,res)=>{try{res.setHeader('Cache-Control','no-store');res.json(await fn(req));}catch(e){res.status(409).json({status:'BLOCKED',error:text(e.message,240)});}};
 app.get('/api/v024c/status',wrap(()=>service.status()));app.get('/api/v024c/items',wrap(()=>({items:service.list()})));
 app.get('/api/v024c/items/:id',wrap(req=>service.detail(req.params.id)));
 app.post('/api/v024c/items',wrap(req=>service.add(req.body||{})));
 app.post('/api/v024c/items/:id/evidence',wrap(req=>service.addEvidence(req.params.id,req.body||{})));
 app.post('/api/v024c/items/:id/review/:agent',wrap(req=>service.review(req.params.id,req.params.agent)));
 app.post('/api/v024c/items/:id/activate',wrap(req=>service.activate(req.params.id)));
 app.post('/api/v024c/items/:id/finish',wrap(req=>service.finish(req.params.id,req.body||{})));
 app.post('/api/v024c/mandate',wrap(req=>service.mandate(req.body||{})));
 app.get('/api/v024c/report',wrap(()=>service.report()));app.post('/api/v024c/scan',wrap(()=>service.scan()));return service;}
module.exports={create,attach,validateReview,parseFeed,APPROVAL,LEADERS};
