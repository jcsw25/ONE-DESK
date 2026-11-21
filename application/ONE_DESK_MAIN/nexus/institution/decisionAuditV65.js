'use strict';
/**
 * v6.5 authoritative CASE VIEW. No speculative joins: a trade is linked only
 * through actual persisted IDs. Never reconstructs or invents missing agents,
 * provider attestations, tools or quotes. Read-only; ownership resides in the
 * v6.1/v6.0/v6.2 component stores and their integrity checks.
 */
const {createHash}=require('node:crypto');
const cryptoHash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const safeId=x=>typeof x==='string' && /^[a-zA-Z0-9_-]{5,90}$/.test(x);
const narrowReceipt=(r)=>({agent:r.agent||r.name,status:r.status,receiptId:r.receiptId||r.messageId||null,
  replySha256:r.replySha256||r.replyHash||null,
  providerReported:r.providerReported||r.provider||r.receipt?.provider||r.modelMetadata?.providerReported||null,
  modelReported:r.modelReported||r.model||r.receipt?.model||r.modelMetadata?.modelReported||null,
  independentlyAttested:false,toolsExecutedByModel:'NOT_VERIFIED',
  explanation:'Hermes completion and upstream-reported model metadata are not independent provider or tool-use attestations.'});
function compose({opportunity,meeting,paper}={}){
 const oid=opportunity?.id||meeting?.origination?.opportunityId||paper?.opportunityId||null;
 const mid=meeting?.id||opportunity?.meetingId||paper?.meetingId||null;
 const offer=paper?.offer||null,trades=paper?.trades||[];
 const sources=(meeting?.evidence||opportunity?.sources||[]).map(s=>({provider:s.provider||null,url:s.url||null,sha256:s.sha256||null,retrievedAt:s.retrievedAt||null,reportedAt:s.reportedAt||null}));
 const researchReceipts=(opportunity?.review||[]).map(narrowReceipt);
 const committeeReceipts=(meeting?.turns||[]).map(t=>({...narrowReceipt(t),phase:t.phase||null,vote:t.vote?{direction:t.vote.direction,confidence:t.vote.confidence}:null,ballotValid:!!t.vote}));
 const tradingReceipts=(offer?.agentReceipts||[]).map(narrowReceipt);
 const final=meeting?.decision||null;
 const stage={
  originated:!!opportunity,
  sourceRecordHashPresent:sources.some(s=>/^[a-f0-9]{64}$/.test(s.sha256||'')),
  analystReviewed:researchReceipts.some(r=>r.status==='complete'&&r.agent===opportunity?.assignedAnalyst),
  sophiaScreened:researchReceipts.some(r=>r.status==='complete'&&r.agent==='Sophia'),
  rachelPrioritized:researchReceipts.some(r=>r.status==='complete'&&r.agent==='Rachel'),
  alexPrepared:!!opportunity?.dossier,
  meetingRecorded:!!meeting,
  meetingCompleted:meeting?.status==='complete',
  ceoDirected:!!(final&&final.decisionAuthority==='Dimon'&&['LONG','SHORT'].includes(final.stance)),
  paperOfferRecorded:!!offer,
  ceoSizingCompleted:tradingReceipts.some(r=>r.agent==='Dimon'&&r.status==='complete'),
  meridianCompleted:tradingReceipts.some(r=>r.agent==='Meridian'&&r.status==='complete'),
  circuitCompleted:tradingReceipts.some(r=>r.agent==='Circuit'&&r.status==='complete'),
  hypotheticalPositionOpened:trades.length>0,
  hypotheticalPositionClosed:trades.some(t=>t.status==='CLOSED')
 };
 const anomalies=[];
 if(opportunity?.meetingId&&meeting?.id!==opportunity.meetingId)anomalies.push('OPPORTUNITY_MEETING_JOIN_UNVERIFIED');
 if(meeting?.origination?.opportunityId&&meeting.origination.opportunityId!==opportunity?.id)anomalies.push('MEETING_ORIGINATION_MISMATCH');
 if(meeting&&(!opportunity||!meeting.origination))anomalies.push('MANUAL_OR_UNLINKED_MEETING');
 if(meeting?.status==='complete'&&!stage.ceoDirected)anomalies.push('CEO_DECISION_MISSING_OR_INVALID');
 if(meeting?.turns?.some(t=>t.status==='complete'&&!t.vote))anomalies.push('INVALID_BALLOTS_RETAINED');
 if(paper?.offer&&paper.offer.meetingId!==mid)anomalies.push('PAPER_MEETING_ID_MISMATCH');
 if(trades.some(t=>t.meetingId!==mid||t.offerId!==offer?.id))anomalies.push('PAPER_TRADE_FOREIGN_KEY_MISMATCH');
 if(trades.some(t=>t.entryQuote?.realBrokerFill!==false))anomalies.push('PAPER_QUOTE_FILL_PROVENANCE_MISSING');
 if(trades.some(t=>t.marks?.length<2))anomalies.push('POSITION_LACKS_MULTIPLE_PRICE_MARKS');
 return {
  schema:'luna-decision-audit-v65-1',opportunityId:oid,meetingId:mid,
  links:{proposalId:opportunity?.id||null,meetingId:meeting?.id||null,paperOfferId:offer?.id||null,tradeIds:trades.map(t=>t.id)},
  proposal:opportunity?{id:opportunity.id,market:opportunity.market,question:opportunity.question,horizon:opportunity.horizon,origin:opportunity.origin,status:opportunity.status,rank:opportunity.rank,dossier:opportunity.dossier,review:opportunity.review?.map(r=>({agent:r.agent,status:r.status,decision:r.parsed?.decision||null,at:r.at,completedAt:r.completedAt,error:r.error||null}))}:null,
  sources,meeting:meeting?{id:meeting.id,agenda:meeting.agenda,status:meeting.status,createdAt:meeting.createdAt,endedAt:meeting.endedAt,participants:meeting.participants,turns:(meeting.turns||[]).map(t=>({name:t.name,status:t.status,phase:t.phase,startedAt:t.startedAt,completedAt:t.completedAt,vote:t.vote||null,invalidVote:!!(t.status==='complete'&&!t.vote),receiptId:t.messageId||null,text:t.text||'',error:t.error||null})),voteTally:meeting.voteTally||null,decision:final,error:meeting.error||null}:null,
  execution:offer?{id:offer.id,status:offer.status,direction:offer.direction,ceoTerms:offer.ceoTerms||null,riskReview:offer.riskReview||null,error:offer.error||null,agentReceipts:(offer.agentReceipts||[]).map(r=>({agent:r.agent,status:r.status,receiptId:r.receiptId,replyHash:r.replyHash,text:r.text||null,error:r.error||null}))}:null,
  trades:trades.map(t=>({id:t.id,symbol:t.symbol,direction:t.direction,status:t.status,entryQuote:t.entryQuote,entryPrice:t.entryPrice,quantity:t.quantity,notional:t.notional,stopLoss:t.stopLoss,takeProfit:t.takeProfit,openedAt:t.openedAt,expiresAt:t.expiresAt,marks:t.marks||[],mark:t.mark||null,exitPrice:t.exitPrice,exitQuote:t.exitQuote||null,closedAt:t.closedAt,closeReason:t.closeReason,realizedNetUsd:t.realizedNetUsd,entryFeeUsd:t.entryFeeUsd,exitFeeUsd:t.exitFeeUsd,borrowCostUsd:t.borrowCostUsd,simulated:true,warnings:t.warnings||[]})),
  receipts:{research:researchReceipts,committee:committeeReceipts,paper:tradingReceipts},
  gates:stage,anomalies,
  evidenceClassification:{gatewayModelMetadata:'UPSTREAM_REPORTED_NOT_PROVIDER_ATTESTED',sourceHashes:'LOCAL_INTEGRITY_ONLY_NOT_INDEPENDENT_TRUTH',simulation:'FICTIONAL_NO_BROKER_ORDERS',confidence:'SUBJECTIVE_UNCALIBRATED'},
  digest:cryptoHash({oid,mid,stage,anomalies,links:[opportunity?.id,meeting?.id,offer?.id,...trades.map(t=>t.id)]})
 };
}
function create({opportunityService,committeeService,paperDeskService}={}){
 function locate(ref){if(!safeId(ref))throw Error('INVALID_CASE_IDENTIFIER');
  const opportunities=opportunityService?.db?.proposals||[],meetings=committeeService?.records?Array.from(committeeService.records.values()):[],offers=paperDeskService?.db?.offers||[],trades=paperDeskService?.db?.trades||[];
  const opportunity=opportunities.find(p=>p.id===ref||p.meetingId===ref)||null;
  const meeting=meetings.find(m=>m.id===ref||m.id===opportunity?.meetingId||m.origination?.opportunityId===opportunity?.id)||null;
  const offer=offers.find(o=>o.id===ref||o.meetingId===meeting?.id||o.opportunityId===opportunity?.id)||null;
  const related=trades.filter(t=>t.offerId===offer?.id||(!offer&&t.id===ref));
  if(!opportunity&&!meeting&&!offer&&!related.length)return null;
  return compose({opportunity,meeting,paper:{opportunityId:opportunity?.id||null,meetingId:meeting?.id||offer?.meetingId,offer,trades:related}});
 }
 function list(){const opportunities=opportunityService?.db?.proposals||[],meetings=committeeService?.records?Array.from(committeeService.records.values()):[];
  const results=[];
  for(const p of opportunities){const x=locate(p.id);results.push({id:p.id,opportunityId:p.id,meetingId:x?.meetingId,status:p.status,market:p.market,decision:x?.meeting?.decision?.stance||null,tradeCount:x?.trades.length||0,anomalies:x?.anomalies||[]});}
  for(const m of meetings)if(!results.some(x=>x.meetingId===m.id))results.push({id:m.id,opportunityId:m.origination?.opportunityId||null,meetingId:m.id,status:m.status,market:m.agenda?.symbol||null,decision:m.decision?.stance||null,tradeCount:(paperDeskService?.db?.trades||[]).filter(t=>t.meetingId===m.id).length,anomalies:['MANUAL_OR_UNLINKED_MEETING']});
  return {version:'6.5',cases:results.slice(-200).reverse(),source:'AUTHORITATIVE_LOCAL_RECORDS_ONLY',dataAccess:'LOCAL_ONLY',independentProviderAttestation:false,realOrders:false};
 }
 return Object.freeze({get:locate,list});
}
function attach(app,{service,opportunityService,committeeService,paperDeskService}={}){
 const {localOnly}=require('../hermesGatewayProbe');service||=create({opportunityService,committeeService,paperDeskService});
 app.use('/api/decision-audit-v65',localOnly);
 app.get('/api/decision-audit-v65/cases',(_req,res)=>{try{res.set('Cache-Control','no-store').json(service.list());}catch(e){res.status(409).json({error:e.message});}});
 app.get('/api/decision-audit-v65/case/:id',(req,res)=>{try{const c=service.get(req.params.id);res.set('Cache-Control','no-store');return c?res.json(c):res.status(404).json({error:'CASE_NOT_FOUND'});}catch(e){res.status(400).json({error:e.message});}});
 return service;
}
module.exports={compose,create,attach};
