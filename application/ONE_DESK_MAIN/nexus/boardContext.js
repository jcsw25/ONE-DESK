'use strict';
const HORIZON='Several days to weeks (3–28 calendar days); not intraday scalping or a multi-year thesis';
function prepare(context){
 const symbol=context.caseFile?.symbol;
 const dossier=context.caseFile;
 const tools=(dossier?.contributions||[]).flatMap(c=>(c.tools||[]).map(t=>({agent:c.agent,action:t.action,result:t.result}))).slice(-8);
 return {...context,investmentHorizon:HORIZON,
  outcomeAudit:context.outcomeAudit?{metrics:context.outcomeAudit.metrics,cases:context.outcomeAudit.cases.filter(c=>!dossier||c.id===dossier.id).map(({id,title,status,gaps,actions})=>({id,title,status,gaps,actions}))}:null,
  priorOutcomes:context.phase?.id==='plan'&&context.priorOutcomes?{metrics:context.priorOutcomes.metrics,cases:context.priorOutcomes.cases.filter(c=>c.status==='unresolved').map(({id,title,gaps,actions})=>({id,title,gaps,actions}))}:null,
  caseFile:dossier?{id:dossier.id,title:dossier.title,symbol,evidence:dossier.evidence,articles:dossier.articles,findings:dossier.findings}:null,
  evidenceLedger:{market:context.research?.decisions||[],headlines:context.research?.articles||[],completedTools:tools,rule:'Only these observations and new tool results are evidence. Conversation, findings and memory are unverified opinions, not additional sources.'},
  conversation:(context.conversation||[]).slice(-6),
  decisionQuestion:symbol?`For ${symbol}, choose LONG or SHORT over several days to weeks. Explain the catalyst, strongest contrary evidence and an observable invalidation. Missing evidence lowers confidence; it does not establish a causal story.`:context.objective
 };
}
module.exports={HORIZON,prepare};
