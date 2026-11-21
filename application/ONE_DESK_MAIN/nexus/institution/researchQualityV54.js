'use strict';
/** Read-only structural research evaluation. This is NOT a factual accuracy score. */
const fs=require('node:fs'),path=require('node:path');const {localOnly}=require('../hermesGatewayProbe');
const FILE=path.join(__dirname,'..','data','research-missions-v51','missions.json');
function grade(m){
 if(m.status!=='complete'||!m.evidence||!Array.isArray(m.responses)||m.responses.length!==4)return {id:m.id,status:'not_evaluable'};
 const evidenceId=m.evidence.id||'',source=m.evidence.source;
 const coverage=m.responses.map(r=>({agent:r.agent,stage:r.stage,citesProvidedEvidence:!!evidenceId&&r.text.includes(evidenceId),
  nonemptyResponse:typeof r.text==='string'&&r.text.trim().length>=50,
  observedGatewayCompletion:!!r.gatewayAdmitted&&!!r.messageId,
  providerNotIndependentlyAttested:r.providerAttested!==true}));
 const reviewer=coverage.find(x=>x.stage==='adversarial_review'),synthesis=coverage.find(x=>x.stage==='cio_synthesis');
 const flags={fourDistinctStages:new Set(m.responses.map(r=>r.stage)).size===4,
  allEvidenceCited:coverage.every(x=>x.citesProvidedEvidence),independentFirstPasses:m.responses.slice(0,2).length===2,
  adversarialReviewPresent:!!reviewer?.observedGatewayCompletion,cioSynthesisPresent:!!synthesis?.observedGatewayCompletion,
  sourceDatePresent:!source||!!source.retrievedAt,allRepliesNonempty:coverage.every(x=>x.nonemptyResponse)};
 return {id:m.id,status:'structural_review_only',flags,agentChecks:coverage,
  passed:Object.values(flags).filter(Boolean).length,total:Object.values(flags).length,
  findings:'Syntactic citations and gateway completions are not evidence that cited financial claims are true.',
  requiresHumanReview:true,readyForStrategyPromotion:false};
}
function scan(file=FILE){
 if(!fs.existsSync(file))return {release:'5.4',reports:[],trading:'OFF'};
 // Full content and journal validation, never trust an unverified store.
 const missions=require('./researchMissionsV51').create({directory:path.dirname(file)});
 missions.verify();const records=missions.list().filter(m=>m.status==='complete').map(m=>grade(missions.get(m.id)));
 return {release:'5.4',reports:records,method:'deterministic structural checks only',trading:'OFF'};
}
function attach(app,{read=scan}={}){
 app.get('/api/research-quality-v54',localOnly,(_req,res)=>{res.setHeader('Cache-Control','no-store');try{res.json(read());}catch{res.status(503).json({error:'RESEARCH_QUALITY_STORE_UNAVAILABLE',trading:'OFF'});}});
}
module.exports={grade,scan,attach};
