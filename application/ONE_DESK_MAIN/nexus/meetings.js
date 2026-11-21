'use strict';
const fs=require('fs');
const path=require('path');
const profiles=require('./boardProfiles');
const agenda=require('./boardAgenda');
const experience=require('./meetingExperience');
const zone='Australia/Sydney';
const clock=new Intl.DateTimeFormat('en-AU',{timeZone:zone,minute:'2-digit',second:'2-digit'});
function nextHour(now=Date.now()) {
  const parts=Object.fromEntries(clock.formatToParts(now).map(part=>[part.type,part.value]));
  return now-(Number(parts.minute)*60+Number(parts.second))*1000-now%1000+3600000;
}
function attach(app,monitor,getDesk,directory=path.join(__dirname,'data','meetings'),mandate=null) {
  fs.mkdirSync(directory,{recursive:true});
  const clients=new Set(),records=new Map();
  const quant=require('./collaboration/researchBoard').create({getDesk,monitor});
  const paper=require('./boardPaper').create({executionEnabled:false});
  const ai=require('./boardAgents').create({paper,quant});
  for(const name of ['Elon','Dalio'])for(const entry of ai.profile(name)?.memory||[])if(entry.finding&&entry.caseSymbol)paper.recordDecision(name,entry);
  function agentEvidence(){const report=mandate?.status()?.latest;return report?{finishedAt:report.finishedAt,decisions:report.decisions,articles:report.articles?.slice(0,8)}:null;}
  function caseContext(id){const item=current?.cases?.find(c=>c.id===id);return item?{...item,contributions:item.contributions.slice(-6).map(({agent,text,stage,tools})=>({agent,text,stage,tools}))}:null;}
  function caseResearch(id){const evidence=agentEvidence(),item=current?.cases?.find(c=>c.id===id);if(!item?.symbol)return evidence;const base=evidence||{decisions:[],articles:[]};const aliases=[item.symbol,item.evidence?.name,...({NVDA:['Nvidia','Jensen'],TSLA:['Tesla','Musk'],'BTC-USD':['Bitcoin'],'ETH-USD':['Ethereum'],'SOL-USD':['Solana'],'DOGE-USD':['Dogecoin']}[item.symbol]||[])].filter(Boolean);return {...base,decisions:[...(item.evidence?[item.evidence]:[]),...(base.decisions||[]).filter(d=>d.symbol===item.symbol)],articles:(base.articles||[]).filter(a=>aliases.some(word=>a.title.toLowerCase().includes(word.toLowerCase())))};}
  let forumContext=()=>null;
  const aiContext=()=>({sharedForum:forumContext(),meetingObjectives:agenda.phases.map(p=>({phase:p.id,objective:p.goal})),outcomeAudit:require('./meetingOutcomes').audit(current,ai.status().workQueue),priorOutcomes:previous?require('./meetingOutcomes').audit(previous,ai.status().workQueue):null,quantResearch:quant.snapshot(),meetingLive:current?.status==='live',sessionId:current?.id,topic:current?.topic,phase:current?.phase,conversation:(current?.messages||[]).slice(-10).map(({speaker,to,text,at,topic})=>({speaker,to,text,at,topic})),research:agentEvidence(),caseFindings:current?.caseFindings||[],cases:(current?.cases||[]).map(({id,title,status,findings})=>({id,title,status,findings})),toolRequests:ai.status().toolRequests,tasks:current?.tasks||[]});
  const newsMonitor=require('./meetingNews').create();
  let error=null,current=null,due=nextHour(),busy=false,timer=null,previous=null,lastOfficePublish=0;
  for(const file of fs.readdirSync(directory).filter(name=>/^\d+\.json$/.test(name)).sort()) {
    try {const record=JSON.parse(fs.readFileSync(path.join(directory,file),'utf8'));records.set(record.id,record);current=record;}
    catch {error='A saved transcript could not be read: '+file;}
  }
  function save() {
    current.outcomeAudit=require('./meetingOutcomes').audit(current,ai.status().workQueue);
    const file=path.join(directory,current.id+'.json');
    require('./persistJSON').write(file,current);records.set(current.id,current);
  }
  if(current?.status==='live'&&current.workflowVersion!==3) {
    current.status='interrupted';current.endedAt=Date.now();
    current.messages.push({speaker:'System',to:'Board',at:Date.now(),method:'Service status',text:'Scripted meeting archived. The rebuilt board uses real local AI responses only. No scripted dialogue or simulated votes will continue.'});save();
  }
  if(current?.status==='failed'&&current.workflowVersion===3&&Date.now()<current.scheduledAt+3600000){current.status='live';save();}
  previous=[...records.values()].filter(record=>record.id!==current?.id&&record.schemaVersion===2).at(-1)||null;
  function state() {return {agendaLive:experience.liveAgenda(current),playbackContract:'transcript is authoritative; client-only pacing never delays inference',chairman:{name:'Dimon',role:'Independent Non-Executive Chairman',present:current?.status==='live',contributions:(current?.messages||[]).filter(m=>m.speaker==='Dimon'&&m.method?.startsWith('Local AI')).length,lastContributionAt:(current?.messages||[]).filter(m=>m.speaker==='Dimon'&&m.method?.startsWith('Local AI')).at(-1)?.at||null,mode:'Read-only model commentary when available; no orders, sanctions or agenda overrides',disclosure:'No simulated statements; missing model means silent observer'},sharedForum:forumContext(),outcomes:require('./meetingOutcomes').audit(current,ai.status().workQueue),serverTime:Date.now(),quant:quant.snapshot(),paper:paper.snapshot(),agents:ai.status(),research:mandate?.status()||null,office:require('./officeActivity').snapshot(current,monitor,Date.now(),mandate?.status()),current,nextAt:due,timeZone:zone,trading:'OFF',mode:ai.status().connected?'Live local AI · no scripted dialogue or simulated votes':'Local AI unavailable · discussion paused; no scripted fallback',modelConnection:ai.status().connected?'Ollama · '+ai.status().model:'Unavailable · Ollama connection or model missing',error};}
  function publish() {
    const packet='event: meeting\ndata: '+JSON.stringify(state())+'\n\n';
    for(const client of clients)client.write(packet);
  }
  function profileHistory() {
    return profiles.map(profile=>{
      const interactions={},learned=[],remarks=[];
      for(const session of records.values()) {
        for(const message of session.messages||[]) {
          if(message.speaker===profile.name&&profiles.some(person=>person.name===message.to)) {
            interactions[message.to]=(interactions[message.to]||0)+1;
            remarks.push({to:message.to,text:message.text,at:message.at});
          }
        }
        for(const observation of session.learnings||[]) {
          if(observation.agent===profile.name||observation.agent==='Board'||['Elon','Dalio','Quinn','Inez'].includes(profile.name))
            learned.push({...observation,context:observation.agent===profile.name?'Recorded analysis':'Shared board evidence; no independent model learning'});
        }
      }
      return {...profile,agent:ai.profile(profile.name),interactions,learned:learned.slice(-30),changedMind:learned.filter(item=>item.changed).slice(-15),remarks:remarks.slice(-5)};
    });
  }
  function emit(line) {
    if(line.kind==='vote-open') {
      const ballot=current.ballots.find(item=>item.id===line.ballotId);
      line={...line,speaker:'System',method:'Ballot status'};
      ballot.status='voting';ballot.openedAt=Date.now();
      ballot.closesAt=Date.now()+60000;
      current.activeBallotId=ballot.id;
    }
    if(line.kind==='vote-cast'&&current.aiVoting){
      const target=current.ballots.find(item=>item.id===line.ballotId);
      const review=ai.profile(line.speaker)?.memory.slice().reverse().find(entry=>entry.sessionId===current.id&&entry.phase==='next'&&entry.votes?.some(v=>v.symbol===target.candidate.symbol));
      const choice=review?.votes.find(v=>v.symbol===target.candidate.symbol);
      if(choice)line={...line,text:choice.direction+' · '+choice.confidence+'% confidence. '+choice.reason,choice:{name:line.speaker,yes:choice.direction===target.direction,direction:choice.direction,confidence:choice.confidence,reason:choice.reason,method:'Local AI directional vote'},method:'Local AI recorded vote'};
      else line={...line,speaker:'System',kind:'vote-abstain',text:line.speaker+' has no response: no valid directional AI vote was returned.',method:'Ballot status'};
    }
    if(line.kind==='vote-cast') {
      const ballot=current.ballots.find(item=>item.id===line.ballotId);
      if(ballot.status!=='voting'||Date.now()>=ballot.closesAt)return;
      if(!ballot.votes.some(choice=>choice.name===line.choice.name))ballot.votes.push({...line.choice,at:Date.now()});
    }
    if(line.kind==='vote-result') {
      const ballot=current.ballots.find(item=>item.id===line.ballotId);
      if(['passed','rejected'].includes(ballot.status))return;
      const yes=ballot.votes.filter(choice=>choice.yes).length;ballot.longCount=ballot.votes.filter(v=>v.direction==='LONG').length;ballot.shortCount=ballot.votes.filter(v=>v.direction==='SHORT').length;ballot.averageConfidence=ballot.votes.length?Math.round(ballot.votes.reduce((sum,v)=>sum+(v.confidence||0),0)/ballot.votes.length):null;ballot.directionalDecision=ballot.longCount===ballot.shortCount?'TIED':ballot.longCount>ballot.shortCount?'LONG':'SHORT';
      ballot.status=yes>=ballot.requiredYes?'passed':'rejected';ballot.closedAt=Date.now();
      line={...line,speaker:'System',method:'Recorded vote count',text:ballot.direction+' '+ballot.candidate.symbol+' — '+ballot.status.toUpperCase()+'. '+yes+' yes, '+ballot.votes.filter(choice=>!choice.yes).length+' no, '+(ballot.electorate.length-ballot.votes.length)+' no response. Directional tally: '+ballot.longCount+' LONG, '+ballot.shortCount+' SHORT. Average subjective confidence '+(ballot.averageConfidence??'unavailable')+'%. '+(ballot.status==='passed'?'Escalate for human review.':'Do not escalate this proposal.')+' Trading remains off.'};
      save();ballot.alertId=mandate?.recordVote(current,ballot)||null;
    }
    current.speaker=line.speaker;current.to=line.to||'Board';current.topic=line.topic||current.phase.title;
    current.activeAgenda=experience.anchor(current,line);
    const bound=experience.anchor(current,line);
    const message={...line,phaseId:bound.phaseId,caseId:bound.caseId,agendaItemId:bound.agendaItemId,agendaQuestion:bound.question,agendaObjective:bound.objective,id:require('crypto').randomUUID(),at:Date.now()};
    require('./governance').current()?.message({id:message.id,sender:message.speaker,to:message.to,text:message.text,at:message.at});
    current.messages.push(message);
    const person=current.attendance.find(item=>item.name===line.speaker);
    if(person&&line.method?.startsWith('Local AI')){person.turns++;person.status='participating';person.lastSpokeAt=Date.now();}
    save();publish();
  }
  async function preparePhase() {
    const phase=agenda.phases[current.phaseIndex];
    current.phase={...phase,status:'preparing'};current.topic=phase.title;current.activeAgenda=experience.anchor(current,{topic:phase.title});current.speaker=null;current.to='Board';save();publish();
    if(current.phaseContent&&current.phaseContent.engineRevision!==5)for(const c of current.cases||[])if(c.id.startsWith(phase.id+'-'))c.status='Superseded — topic context repaired';
    current.phaseContent=await require('./boardWork').build(phase,{current,previous,newsMonitor,getDesk,monitor,mandate});
    if(current.phaseContent.ballots){current.ballots=current.phaseContent.ballots;current.aiVoting=true;for(const ballot of current.ballots)ballot.method='Individual local AI advisory votes';}
    current.plannedDurationMs=3300000;current.flexibleAgenda=true;delete current.minimumDurationMs;
    const lost=current.phaseContent.decisions.filter(decision=>decision.stance==='DEFER / DATA GAP'&&previous?.decisions?.some(old=>old.symbol===decision.symbol&&old.stance!=='DEFER / DATA GAP'));
    if(lost.length)requestEmergency({agent:'Dex',title:'Previously available price evidence is missing',detail:lost.map(item=>item.symbol).join(', '),type:'data-loss',sources:lost.map(item=>({title:item.symbol+' feed',url:item.source}))});
    current.lineIndex=0;current.followUpsThisPhase=0;current.phaseStartedAt=Date.now();current.phase.status='live';
    current.activeAgenda=experience.anchor(current,current.phaseContent.lines[0]||{});
    current.phaseEndsAt=current.phaseStartedAt+phase.minutes*60000;save();publish();
  }
  async function run(at=Date.now(),test=false) {
    if(current?.status==='live')return false;
    const id=(test?'test-':'')+String(at);if(records.has(id))return false;
    previous=[...records.values()].filter(record=>record.schemaVersion===2).at(-1)||null;
    const carryForward=(previous?.tasks||[]).filter(task=>task.status!=='Resolved').map(task=>({...task,carriedFrom:previous.id}));
    const tasks=carryForward.map(task=>({...task}));
    if(!tasks.some(task=>task.id===agenda.task().id))tasks.push(agenda.task());
    current={schemaVersion:2,workflowVersion:3,id,scheduledAt:at,startedAt:Date.now(),status:'live',mode:'Local AI only',plannedDurationMs:3300000,flexibleAgenda:true,
      phaseIndex:0,phase:null,phaseContent:null,lineIndex:0,messages:[],summaries:[],decisions:[],learnings:[],tasks,carryForward,newsSeen:[],emergencies:[],
      ballots:[],previousSessionId:previous?.id||null,attendance:profiles.map(person=>({name:person.name,joinedAt:Date.now(),status:'awaiting AI contribution',turns:0}))};
    await preparePhase();return true;
  }
  async function emergencyCheck() {
    if(current.newsCheck?.checkedAt&&Date.now()-current.newsCheck.checkedAt<60000)return;
    current.newsCheck=await newsMonitor.check();
    const item=current.newsCheck.items.find(item=>!current.newsSeen.includes(item.url));
    if(!item){save();publish();return;}
    current.newsSeen.push(item.url);
    requestEmergency({agent:'Nia',title:item.title,detail:item.source+' published this within the last hour.',type:'news',sources:[{title:item.source,url:item.url}]});
  }
  function requestEmergency({agent,title,detail,type,sources=[]}) {
    if(current?.status!=='live'||!profiles.some(person=>person.name===agent))return false;
    const accepted=type==='data-loss'||/\b(hack|hacked|exploit|breach|emergency|halt|halts|bankrupt|outage|rate cut|rate hike)\b/i.test(title);
    const source=sources,topic='Emergency review · '+title;
    current.emergencies.push({agent,title,at:Date.now(),accepted,sources,reason:accepted?'Immediate disruption or loss of previously available evidence.':'No immediate disruption rule matched.'});
    const interruption=[{speaker:'Bobby',to:agent,topic,objective:'Evaluate this emergency request using the supplied evidence. Accept or reject its urgency with reasons and state a specific next action.',request:{agent,title,detail,type,sources}}];
    current.interruption=(current.interruption||[]).concat(interruption);
    current.tasks.push({id:'event-'+Date.now()+'-'+current.emergencies.length,title,owners:['Sana',agent],sponsors:['Bobby'],status:'Open',question:'Verify concern and affected exposure.',required:'Primary confirmation and current price evidence.',nextStep:'Review next session.',source:sources[0]?.url});
    current.interruptionAt=Date.now();save();publish();
    return true;
  }
  async function step() {
    if(busy||ai.status().busy||ai.status().interactivePending)return;busy=true;
    try {
      if(Date.now()>=due){const slot=due;due=nextHour();if(current?.status!=='live')await run(slot);}
      if(current?.status!=='live'){
        if(Date.now()-lastOfficePublish>=30000){lastOfficePublish=Date.now();publish();}
        return;
      }
      if(!current.phaseContent||current.phaseContent.engineRevision!==5)await preparePhase();
      for(const ballot of current.ballots||[]) {
        const closesAt=ballot.closesAt||Infinity;
        if(['pending','voting'].includes(ballot.status)&&Date.now()>=closesAt)emit({speaker:'Bobby',to:'Board',topic:ballot.topic,kind:'vote-result',ballotId:ballot.id,sources:[]});
        if(ballot.status==='passed'&&!ballot.alertId&&mandate){ballot.alertId=mandate.recordVote(current,ballot)||null;save();}
      }
      if(current.interruption?.length) {
        if(Date.now()>=current.interruptionAt){const request=current.interruption.shift();const response=await ai.turn('Bobby',{...aiContext(),topic:request.topic,objective:request.objective,emergency:request.request});if(response)emit({...request,text:response.text,method:'Local AI emergency review'});current.interruptionAt=Date.now()+5000;save();}
        return;
      }
      // Give pending research a bounded slot between discussion turns; never overlap model calls.
      if(current.phase.id!=='vote'&&Date.now()-(current.lastResearchSlotAt||current.startedAt)>180000){
        current.lastResearchSlotAt=Date.now();current.workStatus='Research task slot — meeting resumes after this agent finishes';publish();
        await ai.workOnce(aiContext());current.workStatus=null;save();publish();return;
      }
      await emergencyCheck();
      if(current.interruption?.length)return;
      const lines=current.phaseContent.lines;
      while(lines[current.lineIndex]?.ballotId&&current.ballots?.some(ballot=>ballot.id===lines[current.lineIndex].ballotId&&['passed','rejected'].includes(ballot.status)))current.lineIndex++;
      const spacing=current.phase.minutes*60000/Math.max(1,lines.length);
      const offset=lines[current.lineIndex]?.offsetMs??current.lineIndex*spacing;
      if(current.lineIndex<lines.length) {
        current.queue=[...new Set(lines.slice(current.lineIndex+1,current.lineIndex+6).map(line=>line.speaker))];
        let line=lines[current.lineIndex++];
        if(!line.kind||line.kind==='briefing') {
          current.workingAgent=line.speaker;current.workObjective=line.objective||line.topic;
          current.activeAgenda=experience.anchor(current,line);save();publish();
          const generated=await ai.turn(line.speaker,{...aiContext(),meetingAnchor:current.activeAgenda,agendaReviewFlags:line.speaker==='Bobby'?(current.agendaReviewFlags||[]).filter(f=>f.caseId===line.caseId).slice(-4):[],topic:line.topic,objective:line.objective,stage:line.stage,conversation:(line.stage==='opening'?[]:current.messages.filter(m=>m.caseId===line.caseId).slice(-8)).map(({speaker,to,text})=>({speaker,to,text})),caseFindings:(current.caseFindings||[]).filter(f=>(['news','stocks','crypto'].includes(current.phase.id)||Boolean(line.voteSymbol))?f.caseId===line.caseId:f.caseId?.endsWith('-r5')),cases:(['news','stocks','crypto'].includes(current.phase.id)||Boolean(line.voteSymbol))?[]:(current.cases||[]).filter(c=>c.id.endsWith('-r5')).map(({id,title,status,findings})=>({id,title,status,findings})),tasks:(['news','stocks','crypto'].includes(current.phase.id)||Boolean(line.voteSymbol))?[]:current.tasks,caseFile:caseContext(line.caseId),research:line.voteSymbol?{...caseResearch(line.caseId),decisions:require('./boardWork').caseCandidates(current).filter(d=>d.symbol===line.voteSymbol)}:caseResearch(line.caseId),requiredTool:line.requiredTool});
          current.workingAgent=null;
          if(generated)current.mode='Local AI discussion with service status and vote counts';
          if(generated)line={...line,text:generated.text,to:['answer','response'].includes(line.stage)?line.to:generated.to,bullets:undefined,method:'Local AI · '+generated.model,agentReflection:generated.reflection,sources:[...(line.sources||[]),...generated.tools.flatMap(tool=>(tool.result?.articles||[]).map(article=>({title:article.title,url:article.url})))]};
          else {if(line.speaker==='Dalio'&&current.phase.id==='plan'&&quant.snapshot().requiredReviews.length)throw Error('Required research-result review incomplete: '+(ai.profile('Dalio')?.lastError||'no accepted output'));current.workStatus=ai.profile(line.speaker)?.lastError||'Agent working; no contribution returned';save();publish();return;}
          if(generated){
            const focus=current.cases?.find(c=>c.id===line.caseId);
            const drift=experience.crossAssetDrift({symbol:focus?.symbol,text:generated.text});
            if(drift.needsReview){current.agendaReviewFlags=current.agendaReviewFlags||[];current.agendaReviewFlags.push({at:Date.now(),speaker:line.speaker,caseId:line.caseId,reason:'Different asset named without the case asset; human/Bobby review required',differentAssets:drift.unrelated});
              // Bobby receives the flag before the next turn. Do not re-label an actual utterance or punish the agent.
              line={...line,agendaAlignment:'review_needed'};
            }
            current.workStatus=null;
            if(generated.followUp&&!line.voteSymbol&&current.followUpsThisPhase<4){
              current.followUpsThisPhase++;
              const follow=generated.followUp;
              lines.splice(current.lineIndex,0,
                {speaker:follow.agent,to:line.speaker,topic:line.topic,caseId:line.caseId,stage:'answer',objective:'Answer '+line.speaker+' directly on this same case: '+follow.question+' Use a research tool if required. Do not change the topic.'},
                {speaker:line.speaker,to:follow.agent,topic:line.topic,caseId:line.caseId,stage:'response',objective:'Assess '+follow.agent+'’s answer to your question: '+follow.question+' State what it resolves, challenge a specific remaining gap, or revise your thesis. Stay on this case.'});
            }
            const dossier=current.cases?.find(item=>item.id===line.caseId);
            if(dossier)dossier.contributions.push({agent:line.speaker,at:generated.at,stage:line.stage,text:generated.text,tools:generated.tools});
            if(generated.finding){current.caseFindings=current.caseFindings||[];current.caseFindings.push({...generated.finding,agent:line.speaker,caseId:line.caseId,at:generated.at});if(dossier){dossier.findings.push(generated.finding);dossier.status=generated.finding.disposition;}}
          }
        }
        emit(line);return;
      }
      if(current.lineIndex>=lines.length) {
        if(current.phase.id==='vote')current.phaseContent.summary=(current.ballots||[]).map(ballot=>ballot.direction+' '+ballot.candidate.symbol+': '+ballot.status+' ('+ballot.votes.filter(choice=>choice.yes).length+'/14 yes)').join('; ')||'No eligible proposal was put to the table. The daily mandate remains unresolved.';
        let summaryMethod='Rule-generated evidence summary';
        if(current.phase.id!=='vote'&&current.messages.some(message=>message.at>=current.phaseStartedAt&&message.method?.startsWith('Local AI'))){
          const phaseCaseIds=new Set(current.phaseContent.lines.map(line=>line.caseId).filter(Boolean));
          const conclusion=await ai.turn('Bobby',{...aiContext(),caseFindings:(current.caseFindings||[]).filter(f=>phaseCaseIds.has(f.caseId)),cases:(current.cases||[]).filter(c=>phaseCaseIds.has(c.id)).map(({id,title,findings})=>({id,title,findings})),topic:'Close this phase against its objective. State the conclusion, co-lead agreement or dissent, supporting evidence, strongest counterargument, unresolved blocker, and actual queued task owner/due time. Use outcomeAudit; an unqueued action is not assigned work. Do not claim consensus or completion without recorded support.',conversation:current.messages.filter(message=>message.at>=current.phaseStartedAt).slice(-20).map(({speaker,to,text})=>({speaker,to,text}))});
          current.phaseContent.summary=conclusion?.text||'AI discussion occurred; no model-generated consensus summary is available. Consult the transcript and evidence classifications.';
          summaryMethod=conclusion?'Local AI · '+conclusion.model:'Summary unavailable';
        }
        const summary={phase:current.phase.id,title:current.phase.title+' — conclusions',text:current.phaseContent.summary,at:Date.now()};
        current.summaries.push(summary);current.decisions.push(...current.phaseContent.decisions);
        if(['news','stocks','crypto'].includes(current.phase.id)){
          // The Chairman may ask ONE strategic question after actual analysis;
          // this read-only model pass never changes the research plan or conclusions.
          const focus=current.cases?.find(c=>c.id===current.phaseContent.lines.find(l=>l.caseId)?.caseId);
          const observed=await require('./chairmanContribution').consider({phase:current.phase,
            agenda:{caseId:focus?.id,question:focus?.title||current.phase.title,objective:focus?.objective||current.phase.goal},
            messages:current.messages.filter(message=>message.phaseId===current.phase.id)});
          current.chairmanReview={status:observed.status,phaseId:current.phase.id,at:Date.now(),reason:observed.reason||null};
          if(observed.status==='contributed'){
            emit({speaker:'Dimon',to:'Board',topic:focus?.title||current.phase.title,caseId:focus?.id,
              stage:'chairman_comment',text:observed.text,method:observed.method,
              sourceValidation:'Advisory opinion, not independently verified'});
          }
        }
        current.learnings.push({agent:'Board',at:Date.now(),observation:summary.text,changed:false,cause:'Shared phase conclusion recorded for continuity; no independent model update.'});
        emit({speaker:summaryMethod.startsWith('Local AI')?'Bobby':'System',to:'Board',topic:summary.title,title:summary.title,text:summary.text,kind:'summary',method:summaryMethod});
        current.phaseIndex++;current.phaseContent=null;
        if(current.phaseIndex<agenda.phases.length)await preparePhase();
        else {
          await quant.applyMeeting({id:current.id,agenda:(current.cases||[]).map(c=>({id:c.id,title:c.title})),summary:current.summaries,issues:(current.caseFindings||[]).filter(f=>f.nextAction).map(f=>({topicId:f.caseId,question:f.nextAction}))});
          current.status='complete';current.speaker=null;current.queue=[];current.endedAt=Date.now();current.consensus=current.summaries.map(item=>item.title+': '+item.text).join('\n');
          current.attendance.forEach(person=>{person.status=person.turns?'attended':'no AI contribution';person.leftAt=Date.now();});save();publish();
        }
      }
    } catch(failure) {
      error='Meeting paused after an error: '+failure.message;
      if(current){current.status='failed';try{save();}catch{}}publish();
    } finally {busy=false;}
  }
  function start(){if(timer)return;quant.start();paper.start();ai.start(aiContext);void step();timer=setInterval(()=>void step(),1000);}
  quant.subscribe(publish);
  paper.subscribe(publish);
  mandate?.subscribe(publish);
  ai.subscribe(publish);
  app.post('/api/agents/research/:name',async(req,res)=>{if(!profiles.some(p=>p.name===req.params.name))return res.sendStatus(404);const result=await ai.workOnce(aiContext(),req.params.name);res.status(result?200:503).json(result||{error:ai.profile(req.params.name)?.lastError||'Agent busy'});});
  app.get('/api/quant-research',(_req,res)=>res.json(quant.snapshot()));
  app.get('/api/quant-research/artifacts/:id',(req,res)=>{try{res.json(quant.artifact(req.params.id));}catch{res.status(404).json({error:'Artifact unavailable'});}});
  app.get('/api/board-paper',(_req,res)=>res.json(paper.snapshot()));
  app.get('/api/human-requests',(_req,res)=>res.json(ai.humanRequests()));
  app.post('/api/human-requests/:id',async(req,res)=>{try{res.json(await ai.respondToHumanRequest(req.params.id,req.body));}catch(error){res.status(400).json({error:error.message});}});
  app.get('/api/agents',(_req,res)=>res.json(ai.status()));
  app.get('/api/meetings',(_req,res)=>res.json(state()));
  app.get('/api/meetings/profiles',(_req,res)=>res.json(profileHistory()));
  app.get('/api/meetings/agenda',(_req,res)=>res.json({phases:agenda.phases,workQueue:ai.status().workQueue,tasks:current?.tasks||[agenda.task()],carryForward:current?.carryForward||[]}));
  app.get('/api/meetings/transcripts',(_req,res)=>res.json([...records.keys()].filter(id=>/^\d+$/.test(id)).sort().reverse().map(id=>id+'.json')));
  app.get('/api/meetings/transcripts/:file',(req,res)=>{if(!/^\d+\.json$/.test(req.params.file))return res.sendStatus(400);res.sendFile(path.join(directory,req.params.file));});
  app.get('/api/meetings/stream',(req,res)=>{
    res.set({'Content-Type':'text/event-stream','Cache-Control':'no-cache',Connection:'keep-alive'});res.flushHeaders();clients.add(res);
    res.write('event: meeting\ndata: '+JSON.stringify(state())+'\n\n');
    const heartbeat=setInterval(()=>res.write(': heartbeat\n\n'),15000);
    req.on('close',()=>{clearInterval(heartbeat);clients.delete(res);});
  });
  return {humanRequests:()=>ai.status().humanRequests,setInteractivePending:ai.setInteractivePending,setForumContext:fn=>{forumContext=fn;},forumExclusive:(fn,name)=>ai.exclusive(fn,name),assignTask:ai.assignTask,taskSnapshot:()=>ai.status().workQueue,start,run,state,step,profileHistory,requestEmergency,agentProfile:name=>ai.profile(name)};
}
module.exports={attach,nextHour};
