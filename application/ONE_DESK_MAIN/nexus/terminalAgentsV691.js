'use strict';
/** Owner-started TWO real Hermes model reviews; only resulting fictional paper orders. */
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {write}=require('./persistJSON');
const {validateSymbol}=require('./terminalMarketV691');
const DEFAULT=path.join(__dirname,'data','terminal-v691','agent-work.json');
const trim=x=>String(x||'').trim();
function parse(text){
 let s=trim(text).replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
 const start=s.indexOf('{'),end=s.lastIndexOf('}');if(start<0||end<start)throw Error('MODEL_JSON_FORMAT_REQUIRED');
 let out;try{out=JSON.parse(s.slice(start,end+1));}catch{throw Error('MODEL_JSON_PARSE_FAILED');}
 if(!out||typeof out!=='object'||Array.isArray(out))throw Error('MODEL_JSON_OBJECT_REQUIRED');return out;
}
function create({file=DEFAULT,market,paper,respond=null,now=Date.now}={}){
 if(!market||!paper)throw Error('Terminal market and paper services required');fs.mkdirSync(path.dirname(file),{recursive:true});
 let db=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{schema:1,jobs:[]};if(db.schema!==1||!Array.isArray(db.jobs))throw Error('Agent terminal history corrupt; original preserved');
 for(const j of db.jobs)if(j.status==='RUNNING'){j.status='INTERRUPTED';j.error='Server stopped during paid Hermes calls. No automatic retry or paper fill.';}
 let busy=false;
 const save=()=>write(file,db);
 const jobs=()=>db.jobs.slice(-25).reverse().map(j=>({...j}));
 async function realTurn(agent,prompt){
  let receipt=null,result=null;
  const exec=respond||require('./hermesMessaging').converse;
  await exec(agent,prompt,[],event=>{if(event?.type==='done'&&event.message?.status==='complete'&&trim(event.message?.content)){result=event.message.content;receipt={id:event.message.id||null,at:event.message.at||new Date(now()).toISOString(),modelEvidence:event.message.modelEvidence||null};}},{safeResearchOnly:true,storageDirectory:path.join(path.dirname(file),'agent-sessions')});
  if(!result||!receipt)throw Error('NO_AUTHENTIC_HERMES_COMPLETION');return {text:result,receipt};
 }
 async function start({symbol,approval}={}, {researchContext=null}={}){
  validateSymbol(symbol);
  if(approval!=='RUN TWO HERMES PAPER AGENTS')throw Error('OWNER_APPROVAL_REQUIRED_FOR_TWO_PAID_AGENT_CALLS');
  if(busy)throw Error('AGENT_TRADE_REVIEW_ALREADY_RUNNING');
  if(!paper.summary().enabled)throw Error('ENABLE_TERMINAL_PAPER_MODE_FIRST');
  if(!respond&&(process.env.LUNA_HERMES_PROBE!=='1'||!require('./hermesGatewayProbe').hasAttachConfig()))throw Error('HERMES_GATEWAY_NOT_CONNECTED');
  if(researchContext&&(!/^v703-[a-f0-9]{24}$/.test(researchContext.candidateId||'')||!['LONG','SHORT'].includes(researchContext.direction)||!researchContext.meetingId||!researchContext.evidenceDigest))throw Error('V703_INTERNAL_RESEARCH_PROVENANCE_INVALID');
  busy=true;const job={id:crypto.randomUUID(),symbol,researchCandidateId:researchContext?.candidateId||null,status:'RUNNING',phase:'MERIDIAN',createdAt:new Date(now()).toISOString(),comments:[],error:null,orderId:null};db.jobs.push(job);save();
  try{
   const first=await market.quote(symbol,{force:true});
   const researchBrief=researchContext?`Original verified committee ${researchContext.meetingId} selected ${researchContext.direction} at ${researchContext.confidencePct}% subjective confidence. Research candidate ${researchContext.candidateId}, evidence digest ${researchContext.evidenceDigest}. Source data represents HISTORICAL meeting context, NOT current market conditions. Original CEO thesis: ${trim(researchContext.thesis).slice(0,1200)}. Independently test this thesis and decline if unsupported. If proposing a trade, the research-linked order must preserve committee direction; do not reverse it silently.`:'';
   const m=await realTurn('Meridian',`Luna Desk TERMINAL PAPER proposal. You are Meridian, quantitative strategy reviewer. This is one explicitly Owner-requested model call, not autonomous model training or live trading. Current verified ${symbol}-USD Coinbase public spot quote: ${first.price} at ${first.at}, provider ${first.provider}. No current fundamental evidence or backtests supplied. ${researchBrief} You may decline. Suggest one fictional cross-margin trade (1–5× agent leverage only; Owner manual ticket allows 1–50×) only if your analysis supports a falsifiable paper experiment. No broker orders. Return ONLY strict JSON: {"verdict":"TRADE" or "NO_TRADE", "side":"LONG" or "SHORT" or null, "notionalUsd": number or null, "leverage": integer 1 to 5 or null, "stopPct": number or null, "takePct": number or null, "reason":"short concrete thesis and limitations"}. Agent limits: $25-$2500 notional, integer leverage 1–5, stop 0.2–5%, take 0.2–15%; combined gross stop risk and costs must be under 10% of account equity. Never describe a strategy as proven.`);
   job.comments.push({agent:'Meridian',text:m.text,receipt:m.receipt,hash:crypto.createHash('sha256').update(m.text).digest('hex')});save();const thesis=parse(m.text);
   if(thesis.verdict==='NO_TRADE'){job.status='NO_TRADE';job.phase='FINISHED';job.finishedAt=new Date(now()).toISOString();save();return {...job};}
   if(thesis.verdict!=='TRADE'||!['LONG','SHORT'].includes(thesis.side))throw Error('MERIDIAN_INVALID_TRADE_PLAN');
   if(researchContext&&thesis.side!==researchContext.direction){job.status='BLOCKED';job.error='MERIDIAN_DISAGREED_WITH_COMMITTEE_DIRECTION_NO_ORDER';save();return {...job};}
   const terms={symbol,side:thesis.side,type:'MARKET',notionalUsd:thesis.notionalUsd,leverage:thesis.leverage==null?1:Number(thesis.leverage),stopPct:thesis.stopPct,takePct:thesis.takePct};if(!Number.isInteger(terms.leverage)||terms.leverage<1||terms.leverage>5)throw Error('AGENT_LEVERAGE_LIMIT_1_TO_5');if(!Number.isFinite(Number(terms.notionalUsd))||Number(terms.notionalUsd)>2500)throw Error('AGENT_NOTIONAL_LIMIT_2500');
   require('./terminalPaperV691').validRequest(terms);job.phase='CIRCUIT';save();
   const c=await realTurn('Circuit',`Luna Desk TERMINAL PAPER execution-risk review. You are Circuit, independent venue and risk specialist. Meridian proposed a fictional ${thesis.side} ${symbol}-USD position with USD ${thesis.notionalUsd} at ${terms.leverage}× cross leverage, stop ${thesis.stopPct}%, target ${thesis.takePct}%. Original Coinbase public quote ${first.price} at ${first.at}. Meridian wrote: ${trim(thesis.reason).slice(0,850)}. ${researchBrief} Independently challenge source freshness, volatility, absence of proven alpha, direction, spreads and deterministic stop risk. This is NOT a broker account. Return ONLY JSON: {"verdict":"APPROVE" or "BLOCK", "reason":"concrete reason with limitations"}. Approve only the exact terms or block. No changing size/side/brackets.`);
   job.comments.push({agent:'Circuit',text:c.text,receipt:c.receipt,hash:crypto.createHash('sha256').update(c.text).digest('hex')});save();const risk=parse(c.text);
   if(risk.verdict!=='APPROVE'){job.status='BLOCKED';job.error='CIRCUIT_REJECTED: '+trim(risk.reason).slice(0,170);job.finishedAt=new Date(now()).toISOString();save();return {...job};}
   job.phase='ENTERING_PAPER';save();const last=await market.quote(symbol,{force:true});
   if(Math.abs(last.price/first.price-1)>0.01)throw Error('PRICE_CHANGED_OVER_1_PERCENT_DURING_REVIEW');
   const evidence=job.comments.map(x=>({agent:x.agent,id:x.receipt.id,replyHash:x.hash}));
   const researchLink=researchContext?{candidateId:researchContext.candidateId,meetingId:researchContext.meetingId,evidenceDigest:researchContext.evidenceDigest,decisionReceiptId:researchContext.decisionReceiptId,ownerAuthorizationId:researchContext.ownerAuthorizationId}:null;
   const result=paper.submit({...terms,clientOrderId:'agent-'+job.id},last,{source:'MERIDIAN_CIRCUIT_REVIEWED',agentEvidence:evidence,researchLink});
   job.orderId=result.order.id;job.status='PAPER_FILLED';job.phase='FINISHED';job.finishedAt=new Date(now()).toISOString();save();return {...job};
  }catch(e){job.status='FAILED';job.error=String(e.message||e).slice(0,300);job.phase='FAILED';job.finishedAt=new Date(now()).toISOString();save();return {...job};}
  finally{busy=false;}
 }
 save();return {start,jobs,state:()=>({busy,jobs:jobs()})};
}
module.exports={create,parse};
