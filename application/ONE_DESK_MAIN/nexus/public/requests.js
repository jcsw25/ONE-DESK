'use strict';
(() => {
 const list=document.getElementById('request-list'),status=document.getElementById('requests-status'),archive=document.getElementById('archive-list');
 const add=(parent,tag,text)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
 async function load(){try{const r=await fetch('/api/human-requests');if(!r.ok)throw Error('Unable to load requests');const data=await r.json();render(data);}catch(e){status.textContent=e.message;}}
 function render(data){list.replaceChildren();archive.replaceChildren();const active=data.requests.filter(r=>r.status!=='dismissed');status.textContent=active.filter(r=>r.status==='open').length+' requests awaiting your help';
  if(!active.length)add(list,'p','Nothing needs your help right now. Agents will post a specific request here when a task genuinely needs your input.');
  for(const r of active){const card=add(list,'article','');card.className='request-card';add(card,'h2',r.title);add(card,'p',r.requestedBy+' is asking you · '+r.kind+' · '+r.status).className='request-state';
   for(const [label,text] of [['What I need from you',r.need],['Why I need it',r.why],['Task this unblocks',r.task],['Current blocker',r.blocker],['What I already tried',r.tried],['How we will check it works',r.acceptanceTest]]){add(card,'strong',label);add(card,'p',text||'Not recorded');}
   const prompt=add(card,'textarea','');prompt.readOnly=true;prompt.rows=6;prompt.value=r.buildPrompt;prompt.setAttribute('aria-label','Prompt from '+r.requestedBy);
   const copy=add(card,'button','Copy prompt');copy.type='button';copy.onclick=async()=>{try{await navigator.clipboard.writeText(r.buildPrompt);copy.textContent='Copied';}catch{prompt.select();copy.textContent='Select and copy the prompt';}};
   for(const reply of r.replies)add(card,'p','Your reply · '+new Date(reply.at).toLocaleString('en-AU',{timeZone:'Australia/Sydney'})+'\n'+reply.text);
   const label=add(card,'label','Tell the agent what you provided, or explain why you are dismissing this');label.htmlFor='reply-'+r.id;const answer=add(card,'textarea','');answer.id=label.htmlFor;answer.rows=3;answer.maxLength=5000;
   const notice=add(card,'p','');notice.className='notice';notice.setAttribute('role','status');
   for(const [action,title] of [['reply','Send reply to agent'],['dismiss','Dismiss request']]){const button=add(card,'button',title);button.type='button';button.onclick=async()=>{if(!answer.value.trim()){notice.textContent='Add a reply or dismissal reason first.';return;}button.disabled=true;try{const response=await fetch('/api/human-requests/'+encodeURIComponent(r.id),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,message:answer.value})});const result=await response.json();if(!response.ok)throw Error(result.error);await load();}catch(e){notice.textContent=e.message;button.disabled=false;}};}
  }
  for(const r of data.archived){const item=add(archive,'details','');add(item,'summary',r.title);add(item,'p','Archived · '+(r.requestedBy||(r.supporters||[]).join(', ')));add(item,'p',r.buildPrompt);}
  for(const r of data.requests.filter(r=>r.status==='dismissed')){const item=add(archive,'details','');add(item,'summary',r.title+' · dismissed');add(item,'p',r.replies.at(-1)?.text||'');}
 }
 load();
 // Preserve typed replies while the user is editing.
 setInterval(()=>{if(document.activeElement?.tagName!=='TEXTAREA'&&![...document.querySelectorAll('textarea:not([readonly])')].some(t=>t.value))load();},30000);
})();
