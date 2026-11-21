'use strict';
const phaseDefinitions=require('./boardAgenda').phases;
const phaseSet=new Set(phaseDefinitions.map(p=>p.id));
const researchSpeakers=Object.freeze({
  plan:['Bobby','Elon','Dalio','Ada','Inez','Omar','Bobby'],
  news:['Bobby','Sana','Nia','Elon','Dalio','Vera','Rhea','Bobby'],
  stocks:['Bobby','Maya','Quinn','Leo','Rhea','Vera','Omar','Elon','Dalio','Bobby'],
  crypto:['Bobby','Maya','Dex','Quinn','Rhea','Omar','Elon','Dalio','Bobby'],
  tools:['Bobby','Ada','Elon','Dalio','Vera','Bobby']
});
const knownAssets=['BTC-USD','ETH-USD','SOL-USD','DOGE-USD','TSLA','NVDA','AAPL','MSFT'];
function speakersFor(phaseId){return researchSpeakers[phaseId]?.slice()||null;}
function phaseItemId(phaseId,caseId){return caseId||phaseId;}
function liveAgenda(meeting){
  const current=meeting?.phase?.id||null;
  return phaseDefinitions.map((phase,index)=>{
    const cases=(meeting?.cases||[]).filter(c=>c.id?.startsWith(phase.id+'-'));
    const relevant=cases.at(-1);
    return {id:phase.id,title:phase.title,objective:phase.goal,caseId:relevant?.id||null,
      question:relevant?.title||phase.goal,
      status:current===phase.id?'active':(meeting?.phaseIndex??0)>index?'completed':'upcoming',
      summary:(meeting?.summaries||[]).find(s=>s.phase===phase.id)?.text||null};
  });
}
function anchor(meeting,line){
  const phase=meeting?.phase?.id||'plan';
  const dossier=(meeting?.cases||[]).find(c=>c.id===line?.caseId);
  return {phaseId:phase,caseId:dossier?.id||null,agendaItemId:phase,
    question:dossier?.title||line?.topic||meeting?.phase?.title||'Meeting agenda unavailable',
    objective:dossier?.objective||meeting?.phase?.goal||'Discuss the recorded evidence'};
}
function association(message,meeting){
  const phaseId=phaseSet.has(message?.phaseId)?message.phaseId: (meeting?.phase?.id||'plan');
  const agenda=liveAgenda(meeting);
  const item=agenda.find(x=>x.id===phaseId);
  return {phaseId,caseId:message?.caseId||null,question:message?.agendaQuestion||item?.question||'Agenda not recorded',
    itemStatus:item?.status||'unknown',source:'recorded meeting transcript'};
}
function crossAssetDrift({symbol,text}={}){
  if(!symbol||!text)return {needsReview:false,unrelated:[]};
  const target=String(symbol).toUpperCase();
  const quoted=String(text).toUpperCase();
  const includes=ticker=>new RegExp('(^|[^A-Z0-9])'+ticker.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'($|[^A-Z0-9])').test(quoted);
  const other=knownAssets.filter(asset=>asset!==target&&asset.split('-')[0]!==target.split('-')[0]&&includes(asset.split('-')[0]));
  // A mention of another asset can be a valid cross-asset comparison. Flag for
  // Bobby's review, never reject or penalize a model response automatically.
  return {needsReview:other.length>0&&!includes(target.split('-')[0]),unrelated:other};
}
module.exports={speakersFor,liveAgenda,anchor,association,crossAssetDrift,phaseItemId};
