'use strict';
// Messaging is an inbox UI for the existing real local private-chat backend.
// No synthetic transcripts, agent availability, file upload, or broker actions.
(() => {
  const $ = id => document.getElementById(id);
  const list = $('msgContactList'), log = $('msgMessages'), form = $('msgForm');
  const input = $('msgText'), sendButton = $('msgSend'), stopButton = $('msgStop');
  const activity = $('msgActivity'), statusBadge = $('msgModelState');
  const search = $('msgSearch');
  let agents = [], selected = null, modelReady = false, active = null, viewVersion = 0;
  let conversationFetch = null, modelProbe = 0;
  const names = new Set();
  const dateString = at => at ? new Date(at).toLocaleDateString('en-AU', { day:'numeric', month:'short', year:'numeric' }) : '';
  const timeString = at => at ? new Date(at).toLocaleTimeString('en-AU', {hour:'numeric', minute:'2-digit'}) : '';
  function node(tag, className, value) {
    const el = document.createElement(tag);
    if(className) el.className = className;
    if(value !== undefined && value !== null) el.textContent = String(value);
    return el;
  }
  function note(message, error = false) {
    activity.textContent = message;
    activity.dataset.error = String(error);
  }
  function avatar(name, size = '') {
    const a = node('span', 'msg-avatar'+(size ? ' msg-avatar-'+size : ''), (name || '✧').slice(0,2).toUpperCase());
    a.dataset.tone = String(Math.max(0, [...name].reduce((sum,ch)=>sum+ch.charCodeAt(0),0)) % 4);
    a.setAttribute('aria-hidden','true');
    return a;
  }
  function sortAgents() {
    return [...agents].sort((a,b)=>(b.lastAt||0)-(a.lastAt||0)||a.name.localeCompare(b.name));
  }
  function renderContacts() {
    const phrase = search.value.trim().toLocaleLowerCase();
    const result = sortAgents().filter(a=>(a.name+' '+a.role).toLocaleLowerCase().includes(phrase));
    list.replaceChildren();
    $('msgCount').textContent = agents.length ? String(agents.length) : '';
    if(!result.length) {
      const label = agents.length ? 'No agents match your search.' : 'Agent list unavailable. Reload the page to retry.';
      list.append(node('p','msg-empty-hint', label));
      return;
    }
    for(const a of result) {
      const button = node('button','msg-contact');
      button.type = 'button';
      button.setAttribute('aria-current',String(a.name===selected));
      button.setAttribute('aria-label','Open conversation with '+a.name+', '+a.role);
      button.append(avatar(a.name));
      const column = node('div','msg-contact-copy');
      const top = node('div','msg-contact-main');
      top.append(node('span','msg-contact-name',a.name));
      if(a.lastAt) top.append(node('time','msg-contact-time',timeString(a.lastAt)));
      column.append(top,node('p','msg-contact-role',a.role));
      const preview = a.lastPreview ? (a.lastRole==='user'?'You: ':'')+a.lastPreview : 'Start a private conversation';
      column.append(node('p','msg-contact-preview',preview));
      button.append(column);
      button.addEventListener('click',()=>select(a.name));
      list.append(button);
    }
  }
  function greet(name) {
    const wrap = node('div','msg-welcome');
    wrap.append(node('span','', '✧'), node('h3','', 'Start a conversation with '+name),
      node('p','', 'Discuss their research, ask a follow-up or challenge an idea. Your chat with this fictional Luna Desk specialist will be saved locally and kept separate from other agents.'));
    return wrap;
  }
  function scrollDown() { log.scrollTop = log.scrollHeight; }
  function addBubble(role, text, at, {status, sources, research} = {}) {
    const bubble = node('article','msg-bubble');
    bubble.dataset.role = role;
    bubble.append(node('strong','msg-bubble-name',role==='user'?'You':role==='assistant'?selected:'System'));
    const body = node('p','msg-bubble-text',text || '');
    if(status==='interrupted') body.textContent += '\n[Interrupted reply]';
    bubble.append(body);
    if(Array.isArray(research) && research.length){
      const details = node('details','msg-work-details');
      details.append(node('summary','', 'Research activity · '+research.length+' recorded action(s)'));
      for(const action of research){
        const heading=node('p','',String(action.tool||'Research')+(action.argument?' · '+action.argument:''));
        const content=node('pre','',JSON.stringify(action.result ?? {error:'No result recorded'},null,2));
        details.append(heading,content);
      }
      bubble.append(details);
    }
    if(Array.isArray(sources) && sources.length) {
      const links=node('div','msg-bubble-sources');
      for(const [index,link] of sources.entries()){
        try{
          const url=new URL(link);
          if(url.protocol!=='https:') continue;
          const a=node('a','', '[S'+(index+1)+'] '+url.hostname);
          a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
        }catch { /* Reject invalid evidence links. */ }
      }
      if(links.childElementCount) bubble.append(links);
    }
    if(at) bubble.append(node('time','msg-bubble-meta',timeString(at)));
    log.append(bubble);scrollDown();
    return body;
  }
  function renderHistory(messages) {
    log.replaceChildren();
    if(!messages.length){log.append(greet(selected));return;}
    let previousDay='';
    for(const m of messages){
      const day=dateString(m.at);
      if(day&&day!==previousDay){log.append(node('div','msg-day',day));previousDay=day;}
      addBubble(['user','assistant','system'].includes(m.role)?m.role:'system',m.content||'',m.at,
        {status:m.status,sources:m.sources,research:m.research});
    }
    scrollDown();
  }
  async function loadHistory(name) {
    conversationFetch?.abort();
    const controller=new AbortController(); conversationFetch=controller;
    const version=++viewVersion;
    log.replaceChildren(node('p','msg-empty-hint','Loading saved messages…'));
    try{
      const response=await fetch('/api/private-chat/'+encodeURIComponent(name),{cache:'no-store',signal:controller.signal});
      const result=await response.json();
      if(!response.ok) throw Error(result.error || 'Chat history unavailable');
      if(version!==viewVersion||selected!==name)return;
      renderHistory(Array.isArray(result.messages)?result.messages:[]);
    } catch(e){
      if(e.name==='AbortError'||version!==viewVersion)return;
      log.replaceChildren(node('p','msg-empty-hint','Unable to load this conversation.'));
      note('Could not load saved messages: '+e.message,true);
    }
  }
  function updateComposer() {
    const enabled=!!selected && modelReady && !active;
    sendButton.disabled=!enabled;
    input.disabled=!enabled;
    stopButton.disabled=!active;
    if(selected)input.placeholder=modelReady?'Message '+({Dimon:'G-Dragon',Chairman:'Bobby',Victor:'Kyle',Eva:'Minnie'}[selected]||selected)+'…':'Connect your local AI model to send a message';
    else input.placeholder='Select an agent to send a message…';
  }
  async function checkModel() {
    const probeId=++modelProbe;
    statusBadge.textContent='Checking local model…';statusBadge.dataset.state='unknown';modelReady=false;updateComposer();
    try{
      const response=await fetch('/api/runtime-readiness',{cache:'no-store'});
      if(!response.ok)throw Error('HTTP '+response.status);
      const data=await response.json(),model=data.ollama||{},state=model.status||'offline';
      if(probeId!==modelProbe)return;
      modelReady=state==='not_tested'||state==='ready';
      statusBadge.dataset.state=modelReady?'ready':'offline';
      statusBadge.textContent=modelReady?(model.model||'Ollama')+' · installed':state==='model_missing'?'Model not installed':'Ollama offline';
      if(!active)note(modelReady?'Ready to chat · Local model installed, inference not yet verified':
        (model.detail||'Ollama unavailable')+' · Run SET_AGENT_MODEL.bat or start Ollama',!modelReady);
    } catch(e){
      if(probeId!==modelProbe)return;
      modelReady=false;statusBadge.textContent='Connection unavailable';statusBadge.dataset.state='offline';
      if(!active)note('Could not reach local model status: '+e.message,true);
    }
    updateComposer();
  }
  function select(name) {
    if(!names.has(name))return;
    if(active){active.controller.abort();note('Stopped the previous agent reply when changing conversations.');}
    selected=name;document.body.classList.add('msg-show-chat');
    const a=agents.find(item=>item.name===name);
    $('msgChatName').textContent=name;
    $('msgChatRole').textContent=(a?.role||'Research specialist')+' · fictional Luna Desk adviser';
    $('msgChatAvatar').replaceWith((()=>{const replacement=avatar(name,'large');replacement.id='msgChatAvatar';return replacement;})());
    input.value='';renderContacts();
    history.replaceState(null,'',location.pathname+'?agent='+encodeURIComponent(name));
    loadHistory(name);checkModel();
  }
  async function refreshAgents({initial=false}={}) {
    try{
      const response=await fetch('/api/private-chat/agents',{cache:'no-store'});
      const data=await response.json();
      if(!response.ok||!Array.isArray(data.agents))throw Error(data.error||'Agent inbox unavailable');
      agents=data.agents.filter(a=>typeof a.name==='string'&&typeof a.role==='string');
      names.clear();for(const a of agents)names.add(a.name);
      if(initial){
        const requested=new URLSearchParams(location.search).get('agent');
        const name=agents.find(a=>a.name===requested)?.name||sortAgents()[0]?.name;
        if(name) select(name);
      }
      renderContacts();
    }catch(e){if(initial)note('Unable to load agents: '+e.message,true);list.replaceChildren(node('p','msg-empty-hint','Unable to load agents · '+e.message));}
  }
  async function submit(event) {
    event.preventDefault();
    const message=input.value.trim(),name=selected;
    if(!name||!modelReady||!message||active)return;
    if(message.length>6000){note('Message is too long (maximum 6000 characters).',true);return;}
    const controller=new AbortController();
    active={controller,name}; input.value='';updateComposer();
    addBubble('user',message,Date.now());
    note(name+' is working on your reply…');
    let assistantBody=null,completed=false,usedSources=[],work=[];
    try{
      const response=await fetch('/api/private-chat/'+encodeURIComponent(name),{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message}),signal:controller.signal
      });
      if(!response.ok)throw Error('Chat HTTP '+response.status);
      if(!response.body)throw Error('Streaming response unavailable');
      const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
      function receive(line){
        if(!line.trim())return;
        const entry=JSON.parse(line);
        if(entry.type==='error')throw Error(entry.error||'Agent failed to reply');
        if(entry.type==='activity')note(entry.text||'Research in progress…');
        if(entry.type==='research')work.push(entry.action);
        if(entry.type==='sources')usedSources=entry.sources||[];
        if(entry.type==='start')note(name+' · '+(entry.model||'Ollama')+' · preparing reply…');
        if(entry.type==='delta'){
          if(selected===name){
            if(!assistantBody)assistantBody=addBubble('assistant','',Date.now());
            assistantBody.textContent+=entry.text||'';scrollDown();
          }
          note(name+' is replying…');
        }
        if(entry.type==='done'){
          completed=true;
          note('Reply saved locally · Research only · Trading OFF');
          if(!assistantBody&&selected===name&&entry.message?.content) assistantBody=addBubble('assistant',entry.message.content,entry.message.at);
        }
      }
      while(true){
        const {done,value}=await reader.read();
        if(done)break;
        buffer+=decoder.decode(value,{stream:true});
        let index;
        while((index=buffer.indexOf('\n'))!==-1){receive(buffer.slice(0,index));buffer=buffer.slice(index+1);}
      }
      buffer+=decoder.decode();
      if(buffer.trim())receive(buffer);
      if(!completed)throw Error('Connection ended before a complete reply was saved');
      // The history endpoint is the source of truth for transcript, sources and research actions.
    }catch(e){
      const stopped=e.name==='AbortError';
      if(selected===name)note(stopped?'Reply stopped; partial output, if any, will be marked interrupted.':'Message failed: '+e.message,!stopped);
    }finally{
      if(active?.controller===controller)active=null;
      if(selected===name)await loadHistory(name);
      await refreshAgents();
      updateComposer();
      if(selected===name&&modelReady)input.focus();
    }
  }
  search.addEventListener('input',renderContacts);
  $('msgBack').addEventListener('click',()=>document.body.classList.remove('msg-show-chat'));
  $('msgStop').addEventListener('click',()=>active?.controller.abort());
  form.addEventListener('submit',submit);
  input.addEventListener('keydown',event=>{
    if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();if(!sendButton.disabled)form.requestSubmit();}
  });
  refreshAgents({initial:true});
})();
