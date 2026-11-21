'use strict';
function officePhase(state,now) {
  if(!state)return 'offline';
  if(state.current?.status==='live')return 'meeting';
  if(now>=state.nextAt-60000&&now<state.nextAt+15000)return 'arriving';
  return 'office';
}
if(typeof module!=='undefined')module.exports={officePhase};
if(typeof document!=='undefined')(() => {
  const room=document.getElementById('meeting-room');
  if(!room)return;
  const panel=room.parentElement;
  panel.classList.add('office-enabled');
  const office=document.createElement('section');office.className='office-wing';
  office.innerHTML='<div class="office-heading"><div><h3>The analyst offices</h3><p>Animated simulation · status lights use verified runtime activity, not animation</p></div><strong class="office-clock"></strong></div><div class="office-grid"></div><div class="office-inspector" aria-live="polite"></div>';
  const groupLink=document.createElement('a');groupLink.href='/community.html';groupLink.className='agent-chat-button';groupLink.textContent='◉ GROUP CHAT';groupLink.style.textDecoration='none';groupLink.setAttribute('aria-label','Open shared group chat and research forum');office.querySelector('.office-heading').append(groupLink);
  const legend=document.createElement('div');legend.className='office-presence-legend';
  for(const [mode,label] of [['working','Working (verified)'],['error','Needs attention'],['idle','Idle'],['blocked','Primary task blocked']]){
    const item=document.createElement('span'),dot=document.createElement('i');dot.dataset.state=mode;
    item.append(dot,document.createTextNode(label));legend.append(item);
  }
  office.querySelector('.office-heading').after(legend);
  panel.insertBefore(office,room);
  const grid=office.querySelector('.office-grid'),inspector=office.querySelector('.office-inspector');
  const activityDialog=document.createElement('dialog');activityDialog.className='office-activity-dialog';
  const closeActivity=document.createElement('button');closeActivity.type='button';closeActivity.textContent='Close activity';
  closeActivity.addEventListener('click',()=>activityDialog.close());
  const chat=document.createElement('button');chat.type='button';chat.className='agent-chat-button';chat.textContent='CHAT';chat.addEventListener('click',()=>window.dispatchEvent(new CustomEvent('solar-private-chat',{detail:selected})));
  activityDialog.append(chat,closeActivity,inspector);document.body.append(activityDialog);
  const heading=office.querySelector('.office-clock');
  const overlay=document.createElement('div');overlay.className='office-transit';overlay.setAttribute('aria-hidden','true');panel.append(overlay);
  const seats=[...room.querySelectorAll('.board-seat')].filter(seat=>seat.querySelector('strong')?.textContent!=='Dimon');
  const cards=new Map();
  let presenceByName=new Map(),presenceUpdatedAt=0,presenceConnected=false;
  let state=null,offset=0,selected='Bobby',arrivalKey=null,animations=[],connected=false;
  function character(imageUrl){
    const worker=document.createElement('div');worker.className='office-character';
    const face=document.createElement('img');face.src=imageUrl;face.alt='';
    worker.append(face);
    for(const part of ['body','arm left','arm right','leg left','leg right']){
      const shape=document.createElement('span');shape.className='character-'+part;worker.append(shape);
    }
    return worker;
  }
  for(const [index,seat] of seats.entries()){
    const name=seat.querySelector('strong').textContent;
    const card=document.createElement('button');card.type='button';card.className='office-card';card.style.setProperty('--delay',(-index*1.3)+'s');
    card.setAttribute('aria-label','Inspect '+name+' office activity');
    const scene=document.createElement('div');scene.className='office-cubicle';
    scene.innerHTML='<span class="office-window"></span><span class="office-plant"></span><span class="office-monitor"><i></i><i></i><i></i></span><span class="office-desk"></span><span class="thinking-cloud">···</span>';
    const actor=character(seat.querySelector('img').src);
    const light=document.createElement('span');light.className='office-presence-light';light.dataset.state='error';
    light.title='Live status pending';light.setAttribute('role','img');light.setAttribute('aria-label',name+': live status pending');
    actor.append(light);scene.append(actor);
    const label=document.createElement('strong');label.textContent=name;
    const work=document.createElement('span');work.className='office-work';work.textContent='Waiting for server status';
    card.append(scene,label,work);card.addEventListener('click',()=>{selected=name;inspect();if(!activityDialog.open)activityDialog.showModal();});grid.append(card);
    cards.set(name,{card,work,seat,scene});
  }
  function textBlock(title,text){
    const section=document.createElement('div'),label=document.createElement('strong'),body=document.createElement('p');
    label.textContent=title;body.textContent=text;section.append(label,body);return section;
  }
  function inspect(){
    const presence=presenceByName.get(selected);
    const person=state?.office?.find(item=>item.name===selected);
    inspector.replaceChildren();
    for(const [name,{card}] of cards)card.setAttribute('aria-pressed',String(name===selected));
    if(!person){inspector.append(textBlock(selected,'Waiting for connected task information.'));return;}
    inspector.append(textBlock('LIVE STATUS · '+(presenceConnected&&presence?presence.state.toUpperCase():'CONNECTION LOST'),
      presenceConnected&&presence?(presence.reason+(presence.taskTitle?'\nPrimary task: '+presence.taskTitle:'')+(presence.fix?'\nNext action: '+presence.fix:'')+'\nVerified: '+new Date(presence.observedAt).toLocaleString()):'No current status. Reconnect the local Luna Desk backend; do not trust the last animation.'));
    inspector.append(textBlock(person.name+' · '+person.role,connected?person.activity:'Connection lost. The information below is the last received snapshot.'));
    const agent=state?.agents?.agents?.find(item=>item.name===selected);
    if(agent){
      for(const task of (state?.agents?.workQueue||[]).filter(t=>t.owner===selected&&t.status!=='completed'))inspector.append(textBlock('Assigned work · '+task.status,task.objective+'\nRequired: '+task.acceptance+(task.nextAction?'\nNext: '+task.nextAction:'')+(task.blocker?'\nBlocked: '+task.blocker:'')));
      inspector.append(textBlock('Local AI activity',agent.status+(agent.lastError?' · '+agent.lastError:'')));
      if(agent.latest){
        inspector.append(textBlock('Latest public analysis',agent.latest.text));
        inspector.append(textBlock('Reflection and correction',agent.latest.reflection+'\n'+agent.latest.changedMind));
        inspector.append(textBlock('Forward research plan',agent.latest.nextCheck));
      }
    }
    inspector.append(textBlock('Assigned work',person.assignments.map(task=>task.title+' · '+task.status+'\n'+task.nextStep).join('\n\n')||'No individual assignment is currently recorded.'));
    inspector.append(textBlock(person.reasoning.label+(person.reasoning.at?' · '+new Date(person.reasoning.at).toLocaleString('en-AU',{timeZone:'Australia/Sydney'}):''),person.reasoning.text));
    inspector.append(textBlock('Animation status','Character animation is illustrative. Live model work is reported separately above; recorded analysis is not private model thought.'));
    const link=document.createElement('button');link.type='button';link.textContent='Open '+selected+' profile';
    link.addEventListener('click',()=>{activityDialog.close();window.dispatchEvent(new CustomEvent('solar-open-profile',{detail:selected}));});inspector.append(link);
  }
  function clearTransit(){animations.forEach(animation=>animation.cancel());animations=[];overlay.replaceChildren();arrivalKey=null;panel.classList.remove('boardroom-arrival');}
  function beginArrival(now){
    clearTransit();arrivalKey=state.nextAt;
    // No motorbike simulation or misleading work animation. The boardroom seats
    // illuminate in a staggered cinematic arrival, entirely decorative.
    panel.classList.add('boardroom-arrival');
  }
  function tick(){
    const now=Date.now()+offset,mode=connected?officePhase(state,now):'offline';
    panel.dataset.officeMode=mode;
    const seconds=state?Math.max(0,Math.ceil((state.nextAt-now)/1000)):0;
    heading.textContent=mode==='arriving'?'Boardroom arrival · '+seconds+' seconds':mode==='meeting'?'Meeting in progress':mode==='offline'?'Connection unavailable':'Next meeting in '+Math.floor(seconds/60)+'m '+seconds%60+'s';
    if(mode==='arriving'){
      if(arrivalKey!==state.nextAt)beginArrival(now);
      panel.classList.toggle('arrival-seated',now>=state.nextAt-18000);
    }else{
      if(arrivalKey!==null)clearTransit();
      panel.classList.remove('arrival-seated');
    }
    if(mode==='office'||mode==='arriving'){
      for(const {seat} of cards.values())seat.querySelector('.seat-presence').textContent=mode==='office'?'At office':panel.classList.contains('arrival-seated')?'Seated for next meeting':'On the way';
      document.getElementById('meeting-attendance').textContent=mode==='office'?'Office simulation · attendance will be recorded when the next meeting opens':'Arrival simulation · roll call at the start of the meeting';
    }
  }
  function receive(data){
    state=data;connected=true;offset=(data.serverTime||Date.now())-Date.now();
    for(const person of data.office||[]){const entry=cards.get(person.name);if(entry)entry.work.textContent=person.activity;}
    tick();inspect();
  }
  function paintPresence(items,ok){
    presenceConnected=ok;presenceByName=new Map(ok?items.map(item=>[item.name,item]):[]);
    for(const [name,{scene,card}] of cards){
      const status=presenceByName.get(name),light=scene.querySelector('.office-presence-light');
      const value=status?.state||'error';
      light.dataset.state=value;
      light.title=status?`${name}: ${value.toUpperCase()} — ${status.reason}${status.fix?' · Fix: '+status.fix:''}`:`${name}: Cannot verify status — reconnect Luna Desk`;
      light.setAttribute('aria-label',light.title);
      card.dataset.presence=value;
    }
    if(activityDialog.open)inspect();
  }
  let pollingPresence=false;
  async function refreshPresence(){
    if(pollingPresence)return;
    pollingPresence=true;
    try{
      const response=await fetch('/api/agent-presence',{cache:'no-store',signal:AbortSignal.timeout(6000)});
      if(!response.ok)throw Error('Status HTTP '+response.status);
      const state=await response.json();
      if(!Number.isFinite(state.generatedAt)||Date.now()-state.generatedAt>15000||!Array.isArray(state.agents))throw Error('Stale status response');
      presenceUpdatedAt=Date.now();paintPresence(state.agents,true);
    }catch{paintPresence([],false);}
    finally{pollingPresence=false;}
  }
  window.addEventListener('solar-meeting-state',event=>receive(event.detail));
  window.addEventListener('solar-meeting-disconnected',()=>{connected=false;tick();inspect();});
  window.addEventListener('resize',()=>{if(arrivalKey!==null)clearTransit();tick();});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
  fetch('/api/meetings').then(response=>{if(!response.ok)throw Error();return response.json();}).then(data=>{if(!state)receive(data);}).catch(()=>{if(!state){connected=false;tick();}});
  setInterval(tick,1000);
  setInterval(()=>{if(Date.now()-presenceUpdatedAt>15000)paintPresence([],false);void refreshPresence();},5000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshPresence();});
  void refreshPresence();tick();inspect();
})();
