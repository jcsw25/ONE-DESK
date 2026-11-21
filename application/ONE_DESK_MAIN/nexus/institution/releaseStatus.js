'use strict';
const {local}=require('./step5Readiness');
const RELEASE=Object.freeze({app:'Luna Desk',version:'6.1.0-rc',build:'LD-2026-11-19-RESEARCH-ORIGINATION-01',
 lineage:'v6.0 investment committee + v6.1 source-watch, analyst origination and priority-led meetings',
 codeStatus:'OFFLINE_TESTS_PASS_WITH_HISTORICAL_FAILURES',windowsAccepted:false,installedOnOwnerMachine:false,
 liveTrading:'OFF',sixStageDebate:'PAUSED'});
const GATES=Object.freeze([
 {id:'H0',name:'Restorable backup and key migration',status:'PARTIAL',next:'Verify private backup restore; rotate/verify signing keys before privileged delegation'},
 {id:'H1A',name:'Hermes local gateway connection',status:'PREVIOUSLY_OBSERVED',next:'Read the actual connection status from Hermes Gateway diagnostic'},
 {id:'H1B',name:'Approved GPT provider and model',status:'CONFIGURED_NOT_ATTESTED',next:'Capture real provider/model request and budget receipt'},
 {id:'H1C',name:'Tool execution, persistence and failure qualification',status:'PARTIAL',next:'Complete cross-session memory, denied action and provider-outage tests'},
 {id:'H2',name:'Integrated supervised worker',status:'DEVELOPMENT_PILOT_ONLY',next:'Run real v5.1 four-agent mission on Windows, inspect model evidence/receipts; signed Owner origin and upstream tool attestation remain open'},
 {id:'H3',name:'Research quality comparison',status:'PENDING',next:'Preregister and evaluate identical Hermes versus baseline tasks'},
 {id:'H4',name:'Institutional research agent rollout',status:'PENDING',next:'Gradual per-seat identity, memory and permission acceptance'},
 {id:'H5',name:'Reproducible Quant Strategy Lab',status:'RESEARCH_MVP',next:'Test real licensed historical data and independent negative controls'},
 {id:'H6',name:'Paper desk and prospective evaluation',status:'HISTORICAL_REPLAY_ONLY',next:'Prospective paper execution and independent reconciliation require acceptance; live execution remains OFF'}
]);
function attach(app){
 const statusHandler=(req,res)=>{
  res.setHeader('Cache-Control','no-store');if(!local(req))return res.sendStatus(403);
  res.json({release:RELEASE,gates:GATES,components:{missionControl:'source_integrated',
   researchHandoffs:'owner_authenticated_imported_four_stage_record',
   institutionalRoster:'29_seat_registry_not_all_persistent_hermes_workers',
   researchJournal:'local_hash_chain_not_owner_signed',
   supervisedHermes:'explicit_opt_in_toolless_session_no_trading', h2EvidencePilot:'official_public_source_or_numeric_tool_receipts_node_backend_model_tools_off_owner_unsigned',
   researchMissionsV51:'owner_started_four_agent_two_independent_one_adversarial_one_cio_synthesis_with_local_hash_receipts_not_live_accepted',
   strategyLab:'offline_deterministic_forecast_comparison_no_trading',
   community:'source_implemented_reddit_style_local_persistence_and_28_seat_hermes_chat_not_windows_accepted',
   introductions:'mandatory_real_model_generated_first_post_prior_to_agent_social_participation',
   sharedGroupChat:'serialized_real_named_hermes_session_responses_opt_in_no_hale' },
   noAutomaticUpgrades:true});
 };
 app.get('/api/institution/v15/status',statusHandler);
 app.get('/api/institution/current/status',statusHandler);
 return RELEASE;
}
module.exports={attach,RELEASE,GATES};
