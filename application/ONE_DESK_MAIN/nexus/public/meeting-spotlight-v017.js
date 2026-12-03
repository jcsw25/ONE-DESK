/* OD-MINI-017 — additive meeting spotlight. Never creates model requests or inferred speech. */
'use strict';
((root)=>{
 const clean=(value,max=180)=>String(value??'').replace(/\s+/g,' ').trim().slice(0,max);
 const present=(status,meeting,index)=>{
  const prepared=Array.isArray(status?.agenda)?status.agenda:[];
  const nextId=status?.pipeline?.next;
  const proposed=nextId?prepared.find(item=>item.id===nextId):null;
  const topic=proposed
   ?`${clean(proposed.symbol,18)} · ${clean(proposed.question,140)}`
   :nextId?`Approved dossier ${clean(nextId,50)} — title unavailable`:'No approved research dossier queued';
  const topicMeta=nextId?'Approved research dossier · automatic agenda selection':
   'Automatic hour skips when the approved queue is empty';
  const turns=Array.isArray(meeting?.turns)?meeting.turns:[];
  const archived=!!meeting&&meeting.status!=='running';
  // The original inspector decides which historical turn is selected. Only completed
  // or publicly emitted draft text may be displayed. No paraphrase or imagined words.
  const chosen=Number.isInteger(index)&&index>=0?turns[index]:turns.at(-1);
  const visible=chosen?.status==='complete'?clean(chosen.text,230)
   :chosen?.status==='running'?clean(chosen.draftText,230):'';
  const provisional=chosen?.status==='running';
  const phase=clean(meeting?.phase||'awaiting',60).replace(/-/g,' ');
  const completed=turns.filter(t=>t.status==='complete').length;
  const count=meeting?.participants?.length||0;
  const stage=!status?.enabled?'Schedule paused · Owner approval required':
   status.running?`Live meeting · ${phase} · ${completed}/${count} authenticated replies`:
   archived?`Recorded meeting · ${meeting.status} · ${completed}/${count} replies`:
   nextId?'Approved dossier ready · awaiting next authorised hourly slot':
   'Awaiting an approved research dossier';
  return {topic,topicMeta,stage,phase,speaker:visible?clean(chosen?.name,90):'',
    speech:visible,provisional,archived,active:meeting?.status==='running'&&!!visible,
    progress:count?`${completed}/${count} recorded replies`:'No meeting turns recorded',
    next:status?.enabled?(status?.nextLocal||status?.nextAt||'Next slot unknown'):'Hourly schedule paused',
    scheduled:!!status?.enabled,meetingId:meeting?.id||null,turnIndex:turns.indexOf(chosen)};
 };
 if(typeof module!=='undefined'&&module.exports)module.exports={present};
 if(typeof document==='undefined')return;
 const ready=()=>{
  const $=id=>document.getElementById(id),chamber=document.querySelector('.hc-chamber'),orbit=$('vOrbit'),controls=document.querySelector('.v60-controls');
  if(!chamber||!orbit||!controls)return;
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;};
  const pulse=el('section','v017-research-pulse hc-panel');pulse.setAttribute('aria-label','Observed hourly research loop');
  const heading=el('div','v017-pulse-head');heading.append(el('strong','','RESEARCH LOOP · SOURCE-BACKED'),el('span','','No additional paid model calls'));
  const grid=el('div','v017-pulse-grid');
  const topic=el('div','v017-pulse-topic'),tpTitle=el('small','','NEXT RECOMMENDED TOPIC'),tpValue=el('strong','','Reading approved research queue…'),tpMeta=el('span','','Awaiting queue status');topic.append(tpTitle,tpValue,tpMeta);
  const progress=el('div','v017-pulse-state'),pgTitle=el('small','','MEETING CYCLE'),pgValue=el('strong','','Awaiting committee state'),pgMeta=el('span','','No unverified activity is presented as live');progress.append(pgTitle,pgValue,pgMeta);
  grid.append(topic,progress);pulse.append(heading,grid);controls.insertAdjacentElement('afterend',pulse);
  const ctl=el('button','v017-speech-toggle','Speech bubbles: ON');ctl.id='v017SpeechToggle';ctl.type='button';ctl.setAttribute('aria-pressed','true');ctl.setAttribute('aria-label','Toggle source-backed meeting speech bubbles');
  const transcriptOnly=!!$('liveTranscript');
  if(!transcriptOnly)chamber.querySelector('.hc-chamber-top')?.append(ctl);
  const bubble=el('aside','v017-speech');bubble.id='v017Speech';bubble.hidden=true;bubble.setAttribute('aria-label','Source-backed speaker excerpt');
  const badge=el('span','v017-speech-status'),name=el('strong','v017-speech-name'),words=el('p','v017-speech-text');bubble.append(badge,name,words);if(!transcriptOnly)orbit.append(bubble);
  let enabled=!transcriptOnly,last=null,selectedSeat=null,lastSignature='';
  function position(){if(bubble.hidden||!selectedSeat)return;
   const br=orbit.getBoundingClientRect(),r=selectedSeat.getBoundingClientRect();
   const x=Math.max(110,Math.min(br.width-110,r.left+r.width/2-br.left));
   const y=r.top+r.height/2-br.top;
   const below=y<105;
   bubble.dataset.placement=below?'below':'above';bubble.style.left=x+'px';bubble.style.top=(y+(below?31:-28))+'px';
  }
  const clearSeat=()=>{orbit.querySelectorAll('.hc-seat.v017-speaking').forEach(n=>n.classList.remove('v017-speaking'));selectedSeat=null;};
  function paint(state){last=state;const {topic:recommendation,topicMeta,stage,progress:recorded,meetingId,speaker,speech,archived,provisional,turnIndex}=state;
   tpValue.textContent=recommendation;tpMeta.textContent=topicMeta;pgValue.textContent=stage;pgMeta.textContent=recorded+(meetingId?' · '+String(meetingId).slice(-12):'');
   clearSeat();if(!enabled||!speech){bubble.hidden=true;return;}
   const signature=[speaker,speech,meetingId,turnIndex,archived,provisional].join('|');
   if(signature!==lastSignature){name.textContent=speaker;words.textContent=speech;
    badge.textContent=archived?'ARCHIVED RECORD':provisional?'LIVE DRAFT · UNVERIFIED':'VERIFIED HERMES REPLY';lastSignature=signature;}
   const seats=orbit.querySelectorAll('.hc-seat');
   const selected=[...seats].find(s=>s.querySelector('strong')?.textContent===speaker);
   if(!selected){bubble.hidden=true;return;}
   selectedSeat=selected;selected.classList.add('v017-speaking');
   bubble.dataset.live=String(!archived);bubble.hidden=false;position();
  }
  ctl.addEventListener('click',()=>{enabled=!enabled;ctl.setAttribute('aria-pressed',String(enabled));ctl.textContent='Speech bubbles: '+(enabled?'ON':'OFF');if(last)paint(last);});
  document.addEventListener('od:committee-v60-observed',e=>{try{paint(present(e.detail?.status,e.detail?.meeting,e.detail?.index));}catch(err){console.warn('Meeting spotlight unavailable',err);}});
  root.addEventListener('resize',position);
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})(typeof window==='undefined'?undefined:window);
