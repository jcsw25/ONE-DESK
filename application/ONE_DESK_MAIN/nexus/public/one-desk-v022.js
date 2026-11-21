/* GD03 / Directive 022 — ONE DESK's original shell, source-linked v830 autonomy + Hale. */
'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const clean=(x,n=400)=>String(x??'—').slice(0,n);
 const elt=(tag,klass,content)=>{const n=document.createElement(tag);if(klass)n.className=klass;if(content!==undefined)n.textContent=clean(content);return n;};
 const section=(parent,title,detail,status)=>{const box=elt('div','gd03-row');box.append(elt('strong','',title),elt('p','',detail));
  if(status)box.append(elt('small','gd03-chip',status));parent.append(box);};
 const render=(id,items,empty,callback)=>{const host=$(id);if(!host)return;host.replaceChildren();
  if(!items?.length){host.append(elt('p','gd03-empty',empty));return;}
  for(const item of items.slice(0,15))callback(host,item);
 };
 const statusLine=(id,val)=>{const n=$(id);if(n)n.textContent=clean(val,450);};
 async function get(url){const r=await fetch(url,{method:'GET',cache:'no-store',headers:{Accept:'application/json'}});
  if(!r.ok)throw Error(`${url}: ${r.status}`);return r.json();}
 let busy=false;
 async function refresh(){if(busy)return;busy=true;
  try{
   const [inv,hale]=await Promise.all([get('/api/v022/status'),get('/api/v022/hale')]);
   statusLine('gd03ResearchStatus',`Research: ${inv.state} · ${inv.research.length} archived tasks · ${inv.hypotheses.length} structured hypotheses · paper auto-entry: ${inv.capabilities.automaticPaperEntry}`);
   render('gd03Topics',inv.research,'No recorded autonomous research. V830 remains dependent on an explicit bounded research mandate.',(host,x)=>section(host,`${x.symbol} · ${x.title}`,`Origin: ${x.origin} · Genuine contributions: ${x.meaningfulContributions} · Last update ${x.updatedAt}`,x.status));
   render('gd03Hypotheses',inv.hypotheses,'No forecast admitted from authenticated research receipts.',(host,x)=>section(host,`${x.symbol} · ${x.direction} · ${x.horizonDays}d`,`Source research ${x.jobId} · Billed receipt: ${x.originalSynthesisReceipt} · Baseline ${x.baselineEvidenceId||'UNVERIFIED'} · Target ${x.targetAt}`,x.status));
   render('gd03Decisions',inv.decisions,'No real policy evaluation yet. Trading policy is not implied by a model forecast.',(host,x)=>section(host,x.action,`Hypothesis ${x.hypothesisId} · ${x.reason} · No paper order created`,x.authority));
   render('gd03Monitoring',inv.monitoring,'No source-backed adverse thesis monitoring events.',(host,x)=>section(host,x.code,`Source ${x.sourceEvidenceId} · ${x.priceChangePct}% · ${x.action}`,x.modelReview));
   statusLine('gd03EvaluationSummary',`Prospective evaluations ${inv.evaluationSummary.sampleSize} · Directional accuracy ${inv.evaluationSummary.directionalAccuracy??'UNAVAILABLE'} · Mean Brier ${inv.evaluationSummary.meanBrier??'UNAVAILABLE'} · ${inv.evaluationSummary.interpretation}`);
   render('gd03Evaluations',inv.evaluations,'No eligible future verified outcome yet; none invented.',(host,x)=>section(host,x.hypothesisId,`Direction: ${x.directionOutcome} · Return ${x.observedReturnPct}% · Brier ${x.brierScore??'NOT_ESTIMATED'} · Outcome source ${x.outcomeEvidenceId} · No financial P&L inferred`,x.confidence));
   statusLine('gd03HaleStatus',`${hale.counters.verified} validated source records · ${hale.counters.rejected} rejected · ${hale.counters.open} open incidents · model review: ${hale.liveIndependentHermesHale}`);
   render('gd03HaleIncidents',hale.incidents,'No persisted integrity incidents. This is not proof that all sources are available or validated.',(host,x)=>section(host,`Incident ${x.id}`,`${x.reasons.join(', ')} · Evidence ${x.evidenceId} · Action ${x.action}`,x.status));
  }catch(e){statusLine('gd03ResearchStatus',`UNVERIFIED — ${clean(e.message,170)}`);statusLine('gd03HaleStatus','UNVERIFIED — backend connection unavailable');}
  finally{busy=false;}
 }
 window.addEventListener('DOMContentLoaded',()=>{for(const id of ['gd03RefreshResearch','gd03RefreshHale'])$(id)?.addEventListener('click',refresh);
  void refresh();const timer=setInterval(()=>{if(!document.hidden)void refresh();},30000);window.addEventListener('pagehide',()=>clearInterval(timer),{once:true});});
})();
