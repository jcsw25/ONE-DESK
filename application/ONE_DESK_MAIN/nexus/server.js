// server.js — ONE DESK (multi-asset: BTC + ETH)
// One engine, run per asset every 30s. Per-asset narratives, breakers,
// scoreboards, liquidation feeds. Shared tracker with asset-tagged signals.

const express = require('express');
const path = require('path');
const marketData = require('./dataSource');
const engine = require('./signalEngine');
const narrator = require('./narrator');
const liqFactory = require('./liquidationStream');
const { SignalTracker } = require('./signalTracker');
const { computePosition } = require('./riskManager');
const { runBacktest } = require('./backtester');
const storage = require('./storage');
const publicQuotes = require('./publicQuotes');

const app = express();
app.use('/api/quant-v4',express.json({limit:'2mb'}));
// Photo uploads are validated separately: only Messenger accepts larger JSON payloads.
app.use('/api/luna-messenger',express.json({limit:'9mb'}));
app.use(express.json());
const ownerGovernance=require('./governanceRuntime').attach(app);
app.get('/', (_request, response) => response.redirect(302, '/one-desk.html'));
app.get('/one-desk', (_request, response) => response.redirect(302, '/one-desk.html'));
// Old forum bookmarks enter the new institution-wide Community, not the 14-seat legacy UI.
app.get('/forum.html',(_req,res)=>res.redirect(302,'/community.html')); 
app.use(express.static(path.join(__dirname, 'public')));
require('./institution/marketSeriesGD05').attach(app);
require('./institution/globalHistoryGD05').attach(app);
require('./runtimeReadiness').attach(app);
require('./officerStationGD10').attach(app);
// Read-only Hermes gateway discovery (disabled by default; no agent execution).
require('./hermesGatewayProbe').attach(app);
// v2.3 read-only integration acceptance center: authentic gateway probe; no prompts/orders.
require('./integrationReadiness').attach(app);
require('./hermesMessaging').attach(app);
// v1.6 genuine community forum/group chat; opt-in to paid Hermes agent work.
const communityV41=require('./socialHub').attach(app,{operations:null});
// v1.7 research-only deterministic Strategy Laboratory. Local data, no broker integrations.
const sharedStrategyLabV3=require('./strategyLab').attach(app);
// v3.0 — supervised Hermes research operations, durable evidence memory and independent quant review.
const operationsV3Service=require('./institution/operationsV3').attach(app);
// v5.0 bounded, tool-evidence-backed single-worker H2 research qualification; no trading.
require('./institution/h2ResearchV50').attach(app);
// v5.1: explicit Owner-started four-perspective evidence-bound research missions.
require('./institution/researchMissionsV51').attach(app);
require('./institution/modelEvidenceApiV53').attach(app);
require('./institution/primarySourcesV54').attach(app);
require('./institution/liveIntelligenceV58').attach(app);
// v6.0: new evidence-led committee schedule. v5.9 historical API remains read-only/Owner-manual, never scheduled.
const v59LegacyCommittee=require('./institution/hourlyMeetingsV59');
v59LegacyCommittee.attach(app,{service:v59LegacyCommittee.create({autoTimer:false})});
// v6.1: durable source-discovered and Owner-proposed research candidates, true Sophia/Rachel/Alex review.
const originationV61=require('./institution/researchOriginationV61').attach(app);
// v6.4 Owner-opt-in proactive, source-backed specialist jobs. No paid work automatically resumes after restart.
const proactiveGD10=require('./institution/proactiveAgentsV64').attach(app,{originationService:originationV61});
// v6.2: only verified CEO final decisions can become prospective fictional paper candidates.
const paperDeskV62=require('./institution/prospectivePaperDeskV62').attach(app);
const committeeV60=require('./institution/investmentCommitteeV60').attach(app,{opportunityService:originationV61,paperDeskService:paperDeskV62,onCoverageGap:issue=>jarvisV016Service.addIssue(issue)});
app.get('/api/gd09/cio',require('./hermesGatewayProbe').localOnly,(req,res)=>{try{const s=originationV61.cio.view();res.set('Cache-Control','no-store').json({...s,runs:s.runs.slice(-12).reverse().map(r=>({...r,trade:r.meetingId?paperDeskV62.meetingPosition(r.meetingId).trade:null}))});}catch(e){res.status(503).json({error:e.message});}});
app.post('/api/governance/gd09/cio',(req,res)=>{try{if(!ownerGovernance.verify()?.healthy)throw Error('Governance unavailable');originationV61.cio.configure(req.body||{});res.json({enabled:originationV61.cio.enabled()});}catch(e){res.status(409).json({error:e.message});}});
app.post('/api/governance/gd11-local-board/models',async(_req,res)=>{try{res.json({models:await require('./institution/world/local-board').models()});}catch{res.status(503).json({error:'Start Ollama and install an on-device chat model.'});}});
app.post('/api/governance/gd11-local-board/close',async(req,res)=>{
 try{if(!ownerGovernance.verify()?.healthy||req.body?.approval!=='ONE LOCAL CEO REVISION')return res.sendStatus(403);res.json(await committeeV60.reviseClosing(req.body.id));}
 catch(e){res.status(409).json({error:e.message});}
});
app.post('/api/governance/gd11-local-board/resume',async(req,res)=>{
 try{
  if(!ownerGovernance.verify()?.healthy||req.body?.approval!=='CONTINUE RESEARCH ON THIS PC')return res.sendStatus(403);
  res.json(await committeeV60.run({manual:true,debate:true,resumeLocal:{id:req.body.id,model:req.body.model}}));
 }catch(e){res.status(409).json({error:e.message});}
});
app.post('/api/governance/gd71/meeting-ticket',async(req,res)=>{
 try{
  if(!ownerGovernance.verify()?.healthy)throw Error('Governance ledger unavailable');
  const meeting=committeeV60.get(req.body?.meetingId);
  if(!meeting)return res.status(404).json({error:'Meeting unavailable'});
  res.json(await paperDeskV62.placeOwnerTicket(meeting,req.body));
 }catch(e){res.status(409).json({error:e.message});}
});
app.post('/api/governance/gd07/board-paper',async(req,res)=>{
 try {
  if(!ownerGovernance.verify()?.healthy)throw Error('Governance ledger unavailable');
  const {question,approval}=req.body||{};
  if(typeof question!=='string'||question.trim().length<3)throw Error('Enter a research question');
  if(approval==='ONE BOARD DEBATE AND ONE OWNER BRACKET'){
   const {notionalUsd,stopPct,targetPct,holdHours}=req.body;
   const problems=require('./public/paper-bracket-gd8').issues(req.body,paperDeskV62.overview().metrics.equity);
   if(problems.length)return res.status(422).json({error:problems.map(x=>x.text).join(' '),fields:problems});
   return res.json(await committeeV60.run({manual:true,debate:true,researchBrief:question,oneTimeOwner:true,requestedPaperMode:'ticket',ownerBracket:{notionalUsd,stopPct,targetPct,holdHours}}));
  }
  if(approval!=='ONE BOARD DEBATE PLUS THREE PAPER REVIEWS')return res.sendStatus(403);

  res.json(await committeeV60.run({manual:true,debate:true,researchBrief:question,oneTimeOwner:true,requestedPaperMode:'ceo'}));
 } catch(e){res.status(409).json({error:e.message});}
});
// v6.5: one cross-application case timeline, with explicit missing-link and provenance labels.
require('./institution/decisionAuditV65').attach(app,{opportunityService:originationV61,committeeService:committeeV60,paperDeskService:paperDeskV62});
// v6.6: independently recompute fictional paper-trade ledger arithmetic (read only).
require('./institution/paperVerificationV66').attach(app,{paperDeskService:paperDeskV62});
// v6.7: owner-opt-in retrospective, same-evidence baseline. Not predictive returns.
require('./institution/researchComparisonV67').attach(app,{meetingService:committeeV60});
// v6.9 GREY: independent, read-only performance attribution and Owner-authorised genuine Hermes audit.
require('./institution/greyPerformanceV69').attach(app,{committeeService:committeeV60,paperDeskService:paperDeskV62});
// v7.0 Owner-authorised evidence/debate/forecast suite; no new broker or paper order paths.
const committeeV70Service=require('./institution/committeeV70').attach(app);
require('./institution/researchQualityV54').attach(app);
require('./quantValidationV3').attach(app,{engine:require('./quantValidationV3').create({strategyLab:sharedStrategyLabV3})});
// v1.8 — Five-market analyst desk, public reference feeds, news, and isolated PAPER simulator.
require('./tradingDesk').attach(app);
// v6.9.1: separate audited Owner/dual-Hermes paper terminal; Coinbase public market only.
const terminalV691Service=require('./terminalRoutesV691').attach(app);
// v7.0.3: opt-in, source-of-record bridge; no broker execution or auto-trading.
const legacyTradeBridgeV703=require('./institution/tradingIntegrityV703').attach(app,{committee:committeeV70Service,terminal:terminalV691Service});
// v7.0.4: separate public-perpetual reference and paper account. Existing v703 ledger is never touched.
const perpV704Service=require('./derivativesRoutesV704').attach(app);
const townGallery=require('./institution/world/gallery').createGallery(paperDeskV62,[['Mode A spot',terminalV691Service.paper],['Mode B derivatives',perpV704Service.paper]]);
const livingTown=require('./institution/world/routes').attach(app,{committee:committeeV60,paper:paperDeskV62,books:townGallery,jarvisChat:(body,observation)=>jarvisV016Service.localChat(body,observation),officerEvents:()=>haleV022Service.referralIds(),institution:app.locals.institutionGD10,healthy:()=>ownerGovernance.verify()?.healthy});
// v7.0.5: explicit two-account institutional paper execution; 100% local, no exchange orders.
const derivativesExecV705=require('./institution/derivativesExecutionV705').create({committee:committeeV70Service,
 perpMarket:perpV704Service.market,perpPaper:perpV704Service.paper,spotPaper:terminalV691Service.paper,legacyBridge:legacyTradeBridgeV703});
require('./institution/derivativesExecutionV705').attach(app,{service:derivativesExecV705});
// v4.0 — immutable five-market research datasets, deterministic OOS experiments and fictional bar-replay paper controls.
const quantV4Service=require('./quantV4Routes').attach(app);
require('./quantWalkForwardV55').attach(app,{catalog:quantV4Service.catalog});
// v7.0.8: research-only strategy qualification, time-safe memory, OOS matched comparisons, shadow journal.
// Does not obtain Hermes, payment, or paper-account execution capabilities.
const alphaV708Service=require('./institution/alphaValidationV708').attach(app,{catalog:quantV4Service.catalog});
// v7.0.7: actual Hermes direct desk chat for Meridian/Circuit/Dimon, plus one-shot fictional mandates.
const v707DeskChat=require('./tradingAgentChatV707').create({market:perpV704Service.market,paper:perpV704Service.paper,spotPaper:terminalV691Service.paper,alphaService:alphaV708Service});
require('./tradingAgentChatV707').attach(app,{service:v707DeskChat});
// v7.0.9: Dimon portfolio supervision and bounded Owner-authorised fictional position management.
const v709Supervisor=require('./institution/portfolioSupervisionV709').create({
 perpPaper:perpV704Service.paper,perpMarket:perpV704Service.market,
 spotPaper:terminalV691Service.paper,spotMarket:terminalV691Service.market});
require('./institution/portfolioSupervisionV709').attach(app,{service:v709Supervisor});
v707DeskChat.setSupervisor(v709Supervisor);
// v8.1: non-financial durable workflow coordination; the existing journals remain authoritative.
// Initiates only explicitly approved 32-call committees, then tracks completion and
// can hand off a no-paid-call candidate only with separate recorded Owner consent.
const workflowV810=require('./institution/workflowV810');
const institutionalWorkflowV810=workflowV810.create({committee:committeeV70Service,execution:derivativesExecV705,
 legacyExecution:legacyTradeBridgeV703,supervisor:v709Supervisor,
 spotPaper:terminalV691Service.paper,perpPaper:perpV704Service.paper});
workflowV810.attach(app,{service:institutionalWorkflowV810});
// v8.2: read-only institutional evidence packets + original-ledger-backed lifecycle evaluation.
// Writes ONLY source references into existing workflow and Alpha research archives.
const connectV820=require('./institution/connectV820');
const institutionalConnectV820=connectV820.create({workflow:institutionalWorkflowV810,committee:committeeV70Service,
 execution:derivativesExecV705,legacyExecution:legacyTradeBridgeV703,supervisor:v709Supervisor,
 spotPaper:terminalV691Service.paper,perpPaper:perpV704Service.paper,alpha:alphaV708Service});
connectV820.attach(app,{service:institutionalConnectV820});
// ONE DESK 8.3 (Directive 013): bounded dynamic research planning and evidence-based
// retrieval learning. Uses the EXISTING Hermes gateway and alpha research archive.
// Does not connect to either paper engine's mutation methods. Paid research is
// paused every boot until the Owner grants a bounded mandate in ONE DESK.
const autonomyV830=require('./institution/autonomousIntelligenceV830');
const autonomyDirectory=path.join(__dirname,'data','alpha-v708');
const autonomyV830Service=autonomyV830.create({directory:autonomyDirectory,
 model:autonomyV830.hermesAdapter({directory:autonomyDirectory}),
 market:perpV704Service.market,alpha:alphaV708Service,
 connect:institutionalConnectV820,workflow:institutionalWorkflowV810});
autonomyV830.attach(app,{service:autonomyV830Service});
app.locals.pauseResearchGD10=()=>Object.entries({Rachel:originationV61.cio,committee:committeeV60,proactive:proactiveGD10,autonomy:autonomyV830Service}).map(([worker,service])=>{
 try{service.configure({enabled:false});return {worker,paused:true};}catch(error){return {worker,paused:false,error:error.message};}
});
// OD-EVOLUTION-014 — genuine isolated development worktrees, real test discovery,
// evidence-linked experience registry. No production auto-edit, broker calls or
// startup-paid model requests. Never resurrect a paid mandate on restart.
const evolutionV850=require('./institution/evolutionV850');
const evolutionV850Service=evolutionV850.create({root:path.join(__dirname,'..'),
 directory:path.join(__dirname,'data','evolution-v850'),
 model:autonomyV830.hermesAdapter({directory:path.join(__dirname,'data','evolution-v850')}),
 autoTimer:true,intervalMs:300000});
evolutionV850.attach(app,{service:evolutionV850Service});
// PROJECT GENESIS v9.0 — model-directed repository engineering in isolated Git worktrees.
// Every potentially billed model dispatch requires a durable, explicit standing mandate.
// A Git worktree is NOT a container security boundary; executable patch tests require
// separate user authorisation. No autonomous source merge, trade or broker authority.
const gd02Sandbox=require('./institution/sandboxRunnerV020').runner();
const genesisV900=require('./institution/genesisV900');
const genesisV900Service=genesisV900.create({root:path.join(__dirname,'..'),
 directory:path.join(__dirname,'data','genesis-v900'),
 model:autonomyV830.hermesAdapter({directory:path.join(__dirname,'data','genesis-v900')}),
 legacyEvolution:evolutionV850Service,sandbox:gd02Sandbox,
 autoTimer:false});
genesisV900.attach(app,{service:genesisV900Service});
// OD-DIRECTIVE-018: strategic reasoning, prompt compilation and independent model review.
// Bounded separate owner mandate. Model calls through the existing Hermes gateway;
// no claims about model/provider beyond actual receipts and no automatic code deploy.
const jarvisStrategyV018=require('./institution/jarvisStrategyV018');
const jarvisStrategyV018Service=jarvisStrategyV018.create({root:path.join(__dirname,'..'),
 directory:path.join(__dirname,'data','jarvis-strategy-v018'),genesis:genesisV900Service,
 model:autonomyV830.hermesAdapter({directory:path.join(__dirname,'data','jarvis-strategy-v018')}),
 autoTimer:false});
jarvisStrategyV018.attach(app,{service:jarvisStrategyV018Service});
// DIRECTIVE 019 — explicit, backup-verified autonomous strategy → detached Genesis worktrees.
// Does not run paid calls without separately authorised strategic / engineering mandates.
const jarvisAutoLoopV019=require('./institution/jarvisAutoLoopV019');
const jarvisAutoLoopV019Service=jarvisAutoLoopV019.create({root:path.join(__dirname,'..'),
 directory:path.join(__dirname,'data','jarvis-autoloop-v019'),
 strategy:jarvisStrategyV018Service,genesis:genesisV900Service,sandbox:gd02Sandbox,autoTimer:true,intervalMs:60000});
jarvisAutoLoopV019.attach(app,{service:jarvisAutoLoopV019Service});
// OD-DIRECTIVE-016: JARVIS reuses the existing Genesis engine and its safety
// boundaries. Read-only schedules run in the local server; no production merge.
const jarvisV016=require('./institution/jarvisV016');
const jarvisV016Service=jarvisV016.create({root:path.join(__dirname,'..'),
 directory:path.join(__dirname,'data','jarvis-v016'),
 genesis:genesisV900Service,strategy:jarvisStrategyV018Service,autoTimer:true,intervalMs:1800000});
jarvisV016.attach(app,{service:jarvisV016Service});



// GD03 / DIRECTIVE 022: deterministic Officer Hale data-integrity gate and
// source-backed investment research/evaluation projection. Both are non-financial.
// Existing V830 scan/timer remains the ONLY autonomous research scheduler;
// existing JARVIS/Genesis pipelines remain the ONLY engineering scheduler.
const integrityV022=require('./institution/integrityOversightV022');
const haleV022Service=integrityV022.create({directory:path.join(__dirname,'data','institutional-v022'),
 onIssue:issue=>jarvisV016Service.addIssue({...issue,source:'HALE_V022_DETERMINISTIC_REFERRAL'})});
const lifecycleV022=require('./institution/autonomousInvestmentV022');
const investmentV022Service=lifecycleV022.create({directory:path.join(__dirname,'data','institutional-v022'),
 autonomy:autonomyV830Service,oversight:haleV022Service,
 paperSpot:terminalV691Service.paper,paperPerp:perpV704Service.paper});
// Authentic source events only. No newly scheduled model calls, trades or research jobs.
autonomyV830Service.subscribe(event=>investmentV022Service.sourceEvent(event));
// One-time, no-cost recovery of historic real V830 records; no additional background timer.
setImmediate(()=>{try{investmentV022Service.sync();}catch{/* V022 dashboard will show journal errors; never stop original app startup */}});
const {localOnly:gd03LocalOnly}=require('./hermesGatewayProbe');
app.use('/api/v022',gd03LocalOnly);
const gd03Respond=fn=>(req,res)=>{try{res.setHeader('Cache-Control','no-store');res.json(fn(req));}
 catch(e){res.status(409).json({status:'BLOCKED',error:String(e.message).slice(0,250)});}};
app.get('/api/v022/status',gd03Respond(()=>investmentV022Service.status()));
app.get('/api/v022/hale',gd03Respond(()=>haleV022Service.status()));
app.get('/api/v022/hale/incidents/:id',gd03Respond(req=>haleV022Service.incident(req.params.id)));
// This is only reconciliation of pre-existing V830 records; no model calls or financial mutations.
app.post('/api/v022/sync',gd03Respond(()=>investmentV022Service.sync()));
// GD04 / Directive 024: local durable research intake and truthful Living Research Room.
// Reuses existing V830/Hermes research execution; never grants model or financial authority.
const globalMarketCatalogV024=require('./institution/globalMarketCatalogV024');
const marketCatalogV024=globalMarketCatalogV024.create();
const researchRoomV024=require('./institution/researchRoomV024');
const researchRoomServiceV024=researchRoomV024.create({
 directory:path.join(__dirname,'data','research-v024'),
 autonomy:autonomyV830Service,market:marketCatalogV024,
 meetingService:committeeV70Service,oversight:haleV022Service});
researchRoomV024.attach(app,{service:researchRoomServiceV024,catalog:marketCatalogV024});
// GD04-C: additive 15-minute public discovery + owner-budgeted receipt-backed CEO/CIO reviews.
// This is a watchlist/news lead monitor, NOT a second autonomous investment scheduler.
// Existing V830/Hermes remains the actual paid research engine; V70 the meeting source.
const watchlistV024C=require('./institution/watchlistV024C');
let gd04cFeeds=[];
try{const f=JSON.parse(process.env.GD04C_NEWS_FEEDS_JSON||'[]');if(Array.isArray(f))gd04cFeeds=f.filter(x=>typeof x==='string'&&/^https:\/\/[^\s]+$/.test(x)).slice(0,10);}catch{/* no external requests without valid local owner feed configuration */}
const watchlistServiceV024C=watchlistV024C.create({
 directory:path.join(__dirname,'data','watchlist-v024c'),
 model:autonomyV830.hermesAdapter({directory:path.join(__dirname,'data','watchlist-v024c')}),
 feeds:gd04cFeeds,research:{submit:(...a)=>researchRoomServiceV024.submit(...a),
  meetingVerified:(id,caseId)=>{const m=committeeV70Service.get(id);return !!m&&m.status==='complete'&&(m.researchCaseId===caseId||m.linkedCaseId===caseId);}},
 intervalMs:15*60000,autoTimer:true});
watchlistV024C.attach(app,{service:watchlistServiceV024C});

// Deterministic, non-LLM first-pass Hale analysis. A true GPT/Hale independent investigation is pending.
// Hale's deterministic assessment is initiated by actual V830 source-failure events, not by an unauthenticated write API.
// No autonomous paper-order mutation route; the original Mode A/B policy remains authoritative.

// Source-linked research context feeds the existing authorised agent prompts and on-demand trading chat.
derivativesExecV705.setResearchContext((...args)=>institutionalConnectV820.packetForMeeting(...args));
v707DeskChat.setInstitutionalContext(institutionalConnectV820);
committeeV70Service.setHistoricalContext(args=>institutionalConnectV820.memoryFor(args));
// v8.0: a single read-only, source-attributed institutional projection; no new trading engine.
const oneDeskV800=require('./institution/oneDeskV800');
oneDeskV800.attach(app,{service:oneDeskV800.create({
 committee:committeeV70Service,execution:derivativesExecV705,legacyExecution:legacyTradeBridgeV703,supervisor:v709Supervisor,
 alpha:alphaV708Service,agents:v707DeskChat,
 paperSpot:terminalV691Service.paper,paperPerp:perpV704Service.paper,
 market:perpV704Service.market,workflow:institutionalWorkflowV810,connect:institutionalConnectV820
})});
// v4.1 — human-measured agent quality, approved recurring research and evidence-bound alerts.
const pulseV41Service=require('./institutionalPulseV41').attach(app,{operations:operationsV3Service});
communityV41.setOperations(operationsV3Service);
if(pulseV41Service)communityV41.setNotifier((...args)=>pulseV41Service.notify(...args));
// v1.4 STAGING — read-only local preflight only. NO dispatch/approval routes.
require('./institution/step5Readiness').attach(app);
// v1.5 transparent release status, read only (never activates research or trading).
require('./institution/releaseStatus').attach(app);

const VERSION = 'ONE DESK v9.0.0 — PROJECT GENESIS (OD-DIRECTIVE-015)';
const SCAN_SECONDS = Number(process.env.SOLAR_SCAN_SECONDS ?? 30);
if (!Number.isInteger(SCAN_SECONDS) || SCAN_SECONDS < 30 || SCAN_SECONDS > 3600) {
  throw new Error('SOLAR_SCAN_SECONDS must be an integer between 30 and 3600');
}
const TICK_MS = 1000 * SCAN_SECONDS;
const PERSIST_EVERY_TICKS = 4;
const FORWARD_TRADING_ENABLED = false;
const deskCache = new Map();
async function getDesk(product, force = false) {
  const base = 'https://api.exchange.coinbase.com/products/' + product;
  const read = async suffix => {
    const result = await require('./dataPipeline').cachedRequest(base + suffix, { signal: AbortSignal.timeout(8000) });
    if (!result.ok) throw new Error('Coinbase feed unavailable');
    return result.json();
  };
  const cached = deskCache.get(product);
  const history = !force && cached && Date.now() - cached.at < 60000 ? Promise.resolve(cached.bars) :
    read('/candles?granularity=86400').then(bars => {
      deskCache.set(product, { at: Date.now(), bars });
      return bars;
    });
  const [bars, quote] = await Promise.all([history, read('/ticker')]);
  if (!Array.isArray(bars) || !quote) throw Error('Invalid Coinbase response');
  return { bars, quote };
}
const deskMonitor = require('./deskMonitor').build(getDesk);
app.get('/api/desk-monitor', (_request,response) => response.json(deskMonitor.status()));
app.get('/api/desk', async (request, response) => {
  const product = request.query.product;
  if (!publicQuotes.PRODUCTS.includes(product)) return response.status(400).json({ error: 'Unknown product' });
  try { response.json(await getDesk(product)); }
  catch { response.status(502).json({ error: 'Coinbase feed unavailable' }); }
});
const mandate = require('./boardMandate').create(getDesk);
const meetings = require('./meetings').attach(app, deskMonitor, getDesk, undefined, mandate);
// Read-only status projection; same derived state drives Mission Control and illustrated office dots.
// Credentials, private transcripts and monitoring schedules are never exposed by this endpoint.
app.get('/api/agent-presence',(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(!require('./runtimeReadiness').local(req))return res.sendStatus(403);
  const now=Date.now();
  const result=require('./agentPresence').project({agents:meetings.state().agents,activity:require('./agentActivityLedger').get().snapshot(),now});
  res.json({generatedAt:now,refreshAfterMs:5000,agents:result});
});
const pipeline=require('./pipelineRuntime').attach(app,meetings);
require('./investmentWorkbench').attach(app,meetings,pipeline);
require('./missionControl').attach(app,{meetings,pipeline,investments:require('./investmentWorkbench').current(),governance:require('./governance').current()});
// Owner-authenticated source-only Chairman oversight and check-in request queue.
require('./leadershipCouncil').attach(app,{meetings});
const knowledge=require('./knowledgeHub').get();
app.use('/api/knowledge',(req,res,next)=>{res.setHeader('Cache-Control','no-store');if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||!['localhost','127.0.0.1','[::1]'].includes(req.hostname))return res.sendStatus(403);if(req.headers.origin&&req.headers.origin!==`${req.protocol}://${req.headers.host}`)return res.sendStatus(403);next();});
app.get('/api/knowledge',(_req,res)=>res.json(knowledge.snapshot()));
app.post('/api/knowledge/run',async(req,res)=>{try{if(!['macro_data','official_news','read_official','knowledge_search','leverage_stress'].includes(req.body.tool)||typeof req.body.argument!=='string'||req.body.argument.length>1200)throw Error('Invalid research request');res.json(await knowledge.run(req.body.tool,req.body.argument));}catch(e){res.status(400).json({error:e.message});}});
app.post('/api/knowledge/feedback',(req,res)=>{try{res.json(knowledge.feedback(req.body.id,req.body));}catch(e){res.status(400).json({error:e.message});}});
const chatResearch=require('./privateResearch').create({getState:meetings.state,getProfile:meetings.agentProfile});
require('./privateChat').attach(app,{research:chatResearch});
app.post('/api/macro-scenarios',(req,res)=>{try{res.json(require('./macroScenarios').analyse(req.body));}catch(e){res.status(400).json({error:e.message});}});
const groupForum=require('./forum').attach(app,{research:chatResearch,exclusive:meetings.forumExclusive,onPriority:meetings.setInteractivePending,humanRequests:meetings.humanRequests,assignTask:meetings.assignTask,taskSnapshot:meetings.taskSnapshot});
groupForum.open({title:'Interest-rate shocks: evidence and portfolio sensitivity',goal:'Human-requested follow-up to Dalio: compare hypothetical +100, +200 and +300 basis-point yield shocks. Use /macro.html and project_context macro_scenarios. Separate immediate bond-duration sensitivity from uncertain stock, commodity, credit and economic effects; specify country, currency, shock cause and horizon. Keep missing holdings blocked. Produce a clear rationale, alternative explanation and observable invalidation for days-to-weeks investment research.',owners:['Dalio','Omar','Sana'],acceptance:'Supply dated sources and assumptions; compare all three shocks; document missing holdings/duration and yield curves; explain risks, countercase and invalidation. No invented forecasts, return calibration or fills.'},'Human');
meetings.setForumContext(()=>groupForum.snapshot().threads.slice(-5).map(t=>({id:t.id,title:t.title,goal:t.goal,owners:t.owners,acceptance:t.acceptance,assignments:t.assignments,messages:t.messages.slice(-2).map(m=>({speaker:m.speaker,to:m.to,text:m.text.slice(0,700),at:m.at}))})));
app.get('/api/board-research', (_request, response) => response.json(mandate.status()));
app.post('/api/board-research/alerts/:id/acknowledge', (request, response) => {
  if (!mandate.acknowledge(request.params.id)) return response.sendStatus(404);
  response.json({ reviewed: true, trading: 'OFF', orderPlaced: false });
});
const QUOTE_INTERVAL_MS = 30000;
const quoteMonitorEnabled = process.env.SOLAR_PUBLIC_QUOTES === '1';
app.get('/api/market-monitor', (_request, response) =>
  response.json({ enabled: quoteMonitorEnabled, venue: 'Coinbase Exchange',
                  markets: quoteMonitorEnabled ? publicQuotes.read(QUOTE_INTERVAL_MS) : [] }));

const ASSETS = {
  BTC: { key: 'BTC', symbol: 'BTCUSDT', name: 'Bitcoin', liqSpikeFloorUsd: 250000 },
  ETH: { key: 'ETH', symbol: 'ETHUSDT', name: 'Ethereum', liqSpikeFloorUsd: 120000 }
};
const ASSET_KEYS = Object.keys(ASSETS);

// ---------------- State ----------------
const persisted = storage.load();
const tracker = new SignalTracker(persisted?.tracker);

const state = {
  bootAt: Date.now(),
  tickCount: 0,
  lastTickAt: null,
  events: persisted?.events || [],
  settings: persisted?.settings || { accountUsd: 1000, riskPct: 1, leverage: 2 },
  assets: {}
};
for (const k of ASSET_KEYS) {
  state.assets[k] = {
    data: null, bootErrors: null, dataStale: true, feedReceivedAt: null,
    evaluation: null, narrative: null, breaker: { active: false },
    evalHistory: [], breakerLoggedUntil: 0,
    liq: liqFactory.create(ASSETS[k].symbol)
  };
}

function logEvent(type, detail) {
  state.events.unshift({ time: Date.now(), type, detail });
  if (state.events.length > 200) state.events.length = 200;
}

// ---------------- Boot ----------------
async function boot() {
  console.log('=== LUNA DESK ' + VERSION + ' ===');
  if (process.env.MOCK !== '1') {
    for (const k of ASSET_KEYS) state.assets[k].liq.connect();
  }
  console.log('Seeding history for both assets (funding ~1yr each, OI/positioning/flow)…');
  await Promise.all(ASSET_KEYS.map(async (k) => {
    const A = state.assets[k];
    try {
      A.data = await marketData.bootstrap(ASSETS[k].symbol);
      A.bootErrors = A.data.errors && Object.keys(A.data.errors).length ? A.data.errors : null;
      if (A.bootErrors) console.warn(`[${k}] partial boot:`, JSON.stringify(A.bootErrors));
      else console.log(`[${k}] seeded: ${A.data.fundingHist?.length || 0} funding, ${A.data.oiHist5m?.length || 0} OI, ${A.data.lsHist?.length || 0} positioning, ${A.data.takerHist?.length || 0} flow.`);
    } catch (e) {
      console.error(`[${k}] boot failed:`, e.message);
      A.bootErrors = { all: e.message };
    }
  }));
  async function schedule() {
    try { await tick(); } catch (error) { console.error('Analysis cycle failed:', error.message); }
    setTimeout(schedule, TICK_MS);
  }
  await schedule();
}

// ---------------- Per-asset tick ----------------
async function tickAsset(k) {
  const A = state.assets[k];
  const meta = ASSETS[k];
  try {
    const fresh = await marketData.tickRefresh(meta.symbol);
    if (A.data) {
      for (const key of ['k15m', 'k1h', 'k4h', 'k1d', 'deriv']) if (fresh[key]) A.data[key] = fresh[key];
      A.data.errors = fresh.errors;
      const d = fresh.deriv;
      const now = Date.now();
      if (d) {
        if (d.funding != null && A.data.fundingHist) {
          const last = A.data.fundingHist[A.data.fundingHist.length - 1];
          if (!last || (d.nextFundingTime && d.nextFundingTime - 8 * 3600 * 1000 > last.timeMs)) {
            A.data.fundingHist.push({ timeMs: d.nextFundingTime - 8 * 3600 * 1000, rate: d.funding });
            if (A.data.fundingHist.length > 1100) A.data.fundingHist.shift();
          }
        }
        if (d.oi != null && A.data.oiHist5m) {
          const last = A.data.oiHist5m[A.data.oiHist5m.length - 1];
          if (!last || now - last.timeMs >= 5 * 60 * 1000) {
            A.data.oiHist5m.push({ timeMs: now, oi: d.oi, oiUsd: d.oi * (d.markPrice || 0) });
            if (A.data.oiHist5m.length > 600) A.data.oiHist5m.shift();
          }
        }
        if (d.longShort != null && A.data.lsHist) {
          const last = A.data.lsHist[A.data.lsHist.length - 1];
          if (!last || now - last.timeMs >= 4 * 3600 * 1000) {
            A.data.lsHist.push({ timeMs: now, ratio: d.longShort });
            if (A.data.lsHist.length > 200) A.data.lsHist.shift();
          }
        }
      }
    } else {
      A.data = fresh;
    }

    if (A.data) {
      A.data.liqBuckets = A.liq.getBuckets();
      A.data.liqStatus = A.liq.status;
      A.data.liqSpikeFloorUsd = meta.liqSpikeFloorUsd;
    }

    const required = [['k15m', 900], ['k1h', 3600], ['k4h', 14400], ['k1d', 86400]];
    const now = Date.now();
    A.dataStale = required.some(([key, seconds]) => {
      const latest = fresh[key]?.at(-1)?.timeMs;
      return !Number.isFinite(latest) || latest > now || now - latest > 1000 * (2 * seconds + 60);
    });
    if (!A.dataStale) A.feedReceivedAt = now;

    if (!A.dataStale && A.data?.k15m?.length) {
      const evaluation = engine.evaluate(A.data, { symbol: meta.symbol, assetKey: k, assetName: meta.name });
      A.evaluation = evaluation;
      A.breaker = tracker.circuitBreaker(k);

      A.evalHistory.unshift({
        time: evaluation.time,
        price: evaluation.price,
        mode: evaluation.regime?.mode,
        trend: evaluation.regime?.trend,
        vol: evaluation.regime?.vol,
        lean: (evaluation.composite?.long?.score ?? 0) - (evaluation.composite?.short?.score ?? 0),
        signalTier: evaluation.signal?.tier || null,
        signalDir: evaluation.signal?.dir || null,
        watching: evaluation.watching?.note || null,
        noTradeReason: evaluation.noTradeReason || null,
        breakerActive: A.breaker.active
      });
      if (A.evalHistory.length > 200) A.evalHistory.length = 200;

      if (FORWARD_TRADING_ENABLED && evaluation.signal) {
        if (A.breaker.active) {
          if (Date.now() > A.breakerLoggedUntil) {
            logEvent('SIGNAL_SUPPRESSED', { asset: k, reason: 'cooling off', dir: evaluation.signal.dir, tier: evaluation.signal.tier });
            A.breakerLoggedUntil = A.breaker.until || (Date.now() + 3600_000);
          }
        } else {
          const res = tracker.addSignal(evaluation.signal);
          if (res.added) {
            logEvent('SIGNAL_EMITTED', {
              asset: k, id: evaluation.signal.id, dir: evaluation.signal.dir, tier: evaluation.signal.tier,
              score: evaluation.signal.score, entry: evaluation.signal.entry
            });
            console.log(`[${k} SIGNAL] ${evaluation.signal.tier} ${evaluation.signal.dir.toUpperCase()} @ ${evaluation.signal.entry.toFixed(0)}`);
          }
        }
      }

      A.narrative = narrator.buildNarrative(evaluation, { stats: tracker.stats(k), breaker: A.breaker, assetName: meta.name });
    } else {
      A.evaluation = null;
      A.breaker = tracker.circuitBreaker(k);
      A.narrative = narrator.buildNarrative(null, { stats: tracker.stats(k), breaker: A.breaker, assetName: meta.name });
    }
  } catch (e) {
    console.warn(`[${k}] tick error:`, e.message);
    A.dataStale = true;
    A.evaluation = null;
    A.narrative = null;
  }
}

async function tick() {
  state.tickCount++;
  await Promise.all(ASSET_KEYS.map(tickAsset));
  state.lastTickAt = Date.now();

  // Resolve tracked signals (both assets — tracker routes 1m fetches per symbol)
  const events = FORWARD_TRADING_ENABLED ? await tracker.checkActive() : [];
  for (const ev of events) {
    logEvent(ev.type, { asset: ev.sig.asset, id: ev.sig.id, dir: ev.sig.dir, tier: ev.sig.tier, entry: ev.sig.entry, outcome: ev.sig.outcome });
    console.log(`[${ev.sig.asset || 'BTC'} ${ev.type}] ${ev.sig.dir} from ${ev.sig.entry.toFixed(0)}`);
  }

  if (state.tickCount % PERSIST_EVERY_TICKS === 0) {
    storage.save({ tracker: tracker.toJSON(), events: state.events, settings: state.settings });
  }
}

// ---------------- Helpers ----------------
function assetOf(req) {
  const k = String(req.query.asset || req.body?.asset || 'BTC').toUpperCase();
  return ASSETS[k] ? k : 'BTC';
}

function verdictOf(A) {
  if (A.breaker?.active) return { verdict: 'PAUSED' };
  const sig = A.evaluation?.signal;
  if (sig) return { verdict: sig.dir === 'long' ? 'BUY' : 'SELL', dir: sig.dir, tier: sig.tier, signalId: sig.id, entry: sig.entry, stopLoss: sig.stopLoss, tp1: sig.tp1 };
  return { verdict: 'WAIT' };
}

// ---------------- API ----------------
app.get('/api/state', (req, res) => {
  const k = assetOf(req);
  const A = state.assets[k];
  const ev = A.evaluation;
  const others = ASSET_KEYS.filter(x => x !== k).map(x => {
    const O = state.assets[x];
    return {
      key: x, name: ASSETS[x].name,
      price: O.evaluation?.price ?? null,
      lean: O.narrative?.lean ?? 0,
      ...verdictOf(O)
    };
  });
  res.json({
    version: VERSION,
    asset: { key: k, name: ASSETS[k].name, symbol: ASSETS[k].symbol },
    bootAt: state.bootAt,
    bootErrors: A.bootErrors,
    lastTickAt: state.lastTickAt,
    tickCount: state.tickCount,
    dataStale: A.dataStale,
    feedReceivedAt: A.feedReceivedAt,
    scanSeconds: SCAN_SECONDS,
    mock: process.env.MOCK === '1',
    price: ev?.price ?? null,
    regime: ev?.regime ?? null,
    composite: ev?.composite ?? null,
    componentsLong: ev?.componentsLong ?? null,
    componentsShort: ev?.componentsShort ?? null,
    signal: ev?.signal ?? null,
    watching: ev?.watching ?? null,
    noTradeReason: ev?.noTradeReason ?? null,
    narrative: A.narrative,
    breaker: A.breaker,
    liq: A.liq.summary(),
    others,
    activeSignals: tracker.active.filter(s => (s.asset || 'BTC') === k),
    recentResolved: tracker.resolved.filter(s => (s.asset || 'BTC') === k).slice(0, 30),
    stats: tracker.stats(k),
    events: state.events.slice(0, 50),
    evalHistory: A.evalHistory.slice(0, 60),
    settings: (({ anthropicKey, ...rest }) => rest)(state.settings),
    hasClaudeKey: !!(state.settings.anthropicKey && state.settings.anthropicKey.length >= 20),
    deriv: A.data?.deriv ?? null,
    seededContext: {
      fundingSamples: A.data?.fundingHist?.length || 0,
      oiSamples: A.data?.oiHist5m?.length || 0,
      lsSamples: A.data?.lsHist?.length || 0,
      takerSamples: A.data?.takerHist?.length || 0
    }
  });
});

app.get('/api/klines/:asset/:interval', (req, res) => {
  const k = ASSETS[String(req.params.asset).toUpperCase()] ? String(req.params.asset).toUpperCase() : 'BTC';
  const iv = ['15m', '1h', '4h', '1d'].includes(req.params.interval) ? req.params.interval : '15m';
  res.json(state.assets[k].data?.['k' + iv] || []);
});
// legacy path (defaults to BTC)
app.get('/api/klines/:interval', (req, res) => {
  const iv = ['15m', '1h', '4h', '1d'].includes(req.params.interval) ? req.params.interval : '15m';
  res.json(state.assets.BTC.data?.['k' + iv] || []);
});

app.post('/api/settings', (req, res) => {
  const { accountUsd, riskPct, leverage } = req.body || {};
  if (accountUsd != null) state.settings.accountUsd = Math.max(10, +accountUsd);
  if (riskPct != null) state.settings.riskPct = Math.min(10, Math.max(0.1, +riskPct));
  if (leverage != null) state.settings.leverage = Math.min(50, Math.max(1, +leverage));
  if (req.body && 'anthropicKey' in req.body) {
    const kk = String(req.body.anthropicKey || '').trim();
    state.settings.anthropicKey = kk.length >= 20 ? kk : '';
  }
  storage.save({ tracker: tracker.toJSON(), events: state.events, settings: state.settings });
  const { anthropicKey, ...safeSettings } = state.settings;
  res.json({ ok: true, settings: safeSettings });
});

app.post('/api/position-size', (req, res) => {
  const { entry, stopLoss, dir } = req.body || {};
  if (!entry || !stopLoss || !dir) return res.status(400).json({ error: 'entry, stopLoss, dir required' });
  res.json(computePosition({
    accountUsd: state.settings.accountUsd,
    riskPct: state.settings.riskPct,
    leverage: state.settings.leverage,
    entry: +entry, stopLoss: +stopLoss, dir
  }));
});

app.post('/api/signal/:id/dismiss', (req, res) => {
  const sig = tracker.active.find(s => s.id === req.params.id);
  if (!sig) return res.status(404).json({ error: 'not found' });
  tracker._resolve(sig, 'EXPIRED', null, Date.now(), 0);
  logEvent('SIGNAL_DISMISSED', { id: sig.id, asset: sig.asset });
  res.json({ ok: true });
});

// ---------------- Ask Claude ----------------
function assetSnapshot(k, detailed) {
  const A = state.assets[k];
  const ev = A.evaluation;
  const lines = [];
  lines.push(`${ASSETS[k].name} price: ${ev?.price ? '$' + Math.round(ev.price).toLocaleString() : 'unknown'}`);
  if (!detailed) {
    const v = verdictOf(A);
    lines.push(`${ASSETS[k].name} status: ${v.verdict}${v.tier ? ` (${v.tier === 'HIGH' ? 'strong' : 'decent'} ${v.dir} setup)` : ''}, lean ${A.narrative?.lean ?? 0}.`);
    return lines.join('\n');
  }
  if (ev?.regime) lines.push(`Conditions: trend=${ev.regime.trend}, mode=${ev.regime.mode}, volatility=${ev.regime.vol}${ev.regime.compression ? ', price coiled in a tight range' : ''}`);
  if (A.narrative) lines.push(`Engine lean: ${A.narrative.lean} (−100 = max sell, +100 = max buy). Headline: ${A.narrative.headline}`);
  if (ev?.signal) {
    const s = ev.signal;
    lines.push(`LIVE SIGNAL: ${s.dir.toUpperCase()} (${s.tier === 'HIGH' ? 'strong' : 'decent'} setup, confidence ${s.score}/100). Entry ~$${Math.round(s.entry)}, get-out $${Math.round(s.stopLoss)} (${s.slPct.toFixed(2)}% away), target1 $${Math.round(s.tp1)}, target2 $${Math.round(s.tp2)}.`);
    lines.push('Reasons: ' + s.components.map(c => `${c.name}(${c.score}): ${c.note}`).join(' | '));
    lines.push('Invalidation: ' + s.invalidation);
  } else if (ev?.watching) lines.push('No live signal. Watching: ' + ev.watching.note);
  else if (ev?.noTradeReason) lines.push('No live signal. ' + ev.noTradeReason);
  const top = (comps) => Object.entries(comps || {}).filter(([, v]) => v.score >= 45).sort((a, b) => b[1].score - a[1].score).slice(0, 3).map(([kk, v]) => `${kk}(${v.score}): ${v.note}`).join(' | ') || 'nothing notable';
  lines.push('Strongest buy-side evidence: ' + top(ev?.componentsLong));
  lines.push('Strongest sell-side evidence: ' + top(ev?.componentsShort));
  const stats = tracker.stats(k);
  lines.push(`${ASSETS[k].name} track record: ${stats.resolvedCount} signals scored, ${stats.wins} won / ${stats.losses} lost${stats.winRate != null ? ` (${stats.winRate.toFixed(0)}% vs 40% breakeven)` : ''}. Kill status: ${stats.killStatus}.`);
  if (A.breaker?.active) lines.push('COOLING OFF: ' + A.breaker.note);
  return lines.join('\n');
}

function marketSnapshot(selected) {
  const parts = [assetSnapshot(selected, true)];
  for (const k of ASSET_KEYS) if (k !== selected) parts.push('--- OTHER ASSET ---\n' + assetSnapshot(k, false));
  return parts.join('\n\n');
}


// Compact candle digest so Claude can actually read the chart.
function chartDigest(k) {
  const A = state.assets[k];
  if (!A.data) return 'No candle data available yet.';
  const fmtP = p => p >= 1000 ? Math.round(p).toString() : (+p).toFixed(1);
  const line = b => {
    const d = new Date(b.timeMs);
    const ts = (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0');
    return ts + ' O' + fmtP(b.open) + ' H' + fmtP(b.high) + ' L' + fmtP(b.low) + ' C' + fmtP(b.close);
  };
  const take = (arr, n) => (arr || []).slice(-n).map(line).join('\n');
  const ev = A.evaluation;
  const ctx = ev?.context || {};
  const reg = ev?.regime || {};
  const lvl = [];
  if (ctx.ema50_4h) lvl.push('4h 50-bar average $' + Math.round(ctx.ema50_4h).toLocaleString());
  if (ctx.ema200_1d) lvl.push('200-day average $' + Math.round(ctx.ema200_1d).toLocaleString());
  if (ctx.recentSwingHigh) lvl.push('recent swing high $' + Math.round(ctx.recentSwingHigh).toLocaleString());
  if (ctx.recentSwingLow) lvl.push('recent swing low $' + Math.round(ctx.recentSwingLow).toLocaleString());
  if (ctx.atr1h) lvl.push('typical 1h range $' + Math.round(ctx.atr1h).toLocaleString());
  return [
    'Computed levels: ' + (lvl.join(' | ') || 'n/a') + (reg.vol ? ' | volatility: ' + reg.vol : ''),
    '--- Daily candles, last 20 (times UTC) ---', take(A.data.k1d, 20),
    '--- 4-hour candles, last 30 ---', take(A.data.k4h, 30),
    '--- 1-hour candles, last 36 ---', take(A.data.k1h, 36),
    '--- 15-minute candles, last 40 ---', take(A.data.k15m, 40)
  ].join('\n');
}

const ASK_SYSTEM = `You are the built-in analyst inside "Nexus", a Bitcoin + Ethereum signal terminal that a beginner is using. You receive:
1) A live snapshot of what the terminal's rule-based engine currently sees (its lean, ingredients, any live signal, and its track record).
2) Recent price candles for the asset the user is viewing, on four timeframes (daily / 4h / 1h / 15m), plus computed levels. Use these to actually READ the chart when asked: trend on each timeframe, the price levels that matter (support, resistance, the averages), any traps or fake breakouts visible in the candles, and where price sits relative to it all. Be specific with prices, and say when your read agrees or clashes with the engine's.
3) A web search tool. Use it whenever the user asks about news, catalysts, upcoming events, "why is it moving", or anything that needs current information — then weave what you find into the market read. Mention source names and dates briefly. Don't search for things the snapshot already answers.

Style: plain, simple English in short paragraphs; translate any jargon in one phrase; no markdown headers. Be honest: this engine has no proven track record until its live scoreboard says otherwise, and nothing here is financial advice. Never tell the user to definitely take a trade and never promise profits — explain what you see, the risks, and let them decide. If something can't be answered from the data or a search, say so plainly. Keep answers under ~250 words unless the user asks for depth.`;

// v2.3 policy: legacy non-GPT provider endpoint is disabled by LD-MASTER-001 v1.2.
// It may not silently bypass GPT/Hermes qualification.
app.post('/api/ask', (_req,res) => res.status(410).json({error:'Legacy Claude inference is disabled by LD-MASTER-001 v1.2; use supervised GPT/Hermes Messenger research.',trading:'OFF'}));

// See exactly what gets sent to Claude (no key required)
app.get('/api/ask/context', (req, res) => {
  const k = assetOf(req);
  res.type('text/plain').send(
    '=== LIVE TERMINAL SNAPSHOT (' + ASSETS[k].name + ') ===\n' + marketSnapshot(k) +
    '\n\n=== RECENT CANDLES ===\n' + chartDigest(k)
  );
});

// ---------------- Backtest ----------------
const activeBacktests = new Map();

app.post('/api/backtest/start', (req, res) => {
  const { startDate, endDate } = req.body || {};
  const k = assetOf(req);
  const startMs = new Date(startDate).getTime();
  const endMs = new Date(endDate).getTime();
  if (!startMs || !endMs || endMs <= startMs) return res.status(400).json({ error: 'Invalid date range.' });
  if (endMs - startMs < 30 * 864e5) return res.status(400).json({ error: 'Pick at least 30 days — shorter ranges are pure noise.' });
  if (endMs - startMs > 730 * 864e5) return res.status(400).json({ error: 'Max 2 years per run.' });

  const jobId = 'bt_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  activeBacktests.set(jobId, { phase: 'starting', message: 'Warming up…' });

  (async () => {
    try {
      const result = await runBacktest({
        startMs, endMs,
        symbol: ASSETS[k].symbol, assetKey: k, assetName: ASSETS[k].name,
        onProgress: p => activeBacktests.set(jobId, { ...activeBacktests.get(jobId), ...p })
      });
      result.assetName = ASSETS[k].name;
      activeBacktests.set(jobId, { phase: 'done', result });
    } catch (e) {
      activeBacktests.set(jobId, { phase: 'error', error: e.message });
    }
  })();

  res.json({ jobId });
});

app.get('/api/backtest/status/:jobId', (req, res) => {
  const job = activeBacktests.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
});

app.delete('/api/backtest/:jobId', (req, res) => {
  activeBacktests.delete(req.params.jobId);
  res.json({ ok: true });
});

const PORT = process.env.PORT || 3020;
app.listen(Number(PORT), '127.0.0.1', () => {
  console.log(`ONE DESK dashboard: http://localhost:${PORT}/one-desk.html`);
  pipeline.start();
  publicQuotes.start(QUOTE_INTERVAL_MS);
  deskMonitor.start();
  mandate.start();
  if(process.env.LUNA_ENABLE_LEGACY_OLLAMA_MEETINGS==='1')meetings.start(); // Legacy 14-seat Ollama council stays OFF by default; v5.9 uses real Hermes.
  boot().catch(error => console.error('Terminal boot failed:', error.message));
});
