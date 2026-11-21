'use strict';
const profiles=require('./boardProfiles');
const research=require('./boardResearch');
const roles={
 Bobby:'Moderate the case. Keep the agreed topic fixed, enforce answers to outstanding questions, record Elon and Dalio’s decisions and dissent, and assign unresolved work. Do not substitute your investment judgement for the two co-leads or claim unanimous agreement.',
 Maya:'Measure the actual price evidence with price_history. State levels, trend, observation date and what would invalidate the directional reading.',
 Sana:'Use search_news to investigate the specific case. Distinguish recent events from older headlines and explain which business or policy fact changes the thesis.',
 Nia:'Check chronology and urgency. Identify what is new this hour, whether it affects this case, and whether a human needs to review it now.',
 Elon:'You are an investment co-lead, not a passive adviser. Set a precise business question, direct a named specialist to answer it using followUp, challenge the answer and decide whether the thesis is supported. Develop the business mechanism: product demand, competitive advantage, manufacturing, incentives or adoption. Challenge a specific claim already made; separate evidence from hypothesis.',
 Dalio:'You are an investment co-lead, not a passive adviser. Test Elon’s thesis against macro conditions, direct a named specialist to resolve a concrete uncertainty using followUp, and explicitly agree or disagree on the decision. Develop the macro mechanism: financing, rates, debt, currencies, policy and political incentives. Challenge a specific causal link rather than repeating generic macro caveats.',
 Leo:'Present the strongest defensible long thesis for this specific case, citing supplied evidence and the condition that would make you abandon it.',
 Rhea:'Stress-test that thesis. Present the strongest contrary scenario and a concrete observation that would settle the disagreement. Do not repeat generic downside warnings.',
 Quinn:'Audit the numerical argument. Compare the actual supplied figures, identify dependent indicators and state what the data can and cannot establish.',
 Dex:'Assess executable liquidity, carry and timing for this case. If inputs are missing, identify an exact required input and task instead of inventing spreads or borrow costs.',
 Vera:'Challenge the most consequential unsupported claim in the conversation. Name the claim and an alternative explanation; specify evidence that distinguishes them.',
 Omar:'State the thesis invalidation, scenario risk and missing portfolio constraints. Propose a concrete research disposition without inventing position sizing.',
 Ada:'Reconcile completed research against promised actions. Assign an exact unresolved task to a named owner and a next check; avoid saying only that more research is needed.',
 Inez:'Audit provenance and contradictions. Identify a corrected claim or unresolved disagreement and judge whether the proposed disposition follows from the actual evidence.'
};
function caseCandidates(current){
 const result=[];
 for(const item of current?.cases||[]){
  if(!item.symbol||!item.id.endsWith('-r5'))continue;
  const readings=[item.evidence,...(item.contributions||[]).flatMap(c=>(c.tools||[]).map(t=>t.result))].filter(d=>d?.symbol===item.symbol&&Number.isFinite(d.last)&&d.last>0&&Number.isFinite(d.observedAt)&&d.observedAt<=Date.now()+60000&&Date.now()-d.observedAt<5*86400000&&/^https:\/\//.test(d.source||''));
  const reading=readings.at(-1);if(reading&&/^(LONG|SHORT) WATCHLIST$/.test(reading.stance))result.push(reading);
 }
 return [...new Map(result.map(item=>[item.symbol,item])).values()].slice(0,5);
}
async function build(phase,{current,previous,newsMonitor,getDesk,mandate}){
 const report=mandate?.status().latest;
 if(phase.id==='vote'){
  const candidates=caseCandidates(current);
  const result=require('./boardVoting').build({...current,decisions:candidates},{id:report?.id||'agent-research-'+current.id,rankedCandidates:candidates});
  // Opening, seconding and results are actual ballot mechanics; never scripted opinions.
  result.lines=result.lines.filter(line=>line.kind==='vote-open'||line.kind==='vote-cast'||line.kind==='vote-result');
  for(const line of result.lines)if(line.kind==='vote-open')line.text='Ballot opened for '+line.topic+'. Recorded individual AI choices will now be counted; missing responses are shown as unavailable, never fabricated.';
  return {...result,workflowVersion:3,engineRevision:5};
 }
 if(phase.id==='next'){
  const candidates=caseCandidates(current);
  const lines=candidates.flatMap(candidate=>{
   const dossier=current.cases.find(c=>c.symbol===candidate.symbol&&c.id.endsWith('-r5'));
   return profiles.map(person=>({speaker:person.name,to:'Bobby',topic:candidate.symbol+' — independent LONG / SHORT assessment, several days to weeks',caseId:dossier.id,voteSymbol:candidate.symbol,stage:'ballot-review',objective:'Evaluate ONLY '+candidate.symbol+'. Return exactly one vote for this symbol, LONG or SHORT with confidence 0–100. Use the case evidence and address the strongest counterargument. Do not reuse a thesis about a different asset. No claim of causation without evidence.'}));
  });
  return {workflowVersion:3,engineRevision:5,lines,decisions:[],articles:[],summary:'Individual asset assessments recorded before voting.',capturedAt:Date.now()};
 }
 let decisions=[],articles=[],cases=[];
 if(phase.id==='stocks'||phase.id==='crypto'){
  decisions=phase.id==='stocks'?await research.stocks():await research.crypto(getDesk);
  const ranked=(report?.rankedCandidates||[]).filter(c=>decisions.some(d=>d.symbol===c.symbol));
  const focus=decisions.find(d=>d.symbol===ranked[0]?.symbol)||decisions.find(d=>d.last)||decisions[0];
  cases=[{id:phase.id+'-'+(focus?.symbol||'data')+'-r5',title:focus?.symbol+' — LONG or SHORT over several days to weeks?',symbol:focus?.symbol,evidence:focus,comparisons:decisions.filter(d=>d!==focus).slice(0,3),status:'Researching',contributions:[],findings:[]}];
 }else if(phase.id==='news'){
  const news=await newsMonitor.check();current.newsCheck=news;
  articles=[...(report?.agents||[]).flatMap(a=>a.articles||[]),...(news.dayItems||news.items)].sort((a,b)=>b.publishedAt-a.publishedAt);
  const seen=new Set();articles=articles.filter(a=>{if(seen.has(a.url))return false;seen.add(a.url);return true;}).slice(0,8);
  const focus=articles.find(a=>a.publishedAt>Date.now()-3600000)||articles[0];
  cases=[{id:'news-'+current.id+'-r5',title:focus?focus.title:'Identify a material current event; no verified lead yet',articles:focus?[focus]:[],status:'Researching',contributions:[],findings:[]}];
 }else cases=[{id:phase.id+'-'+current.id+'-r5',title:phase.title,status:'Working',contributions:[],findings:[]}];
 current.cases=current.cases||[];current.cases.push(...cases);
 const dossier=cases[0];
 dossier.objective=phase.goal;dossier.expectedOutput=dossier.symbol?'LONG/SHORT case with confidence, evidence, countercase, invalidation and queued follow-up; unresolved gaps remain explicit.':'A sourced conclusion or exact blocker with a named, queued next action.';
 const order=['stocks','crypto'].includes(phase.id)?['Maya','Dex','Sana','Quinn','Leo','Rhea','Vera','Omar','Nia','Ada','Elon','Dalio','Bobby','Inez','Ada','Elon','Dalio','Bobby']:phase.id==='news'?['Sana','Elon','Dalio','Nia','Maya','Leo','Rhea','Quinn','Dex','Vera','Omar','Ada','Inez','Elon','Dalio','Bobby']:phase.id==='tools'?['Bobby','Elon','Dalio',...profiles.filter(p=>!['Bobby','Elon','Dalio'].includes(p.name)).map(p=>p.name),'Elon','Dalio','Bobby']:['Bobby','Elon','Dalio','Maya','Sana','Leo','Rhea','Quinn','Dex','Vera','Omar','Nia','Ada','Inez','Elon','Dalio','Bobby'];
 const selected=require('./meetingExperience').speakersFor(phase.id)||order;
 const lines=selected.map((speaker,index)=>({speaker,to:speaker==='Bobby'?'Board':'Bobby',topic:dossier.title,caseId:dossier.id,
  stage:['stocks','crypto'].includes(phase.id)&&index<9?'opening':index>=selected.length-3&&['Elon','Dalio'].includes(speaker)?'decision':index===selected.length-1?'chair-record':index<3?'frame':index<Math.ceil(selected.length*.55)?'research':index<selected.length-2?'challenge':'resolution',
  objective:phase.id==='tools'?'Review your actual blocked tasks. Ask the human for specific assistance only if you cannot resolve a blocker with your existing tools. Otherwise report no human help needed. '+roles[speaker]:phase.id==='plan'?'Review prior unresolved cases and agree a narrow agenda with measurable outputs and named owners. '+roles[speaker]:phase.id==='next'?'Review the actual case findings and record your individual advisory votes. Identify disagreements still blocking a decision and who must resolve them. '+roles[speaker]:roles[speaker],
  requiredTool:phase.id==='news'&&speaker==='Sana'?'search_news':(phase.id==='stocks'||phase.id==='crypto')&&speaker==='Maya'?'price_history':null,
  priorFindings:previous?.caseFindings||[],sources:(dossier.articles||[]).map(a=>({title:a.title,url:a.url}))}));
 return {workflowVersion:3,engineRevision:5,lines,decisions,articles,summary:'No AI conclusion has been recorded for this phase.',capturedAt:Date.now()};
}
module.exports={build,roles,caseCandidates};
