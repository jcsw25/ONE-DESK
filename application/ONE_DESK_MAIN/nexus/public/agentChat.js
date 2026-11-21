'use strict';
(()=>{
 const dialog=document.createElement('dialog');dialog.className='agent-chat-dialog';dialog.setAttribute('aria-labelledby','private-chat-title');
 dialog.innerHTML='<header><h2 id="private-chat-title"></h2><button type="button" class="chat-close">Close</button></header><p>Private to this agent · saved on this computer · excluded from board memory. Anyone with access to this local app or its files can read it.</p><p class="chat-status" role="status"></p><div class="chat-log" role="log" aria-live="polite"></div><form><label for="private-chat-input">Your message</label><textarea id="private-chat-input" maxlength="6000" rows="3" required placeholder="Talk privately with this agent…"></textarea><div><button class="agent-chat-button" type="submit">Send</button><button class="chat-check-log" type="button">Check the log</button><button class="chat-stop" type="button" disabled>Stop reply</button></div></form>';
 document.body.append(dialog);
 const log=dialog.querySelector('.chat-log'),status=dialog.querySelector('.chat-status'),input=dialog.querySelector('textarea'),send=dialog.querySelector('[type=submit]'),stop=dialog.querySelector('.chat-stop');
 let name='',controller=null,generation=0;
 function line(role,text,at){const row=document.createElement('article'),label=document.createElement('strong'),body=document.createElement('p');row.className='chat-message chat-'+role;label.textContent=(role==='user'?'You':role==='assistant'?name:'Status')+(at?' · '+new Date(at).toLocaleTimeString(): '');body.textContent=text;row.append(label,body);log.append(row);log.scrollTop=log.scrollHeight;return body;}
 function sources(urls){for(const [i,url] of (urls||[]).entries()){if(!/^https:\/\//.test(url))continue;const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='[S'+(i+1)+'] '+new URL(url).hostname;link.style.display='block';log.append(link);}}
 function cancel(){controller?.abort();}
 function evidence(action){const details=document.createElement('details'),title=document.createElement('summary'),content=document.createElement('pre');title.textContent=action.tool+(action.argument?' · '+action.argument:'')+' · '+(action.result?.blocked?'BLOCKED':'Retrieved')+' · '+new Date(action.at).toLocaleTimeString();content.textContent=JSON.stringify(action.result,null,2);content.style.whiteSpace='pre-wrap';content.style.overflowWrap='anywhere';details.append(title,content);log.append(details);}
 dialog.querySelector('.chat-close').onclick=()=>dialog.close();dialog.addEventListener('close',cancel);dialog.addEventListener('cancel',cancel);stop.onclick=cancel;
 dialog.querySelector('.chat-check-log').onclick=()=>{if(controller)return;const topic=input.value.trim();input.value='Check the log. Is there any record of '+(topic||'the interaction discussed in my previous message')+'? If not, answer no_record.';dialog.querySelector('form').requestSubmit();};
 window.addEventListener('solar-private-chat',async event=>{
  if(controller)return;
  const version=++generation;name=event.detail;dialog.querySelector('h2').textContent='Private chat · '+name;log.replaceChildren();input.value='';send.disabled=true;status.textContent='Loading saved conversation…';if(!dialog.open)dialog.showModal();
  try{const response=await fetch('/api/private-chat/'+encodeURIComponent(name));const data=await response.json();if(!response.ok)throw Error(data.error);if(version!==generation)return;for(const m of data.messages){line(m.role,m.content+(m.status==='interrupted'?'\n[Interrupted reply]':''),m.at);for(const action of m.research||[])evidence(action);sources(m.sources);}status.textContent='Checking local Ollama for '+data.model+'…';const health=await fetch('/api/runtime-readiness',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject(Error('Connection status unavailable')));const state=health.ollama?.status;if(state==='model_missing'||state==='offline'){status.textContent=health.ollama.detail+' · Run SET_AGENT_MODEL.bat if needed.';send.disabled=true;}else{status.textContent='Ollama · '+data.model+' installed; inference is not guaranteed · Trading OFF';send.disabled=false;}input.focus();}catch(e){status.textContent=e.message;}
 });
 dialog.querySelector('form').onsubmit=async event=>{
  event.preventDefault();const message=input.value.trim();if(!message||controller)return;
  controller=new AbortController();send.disabled=true;stop.disabled=false;input.value='';line('user',message,Date.now());let body=null,complete=false;
  status.textContent='Waiting for Ollama and evidence checks — the reply appears after validation…';
  try{
   const response=await fetch('/api/private-chat/'+encodeURIComponent(name),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message}),signal:controller.signal});if(!response.ok)throw Error('Chat HTTP '+response.status);
   const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
   function consume(raw){if(!raw.trim())return;const item=JSON.parse(raw);if(item.type==='error')throw Error(item.error);if(item.type==='activity')status.textContent=item.text;if(item.type==='research')evidence(item.action);if(item.type==='sources')sources(item.sources);if(item.type==='delta'){body??=line('assistant','',Date.now());body.textContent+=item.text;status.textContent=name+' is replying · '+ 'Ollama';log.scrollTop=log.scrollHeight;}if(item.type==='done'){complete=true;status.textContent='Saved privately · '+item.message.model+' · Trading OFF';}}
   while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});let index;while((index=buffer.indexOf('\n'))>=0){consume(buffer.slice(0,index));buffer=buffer.slice(index+1);}}buffer+=decoder.decode();consume(buffer);if(!complete)throw Error('Connection ended before the reply completed');
  }catch(e){status.textContent=e.name==='AbortError'?'Reply stopped. Any partial reply is marked interrupted.':'Reply failed: '+e.message;line('system',status.textContent,Date.now());}
  finally{controller=null;send.disabled=false;stop.disabled=true;input.focus();}
 };
 input.addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();if(!send.disabled)dialog.querySelector('form').requestSubmit();}});
})();
