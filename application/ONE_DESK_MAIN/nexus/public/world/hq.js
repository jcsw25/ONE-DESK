'use strict';
window.WorldHeadquarters = function({panel,box,button,el,field,row,card,line,select,api,request,close,dialog,state,scene,go,refresh,social,link,journal}){
  const $=id=>document.getElementById(id);
  let wishSerial=0, wishesAt=0, wishBusy=false, wishLoading=false, boardForm=null, boardSaving=false;
  function visit(){if(scene.room!=='hq')go({room:'hq',x:652,y:195});}
  function watch(){close();go({room:'hq',x:652,y:201});return social().select('board');}
  function updateLive(m){
    const live=$('hq-live');if(!live)return;
    const names=state().seats.filter(a=>a.attendance);
    const details=[m.title,m.error||m.direction&&'G-Dragon · '+m.direction].filter(Boolean).join('\n');
    const key=JSON.stringify([m.id,m.running,m.status,m.speaker,m.count,details,names.map(a=>[a.id,a.attendance])]);
    if(live.dataset.key===key)return;live.dataset.key=key;
    live.replaceChildren(card(m.running?'Meeting in progress':m.id?'Latest meeting':'Meeting table available',details||'Start a research debate or watch an existing session here.'));
    if(m.id)live.append(line([m.status,m.count+' published remarks',m.speaker&&m.speaker+' has the floor'].filter(Boolean).join(' · ')));
    if(names.length)live.append(line(names.map(a=>a.name+(a.attendance==='arrived'?' · seated':' · on the way')).join('   ')));
  }
  async function meeting(initialTopic=''){
    if(!state()?.player.created)return;
    visit();const target=panel('ONE DESK HQ','Boardroom','hq-board'),live=el('section');live.id='hq-live';
    target.append(live,button('Watch board floor',watch,'primary'));updateLive(state().meeting);
    if(state().meeting.running)return;
    const auth=await request('/api/governance/gd8/session');if(box()!==target)return;
    const topic=el('textarea');topic.maxLength=900;topic.rows=3;topic.placeholder='What business, industry or market question should the board research?';
    let remembered;try{remembered=JSON.parse(sessionStorage.getItem('hq-board-draft')||'null');}catch{}
    topic.value=initialTopic||remembered?.topic||'';let req=initialTopic?crypto.randomUUID():remembered?.id||crypto.randomUUID();
    if(initialTopic)saveDraft();
    function saveDraft(){sessionStorage.setItem('hq-board-draft',JSON.stringify({topic:topic.value,id:req}));}
    topic.oninput=()=>{req=crypto.randomUUID();saveDraft();};
    target.append(field('Meeting topic',topic),line('Bobby chairs the debate. Eight members and two rebuttals can use up to ten Hermes requests. This meeting is research only.'));
    const secret=el('input');secret.type='password';secret.autocomplete='off';
    if(!auth.unlocked)target.append(field('Local Owner token',secret),line('Unlock once on this browser to convene research meetings.'));
    const feedback=el('p','inline-feedback');feedback.setAttribute('role','status');
    const start=button('Convene one research meeting',async()=>{
      if(boardSaving)return;
      const subject=topic.value.trim();
      if(subject.length<3){feedback.textContent='Enter a meeting topic of at least three characters.';topic.focus();return;}
      if(!auth.unlocked&&!secret.value.trim()){feedback.textContent='Enter the local Owner token to unlock this meeting.';secret.focus();return;}
      boardSaving=true;start.disabled=true;saveDraft();
      try{
        if(!auth.unlocked){const res=await fetch('/api/governance/gd8/session',{method:'POST',headers:{Authorization:'Bearer '+secret.value.trim()}});secret.value='';if(!res.ok)throw Error('The Owner token was declined. Use the token for this running installation.');auth.unlocked=true;}
        feedback.textContent='Requesting the board…';
        const result=await request('/api/governance/gd11-world-meeting',{topic:subject,request:req,approval:'CONVENE ONE RESEARCH DEBATE'});
        if(!result.id)throw Error('The committee did not return a meeting ID.');
        sessionStorage.removeItem('hq-board-draft');await refresh();if(box()===target)await watch();
      }catch(e){feedback.textContent=e.message;}finally{boardSaving=false;start.disabled=false;}
    },'primary');
    target.append(start,feedback);boardForm=target;
  }
  async function marketNotices(){
    visit();const target=panel('ONE DESK HQ','Office message board','market-notices');
    const auth=await request('/api/governance/gd8/session');if(box()!==target)return;
    if(!auth.unlocked){
     const token=el('input');token.type='password';const status=line('');
     target.append(field('Local Owner token',token),button('Unlock office board',async()=>{const res=await fetch('/api/governance/gd8/session',{method:'POST',headers:{Authorization:'Bearer '+token.value.trim()}});token.value='';if(res.ok)await marketNotices();else status.textContent='Owner access was declined.';}),status);
     return;
    }
    const d=await request('/api/governance/gd112-room',{op:'market-notices'});if(box()!==target)return;
    target.append(line('Meeting subjects with missing paper-market coverage or a recorded order issue.'),button('Refresh notices',marketNotices));
    if(!d.items.length)target.append(line('No market coverage notices have been recorded.'));
    for(const n of d.items)target.append(card(n.subject,[n.agent,new Date(n.at).toLocaleString(),n.symbol,n.reason].filter(Boolean).join(' · ')));
  }
  async function wishes(){
    const target=panel('ONE DESK HQ','Ideas Studio','hq-wishes'),wall=el('div','wish-wall');wall.id='idea-board';
    const intro=line('Colleagues post improvements they want for the town. Each card carries the author and the source of their reply.');
    const contributors=select([]);target.append(intro,wall,field('Invite a suggestion from',contributors));
    const note=el('p','inline-feedback');note.setAttribute('role','status');
    const ask=button('Ask for one public suggestion',async()=>{
      if(wishBusy||!contributors.value)return;wishBusy=true;ask.disabled=true;note.textContent='Requesting one Hermes reply…';
      try{const a=contributors.value;const pending=JSON.parse(sessionStorage.getItem('hq-wish-request')||'null');const id=pending?.actor===a?pending.id:crypto.randomUUID();sessionStorage.setItem('hq-wish-request',JSON.stringify({id,actor:a}));
        await api('wishes',{actor:a,request:id,approval:'ASK ONE PUBLIC WORLD WISH'});sessionStorage.removeItem('hq-wish-request');note.textContent='Request received. The board updates when the agent finishes.';await load();
      }catch(e){note.textContent=e.message;}finally{wishBusy=false;ask.disabled=false;}
    },'primary');
    target.append(line('Asking requests one Hermes reply. A colleague may pass.'),row(ask,button('Refresh board',()=>load())),button('Set up recurring local suggestions',journal),note);
    const ticket=++wishSerial;
    async function load(){
      const d=await api('wishes');if(box()!==target||ticket!==wishSerial)return;wishesAt=Date.now();
      if(!contributors.options.length)contributors.replaceChildren(...d.authors.map(a=>new Option(a.name,a.id)));
      const sig=JSON.stringify(d.items);if(wall.dataset.value===sig)return;wall.dataset.value=sig;wall.replaceChildren();
      if(!d.items.length){wall.append(card('No wishes posted yet','Invite a colleague below, or authorize recurring local suggestions in the World journal.'));return;}
      for(const item of d.items){const name=state().seats.find(s=>s.id===item.actor)?.name||item.actor;
        const note=card(item.state==='posted'?item.title:name,item.state==='posted'?item.detail:item.error||({asking:'Waiting for the agent',declined:'The agent passed on this request.'}[item.state]||item.state));
        note.append(el('small','wish-author',name+' · '+(item.provider||item.state)+' · '+new Date(item.at).toLocaleString()));
        if(item.state==='posted'){const details=el('details');details.append(el('summary','','View receipt'),el('code','',item.receipt));note.append(details);}wall.append(note);}
    }
    target.refreshWishes=load;await load();
  }
  async function hale(){
    const target=panel('Private oversight','Officer Hale','officer');target.append(line('Hale uses his dedicated Officer credential. Messages and monitoring stay inside his private station.'));
    const d=await request('/api/gd10/officer/station');if(box()!==target)return;
    if(d.state!=='ready'){target.append(card('Station offline',d.message||'Start Officer Hale from the extracted application.'),button('Reconnect',hale));return;}
    const url=new URL(d.url);if(url.protocol!=='http:'||url.hostname!=='127.0.0.1'||url.username||url.password)throw Error('Unexpected Officer station address.');
    const frame=el('iframe','officer-frame');frame.title='Officer Hale private station';frame.src=url.href;target.append(frame,link('Open private station in a separate window',url.href,'_blank'));
  }
  function update(s){
    if(dialog()==='hq-board')updateLive(s.meeting);
    if(dialog()==='hq-wishes'&&Date.now()-wishesAt>3000&&!wishLoading&&box().refreshWishes){
      wishLoading=true;box().refreshWishes().catch(()=>{}).finally(()=>{wishLoading=false;});
    }
  }
  return {meeting,wishes,hale,marketNotices,update};
};

