'use strict';
(() => {
 const section=document.createElement('section');section.id='quant-research';section.className='board-voting quant-research';
 (document.querySelector('.board-work')||document.getElementById('meeting-room')).after(section);
 let snapshot=null,product='BTC-USD';
 const add=(tag,text,parent=section)=>{const el=document.createElement(tag);el.textContent=text;parent.append(el);return el;};
 const stamp=at=>at?new Date(at).toLocaleString('en-AU',{timeZone:'Australia/Sydney'}):'not recorded';
 function render(){
  section.replaceChildren();add('h3','Research between meetings');
  add('p','Registered calculations · One meeting scheduler · Local Ollama retained · Real trading OFF');
  const label=add('label','Research market '),select=add('select','',label);select.setAttribute('aria-label','Research market');
  for(const symbol of ['BTC-USD','ETH-USD','SOL-USD','DOGE-USD']){const option=add('option',symbol,select);option.value=symbol;}select.value=product;select.addEventListener('change',()=>{product=select.value;render();});
  if(!snapshot?.ready){add('p',snapshot?.error||'Loading saved research assignments and results…');return;}
  if(snapshot.error)add('p','Research service error: '+snapshot.error);
  const board=snapshot.boards.find(b=>b.tasks.some(t=>t.product===product)),tasks=board?.tasks||[];
  const count=status=>tasks.filter(t=>t.status===status).length;
  add('p',`${count('queued')} queued · ${count('running')} running · ${count('awaiting_review')} awaiting review · ${count('reviewed')} reviewed · ${count('blocked')} blocked`);
  add('p',snapshot.busy?'Worker executing registered calculations':'Worker idle · checks each minute; blocked dependencies retry after 30 minutes');
  const grid=add('div','');grid.className='quant-task-grid';
  for(const task of [...tasks.filter(t=>t.status!=='reviewed'),...tasks.filter(t=>t.status==='reviewed').slice(-8)]){
   const card=add('details','',grid);card.className='quant-task '+task.status;
   add('summary',task.owner+' · '+task.status.replaceAll('_',' ')+' · '+task.question,card);
   add('p','Task ID: '+task.id,card);add('p','Method: '+task.method+' · Due '+stamp(task.dueAt),card);
   add('p','Hypothesis: '+task.hypothesis,card);add('p','Acceptance: '+task.acceptance,card);
   add('p',task.activity,card);if(task.blockedReason)add('p','Blocked: '+task.blockedReason+' · Retry after '+stamp(task.retryAt),card);
   if(task.result){add('p',task.result.finding+' · Calculated '+stamp(task.result.computedAt),card);add('pre',JSON.stringify(task.result.metrics,null,2),card);add('p','Limitations: '+task.result.limitations.join('; '),card);const a=add('a','Open exact inputs and result artifact',card);a.href='/api/quant-research/artifacts/'+task.result.artifact+'.json';a.target='_blank';a.rel='noopener';}
   if(task.review)add('p','Reviewed: '+task.review.finding,card);
  }
  const unfinished=add('details','');add('summary','Unfinished work carried forward · '+(board?.topics.filter(t=>t.status==='open').length||0),unfinished);
  for(const t of board?.topics.filter(t=>t.status==='open')||[])add('p',t.owner+' · '+t.text+' · From '+stamp(t.fromHour),unfinished);
  add('p','Next meeting receives '+tasks.filter(t=>t.status!=='reviewed').length+' pending assignments and their saved results. Completion awaits model review, not a timer.');
  const directory=add('details','');add('summary','Quant role directory · 14 roles',directory);for(const [name,role] of Object.entries(snapshot.roles))add('p',name+' · '+role.title+' — '+role.deliverable,directory);
  const activity=add('details','');add('summary','Recent research activity',activity);for(const e of (board?.activity||[]).slice(-8).reverse())add('p',stamp(e.at)+' · '+e.owner+' · '+e.text,activity);
 }
 window.addEventListener('solar-meeting-state',({detail})=>{snapshot=detail.quant;render();});
 // Fallback refresh is read-only and does not start meetings or model requests.
 setInterval(async()=>{try{const r=await fetch('/api/quant-research');if(r.ok){snapshot=await r.json();render();}}catch{}},30000);render();
})();
