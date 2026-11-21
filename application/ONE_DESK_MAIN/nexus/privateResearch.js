'use strict';
const project={name:'Luna Desk',purpose:'Research stocks, crypto and other investment opportunities; develop evidence-backed LONG/SHORT cases for several days to weeks.',workflow:'One hourly Australia/Sydney board meeting. Bobby facilitates; Elon serves as CEO, Dalio as CIO, and Dimon is a separate non-executive Chairman with read-only oversight. Review carried work, news, stocks, crypto, conclusions, votes and genuine requests for human help. Unfinished tasks and results persist across restarts.',execution:'Real and forward trading OFF. Paper plans require sourced fresh prices, thesis, counterargument, invalidation, confidence, margin <= USD 1000, synthetic leverage 10–25x, TP and SL. Never force a fill.',architecture:'Local Express dashboard on port 3020; local Ollama shared model with separate agent roles and persistent work memories. Registered quantitative research worker, source feeds, paper ledger, meeting transcripts and human-help inbox. Private chat reads public work but never publishes private messages to colleagues.',limits:'A shared local model is not 14 separate trained models. Saved reflections are not weight training or proof of improving accuracy. Data outages must be reported as blocked. Animated activity is illustrative.'};
function create({getState,getProfile,request=fetch}){
 function tasks(state){return [...(state.agents?.workQueue||[]),...(state.quant?.pending||[]),...(state.quant?.recentReviewed||[])];}
 function trim(value,max=1200){return typeof value==='string'?value.slice(0,max):value;}
 function task(t){return {id:t.id,owner:t.owner,symbol:t.symbol,status:t.status,objective:trim(t.objective||t.question),blocker:trim(t.blocker||t.blockedReason),nextAction:trim(t.nextAction),result:t.result,updatedAt:t.updatedAt};}
 function context(name){
  const s=getState(),p=getProfile(name),own=tasks(s).filter(t=>t.owner===name);
  return {at:Date.now(),project,sharedForum:s.sharedForum,projectUpdates:[{title:'Shared knowledge and macro tools',status:'Public FRED economic series, official Fed/RBA feeds, selected official HTML documents, evidence-library search and synthetic leverage stress. Paid subscriptions are not connected. Retrieval and feedback do not update model weights.',url:'/knowledge.html'},{title:'Ticker argument and research progress fixes',author:'Codex, not Ada or another board agent',status:'Verified live: malformed TSLA-USD diagnostic argument resolves to TSLA and SOL resolves to SOL-USD; both history feeds returned observations. Added numerical-direction checks and a bounded repair attempt. Ada coordinator task still requires substantive follow-up; do not claim it completed.',verifiedDate:'2026-11-15 Australia/Sydney'},{title:'Dalio interest-rate scenario research',status:'Hypothetical 100/200/300 bp scenario tool available; missing portfolio inputs remain blocked. Shared project opened with Dalio, Omar and Sana.',url:'/macro.html',tool:'project_context macro_scenarios'},{title:'Bobby data-quality research request',status:'Research note completed by Codex at the human request; your independent review remains pending.',url:'/data-quality.html',takeaways:'Validate source timestamps, coverage and units; never impute executable quotes; retain blockers and rejected results. Recommendations are not automatically implemented.'}],agent:{name,status:p?.status,lastError:p?.lastError},ownTasks:own.slice(0,8).map(t=>({...task(t),result:undefined})),totalOwnTasks:own.length,recentWork:(p?.memory||[]).slice(-3).map(m=>({at:m.at,taskId:m.taskId,topic:m.topic,text:trim(m.text),reflection:trim(m.reflection),nextCheck:trim(m.nextCheck)})),meeting:{id:s.current?.id,status:s.current?.status,topic:s.current?.topic,phase:s.current?.phase,nextAt:s.nextAt},carryForward:(s.quant?.unfinished||[]).slice(0,4),dataStatus:s.quant?.error||null};
 }
 async function execute(name,call,signal,scope){
  const governance=require('./governance').current();
  if(['message_log_lookup','roster_lookup','task_lookup','evidence_lookup'].includes(call.tool)){if(!governance)throw Error('Ledger lookup unavailable');return governance.lookup(name,scope,call.tool,call.argument);}
  signal?.throwIfAborted();
  const at=Date.now();
  if(call.tool==='asset_graph')return require('./investmentWorkbench').current()?.graph(call.argument||'TSLA')||{unavailable:true,error:'Asset graph not available'};
  if(call.tool==='recommendations')return {cards:require('./investmentWorkbench').current()?.snapshot().cards.filter(c=>!call.argument||c.asset===call.argument)||[]};
  if(call.tool==='pipeline_lookup'){const pipeline=require('./dataPipeline').current();if(!pipeline)return {unavailable:true};let query;try{query=JSON.parse(call.argument||'{}');}catch{query={asset:call.argument};}return {records:pipeline.lookup(query)};}
  if(['macro_data','official_news','read_official','knowledge_search','leverage_stress'].includes(call.tool))return require('./knowledgeHub').get().run(call.tool,call.argument);
  // Only fixed public source hosts; no arbitrary URLs, filesystem paths, credentials or order tools.
  const external=(url,options={})=>request(url,{...options,signal:AbortSignal.any([signal||new AbortController().signal,options.signal||AbortSignal.timeout(10000)])});
  if(call.tool==='quote'){const q=await require('./boardPaper').quote(require('./marketSymbol').resolve(call.argument).symbol,external);return {...q,checkedAt:at,fresh:require('./boardPaper').validQuote(q,Date.now()),limitation:'A stale/closed-market quote is not executable; prices may be delayed.'};}
  if(call.tool==='price_history')return require('./agentTools').priceHistory(call.argument,external);
  if(call.tool==='search_news'){
   if(require('./dataPipeline').current()){const result=require('./dataPipeline').current().searchNews(call.argument);if(!result.articles.length)return {...result,unavailable:true,error:'No matching available scheduled headlines'};return result;}
   if(typeof call.argument!=='string'||!call.argument.trim()||call.argument.length>220)throw Error('News query must contain 1–220 characters');
   const source='https://news.google.com/rss/search?q='+encodeURIComponent(call.argument+' when:1d')+'&hl=en-AU&gl=AU&ceid=AU:en';
   const r=await external(source);if(!r.ok)throw Error('Google News HTTP '+r.status);
   return {access:'headline_only',fullDocumentRetrieved:false,paidSubscriptionConnected:false,checkedAt:at,source,articles:require('./meetingNews').parse(await r.text(),'Google News',at,86400000,'all').slice(0,8),limitation:'Headline search only, not full article verification; publication times supplied by RSS.'};
  }
  const s=getState();
  if(call.tool==='task_detail'){const t=tasks(s).find(t=>t.id===call.argument);if(!t)throw Error('Task not found');return {checkedAt:at,task:task(t),history:(t.history||[]).slice(-2)};}
  if(call.tool==='project_context'){
   if(call.argument==='macro_scenarios')return require('./macroScenarios').analyse();
   if(call.argument==='data_quality')return {source:'/data-quality.html',text:require('fs').readFileSync(require('path').join(__dirname,'public','data-quality.md'),'utf8')};
   if(call.argument==='meeting')return {checkedAt:at,topic:s.current?.topic,agenda:s.current?.agenda,messages:(s.current?.messages||[]).slice(-10),summaries:s.current?.summaries};
   if(call.argument==='paper')return {checkedAt:at,policy:s.paper?.policy,accounts:s.paper?.accounts,trades:s.paper?.trades?.slice(-10),proposals:s.paper?.proposals?.slice(-5)};
   if(call.argument==='research')return {checkedAt:at,research:s.research,requiredReviews:s.quant?.requiredReviews?.slice(0,5)};
   return {checkedAt:at,...context(name),taskIndex:tasks(s).map(t=>({id:t.id,owner:t.owner,status:t.status,objective:trim(t.objective||t.question,180)}))};
  }
  throw Error('Unknown read-only tool');
 }
 async function run(name,call,signal,scope='shared'){const guard=require('./governance').current();return guard?guard.tool(name,scope,call.tool,call.argument,()=>execute(name,call,signal,scope)):execute(name,call,signal,scope);}
 return {context,run};
}
module.exports={create,project};
