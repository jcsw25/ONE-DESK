'use strict';

const fs=require('fs'),path=require('path');

const profiles=require('./boardProfiles');

function create({directory=path.join(__dirname,'data','agents'),model=process.env.OLLAMA_MODEL||require('./modelConfig.json').model,request=fetch,paper=null,quant=null}={}) {

  fs.mkdirSync(directory,{recursive:true});
  const work=require('./boardTasks').create(directory);
  const humanHelp=require('./humanRequests').create(directory);
  const helpTasks=()=>[...work.snapshot(),...(quant?.snapshot().pending||[]).map(t=>({...t,objective:t.question,blocker:t.blockedReason}))];
  if(paper)for(const owner of ['Elon','Dalio'])work.assign({owner,priority:'urgent',objective:'Accountability trial: independently research current stock or crypto opportunities for several days to weeks and submit a concrete paper investment plan. Review the supplied deadline and first-ten scoring policy. Choose the asset and direction using evidence, not the performance target.',acceptance:'Return paperProposal with symbol, LONG/SHORT, marginUsd up to 1000, leverage 10–25, takeProfit and stopLoss based on sourced current evidence, or identify the exact blocker. No invented price, fill or completed research.'},'User mandate');


  const agents=new Map(profiles.map(p=>{let memory=[];try{memory=JSON.parse(fs.readFileSync(path.join(directory,p.name+'.json'),'utf8')).memory||[];}catch(e){if(e.code!=='ENOENT')throw e;}return [p.name,{name:p.name,status:'awaiting connection',memory,lastError:null}];}));

  const requestFile=path.join(directory,'tool-requests.json');

  let backlog=[];try{backlog=JSON.parse(fs.readFileSync(requestFile,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}

  let interactivePending=0;
  const listeners=new Set();

  function notify(){for(const listener of listeners)listener();}

  let connected=false,checkedAt=0,busy=false,cursor=0;
  const workflow=require('./caseWorkflow').create({directory:path.join(directory,'case-runs'),model,request,paper,getMacro:()=>Promise.all(['DGS10','T10Y2Y','FEDFUNDS'].map(id=>require('./knowledgeHub').get().run('macro_data',id))),isActive:name=>!paper||paper.active(name),onEvent:run=>{const a=agents.get(run.activeAgent);if(a)a.status='case '+run.stage;notify();}});
  async function caseTurn(name,context){
    require('./governance').current()?.permission(name,'infer');
    const a=agents.get(name);if(!a||busy||paper&&!paper.active(name))return null;busy=true;
    const finishActivity=require('./agentActivityLedger').get().begin(name,'Investment case investigation');let activityFailure=null;
    try{
      if(Date.now()-checkedAt>60000)await check();if(!connected)return null;
      a.status='selecting investment case';a.lastError=null;notify();
      const run=await workflow.run({agent:name,context});
      // Preserve every accepted model contribution in the actual speaker's personal memory.
      for(const turn of run.turns){const speaker=agents.get(turn.speaker);if(!speaker)continue;const record={memoryRevision:7,at:turn.at,model,caseSymbol:run.symbol,caseRunId:run.id,topic:run.symbol+' investment case',sessionId:context.sessionId,phase:context.phase?.id,text:turn.text,to:turn.to,reflection:'Case evidence and peer response recorded.',changedMind:turn.output.revision||'See case response and audit.',nextCheck:run.unresolvedQuestions.join('; ')||run.blocker||'Monitor the recorded thesis invalidation.',tools:[],method:'Local AI case workflow',stage:turn.stage};speaker.memory.push(record);save(speaker);speaker.status='ready';}
      const plan=run.plan,entry={memoryRevision:7,at:Date.now(),model,caseSymbol:run.symbol,caseRunId:run.id,sessionId:context.sessionId,phase:context.phase?.id,topic:run.symbol+' investment case',text:plan?.thesis||run.blocker||'No accepted conclusion',to:'Board',reflection:run.audit?.reason||'No accepted independent audit',changedMind:run.turns.find(t=>t.stage==='reply')?.output.revision||'No accepted reply',nextCheck:run.unresolvedQuestions.join('; ')||run.blocker||'Monitor thesis invalidation',tools:(run.research||[]).map(r=>({action:r.tool,result:r.result||{unavailable:true,error:r.error}})),taskId:context.assignedTask?.id,taskUpdate:{status:run.status==='filled'?'ready_for_review':'blocked',blocker:run.blocker||'',nextAction:run.blocker?'Resolve: '+run.blocker:'Monitor price and thesis invalidation'},method:'Local AI case workflow'};
      if(plan){entry.paperProposal=plan;entry.paperResult=run.result;entry.finding={...plan,disposition:plan.direction+'_RESEARCH',symbol:run.symbol,countercase:plan.counterargument,horizon:plan.horizonDays+' days',owner:name,nextAction:entry.nextCheck,evidenceUrls:plan.evidenceIds.map(id=>run.evidence.find(e=>e.id===id)?.source).filter(Boolean),evidenceStatus:run.audit?.supported?'Peer reviewed; not independently validated':'Not accepted'};}
      a.memory.push(entry);save(a);a.status=run.status==='blocked'?'blocked':'ready';a.lastError=run.blocker||null;a.lastCompletedAt=entry.at;return entry;
    }catch(error){activityFailure=error;a.status='error';a.lastError=error.message;return null;}finally{busy=false;finishActivity(activityFailure);notify();}
  }


  function save(a){const file=path.join(directory,a.name+'.json');require('./persistJSON').write(file,{name:a.name,memory:a.memory});}

  async function check(){try{const r=await request('http://127.0.0.1:11434/api/tags',{signal:AbortSignal.timeout(3000)});if(!r.ok)throw Error('Ollama HTTP '+r.status);const j=await r.json();connected=j.models?.some(m=>m.name===model)||false;for(const a of agents.values())if(!connected){a.status='unavailable';a.lastError='Required local model '+model+' is not installed';}else if(a.status==='unavailable'||a.status==='awaiting connection'){a.status='ready for next turn';a.lastError=null;}}catch{connected=false;for(const a of agents.values()){a.status='unavailable';a.lastError='Local Ollama service is not responding';}}checkedAt=Date.now();return connected;}

  async function chat(messages,context){
    let failure;
    for(let attempt=0;attempt<2;attempt++)try{
      const r=await require('./governedModel').wrap(context.agentName,'shared',request)('http://127.0.0.1:11434/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,messages,stream:false,format:require('./boardPrompt').schema(context),options:{temperature:0.25,num_predict:2400,num_ctx:12288}}),signal:AbortSignal.timeout(90000)});
      if(!r.ok)throw Error('Ollama HTTP '+r.status);const j=await r.json();fs.appendFileSync(path.join(directory,'inference-audit.jsonl'),JSON.stringify({at:Date.now(),model,agent:context.agentName,phase:context.phase?.id,promptChars:JSON.stringify(messages).length,schemaChars:JSON.stringify(require('./boardPrompt').schema(context)).length,tokens:j.eval_count,durationNs:j.eval_duration,raw:j.message?.content})+'\n');const output=JSON.parse(j.message.content);if(j.governance)output.governance=j.governance;return output;
    }catch(error){failure=error;}
    throw failure;
  }
  async function turn(name,context){
    require('./governance').current()?.permission(name,'infer');
    if(paper&&['Elon','Dalio'].includes(name)&&(context.phase?.id==='research'||context.stage==='decision'&&context.caseFile?.symbol))return caseTurn(name,context);

    context=require('./boardContext').prepare({...context,helpNeededFor:helpTasks().filter(t=>t.owner===name&&t.status==='blocked'&&t.attempts>0).map(({id,objective,blocker,nextAction})=>({id,objective,blocker,nextAction})),humanReplies:humanHelp.list().filter(r=>r.requestedBy===name&&r.status==='answered').map(r=>({taskId:r.taskId,need:r.need,replies:r.replies})),quantResearch:quant?{previousMeeting:quant.snapshot().previousMeeting,unfinished:quant.snapshot().unfinished,pending:quant.snapshot().pending.filter(t=>t.owner===name),requiredReviews:name==='Dalio'&&context.phase?.id==='plan'?quant.snapshot().requiredReviews:[],methods:quant.snapshot().methods}:null,paperMandate:paper&&['Elon','Dalio'].includes(name)?{policy:paper.snapshot().policy,deadline:paper.snapshot().deadline,account:paper.snapshot().accounts[name],positions:paper.snapshot().trades.filter(t=>t.agent===name).map(({symbol,direction,status,entry,takeProfit,stopLoss,margin,leverage,pnl})=>({symbol,direction,status,entry,takeProfit,stopLoss,margin,leverage,pnl})),assumptions:paper.snapshot().assumptions,recentProposals:paper.snapshot().proposals.filter(p=>p.agent===name).slice(-3)}:null,workQueue:work.snapshot().filter(t=>context.phase?.id!=='research'&&t.status!=='completed'&&(t.owner===name||['Bobby','Elon','Dalio'].includes(name))).sort((a,b)=>(b.status==='ready_for_review')-(a.status==='ready_for_review')).slice(0,12).map(({history,...task})=>({...task,evidence:history.at(-1)?.tools||[]}))});
    const a=agents.get(name);if(!a||busy)return null;if(paper&&!paper.active(name)){a.status='fired';a.lastError='Accountability trial failed; new work and contributions disabled';return null;}busy=true;
    const finishActivity=require('./agentActivityLedger').get().begin(name,'Board research and reasoning');let activityFailure=null;

    if(Date.now()-checkedAt>60000)await check();if(!connected){a.status='unavailable';busy=false;finishActivity(new Error('Required local Ollama model is not connected'));return null;}

    const evidence=context.research?.decisions||[],evaluatedForecasts=[];

    for(const entry of a.memory){

      const prediction=entry.forecast;if(!prediction||prediction.outcome||Date.now()<prediction.dueAt)continue;

      const price=evidence.find(item=>item.symbol===prediction.symbol);

      if(!price||!Number.isFinite(price.last)||price.last<=0||!Number.isFinite(price.observedAt)||price.observedAt>Date.now()+60000||Date.now()-price.observedAt>86400000)continue;

      const change=(price.last/prediction.entryPrice-1)*100;

      prediction.outcome={checkedAt:Date.now(),price:price.last,changePct:change,correct:prediction.direction==='LONG'?change>0:change<0,method:'Directional price check at first fresh observation after deadline; not trading profit, excludes costs'};

      evaluatedForecasts.push(prediction);

    }

    busy=true;a.status='reviewing evidence';a.startedAt=Date.now();a.lastError=null;notify();

    const profile=profiles.find(p=>p.name===name);

    const messages=[{role:'system',content:require('./boardPrompt').prompt(profile,context)},{role:'user',content:JSON.stringify({now:new Date().toISOString(),context,evaluatedForecasts,memory:(context.phase?.id==='research'?[]:a.memory).filter(entry=>entry.memoryRevision===6&&(!context.caseFile?.symbol||entry.caseSymbol===context.caseFile.symbol)).slice(-3).map(entry=>({reflection:entry.reflection,changedMind:entry.changedMind,nextCheck:entry.nextCheck,forecast:entry.forecast}))})}];
    const lastSpeaker=context.conversation?.at(-1);
    let finalInstruction='You are '+name+' ('+profile.role+'). CURRENT TOPIC: '+context.topic+'. Previous agenda cases are closed for this turn. Only discuss this case. Answer your assigned objective: '+(context.objective||context.topic)+'. The last relevant speaker was '+(lastSpeaker?.speaker||'none')+': '+(lastSpeaker?.text||'No prior contribution')+'. Respond directly to that contribution with NEW case-specific evidence or a precise challenge. Do not repeat its wording or recite a price summary unless it answers the question. Return your final JSON contribution now; no more tool calls.';
    const tools=[];
    if(context.requiredTool==='price_history'||context.requiredTool==='search_news'){
      try{
        require('./governance').current()?.permission(name,'tool');
        let result,query;
        if(context.requiredTool==='price_history')result=await require('./agentTools').priceHistory(context.caseFile?.symbol,request);
        else{query=context.caseFile?.title||context.topic;const url='https://news.google.com/rss/search?q='+encodeURIComponent(query.slice(0,220)+' when:1d')+'&hl=en-AU&gl=AU&ceid=AU:en';const r=await require('./dataPipeline').cachedRequest(url,{signal:AbortSignal.timeout(8000)},request);if(!r.ok)throw Error('News HTTP '+r.status);result={access:'headline_only',fullDocumentRetrieved:false,headlinesOnly:true,articles:require('./meetingNews').parse(await r.text(),'Google News',Date.now(),86400000,'all').slice(0,5)};}
        const guard=require('./governance').current();if(guard){const ev=guard.evidence(name,'shared',context.requiredTool,result);result={...result,evidence_id:ev.id};guard.append('tool_call',name,'shared',{tool:context.requiredTool,argument:query||context.caseFile?.symbol,resultId:ev.id,recipients:profiles.map(p=>p.name)});}
        tools.push({action:context.requiredTool,query,at:Date.now(),result});messages.push({role:'user',content:JSON.stringify({completedResearch:result})});
      }catch(error){tools.push({action:context.requiredTool,at:Date.now(),result:{unavailable:true,error:error.message}});messages.push({role:'user',content:'Required research failed: '+error.message+'. Record the concrete gap; do not invent a result.'});}
    }

    try{

      let output;

      for(let i=0;i<3;i++){

        if(i===2)messages.push({role:'user',content:finalInstruction});
        output=await chat(messages,{...context,agentName:name,finalOnly:i===2});

        if(!output.action)break;

        if(i===2)throw Error('Agent did not conclude within its tool budget');

        const duplicate=tools.find(t=>t.action===output.action&&(t.query||'')===(output.query||'')&&(t.symbol||'')===(output.symbol||''));
        if(duplicate){messages.push({role:'user',content:finalInstruction});output=await chat(messages,{...context,agentName:name,finalOnly:true});break;}
        let result;
        const guard=require('./governance').current();guard?.permission(name,'tool');
        const callRecord=guard?.append('tool_call',name,'shared',{tool:output.action,argument:output.query||output.symbol,recipients:profiles.map(p=>p.name)});

        if(output.action==='select_case'){
          if(context.caseFile?.symbol||context.phase?.id!=='research')throw Error('Cannot switch an active investment case');
          const chosen=(context.research?.decisions||[]).find(d=>d.symbol===output.symbol);if(!chosen)throw Error('Select an asset from the supplied watchlist');
          context=require('./boardContext').prepare({...context,topic:chosen.symbol+' — '+context.topic,caseFile:{id:context.assignedTask?.id,symbol:chosen.symbol,title:chosen.symbol+' investment research',evidence:chosen},research:{decisions:[chosen],articles:[]},workQueue:[],conversation:[]});
          tools.push({action:'select_case',symbol:chosen.symbol,at:Date.now(),result:{symbol:chosen.symbol}});
          messages.splice(0,messages.length,{role:'system',content:require('./boardPrompt').prompt(profile,context)},{role:'user',content:JSON.stringify({now:new Date().toISOString(),context})});
          finalInstruction='Evaluate only '+chosen.symbol+' over several days to weeks. Return your final JSON research result, taskUpdate and paperProposal if justified. No more tools. Do not substitute another asset or invent data.';
          continue;
        }else if(output.action==='search_news'){

          if(typeof output.query!=='string'||!output.query.trim())throw Error('Invalid news query');

          a.status='researching news';

          const url='https://news.google.com/rss/search?q='+encodeURIComponent(output.query.slice(0,220)+' when:1d')+'&hl=en-AU&gl=AU&ceid=AU:en';

          try {
          const r=await require('./dataPipeline').cachedRequest(url,{signal:AbortSignal.timeout(8000)},request);if(!r.ok)throw Error('News HTTP '+r.status);
          result={access:'headline_only',fullDocumentRetrieved:false,headlinesOnly:true,checkedAt:Date.now(),articles:require('./meetingNews').parse(await r.text(),'Google News',Date.now(),86400000,'all').slice(0,5)};
          } catch(error){result={unavailable:true,error:error.message,articles:[]};}

        }else if(output.action==='asset_graph'){result=require('./investmentWorkbench').current()?.graph(output.query||output.symbol||'TSLA')||{unavailable:true};}else if(output.action==='recommendations'){result={cards:require('./investmentWorkbench').current()?.snapshot().cards||[]};}else if(output.action==='pipeline_lookup'){let query;try{query=JSON.parse(output.query||'{}');}catch{query={asset:output.query};}result={records:require('./dataPipeline').current()?.lookup(query)||[]};}else if(['message_log_lookup','roster_lookup','task_lookup','evidence_lookup'].includes(output.action)){result=guard?guard.lookup(name,'shared',output.action,output.query||''):{unavailable:true};}else if(['macro_data','official_news','read_official','knowledge_search','leverage_stress'].includes(output.action)){result=await require('./knowledgeHub').get().run(output.action,output.query||'');}else if(output.action==='macro_scenarios'){result=require('./macroScenarios').analyse();}else if(output.action==='price_history'){try{if(context.caseFile?.symbol&&output.symbol!==context.caseFile.symbol)throw Error('Research the active case '+context.caseFile.symbol+'; cross-asset price request rejected');result=await require('./agentTools').priceHistory(output.symbol,request);}catch(error){result={unavailable:true,error:error.message};}}else if(output.action==='market_evidence')result=context.research||{unavailable:true};

        else throw Error('Unapproved tool requested');

        if(guard){const evidence=guard.evidence(name,'shared',output.action,result);result={...result,evidence_id:evidence.id};guard.append('tool_result',name,'shared',{callId:callRecord.id,evidenceId:evidence.id,recipients:profiles.map(p=>p.name)});}
        tools.push({action:output.action,symbol:output.symbol||null,query:output.query||null,at:Date.now(),result});

        messages.push({role:'assistant',content:JSON.stringify(output)},{role:'user',content:JSON.stringify({toolResult:result,instruction:'Review the evidence; now provide your contribution or request one remaining tool.'})});

      }

      if(context.paperMandate&&context.phase?.id==='research'&&context.assignedTask&&!output.paperProposal&&(output.taskUpdate?.status!=='blocked'||typeof output.taskUpdate?.blocker!=='string'||output.taskUpdate.blocker.length<12))throw Error('Paper task needs a complete proposal or a specific blocker; a promise to research is not a result');
      if(output.assignments?.length||output.taskReviews?.length||output.quantReviews?.length||output.quantAssignments?.length)require('./governance').current()?.permission(name,'assign');
      if(quant&&name==='Dalio'&&context.phase?.id==='plan'&&context.quantResearch?.requiredReviews?.length)await quant.reviewBatch(output.quantReviews||[],context.sessionId);
      if(quant&&name==='Elon'&&Array.isArray(output.quantAssignments)&&output.quantAssignments.length)await quant.applyMeeting({id:context.sessionId+'-assign-'+Date.now(),agenda:(context.cases||[]).map(c=>({id:c.id,title:c.title})),summary:'Model-assigned registered experiments',assignments:output.quantAssignments});
      const checks={...context,agentName:name};let validationErrors=require('./boardValidation').errors(output,checks);
      if(validationErrors.length){messages.push({role:'assistant',content:JSON.stringify(output)},{role:'user',content:'One repair attempt. Correct these exact errors: '+validationErrors.join(' ')+' Return the final JSON response with no new tools. Do not fabricate evidence or completion.'});output=await chat(messages,{...checks,finalOnly:true});validationErrors=require('./boardValidation').errors(output,checks);if(validationErrors.length)throw Error('Repair rejected: '+validationErrors.join(' '));}
      if(output?.pass===true){a.status='no new contribution';a.lastError=null;return null;}
      for(const key of ['text','reflection','changedMind','nextCheck'])if(typeof output?.[key]!=='string'||!output[key].trim())throw Error('Incomplete model response: '+key);

      if(require('./caseWorkflow').repeated(output.text))throw Error('Repeated sentences suppressed; no contribution published');
      if((context.conversation||[]).some(m=>require('./agentTools').similarity(m.text||'',output.text)>0.78)){a.status='duplicate suppressed';a.lastError='Repeated contribution suppressed; new evidence or a specific answer is required.';return null;}
      require('./governance').current()?.permission(name,'publish');
      const entry={governance:output.governance,memoryRevision:6,caseSymbol:context.caseFile?.symbol||null,at:Date.now(),model,topic:context.topic,sessionId:context.sessionId||null,phase:context.phase?.id||null,text:output.text.slice(0,3000),to:profiles.some(p=>p.name===output.to)?output.to:'Board',reflection:output.reflection.slice(0,1800),changedMind:output.changedMind.slice(0,1800),nextCheck:output.nextCheck.slice(0,1800),tools,method:'Local AI; self-reflection is not independently validated'};

      const finding=output.finding;
      const urls=new Set([...(context.research?.articles||[]).map(a=>a.url),...(context.research?.decisions||[]).map(d=>d.source),...tools.flatMap(t=>[t.result?.source,...(t.result?.articles||[]).map(a=>a.url)])].filter(Boolean));
      if(finding&&['LONG_RESEARCH','SHORT_RESEARCH','WATCH','DEFER'].includes(finding.disposition)&&['thesis','countercase','invalidation','nextAction','owner','horizon'].every(k=>typeof finding[k]==='string'&&finding[k].trim())){
        const sources=(Array.isArray(finding.evidenceUrls)?finding.evidenceUrls:[]).filter(url=>urls.has(url));
        entry.finding={...Object.fromEntries(['disposition','thesis','countercase','invalidation','nextAction','owner','horizon'].map(k=>[k,finding[k].slice(0,1500)])),symbol:context.caseFile?.symbol||null,evidenceUrls:sources};
        entry.finding.direction=finding.direction||null;
        entry.finding.confidence=Number.isFinite(finding.confidence)?finding.confidence:null;
        entry.finding.evidenceStatus=sources.length?'Sources supplied; claims require review':'Insufficient sourced evidence';
        if(context.caseFile?.symbol){
          if(!['LONG','SHORT'].includes(finding.direction)||!Number.isInteger(finding.confidence)||finding.confidence<0||finding.confidence>100)throw Error('Asset decision requires LONG or SHORT and confidence 0–100');
          entry.finding.disposition=finding.direction+'_RESEARCH';entry.finding.horizon=require('./boardContext').HORIZON;
        } else if(!sources.length)entry.finding.disposition='DEFER';
      }
      if(context.stage==='decision'&&!entry.finding)throw Error('Decision record incomplete; no conclusion recorded');
      if(output.followUp&&profiles.some(p=>p.name===output.followUp.agent&&p.name!==name)&&typeof output.followUp.question==='string'&&output.followUp.question.trim()){entry.followUp={agent:output.followUp.agent,question:output.followUp.question.slice(0,500)};entry.to=entry.followUp.agent;if(!entry.text.includes(entry.followUp.question))entry.text+='\n\n'+entry.followUp.agent+', '+entry.followUp.question;}
      entry.votes=(Array.isArray(output.votes)?output.votes:[]).filter(v=>Number.isFinite(v.confidence)&&v.confidence>=0&&v.confidence<=100&&typeof v.reason==='string'&&['LONG','SHORT'].includes(v.direction)&&evidence.some(item=>item.symbol===v.symbol)).slice(0,5).map(v=>({symbol:v.symbol,direction:v.direction,confidence:Math.round(v.confidence),reason:v.reason.slice(0,900)}));
      const urgent=output.actionRequest;

      const knownArticles=[...(context.research?.articles||[]),...tools.flatMap(t=>t.result?.articles||[])];

      const source=knownArticles.find(article=>article.url===urgent?.sourceUrl&&Number.isFinite(article.publishedAt)&&article.publishedAt<=Date.now()+60000&&article.publishedAt>=Date.now()-3600000);

      if(source&&urgent&&['title','action','whyNow'].every(key=>typeof urgent[key]==='string'&&urgent[key].trim()))entry.actionRequest={id:name+'-'+entry.at,title:urgent.title.slice(0,200),action:urgent.action.slice(0,1500),whyNow:urgent.whyNow.slice(0,1200),sourceUrl:source.url,publishedAt:source.publishedAt,raisedAt:entry.at,expiresAt:Math.min(entry.at+3600000,source.publishedAt+7200000),agent:name,status:'Urgent human review · not a passed trade vote'};

      if(output.humanRequest){try{entry.humanRequest=humanHelp.submit(name,output.humanRequest,helpTasks());}catch(error){entry.helpRequestError=error.message;}}

      const f=output.forecast,price=evidence.find(item=>item.symbol===f?.symbol);

      if(f&&['LONG','SHORT'].includes(f.direction)&&Number.isFinite(f.horizonHours)&&f.horizonHours>=72&&f.horizonHours<=672&&Number.isFinite(price?.last)&&price.last>0&&Number.isFinite(price.observedAt)&&price.observedAt<=Date.now()+60000&&Date.now()-price.observedAt<=86400000)entry.forecast={symbol:f.symbol,direction:f.direction,entryPrice:price.last,evidenceAt:price.observedAt,dueAt:Date.now()+f.horizonHours*3600000,outcome:null};



      if(output.taskUpdate&&['in_progress','blocked','ready_for_review'].includes(output.taskUpdate.status)&&typeof output.taskUpdate.nextAction==='string')entry.taskUpdate={status:output.taskUpdate.status,nextAction:output.taskUpdate.nextAction.slice(0,700),blocker:typeof output.taskUpdate.blocker==='string'?output.taskUpdate.blocker.slice(0,700):''};
      entry.taskId=context.assignedTask?.id||null;
      entry.assignments=(Array.isArray(output.assignments)?output.assignments:[]).slice(0,2).map(input=>work.assign({...input,caseId:context.caseFile?.id},name)).filter(Boolean).map(t=>t.id);
      if(entry.finding?.nextAction&&profiles.some(p=>p.name===entry.finding.owner))work.assign({owner:entry.finding.owner,objective:entry.finding.nextAction,acceptance:'Resolve the stated case gap with sourced evidence; explain whether it changes '+(entry.finding.direction||'the conclusion')+' and why.',symbol:entry.caseSymbol,caseId:context.caseFile?.id},name);
      for(const review of (Array.isArray(output.taskReviews)?output.taskReviews:[]).slice(0,2))if(typeof review.accepted==='boolean')work.review(review.id,name,review.accepted,review.reason);
      if(paper&&['Elon','Dalio'].includes(name)&&entry.caseSymbol)paper.recordDecision(name,entry);
      if(paper&&!paper.active(name)){a.status='fired';a.lastError='Deadline evaluation disabled this agent during inference';return null;}
      a.memory.push(entry);save(a);a.status='ready';a.lastCompletedAt=entry.at;return entry;

    }catch(e){activityFailure=e;a.status='error';a.lastError=e.message;return null;}finally{busy=false;finishActivity(activityFailure);notify();}

  }

  function toolRequests(){return [];}

  function status(){return {interactivePending,humanRequests:humanHelp.list(),caseWork:workflow.snapshot(),workQueue:work.snapshot(),scheduler:'Persistent tasks; serial local inference shared with meetings; blocked tasks retry after ten minutes',humanActions:[...agents.values()].flatMap(a=>a.memory.filter(entry=>entry.actionRequest).map(entry=>entry.actionRequest)).filter(item=>item.expiresAt>Date.now()).slice(-20),toolRequests:toolRequests(),provider:'Local Ollama',model,connected,checkedAt,busy,learning:'Persistent evidence and reflection memory; no weight training or guaranteed improvement',agents:[...agents.values()].map(({memory,...a})=>({...a,status:paper&&!paper.active(a.name)?'fired':a.status,entries:memory.length,latest:memory.at(-1)||null}))};}

  async function workOnce(context,owner=null){
    if(busy)return null;
    work.ensureGoals(context);
    const task=work.next(owner?Infinity:Date.now(),task=>(!owner||task.owner===owner)&&(!paper||paper.active(task.owner)));if(!task)return null;
    work.begin(task.id);
    notify();
    const readings=(context.research?.decisions||[]).filter(d=>!task.symbol||d.symbol===task.symbol);
    // Research inherits its own task, not an unrelated live meeting's transcript.
    const result=await turn(task.owner,{sessionId:context.sessionId,phase:{id:'research'},stage:'task-work',topic:task.objective,objective:task.objective,requiredTool:task.symbol&&task.attempts>=2&&!task.history.at(-1)?.tools?.length?'price_history':undefined,assignedTask:{id:task.id,objective:task.objective,acceptance:task.acceptance,status:task.status,attempts:task.attempts,blocker:task.blocker,nextAction:task.nextAction,humanReply:task.humanReply},conversation:[],cases:[],caseFindings:[],research:{decisions:readings,articles:task.symbol?[]:(context.research?.articles||[])},caseFile:task.symbol?{id:task.caseId||task.id,symbol:task.symbol,title:task.objective,evidence:readings[0]}:null});
    work.record(task.id,result,agents.get(task.owner)?.lastError);notify();return result;
  }
  function start(context){void check();const healthTimer=setInterval(()=>{if(!busy)void check();},30000);healthTimer.unref?.();return setInterval(()=>{const snapshot=context();if(!busy&&!interactivePending&&!snapshot.meetingLive)void workOnce(snapshot).catch(error=>{for(const a of agents.values())if(a.status==='reviewing evidence'){a.status='error';a.lastError=error.message;}notify();});},5000);}


  return {setInteractivePending:n=>{interactivePending=n;},exclusive:async(fn,name)=>{if(busy)return {ran:false};if(paper&&!paper.active(name))throw Error('Agent unavailable under accountability policy');busy=true;try{return {ran:true,value:await fn()};}finally{busy=false;notify();}},assignTask:(input,by)=>{const t=work.assign(input,by);notify();return t;},subscribe:listener=>listeners.add(listener),turn,status,start,check,workOnce,caseTurn,humanRequests:()=>({requests:humanHelp.list(),archived:backlog.map(r=>({...r,status:'archived',archiveReason:'Legacy ungrounded request; retained for reference only'}))}),respondToHumanRequest:async(id,body)=>{const result=humanHelp.respond(id,body);work.resume(result.taskId,body.message,body.action==='reply');if(body.action==='reply')await quant?.resumeTask(result.taskId,body.message);notify();return result;},profile:name=>agents.get(name)||null};

}

module.exports={create};



