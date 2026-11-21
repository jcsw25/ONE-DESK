'use strict';
(() => {
  const room=document.getElementById('meeting-room');
  if(!room)return;
  const panel=room.parentElement;
  const attention=document.createElement('section');
  attention.className='board-attention';attention.setAttribute('aria-live','polite');attention.setAttribute('aria-label','Board decisions needing human attention');
  panel.querySelector('h2').after(attention);
  attention.id='board-human-attention';
  const urgentBanner=document.createElement('a');urgentBanner.href='#board-human-attention';urgentBanner.className='board-urgent-banner';urgentBanner.hidden=true;urgentBanner.setAttribute('role','alert');document.body.append(urgentBanner);
  const voting=document.createElement('section');voting.className='board-voting';room.after(voting);
  const lights=new Map(),expandedVotes=new Set();
  for(const seat of room.querySelectorAll('.board-seat')){
    const name=seat.querySelector('strong').textContent;
    const light=document.createElement('span');light.className='vote-light';light.setAttribute('role','img');light.setAttribute('aria-label',name+' — no vote');
    seat.append(light);lights.set(name,light);
  }
  let last=null,offset=0,signature='';
  const format=value=>new Date(value).toLocaleString('en-AU',{timeZone:'Australia/Sydney',timeZoneName:'short'});
  function add(parent,tag,text,className){const node=document.createElement(tag);node.textContent=text;if(className)node.className=className;parent.append(node);return node;}
  function link(parent,title,url){if(!url?.startsWith('https://'))return;const node=add(parent,'a',title);node.href=url;node.target='_blank';node.rel='noopener noreferrer';}
  async function acknowledge(id,button){
    button.disabled=true;
    try{
      const response=await fetch('/api/board-research/alerts/'+encodeURIComponent(id)+'/acknowledge',{method:'POST'});
      if(!response.ok)throw Error();
      const state=await fetch('/api/meetings').then(result=>result.json());render(state);
    }catch{button.disabled=false;button.textContent='Could not save — retry acknowledgement';}
  }
  function renderResearch(research,agents){
    const nextSignature=JSON.stringify([research?.latest?.id,research?.running,research?.failure,research?.dailyReview,research?.alerts,agents?.humanActions,(research?.alerts||[]).map(item=>item.expiresAt>Date.now()+offset&&Date.now()+offset-item.lastCheckedAt<=90*60000),(agents?.humanActions||[]).map(item=>item.expiresAt>Date.now()+offset)]);
    if(nextSignature===signature)return;signature=nextSignature;attention.replaceChildren();
    if(!research){add(attention,'h3','Human attention');add(attention,'p','Research status unavailable.');return;}
    const active=research.alerts.filter(item=>item.status==='needs-review'&&!item.evidenceStale&&item.expiresAt>Date.now()+offset&&Date.now()+offset-item.lastCheckedAt<=90*60000);
    const urgent=(agents?.humanActions||[]).filter(item=>item.expiresAt>Date.now()+offset);
    attention.classList.toggle('needs-attention',active.length>0||urgent.length>0);
    urgentBanner.hidden=active.length+urgent.length===0;
    urgentBanner.textContent='HUMAN ATTENTION · '+urgent.length+' urgent review'+(urgent.length===1?'':'s')+' · '+active.length+' passed trade proposal'+(active.length===1?'':'s')+' · Review now';
    add(attention,'h3',active.length?'Human review needed · '+active.length+' passed proposal'+(active.length>1?'s':''):urgent.length?'URGENT · Human action requested':'No approved trade proposal needs attention');
    add(attention,'p','Urgent research alerts and passed trade recommendations are shown separately. Trading is OFF.');
    for(const item of urgent){
      const card=add(attention,'article','','attention-card');
      add(card,'h4','URGENT REVIEW · '+item.title);
      add(card,'p',item.agent+' · Raised '+format(item.raisedAt)+' · Source published '+format(item.publishedAt));
      add(card,'p','Why now · '+item.whyNow);add(card,'p','Requested human action · '+item.action);
      add(card,'p',item.status+' · Expires '+format(item.expiresAt));link(card,'Review source evidence',item.sourceUrl);
    }
    for(const item of active){
      const card=add(attention,'article','', 'attention-card');
      add(card,'h4',item.title);
      add(card,'p',item.ballot.yes+'/'+item.ballot.total+' YES · '+format(item.createdAt));
      add(card,'p',item.rationale);add(card,'p','Invalidation · '+item.invalidation);
      add(card,'p','Unverified · '+item.missing);add(card,'p',item.requestedAction);
      add(card,'p','Evidence '+format(item.evidenceAt)+' · Last check '+format(item.lastCheckedAt)+' · Valid until '+format(item.expiresAt));
      link(card,'Open price evidence',item.source);
      const button=add(card,'button','Mark reviewed — no trade');button.type='button';button.addEventListener('click',()=>acknowledge(item.id,button));
    }
    const daily=research.dailyReview;
    add(attention,'p','Daily deadline · '+format(research.deadlineAt)+' · '+(daily?daily.result:'Awaiting today’s completed table vote'), 'daily-mandate');
    if(daily?.late)add(attention,'p','Reviewed after the noon deadline. '+daily.reason);
    const details=add(attention,'details','');add(details,'summary','Hourly research · Sana, Elon and Dalio');
    add(details,'p',research.running?'Research workers are running now.':'Next research cycle '+format(research.nextResearchAt));
    if(research.failure)add(details,'p','Research error · '+research.failure);
    const report=research.latest;
    if(report){
      add(details,'p','Last completed '+format(report.finishedAt)+'. '+report.method);
      for(const agent of report.agents||[]){
        add(details,'h4',agent.name+' · '+agent.status);add(details,'p',agent.focus);
        add(details,'p','Google News query · '+agent.query);
        if(agent.error)add(details,'p',agent.error);
        for(const article of agent.articles.slice(0,4))link(details,article.title+' · '+format(article.publishedAt),article.url);
      }
      add(details,'p',report.limitation);
    }
    const history=add(attention,'details','');add(history,'summary','Recommendation history');
    for(const item of research.alerts.filter(item=>!active.includes(item)))add(history,'p',item.direction+' '+item.symbol+' · '+item.status+(item.evidenceStale?' · research check overdue':'')+' · '+(item.withdrawalReason||item.rationale));
  }
  function renderVotes(){
    const meeting=last?.current;
    const ballot=meeting?.ballots?.find(item=>item.id===meeting.activeBallotId);
    voting.replaceChildren();
    add(voting,'h3','Table voting');
    add(voting,'p','After case review · maximum five topics · one minute per topic · eight YES votes required · '+'LONG or SHORT with 0–100% subjective confidence; unavailable agents show no response');
    for(const [name,light] of lights){
      const choice=ballot?.votes.find(vote=>vote.name===name);
      light.classList.toggle('yes',choice?.yes===true);light.classList.toggle('no',choice?.yes===false);
      const label=name+' · '+(choice?choice.direction+' · '+choice.confidence+'% confidence · '+(choice.yes?'supports proposal':'opposes proposal')+' — '+choice.reason:'Waiting to vote');
      light.title=label;light.setAttribute('aria-label',label);
    }
    if(ballot){
      add(voting,'h4',ballot.topic);
      const seconds=Math.max(0,Math.ceil((ballot.closesAt-(Date.now()+offset))/1000));
      add(voting,'p',ballot.status==='voting'?(seconds?'Voting closes in '+seconds+'s':'Voting window closed · awaiting recorded result'):ballot.status.toUpperCase());
      add(voting,'p',ballot.votes.filter(vote=>vote.yes).length+' yes · '+ballot.votes.filter(vote=>!vote.yes).length+' no · '+(14-ballot.votes.length)+' waiting');
    }else add(voting,'p','No ballot open. Lights turn green for YES and red for NO when votes are cast.');
    const results=add(voting,'section','', 'vote-results');
    add(results,'h3','Topic votes & results');
    add(results,'p','Each proposal and its recorded outcome. Passing requests human review only; no trade is placed.');
    const ballots=meeting?.ballots||[];
    if(!ballots.length)add(results,'p','No topics have been put to a vote in this session yet. Proposals will appear here after the co-leads complete the case review.', 'vote-results-empty');
    else {
      const wrap=add(results,'div','', 'vote-results-scroll');
      const table=add(wrap,'table','');table.setAttribute('aria-label','Votes and outcome for each investment topic');
      const head=add(table,'thead',''),header=add(head,'tr','');
      for(const label of ['Topic / proposal','Long','Short','No response','Directional decision','Confidence','Proposal result']){const th=add(header,'th',label);th.scope='col';}
      const body=add(table,'tbody','');
      for(const result of ballots){
        const row=add(body,'tr','');
        const topic=add(row,'th',result.direction+' '+result.candidate.symbol);topic.scope='row';
        add(topic,'small',result.candidate.reason||result.topic);
        const yes=result.votes.filter(choice=>choice.direction==='LONG').length;
        const no=result.votes.filter(choice=>choice.direction==='SHORT').length;
        add(row,'td',String(yes),'vote-count-yes');add(row,'td',String(no),'vote-count-no');
        add(row,'td',String(Math.max(0,(result.electorate?.length||14)-yes-no)));
        add(row,'td',yes===no?(yes?'TIED':'PENDING'):yes>no?'LONG':'SHORT');
        add(row,'td',result.votes.length?Math.round(result.votes.reduce((sum,v)=>sum+(v.confidence||0),0)/result.votes.length)+'%':'—');
        const outcome=add(row,'td','');
        const labels={passed:'PASSED',rejected:'NOT PASSED',voting:'VOTING NOW',pending:'PENDING'};
        add(outcome,'span',labels[result.status]||'AWAITING RESULT','vote-outcome '+(Object.hasOwn(labels,result.status)?result.status:'pending'));
        add(outcome,'small',(result.requiredYes||8)+' votes supporting the proposed direction required');
        const individualRow=add(body,'tr',''),cell=add(individualRow,'td','');cell.colSpan=7;
        const detail=add(cell,'details','');detail.open=expandedVotes.has(result.id);
        detail.addEventListener('toggle',()=>{if(detail.isConnected){if(detail.open)expandedVotes.add(result.id);else expandedVotes.delete(result.id);}});
        add(detail,'summary','Individual directions, confidence and reasons');
        for(const vote of result.votes)add(detail,'p',vote.name+' · '+vote.direction+' · '+vote.confidence+'% — '+vote.reason);
        add(detail,'p','Confidence is self-assessed, not a measured probability of profit.');
      }
    }
  }
  function render(data){last=data;offset=(data.serverTime||Date.now())-Date.now();renderResearch(data.research,data.agents);renderVotes();}
  window.addEventListener('solar-meeting-state',event=>render(event.detail));
  window.addEventListener('solar-meeting-disconnected',()=>{add(voting,'p','Connection lost. Votes shown are the last received snapshot.');});
  fetch('/api/meetings').then(response=>response.json()).then(data=>{if(!last)render(data);}).catch(()=>renderResearch(null));
  setInterval(()=>{if(last)renderResearch(last.research,last.agents);if(last?.current?.phase?.id==='vote')renderVotes();},1000);
})();
