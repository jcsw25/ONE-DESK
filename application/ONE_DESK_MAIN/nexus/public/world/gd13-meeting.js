'use strict';
// The presentation is a read-only view of the existing committee and paper journal.
(function(root){
 const seated=x=>!!(x?.meeting?.running&&x.meeting.id&&x.seats?.some(a=>a.room==='hq'&&a.attendance==='arrived'&&a.evidence===x.meeting.id&&x.meeting.participants.includes(a.id)));
 const display=n=>({Chairman:'Bobby',Dimon:'G-Dragon',Victor:'Kyle',Eva:'Minnie'})[n]||n;
 const idFor=n=>{const key=String(n||'').trim().toLowerCase();return ({bobby:'chairman','g-dragon':'dimon',kyle:'victor',minnie:'eva'})[key]||key.replaceAll(' ','-');};
 const stage=r=>r?.status==='complete'||r?.status==='needs-review'?5:({preflight:0,independent:1,adversarial:2,'risk-challenge':3,'cross-examination':3,'right-of-reply':3,'ceo-review':4,'cio-synthesis':4,decision:5}[r?.phase]??-1);
 const paperFor=(rows,id)=>id?rows.filter(t=>t.meeting===id):[];
 function create({scene,request,close,dialog,notify}){
  const $=id=>document.getElementById(id),host=$('gd13-meeting'),world=$('world'),toggle=$('gd13-board-toggle');
  let current=null,active=false,suppressed=null,loading=false,record=null,orders=[],lastPoll=0,fetchError='',latest=null,epoch=0,revisionPending=false;
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;};
  const panels={};
  for(const [key,title] of [['brief','03 / Research brief'],['discussion','05 / Live progress & transcript'],['votes','04 / Participants & votes'],['conclusion','06 / Committee conclusion'],['execution','Execution log & position']]){const box=el('article','gd13-panel gd13-'+key),header=el('h2','',title),body=el('div','gd13-panel-body');box.append(header,body);host.append(box);panels[key]=body;}
  const heading=el('div','gd13-heading');host.prepend(heading);const leave=el('button','','Return to HQ');leave.type='button';leave.onclick=()=>{suppressed=current;deactivate();};const label=el('div');heading.append(label,leave);
  function deactivate(){active=false;host.hidden=true;world.classList.remove('gd13-live');scene.setMeetingFocus(false);toggle.textContent='Live meeting';}
  function activate(){if(active||scene.room!=='hq')return;active=true;world.classList.add('gd13-live');host.hidden=false;scene.setMeetingFocus(true);toggle.textContent='Return to HQ';if(dialog.open&&dialog.dataset.mode==='hq-board')close();render();}
  toggle.onclick=()=>{if(active){suppressed=current;deactivate();}else if(latest?.meeting?.id&&scene.room==='hq'){suppressed=null;activate();}else notify('Enter Headquarters to view the live boardroom.');};
  const txt=(key,val)=>{const row=el('div','gd13-fact');row.append(el('small','',key),el('div','',val??'Not recorded'));return row;};
  function render(){if(!active||!latest)return;const m=latest.meeting,r=record?.id===m.id?record:null,a=r?.agenda||{},d=r?.decision;
   label.replaceChildren(el('h1','','Hourly Meeting — Investment Committee'),el('p','',`${m.id} · ${m.running?'LIVE':m.status} · ${m.phase||'Awaiting phase'}`));
   panels.brief.replaceChildren(el('small','','INVESTMENT QUESTION'),el('h3','',a.question||m.title||'Awaiting research brief'),txt('Instrument',r?.researchInstrument?.symbol||a.symbol),...(r?.researchInstrument?[txt('Board paper support',r.researchInstrument.paperSupported?'Supported instrument · Owner approval required':'Research only · paper execution unavailable'),...(r.researchInstrument.coverageIssue?[txt('JARVIS coverage request',r.researchInstrument.coverageIssue)]:[])]:[]),txt('Catalyst',a.catalyst),txt('Horizon',a.horizon),txt('Owner directive',r?.directive),...(fetchError?[el('p','gd13-warning',fetchError)]:[]));
   const oldLog=panels.discussion.querySelector('.gd13-log'),wasBottom=!oldLog||oldLog.scrollHeight-oldLog.scrollTop-oldLog.clientHeight<45,scroll=oldLog?.scrollTop||0;
   const steps=el('div','gd13-progress');['Intake','Research','Discussion','Challenge','Vote','Conclusion'].forEach((s,i)=>{const n=el('div',i<stage(r)?'done':i===stage(r)?'active':'');n.append(el('b','',i<stage(r)?'✓':i+1),el('small','',s));steps.append(n);});
   const log=el('div','gd13-log');const complete=r?[...(r.turns||[]),...(r.rebuttals||[]),...(r.closingRevisions||[])].filter(t=>t.status==='complete'&&t.text).sort((a,b)=>(a.order??a.index??0)-(b.order??b.index??0)).map(t=>({by:t.name||t.agent,at:t.completedAt,text:t.text,receipt:t.messageId||t.replySha256})):[];for(const t of complete.length?complete:(m.remarks||[])){const entry=el('article','gd13-remark'),head=el('div');if(t.receipt)entry.dataset.receipt=t.receipt;entry.dataset.actor=idFor(t.by);head.append(el('strong','',display(t.by)),el('time','',t.at?new Date(t.at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):''));entry.append(head,el('p','',t.text));log.append(entry);}
   if(m.draft?.text){const e=el('article','gd13-remark gd13-draft');e.append(el('strong','',display(m.draft.by)+' · live draft (not final)'),el('p','',m.draft.text));log.append(e);}
   if(!log.childNodes.length)log.append(el('p','gd13-muted','Waiting for a published response.'));
   panels.discussion.replaceChildren(steps,el('small','',`${m.count||0} published remarks${m.speaker?' · '+display(m.speaker)+' speaking':''}`),log);log.scrollTop=wasBottom?log.scrollHeight:scroll;
   const participants=r?.participants||m.participants||[];panels.votes.replaceChildren();for(const n of participants){const id=idFor(n),actor=latest.seats.find(x=>x.id===id),turn=(r?.turns||[]).find(t=>idFor(t.name||t.agent)===id),v=turn?.status==='complete'?turn.vote:null;const line=el('div','gd13-vote'),im=el('img');im.src=actor?.avatar||'/agent-avatars/'+id+'.webp';im.alt='';const who=el('div');who.append(el('strong','',actor?.name||display(n)),el('small','',actor?.role||''),el('small','',actor?.attendance==='arrived'?'Seated':actor?.attendance==='invited'?'Walking to table':'Not seated'));line.append(im,who,el('span','gd13-ballot',v?`${v.direction} · ${v.confidence??'—'}%`:turn?.status||'Awaiting'));panels.votes.append(line);}
   panels.conclusion.replaceChildren(el('small','','RESEARCH ONLY · execution separately authorized'),el('h3','',d?.stance?`${d.stance} ${r?.researchInstrument?.symbol||d.market||a.symbol||''}`:'Awaiting committee conclusion'),txt('Rationale',d?.ceoRationale||d?.voteReason||d?.reason),txt('Countercase',d?.countercase),txt('Invalidation',d?.invalidation),txt('Risk',d?.risk?.riskStatus),txt('Missing inputs',(d?.risk?.missingInputs||r?.inputs?.missingInputs||[]).join(' · ')||null));const metrics=el('div','gd13-metrics');for(const [k,v] of [['Conviction',d?.confidencePct],['Agreement',d?.agreementPct],['Additional leverage',d?.proposedLeveragePct]])metrics.append(txt(k,Number.isFinite(v)?v+'%':null));panels.conclusion.append(metrics);
   if(r?.status==='needs-review'&&d?.stance==='INCOMPLETE'){
    const invalid=(r.turns||[]).filter(t=>!t.vote);
    for(const turn of invalid){const issue=turn.review?.issue||turn.error||'No valid recorded ballot';panels.conclusion.append(txt(display(turn.name),String(issue).replace(/\bVictor\b/g,'Kyle').replace(/\bDimon\b/g,'G-Dragon')));}
    const last=r.turns?.at(-1);
    if(r.localRecovery&&!r.paperMandate&&!r.closingRevisions?.length&&invalid.length===1&&invalid[0]===last&&last.name==='Dimon'&&last.review?.issue){
     const revise=el('button','',revisionPending?'G-Dragon is reviewing…':'Request an independent CEO closing remark');
     revise.disabled=revisionPending;
     revise.onclick=async()=>{if(revisionPending||!confirm('Run one additional research turn on this PC for G-Dragon?'))return;revisionPending=true;render();
      try{await request('/api/governance/gd11-local-board/close',{id:r.id,approval:'ONE LOCAL CEO REVISION'});lastPoll=0;await poll(r.id);}
      catch(e){notify(e.message);}finally{revisionPending=false;render();}
     };panels.conclusion.append(revise);
    }
   }
   panels.execution.replaceChildren(el('small','','Recorded prospective paper orders'));if(!orders.length)panels.execution.append(el('p','gd13-muted','No linked paper order available. A research vote is not authorization.'));for(const o of orders){panels.execution.append(el('h3','',`${o.symbol} / ${o.side} · ${o.status}`));const fields=el('div','gd13-metrics');for(const [k,v] of [['Entry',o.entry],['Take profit',o.target],['Stop loss',o.stop],['Size USD',o.size],['Net USD',o.net],['Exit',o.exit],['Price source',o.source],['Quantity',o.quantity],['Order ID',o.id]])fields.append(txt(k,v));panels.execution.append(fields);}
  }
  async function poll(id){if(loading||Date.now()-lastPoll<1500)return;loading=true;lastPoll=Date.now();const ticket=epoch;try{const [r,g]=await Promise.all([request('/api/investment-committee-v60/meeting/'+encodeURIComponent(id)),request('/api/world/gallery')]);if(ticket!==epoch)return;if(r.id!==id)throw Error('Meeting identity mismatch');record=r;orders=paperFor(g.rows||[],id);fetchError='';}catch(e){if(ticket===epoch)fetchError='Meeting details unavailable: '+e.message;}finally{loading=false;if(ticket===epoch)render();}}
  function update(x){latest=x;const id=x?.meeting?.id;if(id!==current){current=id;epoch++;record=null;orders=[];lastPoll=0;fetchError='';suppressed=null;deactivate();}toggle.hidden=!(id&&scene.room==='hq');if(scene.room!=='hq'){if(active)deactivate();return;}if(x.player?.created&&seated(x)&&suppressed!==id)activate();if(active){render();void poll(id);}}
  return {update,get active(){return active;}};
 }
 const api={create,seated,display,idFor,stage,paperFor};if(typeof module!=='undefined')module.exports=api;else root.GD13Meeting=api;
})(typeof window!=='undefined'?window:globalThis);
