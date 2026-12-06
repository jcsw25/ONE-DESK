'use strict';
(()=>{
 const $=id=>document.getElementById(id),BASE='/api/investment-committee-v60';
 const requestedOpportunity=new URLSearchParams(location.search).get('opportunity');
 const state={status:null,meeting:null,selectedId:new URLSearchParams(location.search).get('meeting')||null,pinned:new URLSearchParams(location.search).has('meeting'),index:-1,requestBusy:false,lastError:'',awaitingRun:false};
 const make=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=String(value);return e;};
 const stamp=(ms,opt={})=>ms?new Date(ms).toLocaleString('en-AU',{timeZone:'Australia/Sydney',...opt}):'—';
 const when=ms=>stamp(ms,{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
 const display=name=>({Chairman:'Bobby',Dimon:'G-Dragon',Victor:'Kyle',Eva:'Minnie'})[name]||name;
 const avatar=name=>'/agent-avatars/'+String(name||'').toLowerCase().replace(/\s+/g,'-')+'.webp';
 const role=name=>({Chairman:'Chairman · governance',Rachel:'CIO · Pre-decision synthesis',Dimon:'CEO · Final LONG/SHORT authority',Victor:'CRO · Risk review',Axiom:'Independent quant challenge',Vega:'Portfolio risk reviewer',Alpha:'Strategy discovery',Delta:'Market microstructure',Ethan:'Data science',Sophia:'Head of Research',Chloe:'Market analysis',Lucas:'Macroeconomics',Isabel:'Industry analysis','Ray Dalio':'Macro & cycles', 'Elon Musk':'Technology','Michael Saylor':'Digital assets'})[name]||'Research specialist';
 const safeUrl=url=>{try{const u=new URL(url);return u.protocol==='https:'&&['nvidianews.nvidia.com','investor.nvidia.com','www.sec.gov','data.sec.gov','api.bls.gov','api.exchange.coinbase.com','api.gdeltproject.org','api.worldbank.org'].includes(u.hostname)}catch{return false}};
 async function api(url,options={}){const response=await fetch(BASE+url,{cache:'no-store',headers:{'Content-Type':'application/json'},...options});const json=await response.json().catch(()=>({}));if(!response.ok)throw Error(json.error||`HTTP ${response.status}`);return json;}
 function alert(text){state.lastError=text;const p=$('vAlert');p.textContent=text;p.hidden=!text;}
 function picture(name){const img=make('img');img.src=avatar(name);img.alt='';img.loading='lazy';img.onerror=()=>{const p=img.parentElement;img.remove();if(p)p.append(make('span','',String(name||'✧').slice(0,1)));};return img;}
 function selectedAgenda(){return state.meeting?.agenda||{name:'Board research brief',symbol:'RESEARCH',question:$('vDirective').value||'Enter a business, market or industry to investigate.',required:[],specialists:['Chairman','Isabel','Lucas','Ethan','Axiom','Victor','Rachel','Dimon']};}
 function paintStatus(){const s=state.status;if(!s)return;
  $('vScheduleState').textContent=s.running?'Committee currently deliberating':s.enabled?'Hourly cycle authorised':'Hourly cycle paused';
  $('vIndicator').dataset.state=s.running?'running':s.enabled?'enabled':'off';
  $('vNext').textContent=stamp(s.nextAt,{weekday:'short',hour:'2-digit',minute:'2-digit'});
  $('vHermes').textContent=s.providerReady?'Configured / discovery ready':'Attach unavailable';
  $('vBudget').textContent=`${s.limits.usedTodayMeetings}/${s.limits.dayLimit} automatic · ${s.limits.usedTodayCalls} calls`;
  $('vPhase').textContent=state.meeting?.phase?.replace(/-/g,' ')||'Awaiting meeting';
  $('vToggle').textContent=s.enabled?'Ⅱ Pause hourly cycle':'Resume hourly cycle';
  $('vRun').disabled=state.requestBusy||s.running||(!s.enabled&&$('meetingMode').value==='research');
  $('vFull').disabled=state.requestBusy||s.running||!s.enabled;
  $('scheduledDebate').disabled=s.enabled;
  $('vToggle').disabled=state.requestBusy;
  if(!state.hasInitialBudget){$('vDayLimit').value=String(s.limits.dayLimit);if(s.enabled)$('scheduledDebate').checked=s.limits.scheduleCallsPerMeeting===10;state.hasInitialBudget=true;}
  const selectedMeeting=state.meeting?.id;
  const physical=$('worldAttendance');
  if(physical&&selectedMeeting&&(physical.dataset.id!==selectedMeeting||s.running&&Date.now()-Number(physical.dataset.checked||0)>3000)){
   physical.dataset.id=selectedMeeting;physical.dataset.checked=Date.now();
   fetch('/api/world/attendance?id='+encodeURIComponent(selectedMeeting),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(x=>{if(!x||physical.dataset.id!==selectedMeeting)return;
    const idFor=name=>({Bobby:'chairman','G-Dragon':'dimon',Kyle:'victor',Minnie:'eva'}[name]||name.toLowerCase().replaceAll(' ','-'));
    for(const seat of document.querySelectorAll('#vOrbit [data-seat],#vOrbit .bobby-chair')){
     const label=seat.querySelector('strong')?.textContent||'',id=idFor(label);
     const status=x.arrived.includes(id)?'seated':x.invited.includes(id)?'walking':'away';seat.dataset.physical=status;seat.title=label+' · '+status;
    }
    physical.textContent=x.arrived.length?'Open World seating · '+x.arrived.length+' arrived · '+x.arrived.map(k=>k==='chairman'?'Bobby':k==='dimon'?'G-Dragon':k).join(', '):x.active?'Open World seating · invitations sent':'Open World seating · no arrival record';}).catch(()=>{physical.textContent='Open World seating unavailable';});
  }
  $('vMeetingBadge').textContent=state.meeting?state.meeting.status.toUpperCase()+' · '+state.meeting.id.slice(-8).toUpperCase():'NO RECORDED SESSION';
 }
 function paintStages(){const r=state.meeting;const label=document.querySelectorAll('#vStages .v60-stage')[1]?.querySelector('span');if(label)label.textContent=r?.debate?'Opening exchange':'Blind first round';const statuses=['preflight','independent','adversarial','risk-challenge','cross-examination','ceo-review','cio-synthesis','decision'];let stage=-1;
  if(r){if(r.status==='complete'||r.status==='needs-review')stage=4;else if(r.phase==='preflight')stage=0;else if(r.phase==='independent')stage=1;else if(['adversarial','risk-challenge','cross-examination','right-of-reply'].includes(r.phase))stage=2;else if(['ceo-review','cio-synthesis'].includes(r.phase))stage=3;else if(r.phase==='decision')stage=4;}
  $('vStageCount').textContent=stage<0?'0 / 5 stages':(stage+1)+' / 5 stages';
  document.querySelectorAll('#vStages .v60-stage').forEach((el,i)=>{el.dataset.state=r?.status==='complete'||r?.status==='needs-review'?'done':r?.status==='blocked'?(i<stage?'done':i===stage?'blocked':'pending'):i<stage?'done':i===stage?'active':'pending';});
 }
 function paintAgenda(){const r=state.meeting,a=selectedAgenda();if(!a)return;
  $('vMarket').textContent=a.symbol;$('vAgendaName').textContent=a.name;$('vQuestion').textContent=a.question;
  $('vCatalyst').textContent=a.catalyst;$('vHorizon').textContent='HORIZON  '+a.horizon;
  $('v63CenterAgenda').textContent=a.name||'Meeting agenda pending';
  $('v63CenterQuestion').textContent=a.question||'Awaiting the research question';
  $('v63CenterHorizon').textContent='HORIZON '+(a.horizon||'not set')+' · '+(a.symbol||'market');
  $('vOwnerMandate').textContent=r?.directive||'Independent analysis, documented countercase, observed ballots, CIO review. No Owner-specific trade instruction.';
  $('vOrigin').textContent=r?.origination?`Proposal ${r.origination.opportunityId} · source ${r.origination.submittedBy} · screening Sophia → approval Rachel → dossier Alex · triage rank ${r.origination.priorityScore}/100 (not win probability).`:'No linked origination dossier for this archived/manual meeting.';
  $('vRequired').replaceChildren(...(a.required||[]).map(t=>make('li','',t)));
  const people=r?.participants||a.specialists||[],turns=r?.turns||[];
  const done=turns.filter(t=>t.status==='complete').length,host=$('vPeople');host.replaceChildren();
  $('vParticipation').textContent=done+' / '+people.length+' replies';$('vRoomCount').textContent=done+' / '+people.length+' completed';
  const start=r?.fullCouncil?Math.floor(Math.max(0,state.index>=0?state.index:Math.max(0,turns.length-1))/8)*8:0;
  people.forEach((name,i)=>{const t=turns[i],st=t?.status||'pending';const entry=make('div','hc-participant');entry.dataset.status=st;
   const main=make('div');main.append(make('strong','',display(name)),make('small','',role(name)));entry.append(picture(name),main,make('b','',t?.vote?`${t.vote.direction} · ${t.vote.confidence}%`:st==='pending'?'Awaiting':st==='running'?'Speaking':st==='complete'?'Invalid vote':'Failed'));
   host.append(entry);
   if(i>=start&&i<start+8){const seat=document.querySelector(`[data-seat="${i-start}"]`);seat.hidden=['Chairman','Dimon'].includes(name);seat.dataset.status=st;seat.classList.toggle('hc-selected',i===state.index);seat.querySelector('.hc-avatar').replaceChildren(picture(name));seat.querySelector('strong').textContent=display(name);seat.querySelector('small').textContent=role(name);}
  });
  for(let j=Math.max(0,people.length-start);j<8;j++){const seat=document.querySelector(`[data-seat="${j}"]`);if(!seat)continue;seat.hidden=true;seat.dataset.status='pending';seat.classList.remove('hc-selected');seat.querySelector('.hc-avatar').replaceChildren(make('span','','—'));seat.querySelector('strong').textContent='Available';seat.querySelector('small').textContent='Specialist';}
  // Place each visible page of participants along the same arc around the two leaders.
  const seats=[...$('vOrbit').querySelectorAll('[data-seat]:not([hidden])')];
  seats.forEach((seat,i)=>{
   const angle=(seats.length===1?90:-25+230*i/(seats.length-1))*Math.PI/180;
   seat.style.left=(50+38*Math.cos(angle))+'%';seat.style.top=(48+36*Math.sin(angle))+'%';
  });
  $('vProgress').style.width=(people.length?Math.round(100*done/people.length):0)+'%';
  document.querySelector('.hc-chamber').dataset.state=r?.status||'idle';
  $('vRoomNote').textContent=!r?'No recorded meeting. The chamber stays still until Hermes creates an actual turn.':r.status==='running'?`Live phase: ${r.phase}. Only authenticated replies appear.`:r.status==='complete'?'G-Dragon made the final research decision. See the prospective Paper Trading desk for separately authorised simulated execution.':r.status==='blocked'?'Research halted; the source or gateway failure is recorded. No votes fabricated.':r.status==='needs-review'?'Ballot quality incomplete. Review the source record before accepting a conclusion.':`Meeting ${r.status}.`;
 }
 function paintDecision(){const r=state.meeting,d=r?.decision,t=r?.voteTally||{},total=t.total||0;
  $('vStance').textContent=d?.stance&&['LONG','SHORT'].includes(d.stance)?`${d.stance} ${d.market||r?.agenda?.symbol||''}`:d?.stance||'Awaiting debate';
  const closing=r?.turns?.at(-1);
  const ballot=closing?.name==='Dimon' && closing.status==='complete' && closing.messageId && closing.replySha256 && closing.vote;
  const showBallot=d?.stance==='INCOMPLETE' && ballot && ['LONG','SHORT'].includes(ballot.direction);
  if(showBallot)$('vStance').textContent=ballot.direction+' · CEO ballot';
  $('vConfidence').textContent=Number.isFinite(d?.confidencePct)?d.confidencePct+'%':'—';
  $('vAgreement').textContent=Number.isFinite(d?.agreementPct)?d.agreementPct+'%':'—';
  $('vLeverage').textContent=Number.isFinite(d?.proposedLeveragePct)?d.proposedLeveragePct+'%':'—';
  $('vReason').textContent=d?.voteReason||d?.reason||(r?.status==='blocked'?(r.error||'Waiting for admissible evidence.'):'An observed LONG/SHORT vote is required. The conviction index is NOT a calibrated probability of success.');
  if(showBallot)$('vReason').textContent='G-Dragon voted '+ballot.direction+' at '+ballot.confidence+'% subjective confidence. The final decision was not confirmed. '+(d.reason||'');
  $('vThesis').textContent=d?.hypothesis||'Not recorded.';
  if(d?.ceoRationale)$('vReason').textContent='G-DRAGON · CEO FINAL DECISION — '+d.ceoRationale+' | '+(d.voteReason||'');
  $('vCounter').textContent=d?.countercase||'Not recorded.';
  $('vInvalidation').textContent=d?.invalidation||'Not recorded.';
  $('vLong').textContent=t.long||0;$('vShort').textContent=t.short||0;
  $('vLongBar').style.width=total?`${Math.round(100*(t.long||0)/total)}%`:'0%';$('vShortBar').style.width=total?`${Math.round(100*(t.short||0)/total)}%`:'0%';
  $('vTallySummary').textContent=total?`${total}/${r.participants.length} authenticated ballots · CEO G-Dragon final ${d?.ceoFinalDirection||'not recorded'}${d?.ceoAgreesWithMajority===false?' (overruled the majority)':''} · not a validated win-rate`:'No valid model ballots recorded.';
  const inputs=r?.inputs, risk=d?.risk;
  $('vQuote').textContent=inputs?.quote?`${inputs.quote.price} ${inputs.quote.units} · ${when(inputs.quote.reportedAt)}`:'NOT VERIFIED';
  $('vEvidenceGrade').textContent=inputs?.evidenceGrade||'NOT ASSESSED';
  $('vRiskState').textContent=risk?.riskStatus||'No risk clearance';
  $('vRiskReason').textContent=risk?.reason||'Additional leverage remains 0% unless price, volatility, stops, costs, portfolio exposures and an Owner risk budget can be independently checked.';
  $('vMissing').replaceChildren(...(risk?.missingInputs||inputs?.missingInputs||['Current verified market and portfolio inputs']).map(x=>make('li','',x)));
  const sources=$('vSources');sources.replaceChildren();$('vSourceCount').textContent=(r?.evidence?.length||0)+' SOURCES';
  for(const e of r?.evidence||[]){const box=make('div','hc-source');box.append(make('b','',`[${e.citation}] ${e.provider} · ${e.kind}`),make('small','',`Published ${e.reportedAt||'not supplied'} · retrieved ${when(e.retrievedAt)}`));if(safeUrl(e.url)){const link=make('a','',e.url);link.href=e.url;link.target='_blank';link.rel='noopener noreferrer';box.append(link);}box.append(make('small','',`SHA-256 ${(e.sha256||'').slice(0,16)}…`));sources.append(box);}
  if(!r?.evidence?.length)sources.append(make('p','hc-footnote',r?.sourceErrors?.join(' | ')||'No source evidence retrieved.'));
 }
 function paintLiveTranscript(){
  const r=state.meeting,host=$('v63LiveScroll');if(!host)return;
  $('closingCorrection').hidden=!(r?.status==='needs-review'&&r.localRecovery&&!r.closingRevisions?.length&&r.turns.at(-1)?.review?.issue&&r.turns.slice(0,-1).every(t=>t.vote));
  $('localRecovery').hidden=!(r?.status==='blocked'&&r.debate&&!r.localRecovery&&!r.paperMandate&&r.agenda?.id==='owner-research'&&!r.turns.some(t=>t.status==='complete'));
  const turns=[...(r?.turns||[]),...(r?.rebuttals||[]),...(r?.closingRevisions||[])].sort((a,b)=>(a.order??a.index)-(b.order??b.index));const total=turns.length;
  const signature=(r?.id||'')+'|'+(r?.status||'')+'|'+turns.map(t=>[t.name,t.status,t.text?.length||0,t.draftText?.length||0,t.completedAt||0,t.vote?.direction||''].join(':')).join('|');
  const status=$('v63LiveStatus');status.textContent=!r?'No archived or running session selected.':`${r.agenda?.symbol||''} · ${r.status.toUpperCase()} · ${turns.filter(t=>t.status==='complete').length}/${(r.participants?.length||0)+(r.debate?2:0)+(r.closingRevisions?.length||0)} completed · ${r.phase||'—'} · visible responses only`;
  if(state.liveSignature===signature)return;
  const follow=$('v63Follow').checked;const nearEnd=host.scrollHeight-host.scrollTop-host.clientHeight<110;const oldScroll=host.scrollTop;
  state.liveSignature=signature;host.replaceChildren();
  if(!total){host.append(make('p','v63-empty',r?'Waiting for the first published contribution.':'Select a past meeting or start one to see its full transcript.'));return;}
  for(const t of turns){
   const entry=make('article','v63-entry'),av=make('div','v63-avatar'),content=make('div'),meta=make('div','v63-meta');av.append(picture(t.name));
   meta.append(make('strong','',display(t.name)),make('small','',role(t.name)),make('span','v63-phase',(t.phase||'unknown').replaceAll('-',' ')));
   const badge=make('span','v63-phase',t.status==='running'?'STREAMING / UNVERIFIED':t.status==='complete'?(r.localRecovery?'LOCAL · '+r.localRecovery.model:'HERMES COMPLETED'):t.status==='failed'?'FAILED / NO VALID REPLY':'PENDING');badge.dataset.state=t.status;meta.append(badge);
   const response=t.status==='running'?(t.draftText||'Agent request admitted. Waiting for publicly emitted text…'):(t.text||t.error||'No visible response recorded.');
   content.append(meta,make('div','v63-text',response));
   if(t.status==='running')content.append(make('div','v63-provisional','Live draft — not authenticated as a completed answer or ballot.'));
   const footer=make('div','v63-footer');footer.append(make('span','',t.completedAt?'Completed '+when(t.completedAt):t.startedAt?'Started '+when(t.startedAt):'Not started'));
   footer.append(make('b','',t.vote?`Recorded ballot: ${t.vote.direction} (${t.vote.confidence}% subjective)`:(t.phase==='right-of-reply'?'Right of reply':t.status==='complete'?'Invalid or absent ballot':'No confirmed vote')));
   content.append(footer);entry.append(av,content);host.append(entry);
  }
  if(follow&&(nearEnd||oldScroll===0))host.scrollTop=host.scrollHeight;else host.scrollTop=oldScroll;
 }
 function paintHistory(){const items=state.status?.recent||[];$('vHistoryCount').textContent=items.length+' recent records';const host=$('vHistory');host.replaceChildren();if(!items.length){host.append(make('div','hc-history-empty','No committee records yet. Finished, interrupted and blocked meetings will be retained.'));return;}
  items.forEach(row=>{const b=make('button','hc-history-row');b.type='button';b.setAttribute('aria-current',row.id===state.selectedId?'true':'false');
   b.append(make('span','',when(row.createdAt)),make('strong','',row.agenda.name),make('span','',`${row.recordedTurns}/${row.plannedTurns} replies · ${row.phase||row.status}`),make('em','',row.decision?.stance&&['LONG','SHORT'].includes(row.decision.stance)?`${row.decision.stance} · ${row.decision.confidencePct}%`:row.status.toUpperCase()));
   b.addEventListener('click',async()=>{state.pinned=true;state.selectedId=row.id;state.index=-1;await loadMeeting();paint();});host.append(b);});
 }
 function paint(){paintStatus();paintStages();paintAgenda();paintDecision();paintLiveTranscript();paintHistory();
  // Additive view-only observer: no change to original committee rendering, schedule, or model calls.
  document.dispatchEvent(new CustomEvent('od:committee-v60-observed',{detail:{status:state.status,meeting:state.meeting,index:state.index}}));}
 async function loadMeeting(){if(!state.selectedId){state.meeting=null;return;}try{state.meeting=await api('/meeting/'+encodeURIComponent(state.selectedId));}catch(e){state.meeting=null;alert('Cannot read meeting record: '+e.message);}}
 let refreshing=false;
 async function refresh(){if(refreshing)return;refreshing=true;try{const s=await api('/status');state.status=s;
  if(s.running&&s.currentId&&(state.awaitingRun||(!state.pinned&&state.selectedId!==s.currentId))){state.selectedId=s.currentId;state.index=-1;state.awaitingRun=false;}
  if(!state.selectedId&&s.recent.length){state.selectedId=s.recent[0].id;state.index=-1;}
  await loadMeeting();paint();
 }catch(e){alert('Committee status unavailable: '+e.message);}finally{refreshing=false;}}
 async function configure(){const s=state.status;if(!s)return;state.requestBusy=true;paintStatus();alert('');try{
  if(s.enabled){if(!confirm('Pause the future hourly meeting schedule? A currently running meeting will not be cancelled.'))return;await api('/control',{method:'POST',body:JSON.stringify({enabled:false})});}
  else{const limit=Number($('vDayLimit').value),scheduledDebate=$('scheduledDebate').checked;if(!confirm(`Enable hourly meetings, subject to a cap of ${limit} automatic meetings per Sydney calendar day (${limit*(scheduledDebate?10:8)} potential model calls), while Luna Desk runs? Model costs may apply.`))return;await api('/control',{method:'POST',body:JSON.stringify({enabled:true,dayLimit:limit,scheduledDebate,debateConsent:scheduledDebate?'AUTHORISE TEN TURNS PER HOUR':'',acknowledgement:'AUTHORISE V6 HOURLY RESEARCH'})});}
  await refresh();
 }catch(e){alert(e.message);}finally{state.requestBusy=false;paintStatus();}}
 async function run(full){if(!full&&$('meetingMode').value!=='research')return $('paperRun').click();const s=state.status;if(!s?.enabled)return alert('First enable the scheduler and authorise model usage.');const name=$('vDirective').value.trim();if(name.length<3&&!requestedOpportunity)return alert('Enter a business, market or industry to research.');
  const n=full?s.rosterSize:10;
  if(!confirm(`Convene ${full?'the complete council':'a focused research committee'} for ${name}? ${n} paid Hermes model requests may be made; this is research-only with no broker execution.`))return;
  state.requestBusy=true;state.pinned=false;state.awaitingRun=true;alert('');paintStatus();const payload={approval:full?'RUN V6 FULL COUNCIL':'RUN TEN TURN DEBATE',debate:!full,fullCouncil:full,opportunityId:requestedOpportunity||null,researchBrief:name,topicId:$('vDirective').dataset.topicId||null,directive:requestedOpportunity?name:''};
  try{document.getElementById('liveTranscript').scrollIntoView({block:'start',behavior:'smooth'});const job=api('/run',{method:'POST',body:JSON.stringify(payload)});await new Promise(resolve=>setTimeout(resolve,120));await refresh();const result=await job;state.selectedId=result.id;state.index=-1;state.awaitingRun=false;await refresh();if(result.status!=='complete')alert('The meeting was recorded as '+result.status+': '+(result.error||'Review missing ballots and evidence.'));}
  catch(e){alert('Meeting request failed: '+e.message);}finally{state.awaitingRun=false;state.requestBusy=false;paintStatus();}}
 $('vToggle').addEventListener('click',()=>void configure());$('vRun').addEventListener('click',()=>void run(false));$('vFull').addEventListener('click',()=>void run(true));$('vRefresh').addEventListener('click',()=>void refresh());

 for(const [id,format] of [['v63ExportMd','md'],['v63ExportTxt','txt'],['v63ExportJson','json']])$(id).addEventListener('click',()=>{if(!state.selectedId)return alert('Select a recorded meeting before exporting.');window.location.href=BASE+'/meeting/'+encodeURIComponent(state.selectedId)+'/transcript?format='+format;});
 const recoveryStatus=$('recoveryState');
 async function recovery(path,body){const res=await fetch('/api/governance/gd11-local-board/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});const data=await res.json().catch(()=>({}));if(!res.ok)throw Error(data.error||'Unlock Owner access in Meeting execution mode.');return data;}
 $('correctClosing').onclick=async()=>{if(!confirm('Request one original closing rationale from the installed model? The earlier CEO reply will remain visible.'))return;try{await meetingAccessGD8.authorize($('paperOwner'));const job=recovery('close',{id:state.meeting.id,approval:'ONE LOCAL CEO REVISION'});await new Promise(r=>setTimeout(r,200));await refresh();await job;await refresh();}catch(e){alert(e.message);}};
 $('recoveryLoad').onclick=async()=>{try{await meetingAccessGD8.authorize($('paperOwner'));const {models}=await recovery('models',{});$('recoveryModels').replaceChildren(...models.map(m=>new Option(m,m)));$('recoveryRun').disabled=!models.length;recoveryStatus.textContent=models.length?'Choose a model and continue.':'Install an Ollama chat model first.';}catch(e){recoveryStatus.textContent=e.message;}};
 $('recoveryRun').onclick=async()=>{const id=state.meeting?.id,model=$('recoveryModels').value;if(!id||!model||!confirm('Continue this same debate with up to ten requests to '+model+' on this PC?'))return;
  $('recoveryRun').disabled=true;recoveryStatus.textContent='Reopening the debate…';try{const call=recovery('resume',{id,model,approval:'CONTINUE RESEARCH ON THIS PC'});await new Promise(r=>setTimeout(r,220));await refresh();const end=await call;await refresh();if(end.error)alert(end.error);}catch(e){alert(e.message);}finally{$('recoveryRun').disabled=false;}};
 const bracketIds={notionalUsd:'sbSize',stopPct:'sbStop',targetPct:'sbTarget',holdHours:'sbHours'};
 function readBracket(){return Object.fromEntries(Object.entries(bracketIds).map(([k,id])=>[k,$(id).valueAsNumber]));}
 function showIssues(problems){
  $('bracketIssues').textContent=problems.map(x=>x.text).join(' ');
  for(const [k,id] of Object.entries(bracketIds))$(id).setAttribute('aria-invalid',String(problems.some(p=>p.field===k)));
 }
 $('singleBracket').oninput=()=>{showIssues(paperBracketGD8.issues(readBracket()));$('paperRunStatus').textContent='';};
 $('bracketDefaults').onclick=()=>{for(const [k,v] of Object.entries({notionalUsd:500,stopPct:2,targetPct:4,holdHours:24}))$(bracketIds[k]).value=v;showIssues([]);$('paperRunStatus').textContent='Example settings applied. Review and press Convene when ready.';};
 $('meetingMode').onchange=()=>{$('singleBracket').hidden=$('meetingMode').value!=='single';$('paperRun').hidden=$('meetingMode').value==='research';paintStatus();};
 $('paperRun').onclick=async()=>{
  const single=$('meetingMode').value==='single',bracket={notionalUsd:Number($('sbSize').value),stopPct:Number($('sbStop').value),targetPct:Number($('sbTarget').value),holdHours:Number($('sbHours').value)};

  const problems=single?paperBracketGD8.issues(readBracket()):[];showIssues(problems);
  if(problems.length){$(bracketIds[problems[0].field]).focus();return;}
  if($('vDirective').value.trim().length<3){$('paperRunStatus').textContent='Enter a research question of at least three characters.';$('vDirective').focus();return;}
  try{await meetingAccessGD8.authorize($('paperOwner'));}catch(e){$('paperRunStatus').textContent=e.message;return;}
  if(!confirm(single?'Authorize ten board turns and one paper order for the instrument identified in this question, USD '+bracket.notionalUsd+', stop '+bracket.stopPct+'%, target '+bracket.targetPct+'%, exit after '+bracket.holdHours+'h, following G-Dragon’s closing vote?': 'Authorize this board debate and up to three paper-plan calls? The simulated order uses the identified market and the CEO decision.'))return;
  const button=$('paperRun'),status=$('paperRunStatus');button.disabled=true;
  try{
   const req=fetch('/api/governance/gd07/board-paper',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:$('vDirective').value,...bracket,approval:single?'ONE BOARD DEBATE AND ONE OWNER BRACKET':'ONE BOARD DEBATE PLUS THREE PAPER REVIEWS'})});
   $('paperOwner').value='';state.pinned=false;status.textContent='Requesting board meeting…';
   const res=await req;const row=await res.json().catch(()=>({}));if(!res.ok){if(row.fields)showIssues(row.fields);if(res.status===401)meetingAccessGD8.expired();throw Error(row.error||(res.status===401?'Owner access expired. Enter the token again.':'Owner request failed (HTTP '+res.status+').'));}
   state.selectedId=row.id;status.textContent=row.paperTradeId?'Paper order filled. See Meeting position beneath the transcript.':row.paperOfferId?'Paper candidate queued. Track its bracket and fills in the terminal.':row.tradeCoverageNotice?.reason||row.paperRoutingError||row.error||row.decision?.direction||'Review the closing record';await refresh();
  }catch(e){status.textContent=e.message;}finally{button.disabled=false;}
 };
 $('v63Follow').addEventListener('change',()=>{if($('v63Follow').checked)$('v63LiveScroll').scrollTop=$('v63LiveScroll').scrollHeight;});
 const tick=()=>$('vClock').textContent=stamp(Date.now(),{weekday:'short',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})+' SYD';tick();setInterval(tick,1000);void refresh();setInterval(()=>void refresh(),3500);
})();
