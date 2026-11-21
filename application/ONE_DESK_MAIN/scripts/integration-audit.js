'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),code=path.join(root,'nexus');
let errors=[];
for(const file of ['server.js','integrationReadiness.js','hermesGatewayProbe.js','hermesMessaging.js','messengerGroups.js','socialHub.js','strategyLab.js','tradingDesk.js','quantDeskProfiles.js','quantDataV4.js','quantResearchV4.js','quantPaperV4.js','quantV4Routes.js','institutionalPulseV41.js','institution/prospectivePaperDeskV62.js','institution/proactiveAgentsV64.js','institution/agentOperatingDoctrineV64.js','institution/decisionAuditV65.js','institution/paperVerificationV66.js','institution/researchComparisonV67.js','institution/greyProfileV69.js','institution/greyPerformanceV69.js','tests/greyPerformanceV69.test.js','tests/greyImportHistoryV69.test.js','tests/decisionProgrammeV65toV68.test.js','tests/proactiveAgentsV64.test.js','tests/prospectivePaperDeskV62.test.js','institution/h2ResearchV50.js','institution/researchMissionsV51.js','tests/researchReliabilityV52.test.js']){
 const f=path.join(code,file);if(!fs.existsSync(f)){errors.push('Missing '+file);continue;}
 const check=require('node:child_process').spawnSync(process.execPath,['--check',f],{encoding:'utf8'});
 if(check.status!==0)errors.push('Syntax '+file+': '+check.stderr.slice(0,120));
}
for(const page of ['mission-control','integration-center','messaging','community','quant-team','trading-desk','strategy-lab','quant-terminal','pulse-v41','research-pilot-v50','research-missions-v51','paper-desk-v62','research-missions-v52','decision-audit-v68','grey-performance-v69']){
 const f=path.join(code,'public',page+'.html');if(!fs.existsSync(f))errors.push('Missing '+page+'.html');
}
const s=fs.readFileSync(path.join(code,'server.js'),'utf8');
if(!s.includes("require('./integrationReadiness').attach(app)"))errors.push('Integration Center API not registered');
if(!s.includes('legacy non-GPT provider endpoint is disabled'))errors.push('Non-GPT legacy model endpoint lacks policy gate');
if(!s.includes("require('./hermesMessaging').attach(app)"))errors.push('Hermes Messenger not registered');
if(!s.includes("require('./tradingDesk').attach(app)"))errors.push('Trading Desk not registered');
if(!s.includes("require('./quantV4Routes').attach(app)"))errors.push('Quant v4 research / paper API not registered');
if(!s.includes("require('./institutionalPulseV41').attach(app"))errors.push('Intelligence Quality routes not mounted');
if(!s.includes('communityV41.setOperations'))errors.push('Community promotion has no institutional link');
if(!s.includes("require('./institution/greyPerformanceV69').attach(app"))errors.push('Grey performance auditor API is not registered');
if(!fs.existsSync(path.join(code,'public','grey-performance-v69.html')))errors.push('Grey dashboard missing');
if(!s.includes('communityV41.setNotifier'))errors.push('Followed thread notifications not connected');
if(!s.includes("require('./institution/committeeV70').attach(app)"))errors.push('v7 Owner budgeted committee not connected');
for(const f of ['institution/committeeV70.js','institution/marketIntelligenceV70.js','institution/forecastJournalV70.js','tests/institutionalIntelligenceV70.test.js','public/institutional-intelligence-v70.js']){const file=path.join(code,f);if(!fs.existsSync(file))errors.push('Missing v7 '+f);else if(f.endsWith('.js')){const chk=require('node:child_process').spawnSync(process.execPath,['--check',file],{encoding:'utf8'});if(chk.status!==0)errors.push('Invalid v7 JavaScript '+f);}}
if(!fs.existsSync(path.join(code,'public','institutional-intelligence-v70.html')))errors.push('Missing v7 Intelligence UI');
if(!s.includes("require('./institution/h2ResearchV50').attach(app)"))errors.push('v5 H2 research route missing');
if(!s.includes("require('./institution/researchMissionsV51').attach(app)"))errors.push('v5.1 Research Missions routes missing');
if(!s.includes("require('./institution/prospectivePaperDeskV62').attach(app)"))errors.push('v6.2 prospective paper API not registered');
if(!s.includes('paperDeskService:paperDeskV62'))errors.push('CEO committee has no paper desk event sink');
if(!s.includes("require('./institution/proactiveAgentsV64').attach(app"))errors.push('Proactive agent service has not been attached');
if(!fs.existsSync(path.join(code,'public','proactive-agents-v64.html')))errors.push('Agent Initiative UI missing');
// v7.0.5: enforce actual local paper-only institutional integration and evidence-backed UI.
for(const f of ['institution/derivativesExecutionV705.js','derivativesPaperV704.js','public/institutional-execution-v705.html','public/institutional-execution-v705.js','public/institutional-execution-v705.css','tests/institutionalExecutionV705.test.js','tests/historyImportV705.test.js']){
 if(!fs.existsSync(path.join(code,f)))errors.push('Missing v7.0.5 '+f);
}
if(!s.includes("require('./institution/derivativesExecutionV705').attach(app"))errors.push('v7.0.5 integrated paper routes not attached');
if(!s.includes('legacyTradeBridgeV703')||!s.includes('perpV704Service'))errors.push('Missing explicit both legacy/derivatives papers');
const linkCode=fs.readFileSync(path.join(code,'institution','derivativesExecutionV705.js'),'utf8');
if(!linkCode.includes('PAPER_ORDER_ONLY')||!linkCode.includes('OWNER_TWO_HERMES_CALLS'))errors.push('Missing separation of paid model and paper approvals');
if(linkCode.includes('api.hyperliquid.xyz/exchange')||linkCode.includes('wallet.sign'))errors.push('Forbidden real exchange operation in v705');
if(errors.length){console.error('INTEGRATION AUDIT FAILED\n'+errors.join('\n'));process.exit(1)}
console.log('PASS: required application files, JS syntax, integration routes and GPT-only legacy policy gate.');
console.log('NOT TESTED: real Windows startup, Hermes model calls, third-party charts, private data migration or broker integration. Trading OFF.');
