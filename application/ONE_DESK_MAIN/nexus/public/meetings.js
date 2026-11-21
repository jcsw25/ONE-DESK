'use strict';
(() => {
  const panel = document.createElement('section');
  panel.className = 'panel notes';
  panel.innerHTML = '<h2>Bobby’s hourly meeting <span id="meeting-live">CONNECTING</span></h2><p id="meeting-model-status">Checking local AI connections · Trading OFF</p><p class="adviser-disclosure">Elon and Dalio are fictional advisers inspired by public perspectives. Profiles and relationships are fictional.</p><p id="meeting-status"></p><div class="meeting-playback-tools" aria-label="Meeting playback controls"><span id="meeting-playback-status" role="status">Connecting to live transcript…</span><div class="meeting-playback-controls"><button type="button" id="meeting-playback-toggle">Pause playback</button><label>Reading speed <select id="meeting-playback-speed"><option value="0.7">Relaxed</option><option value="1" selected>Normal</option><option value="1.6">Fast</option><option value="2.5">Very fast</option></select></label><button type="button" id="meeting-playback-next">Next contribution</button><button type="button" id="meeting-playback-catchup">Jump to latest</button></div></div><div id="meeting-room" class="boardroom" aria-label="Live investment council boardroom and transcript playback"></div><p id="meeting-attendance"></p><p id="meeting-news"></p><p id="meeting-speaker"></p><p id="meeting-queue"></p><div id="meeting-messages" role="log" aria-live="polite"></div><section id="meeting-agenda"></section><section id="meeting-decisions"></section><h3>Saved transcripts</h3><div id="meeting-history"></div>';
  document.querySelector('.desk-layout').before(panel);
  const el = name => document.getElementById('meeting-' + name);
  const format = value => new Date(value).toLocaleString('en-AU', {timeZone:'Australia/Sydney', timeZoneName:'short'});
  async function history() {
    try {
      const response = await fetch('/api/meetings/transcripts');
      if (!response.ok) throw Error();
      const files = await response.json();
      el('history').replaceChildren(...files.map(file => {
        const link = document.createElement('a');
        link.href = '/api/meetings/transcripts/' + file;
        link.textContent = format(Number(file.replace('.json','')));
        link.style.display = 'block'; return link;
      }));
    } catch { el('history').textContent = 'Transcript list unavailable'; }
  }
  const dialog=document.createElement('dialog');dialog.className='board-profile';
  dialog.setAttribute('aria-label','Investment specialist profile');
  const actions=document.createElement('div');actions.className='st-profile-actions';
  const close=document.createElement('button');close.textContent='Close profile';close.type='button';close.addEventListener('click',()=>dialog.close());
  let chatName='Bobby';
  const chat=document.createElement('button');chat.className='agent-chat-button';chat.textContent='Private chat';chat.type='button';
  chat.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('solar-private-chat',{detail:chatName})));
  actions.append(chat,close);
  const profileBody=document.createElement('div');dialog.append(actions,profileBody);document.body.append(dialog);
  function profileBlock(parent,title,bodyText){
    const block=document.createElement('section');const heading=document.createElement('h3');heading.textContent=title;
    const body=document.createElement('p');body.textContent=String(bodyText ?? 'Not recorded');block.append(heading,body);parent.append(block);
  }
  function paragraph(parent,title,text){profileBlock(parent,title,text);}
  function prepareTabs(name,role,disclosure){
    profileBody.replaceChildren();
    const heading=document.createElement('div');heading.className='st-profile-header';
    const eyebrow=document.createElement('p');eyebrow.className='st-workbench-kicker';eyebrow.textContent='SPECIALIST PROFILE / RECORDED ACTIVITY';
    const title=document.createElement('h2');title.textContent=name+' · '+role;
    const subtitle=document.createElement('p');subtitle.textContent=disclosure || 'Profile disclosure unavailable';heading.append(eyebrow,title,subtitle);
    const tabs=document.createElement('div');tabs.className='st-profile-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Profile sections');
    const panels=new Map();const buttons=[];
    const activate=(target,focus=false)=>{for(const [key,panel] of panels){const selected=key===target;panel.hidden=!selected;const button=buttons.find(x=>x.dataset.tab===key);button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;if(selected&&focus)button.focus();}};
    for(const label of ['Overview','Research','Activity','Sources']){
      const key=label.toLowerCase();const button=document.createElement('button');button.type='button';button.textContent=label;button.dataset.tab=key;
      button.id='st-profile-tab-'+key;button.setAttribute('role','tab');button.setAttribute('aria-controls','st-profile-panel-'+key);
      button.addEventListener('click',()=>activate(key));
      button.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
        event.preventDefault();const index=buttons.indexOf(button);const targetIndex=event.key==='Home'?0:event.key==='End'?buttons.length-1:(index+(event.key==='ArrowRight'?1:buttons.length-1))%buttons.length;
        activate(buttons[targetIndex].dataset.tab,true);});
      const panel=document.createElement('div');panel.id='st-profile-panel-'+key;panel.className='st-profile-tabpanel';panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',button.id);panel.hidden=true;
      tabs.append(button);buttons.push(button);panels.set(key,panel);
    }
    profileBody.append(heading,tabs,...panels.values());activate('overview');return panels;
  }
  async function openProfile(name){
    if(!name || typeof name!=='string')return;
    if(name==='Dimon'){chatName='Dimon';profileBody.replaceChildren();const panels=prepareTabs('Dimon','Independent Non-Executive Chairman','Fictional governance persona inspired by public executive-leadership principles; not the real person.');profileBlock(panels.get('overview'),'Observation seat','The Chairman may contribute an actual model-generated strategic question after a material research phase, if his local model responds. This is read-only advisory input, not autonomous governance or task control.');profileBlock(panels.get('activity'),'Actual activity',String(lastState?.chairman?.contributions||0)+' real model contributions recorded in this session. No fabricated comments, and no independent autonomous check-in dispatcher is deployed yet.');profileBlock(panels.get('research'),'Mandate','Ask difficult strategic questions, review delivery quality and report to Owner without modifying research decisions.');chat.disabled=true;chat.title='Chairman private chat not connected';if(!dialog.open)dialog.showModal();return;}
    chat.disabled=false;chat.title='';chatName=name;profileBody.replaceChildren();profileBlock(profileBody,name,'Loading saved profile…');
    if(!dialog.open)dialog.showModal();
    try{
      const response=await fetch('/api/meetings/profiles');if(!response.ok)throw Error('Profile service unavailable');
      const roster=await response.json();const person=roster.find(item=>item.name===name);if(!person)throw Error('Agent not in roster');
      const group=prepareTabs(person.name,person.role,person.disclosure);
      const overview=group.get('overview'),research=group.get('research'),activity=group.get('activity'),sources=group.get('sources');
      const agent=person.agent;
      profileBlock(overview,'Recorded AI status',agent?agent.status+' · '+(agent.memory||[]).length+' saved reviews'+(agent.lastError?' · '+agent.lastError:''):'Agent status unavailable');
      profileBlock(overview,'Role and character context','Fictional age '+person.age+' · Race / ethnicity: '+person.ethnicity+'. '+person.about);
      profileBlock(overview,'Learning limitations','Saved reflections are model claims, not verified improvement or retraining of model weights.');
      profileBlock(overview,'Governance visibility','Owner-only conduct details belong in the authenticated governance view. This profile does not claim to display a complete conduct history.');
      profileBlock(research,'Saved AI reflections and lessons',(agent?.memory||[]).slice(-5).reverse().map(entry=>format(entry.at)+' · '+entry.reflection+'\nChanged view: '+entry.changedMind+'\nNext check: '+entry.nextCheck).join('\n\n')||'No completed model reflections.');
      profileBlock(research,'Recorded research actions',(agent?.memory||[]).slice(-5).flatMap(entry=>entry.tools||[]).map(tool=>format(tool.at)+' · '+tool.action+(tool.query?' · '+tool.query:'')+(tool.result?.unavailable?' · unavailable: '+tool.result.error:'')).join('\n')||'No model-requested actions recorded.');
      profileBlock(research,'Forecast outcome checks',(agent?.memory||[]).filter(entry=>entry.forecast).map(entry=>{const f=entry.forecast;return f.direction+' '+f.symbol+' · due '+format(f.dueAt)+' · '+(f.outcome?(f.outcome.correct?'Direction correct':'Direction wrong')+' · '+f.outcome.changePct.toFixed(2)+'% move':'Awaiting fresh outcome evidence');}).join('\n')||'No testable forecasts recorded.');
      profileBlock(research,'What changed their view',(person.changedMind||[]).map(item=>item.symbol+': '+item.previousView+' → '+item.currentView+'. '+item.cause).join('\n\n')||'No evidence-based view changes recorded.');
      profileBlock(activity,'Recent comments to colleagues',(person.remarks||[]).map(item=>format(item.at)+' → '+item.to+'\n'+item.text).join('\n\n')||'No comments recorded.');
      profileBlock(activity,'Working relationships','Friends: '+(person.friends||[]).join(', ')+'. Friction: '+(person.friction||[]).join(', ')+'. '+(person.secretDislike||''));
      profileBlock(activity,'Recorded board interactions',Object.entries(person.interactions||{}).map(([other,count])=>other+': '+count+' addressed exchanges').join('\n')||'No addressed exchanges recorded.');
      profileBlock(activity,'Saved observations',(person.learned||[]).map(item=>format(item.at)+' · '+item.observation+'\n'+item.context).join('\n\n')||'No evidence observations recorded.');
      profileBlock(activity,'Private character note',person.privateThought||'No note recorded.');
      if(person.sources?.length){for(const source of person.sources){if(!/^https:\/\//i.test(source.url||''))continue;const a=document.createElement('a');a.href=source.url;a.textContent=source.title||source.url;a.target='_blank';a.rel='noopener noreferrer';sources.append(a);}}
      else profileBlock(sources,'Source references','No cited source links are recorded for this profile.');
    }catch(e){profileBody.replaceChildren();profileBlock(profileBody,'Profile unavailable',e.message||'Could not load the saved profile.');}
  }
  const phaseList=[
    ['plan','Agenda and carry-forward review',5],['news','Sana’s news briefing and debate',10],
    ['stocks','Stocks and cross-asset allocation',10],['crypto','Crypto allocation',10],['next','Conclusions and next session',10],['vote','Table votes — up to five proposals',5],['tools','Human help — genuine blockers',5]
  ];
  function renderAgenda(meeting){
    const section=el('agenda');section.replaceChildren();
    const heading=document.createElement('h3');heading.textContent='Meeting agenda';section.append(heading);
    const list=document.createElement('ol');let minute=0;
    for(const [id,title,duration] of phaseList){
      const item=document.createElement('li');item.textContent=title+' · advances when work is complete';
      if((playback.current()?.phaseId||meeting?.phase?.id)===id)item.className='active-phase';list.append(item);minute+=duration;
    }
    section.append(list);
    paragraph(section,'Carried from the previous meeting',(meeting?.carryForward||[]).map(task=>task.title+' · '+task.status).join('\n')||'No carried-forward assignments yet.');
    for(const task of meeting?.tasks||[]){
      paragraph(section,task.title,task.status+' · Sponsors '+(task.sponsors||[]).join(', ')+' · Owners '+task.owners.join(', ')+'\n'+task.question+'\n'+task.required+'\nFindings: '+(task.findings||'Pending evidence')+'\nNext step: '+task.nextStep);
    }
    const decisions=el('decisions');decisions.replaceChildren();
    paragraph(decisions,'Phase conclusions',(meeting?.summaries||[]).map(summary=>summary.title+'\n'+summary.text).join('\n\n')||'Conclusions appear as each section closes.');
    if(meeting?.decisions?.length){
      const table=document.createElement('table');table.className='decision-register';
      const head=document.createElement('tr');for(const text of ['Exposure','Research conclusion','Invalidation / missing evidence']){const cell=document.createElement('th');cell.textContent=text;head.append(cell);}table.append(head);
      for(const decision of meeting.decisions){const row=document.createElement('tr');for(const text of [decision.symbol+' · '+decision.assetClass,decision.stance,(decision.invalidation||'')+' '+decision.missing]){const cell=document.createElement('td');cell.textContent=text;row.append(cell);}table.append(row);}
      decisions.append(table);
    }
  }
  window.addEventListener('solar-open-profile',event=>openProfile(event.detail));
  // Support source-backed deep links from Mission Control without inventing agent state.
  const requestedAgent=new URLSearchParams(window.location.search).get('agent');
  if(requestedAgent && ['Bobby','Maya','Dex','Sana','Quinn','Leo','Rhea','Vera','Omar','Ada','Inez','Nia','Elon','Dalio','Dimon'].includes(requestedAgent))void openProfile(requestedAgent);
  const members = ['Bobby','Maya','Dex','Sana','Quinn','Leo','Rhea','Vera','Omar','Ada','Inez','Nia','Elon','Dalio','Dimon'];
  const jobs = ['Moderator','Technical analysis','Liquidity','News & macro','Quantitative research','Bull thesis','Bear thesis','Evidence review','Portfolio risk','Decision coordination','Audit','Alerts','CEO','CIO','Independent Chairman'];
  const room = el('room');
  room.classList.add('luna-boardroom-v3');
  const table = document.createElement('div');table.className='board-table';
  table.innerHTML='<div class="luna-table-head"><span class="table-label" id="meeting-phase">LUNA DESK / INVESTMENT COUNCIL</span><span class="luna-table-mark">RESEARCH ONLY · NO LIVE TRADES</span></div><h3 id="meeting-topic">Waiting for actual agenda</h3><div class="luna-table-grid"><div class="luna-board-agenda"><h4>MEETING AGENDA <small>RECORD-BASED</small></h4><div id="meeting-table-agenda" class="table-agenda" aria-label="Current recorded meeting agenda"></div></div><div class="luna-conversation-focus"><div class="luna-speaking-label">CURRENT RECORDED CONTRIBUTION</div><div class="speech-bubble" aria-live="off"><strong id="meeting-bubble-name">Awaiting conversation</strong><p id="meeting-bubble-text">The board has not produced a recorded model turn yet.</p></div><div class="luna-agenda-anchor"><span>DISCUSSION ANCHOR</span><p id="meeting-visible-anchor">No recorded agenda topic</p></div></div></div><div class="luna-table-foot"><span>● LOCAL AI COUNCIL</span><span id="meeting-turn-count">0 recorded contributions</span></div>';
  room.append(table);
  const seats=members.map((name,index)=>{
    const seat=document.createElement('button');seat.type='button';seat.className='board-seat';
    seat.setAttribute('aria-label','View '+name+' profile');seat.addEventListener('click',()=>openProfile(name));
    seat.style.setProperty('--seat',index%6);
    seat.classList.add(name==='Dimon'?'chairman-seat':name==='Elon'?'west':name==='Dalio'?'east':index<6?'north':'south');
    const portrait=document.createElement('img');portrait.alt='Stylized fictional portrait of '+name;portrait.src='/portraits/'+encodeURIComponent(name)+'.svg';
    portrait.loading='lazy';
    const label=document.createElement('strong');label.textContent=name;
    const role=document.createElement('small');role.textContent=jobs[index];
    const presence=document.createElement('span');presence.className='seat-presence';
    seat.append(portrait,label,role,presence);room.append(seat);
    return {seat,presence};
  });
  const playback=window.LunaMeetingPlaybackCore.create();
  let playbackSpeed=1,lastServerMeeting=null,lastState=null,lastPainted=null,nextPlaybackAt=0;
  const control={pause:document.getElementById('meeting-playback-toggle'),speed:document.getElementById('meeting-playback-speed'),next:document.getElementById('meeting-playback-next'),catchup:document.getElementById('meeting-playback-catchup')};
  function showPlayback(message){
    lastPainted=message;
    if(lastServerMeeting)boardroom(lastServerMeeting,true,message);
    if(lastState)renderAgenda(lastServerMeeting);
    const count=playback.pending();
    el('playback-status').textContent=(playback.isPaused()?'PAUSED · ':'')+(count?`${count} newer recorded contribution${count===1?'':'s'} waiting · reading does not delay the AI`:'Showing latest recorded contribution');
    control.pause.textContent=playback.isPaused()?'Resume playback':'Pause playback';
  }
  control.pause.addEventListener('click',()=>{playback.togglePause();showPlayback(playback.current());});
  control.speed.addEventListener('change',()=>{playbackSpeed=Number(control.speed.value)||1;});
  control.next.addEventListener('click',()=>{playback.setPaused(true);showPlayback(playback.step());});
  control.catchup.addEventListener('click',()=>{showPlayback(playback.catchUp());nextPlaybackAt=Date.now()+2500;});
  setInterval(()=>{if(!playback.isPaused()&&playback.pending()&&Date.now()>=nextPlaybackAt){const message=playback.step();showPlayback(message);nextPlaybackAt=Date.now()+window.LunaMeetingPlaybackCore.readingDelay(message,playbackSpeed);}},500);
  function tableAgenda(meeting,message){
    const container=el('table-agenda');container.replaceChildren();
    const list=lastState?.agendaLive||phaseList.map(([id,title])=>({id,title,question:title,status:'upcoming'}));
    for(const item of list){
      const elItem=document.createElement('button');elItem.type='button';elItem.className='table-agenda-item';
      const selected=(message?.phaseId||meeting?.phase?.id)===item.id;
      if(selected){elItem.classList.add('active');elItem.setAttribute('aria-current','step');}
      if(item.status==='completed')elItem.classList.add('completed');
      const title=document.createElement('strong');title.textContent=item.title;
      const topic=document.createElement('small');topic.textContent=item.question||item.objective;
      const mark=document.createElement('em');mark.textContent=item.status==='completed'?'✓':item.status==='active'?'●':'○';
      elItem.append(mark,title,topic);elItem.title='View this agenda section in the recorded transcript';
      elItem.addEventListener('click',()=>{
        const items=playback.items();const match=items.findIndex(m=>m.phaseId===item.id);
        if(match>=0)showPlayback(playback.jump(match));
      });
      container.append(elItem);
    }
  }
  function boardroom(meeting,connected=true,message=playback.current()){
    tableAgenda(meeting,message);
    const live=connected&&meeting?.status==='live';
    for(const [index,{seat,presence}] of seats.entries()){
      const name=members[index];
      const person=meeting?.attendance?.find(p=>p.name===name);
      seat.classList.toggle('speaking',Boolean(message?.speaker===name));
      seat.classList.toggle('listening',Boolean(message?.to===name));
      seat.classList.toggle('hand-raised',Boolean(live&&meeting.handRequests?.includes(name)));
      presence.textContent=name==='Dimon'?(lastState?.chairman?.contributions?`${lastState.chairman.contributions} recorded interventions`:(live?'Observing · no turn':'Chairman · observer')):!connected?'Connection lost':person?person.status+' · '+person.turns+' turns':'Awaiting roll call';
    }
    el('bubble-name').textContent=message?message.speaker+' → '+(message.to||'Board'):'No recorded speaker';
    el('bubble-text').textContent=message?.text||'Waiting for a genuine model response; no scripted dialogue is substituted.';
    if(message?.bullets?.length)el('bubble-text').textContent+='\n\n'+message.bullets.map(text=>'• '+text).join('\n');
    el('phase').textContent=message?.phaseId?message.phaseId.toUpperCase()+' · recorded contribution':meeting?.phase?meeting.phase.title+' · agenda in progress':'NEXT INVESTMENT COUNCIL';
    el('visible-anchor').textContent=message?.agendaQuestion||lastState?.agendaLive?.find(item=>item.id===meeting?.phase?.id)?.question||'No case recorded yet';
    el('turn-count').textContent=playback.length()+' recorded contributions'+(playback.pending()?' · '+playback.pending()+' awaiting playback':'');
    el('topic').textContent=message?.agendaQuestion||lastState?.agendaLive?.find(item=>item.id===meeting?.phase?.id)?.question||'Agenda pending';
    el('attendance').textContent='Real AI turns: '+(meeting?.attendance?.filter(p=>p.turns>0).length||0)+' / 14 researchers · Dimon: '+(lastState?.chairman?.contributions?lastState.chairman.contributions+' real interventions recorded':'observing; no real intervention yet');
    const news=meeting?.newsCheck;
    el('news').textContent=news?'News checked '+format(news.checkedAt)+' · '+news.feeds.map(feed=>feed.name+' '+(feed.online?'online':'unavailable')).join(' · '):'News verification pending';
  }
  boardroom(null);
  const stream = new EventSource('/api/meetings/stream');
  stream.addEventListener('meeting', event => {
    const data = JSON.parse(event.data), meeting = data.current;
    const live = meeting?.status === 'live';
    el('model-status').textContent=data.mode+' · '+data.modelConnection+' · Trading OFF';
    lastServerMeeting=meeting;lastState=data;
    playback.ingest(meeting?.messages||[]);
    showPlayback(playback.current());
    window.dispatchEvent(new CustomEvent('solar-meeting-state',{detail:data}));
    el('live').textContent = live ? '● LIVE' : 'SCHEDULED';
    el('live').classList.toggle('is-live',live);
    el('status').textContent = data.error || (live ? 'Board meeting in progress · Started ' + format(meeting.startedAt)+(meeting.workStatus?' · '+meeting.workStatus:'') : 'Next meeting ' + format(data.nextAt));
    // On-table topic is tied to the displayed transcript turn, never a separate live headline.
    el('speaker').textContent = 'Actual execution · ' + (meeting?.workingAgent||meeting?.speaker||'Waiting') + (meeting?.to ? ' → ' + meeting.to : '');
    el('queue').textContent = 'Invited speaker queue · ' + (meeting?.queue.join(' → ') || 'Empty');
    const box = el('messages');
    const follow = box.scrollHeight - box.scrollTop - box.clientHeight < 50;
    box.replaceChildren(...(meeting?.messages || []).map(message => {
      const row = document.createElement('article'); row.className = 'note';
      if(message.kind==='summary'||message.kind==='briefing') {
        row.classList.add('meeting-summary');
        const heading=document.createElement('h3');heading.textContent=message.title;
        row.append(heading);
      }
      const body=document.createElement('span');
      body.textContent = format(message.at) + ' · ' + message.speaker + (message.to ? ' → ' + message.to : '') + (message.method?' ['+message.method+']':' [Rule-generated]') + ' — ' + message.text;
      row.append(body);
      if(message.bullets?.length){
        const list=document.createElement('ul');
        for(const text of message.bullets){const item=document.createElement('li');item.textContent=text;list.append(item);}
        row.append(list);
      }
      for (const source of message.sources || []) {
        if (!source.url.startsWith('https://')) continue;
        const link = document.createElement('a');
        link.href = source.url; link.textContent = source.title;
        link.target = '_blank'; link.rel = 'noopener noreferrer';
        link.style.display = 'block'; row.append(link);
      }
      return row;
    }));
    if (follow) box.scrollTop = box.scrollHeight;
    if (meeting?.status === 'complete') void history();
  });
  stream.onerror = () => { window.dispatchEvent(new CustomEvent('solar-meeting-disconnected'));boardroom(lastServerMeeting,false,playback.current()); el('live').textContent = 'DISCONNECTED'; el('live').classList.remove('is-live'); el('status').textContent = 'Reconnecting to meeting stream…'; };
  void history();
})();
