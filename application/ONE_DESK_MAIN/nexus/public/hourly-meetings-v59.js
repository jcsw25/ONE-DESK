'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const base='/api/hourly-meetings-v59';
 const avatar=name=>'/agent-avatars/'+String(name||'').toLowerCase().replace(/\s+/g,'-')+'.webp';
 const make=(tag,cls,content)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(content!==undefined)x.textContent=String(content);return x;};
 const date=(ts,opts={})=>ts?new Date(ts).toLocaleString('en-AU',{timeZone:'Australia/Sydney',...opts}):'—';
 const time=ts=>date(ts,{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
 const speak=ts=>date(ts,{hour:'2-digit',minute:'2-digit',second:'2-digit'});
 const safeSource=url=>{try{const u=new URL(url);return u.protocol==='https:'&&['www.sec.gov','data.sec.gov','nvidianews.nvidia.com','investor.nvidia.com','api.bls.gov','api.exchange.coinbase.com','api.gdeltproject.org','api.worldbank.org'].includes(u.hostname);}catch{return false;}};
 const state={status:null,meeting:null,selectedId:null,index:-1,loading:false};
 async function api(endpoint,options={}){const res=await fetch(base+endpoint,{cache:'no-store',headers:{'Content-Type':'application/json'},...options});const value=await res.json().catch(()=>({}));if(!res.ok)throw Error(value.error||'Service returned '+res.status);return value;}
 function error(message){$('hcAlert').textContent=message;$('hcAlert').hidden=!message;}
 function role(name){return ({Rachel:'Chief Investment Officer','Ray Dalio':'Macro & Cycles Adviser','Elon Musk':'Technology Adviser',Sophia:'Head of Research',Lucas:'Macro Analyst',Chloe:'Market Analyst',Axiom:'Independent Quant Reviewer',Vega:'Portfolio Risk Specialist',Isabel:'Industry Analyst'})[name]||'Investment specialist';}
 function avatarNode(name){const img=make('img');img.src=avatar(name);img.alt='';img.loading='lazy';img.onerror=()=>{const parent=img.parentElement;img.remove();if(parent)parent.append(make('span','',name?.slice(0,1)||'✧'));};return img;}
 function agendaOf(row){return row?.agenda||state.status?.agenda?.[0]||null;}
 function chooseDisplayed(){const ids=state.status?.recent||[];if(state.selectedId&&!ids.some(x=>x.id===state.selectedId))state.selectedId=null;state.selectedId||=ids[0]?.id||null;}
 function paintHeader(){
  const s=state.status;if(!s)return;
  $('hcScheduleStatus').textContent=s.running?'Meeting in progress':s.enabled?'Hourly schedule active':'Schedule paused';
  $('hc-status-dot').dataset.state=s.running?'running':s.enabled?'active':'off';
  $('hcNextHour').textContent=date(s.nextAt,{hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
  $('hcSchedule').textContent=s.enabled?'Ⅱ  Pause schedule':'◷  Enable hourly meetings';
  $('hcMeetingPhase').textContent=state.meeting?.status==='running'?'Live · '+state.meeting.turns.filter(x=>x.status==='complete').length+'/'+state.meeting.participants.length+' turns':state.meeting?state.meeting.status.toUpperCase():'No recent meeting';
  $('hcCoverage').textContent=state.meeting?.evidenceStatus&&state.meeting.evidenceStatus!=='pending'?state.meeting.evidenceStatus.toUpperCase():'Not yet checked';
  $('hcSchedule').disabled=state.loading;
  $('hcRun').disabled=state.loading||s.running||!s.enabled;
  $('hcFullCouncil').disabled=state.loading||s.running||!s.enabled;
  $('hcRun').title=s.enabled?'Starts an additional, paid, eight-agent meeting with explicit Owner confirmation':'First enable hourly meetings';
 }
 function paintAgenda(){const row=state.meeting,a=agendaOf(row);if(!a)return;
  $('hcAgendaTitle').textContent=a.title;$('hcAgendaQuestion').textContent=a.question;$('hcDirective').textContent=a.directive;
  $('hcRequirements').replaceChildren(...(a.required||[]).map(x=>make('li','',x)));
  $('hcSessionLabel').textContent=row?`RECORD ${row.id.slice(-8).toUpperCase()} · ${row.status.toUpperCase()}`:'NO VERIFIED RECORD';
  const people=row?.participants||a.participants||[],turns=row?.turns||[];
  const pageStart=row?.fullCouncil?Math.floor(Math.max(0,state.index>=0?state.index:turns.length-1)/8)*8:0;
  document.querySelector('.hc-chamber').dataset.state=row?.status||'idle';
  $('hcAttendanceCount').textContent=turns.filter(x=>x.status==='complete').length+' / '+people.length+' COMPLETE';
  $('hcRoomCount').textContent=turns.filter(x=>x.status==='complete').length+' / '+people.length+' recorded turns';
  const host=$('hcParticipants');host.replaceChildren();
  people.forEach((name,i)=>{const turn=turns.find(t=>t.name===name),st=turn?.status||'pending';const entry=make('div','hc-participant');entry.dataset.status=st;const img=avatarNode(name);const block=make('div');block.append(make('strong','',name),make('small','',role(name)));const chip=make('b','',turn?.vote?turn.vote.direction+' · '+turn.vote.confidence+'%':st==='pending'?'Awaiting':st==='complete'?'Unparsed vote':st==='running'?'Speaking':'Failed');entry.append(img,block,chip);host.append(entry);const seat=i>=pageStart&&i<pageStart+8?document.querySelector(`[data-seat="${i-pageStart}"]`):null;if(!seat)return;seat.dataset.status=st;const av=seat.querySelector('.hc-avatar');av.replaceChildren(avatarNode(name));seat.querySelector('strong').textContent=name;seat.querySelector('small').textContent=role(name).replace('Chief Investment Officer','CIO');seat.classList.toggle('hc-selected',i===state.index);});
  for(let j=Math.min(8,people.length-pageStart);j<8;j++){const seat=document.querySelector(`[data-seat="${j}"]`);if(seat){seat.dataset.status='pending';seat.querySelector('.hc-avatar').replaceChildren(make('span','','—'));seat.querySelector('strong').textContent='Awaiting';seat.querySelector('small').textContent='Specialist';}}
  $('hcProgressFill').style.width=(people.length?Math.min(100,Math.round(100*turns.filter(x=>x.status==='complete').length/people.length)):0)+'%';
  $('hcRoomNote').textContent=row?row.status==='running'?'Hermes is generating a genuine research contribution. Recorded turns appear as they complete.':row.status==='complete'?'All recorded contributions completed · transcript available for review.':row.status==='blocked'?'Meeting blocked. Source/gateway/agent failure recorded; no statements fabricated.':row.status==='interrupted'?'Meeting interrupted by application restart; no automatic paid retry.':'Meeting retained for explicit review.':'Waiting for an authorised, scheduled research meeting. No fictional dialogue is shown.';
 }
 function paintDecision(){const row=state.meeting,d=row?.decision;
  $('hcDecisionStance').textContent=d?.stance&&['LONG','SHORT'].includes(d.stance)?(d.stance+' '+(d.market||row?.agenda?.symbol||'')):d?.stance||'Awaiting deliberation';
  $('hcConfidence').textContent=Number.isFinite(d?.confidencePct)?d.confidencePct+'%':'—';
  $('hcLeverage').textContent=Number.isFinite(d?.proposedLeveragePct)?d.proposedLeveragePct+'%':'—';
  $('hcAgreement').textContent=Number.isFinite(d?.agreementPct)?d.agreementPct+'%':'—';
  const tally=row?.voteTally||{},total=tally.total||0;
  $('hcLongCount').textContent=tally.long||0;$('hcShortCount').textContent=tally.short||0;
  $('hcLongBar').style.width=(total?100*(tally.long||0)/total:0)+'%';$('hcShortBar').style.width=(total?100*(tally.short||0)/total:0)+'%';
  $('hcVoteDetails').textContent=total?`${total}/${row.participants.length} genuine ballots · ${tally.consensus==='TIE'?'Tie / CIO casting vote required':tally.consensus+' leads'} · confidence is subjective, not a win-rate`:'No real ballots yet. No votes are simulated.';
  $('hcDecisionReason').textContent=d?(d.reason||'No supporting rationale was captured.')+(d.approvedByOwner?'':' This remains a model research recommendation, not an approved trade.'):row?.status==='blocked'?row.error||'Required evidence or the gateway was unavailable.':'A CIO-labelled research conclusion will be displayed only after an authentic completed model turn.';
  const evHost=$('hcEvidenceItems');evHost.replaceChildren();$('hcEvidenceCount').textContent=(row?.evidence||[]).length+' SOURCES';
  for(const item of row?.evidence||[]){const card=make('div','hc-source');card.append(make('b','',item.provider+' · '+item.kind),make('small','',`Retrieved ${time(item.retrievedAt)} · Reported ${item.reportedAt||'unavailable'}`));if(safeSource(item.url)){const link=make('a','',item.url);link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';card.append(link);}card.append(make('small','',`SHA-256 ${item.sha256?.slice(0,14)||'missing'}…`));evHost.append(card);}
  if(!row?.evidence?.length)evHost.append(make('p','hc-footnote',row?.sourceErrors?.join(' · ')||'No evidence recorded for this meeting.'));
 }
 function paintTranscript(){const row=state.meeting,turns=row?.turns||[];
  if(state.index>=turns.length)state.index=turns.length-1;
  if(state.index<0&&turns.length)state.index=turns.length-1;
  const t=turns[state.index];
  $('hcPrev').disabled=state.index<=0;$('hcNext').disabled=state.index<0||state.index>=turns.length-1;
  $('hcPlaybackCount').textContent=t?`${state.index+1} / ${turns.length}`:'0 / 0';
  $('hcTurnDots').replaceChildren();turns.forEach((turn,i)=>{const b=make('button',i===state.index?'selected':'');b.title='Read authentic '+turn.name+' contribution';b.type='button';b.setAttribute('aria-label',`View contribution ${i+1} from ${turn.name}`);b.addEventListener('click',()=>{state.index=i;paintTranscript();paintAgenda();});$('hcTurnDots').append(b);});
  const avatar=$('hcSpeakerAvatar');avatar.replaceChildren(t?avatarNode(t.name):make('span','','✧'));
  $('hcSpeakerName').textContent=t?.name||'Awaiting first contribution';$('hcSpeakerRole').textContent=t?role(t.name)+' · '+t.phase:'No invented transcript';
  $('hcTurnBadge').textContent=t?.status?.toUpperCase()||'NOT STARTED';
  $('hcSpeakerText').textContent=t?.text|| (t?.status==='running'?'A Hermes response is in progress. The completed reply will appear here when received.':t?.error?`No verified reply: ${t.error}`:'No source-backed model response has been recorded.');
  $('hcTurnDate').textContent=t?.completedAt?'Completed '+speak(t.completedAt):t?.startedAt?'Started '+speak(t.startedAt):'—';
  $('hcTurnReceipt').textContent=t?.replySha256?`Verified local content hash ${t.replySha256.slice(0,12)}…`:'No completion receipt';
 }
 function paintHistory(){const host=$('hcHistoryRows'),list=state.status?.recent||[];host.replaceChildren();$('hcHistoryCount').textContent=list.length+' RECENT RECORDS';
  if(!list.length){host.append(make('p','hc-history-empty','No meeting records yet. Enable the hourly schedule or start an Owner-confirmed meeting.'));return;}
  for(const row of list){const btn=make('button','hc-history-row');btn.type='button';btn.setAttribute('aria-current',String(row.id===state.selectedId));btn.append(make('span','',date(row.createdAt,{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})),make('strong','',row.agenda?.title||'Research briefing'),make('span','',`${row.turns}/${row.plannedTurns} Hermes turns · ${row.evidenceStatus||'source pending'}`),make('em','',row.decision?.stance||row.status.toUpperCase()));btn.addEventListener('click',async()=>{state.selectedId=row.id;state.index=-1;await loadMeeting();paint();});host.append(btn);}
 }
 function paint(){paintHeader();paintAgenda();paintDecision();paintTranscript();paintHistory();}
 async function loadMeeting(){if(!state.selectedId){state.meeting=null;return;}try{state.meeting=await api('/meeting/'+encodeURIComponent(state.selectedId));}catch(e){state.meeting=null;error(e.message);}}
 async function refresh(){try{const before=state.meeting?.turns?.length||0;state.status=await api('/status');chooseDisplayed();await loadMeeting();if((state.meeting?.turns?.length||0)>before)state.index=state.meeting.turns.length-1;paint();}catch(e){error('Meeting service unavailable: '+e.message);}}
 $('hcRefresh').addEventListener('click',()=>refresh());
 $('hcPrev').addEventListener('click',()=>{state.index=Math.max(0,state.index-1);paintTranscript();paintAgenda();});
 $('hcNext').addEventListener('click',()=>{state.index=Math.min((state.meeting?.turns?.length||1)-1,state.index+1);paintTranscript();paintAgenda();});
 $('hcSchedule').addEventListener('click',async()=>{if(state.loading)return;const enabling=!state.status?.enabled;if(enabling&&!window.confirm('Enable real hourly investment committee meetings?\n\nLuna Desk will make up to EIGHT paid Hermes model calls EVERY HOUR while the local application is running (up to 24 scheduled meetings / 192 calls a day, hard total cap 250 calls per day). Actual charges depend on your model provider.\n\nMissed hours are never replayed and trading stays OFF.'))return;
  state.loading=true;error('');paintHeader();try{state.status=await api('/control',{method:'POST',body:JSON.stringify({enabled:enabling,acknowledgement:enabling?'AUTHORISE HOURLY MODEL CALLS':undefined})});await refresh();}catch(e){error('Schedule could not be updated: '+e.message);}finally{state.loading=false;paintHeader();}});
 $('hcRun').addEventListener('click',async()=>{if(state.loading||!state.status?.enabled)return;if(!window.confirm('Start ONE real investment committee meeting now?\n\nThis can issue up to eight paid model requests. It does not approve any trade.'))return;
  state.loading=true;error('');paintHeader();try{const job=api('/run',{method:'POST',body:JSON.stringify({approval:'RUN ONE RESEARCH MEETING'})});await new Promise(r=>setTimeout(r,200));await refresh();const result=await job;state.selectedId=result.id;state.index=-1;await refresh();if(result.status==='blocked')error('Meeting recorded as blocked: '+(result.error||'See the archive.'));}catch(e){error('Meeting request failed: '+e.message);}finally{state.loading=false;paintHeader();}});
 $('hcFullCouncil').addEventListener('click',async()=>{if(state.loading||!state.status?.enabled)return;const count=state.status.eligibleRoster?.length||28;
  if(!window.confirm(`Convene the ENTIRE eligible Luna Desk council?\n\nThis launches ${count} real paid Hermes research turns in sequence. ALL ${count} seats must explicitly vote LONG or SHORT to complete the ballot. It may take a long time, and costs depend on your provider.\n\nNo trades or broker orders will be placed.`))return;
  state.loading=true;error('');paintHeader();try{const job=api('/run',{method:'POST',body:JSON.stringify({approval:'RUN FULL COUNCIL MEETING'})});await new Promise(r=>setTimeout(r,200));await refresh();const result=await job;state.selectedId=result.id;state.index=-1;await refresh();if(result.status!=='complete')error('Full council recorded as '+result.status+': '+(result.error||'See the archive for missing ballots.'));}catch(e){error('Full council request failed: '+e.message);}finally{state.loading=false;paintHeader();}});
 function clock(){const n=new Date();$('hcLiveClock').textContent=n.toLocaleString('en-AU',{timeZone:'Australia/Sydney',weekday:'short',day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit',second:'2-digit'})+' SYD';}
 clock();setInterval(clock,1000);void refresh();setInterval(()=>void refresh(),3500);
})();
