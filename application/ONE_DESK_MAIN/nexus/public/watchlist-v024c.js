'use strict';
(()=>{const $=id=>document.getElementById(id),node=(tag,cls,value)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(value!=null)e.textContent=String(value);return e;};
 let items=[],current=null,stats=null;
 async function call(url,options={}){const r=await fetch(url,{cache:'no-store',...options});const v=await r.json();if(!r.ok||v.error)throw Error(v.error||'Request failed');return v;}
 const post=(url,value={})=>call(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)});
 const fmt=x=>x?new Date(x).toLocaleString('en-AU'):'Not recorded';
 function say(s){$('notice').textContent=s;}
 function itemButton(i){const el=node('button','item'+(i.id===current?' chosen':''));const body=node('span');body.append(node('strong','',i.title),node('small','',i.origin+' · '+fmt(i.updatedAt)));el.append(body,node('span','status',i.state.replaceAll('_',' ')));el.onclick=()=>{current=i.id;render();};return el;}
 function render(){const active=items.filter(x=>x.state==='ACTIVE_RESEARCH'),watch=items.filter(x=>x.state!=='ACTIVE_RESEARCH');
  $('activeCases').replaceChildren(...(active.length?active.map(itemButton):[node('p','hint','No activated research cases. Two model-backed approvals and source diversity are required.')]));
  $('watchCases').replaceChildren(...(watch.length?watch.map(itemButton):[node('p','hint','No watchlist entries yet. Create a lead or configure public RSS feeds.')]));
  const i=items.find(x=>x.id===current);$('actions').replaceChildren();if(!i){$('detail').replaceChildren(node('p','hint','Choose an opportunity to see the independent scorecards, evidence and research handoff.'));$('selectedState').textContent='NO CASE';return;}
  $('selectedState').textContent=i.state;
  const root=$('detail');root.replaceChildren(node('h3','',i.title),node('p','',i.thesis),node('p','meta',`Created ${fmt(i.createdAt)} · ID ${i.id} · Research case ${i.caseId||'not created'}`));
  const scores=node('div','scores');for(const [agent,label] of [['Rachel','Rachel · CIO'],['Dimon','G-Dragon · CEO']]){
   const a=i.reviews[agent],pane=node('div','score');pane.append(node('strong','',label),node('b','',a?`${a.total}/100`:'NOT REVIEWED'),node('small','',a?`Decision: ${a.approve?'APPROVE':'DECLINE'} · ${fmt(a.at)}`:'No genuine model completion recorded'));
   if(a){pane.append(node('p','',a.reasoning),node('p','',`Risk: ${a.risks}`),node('small','',`Completion receipt: ${a.receiptId}`));}
   scores.append(pane);
  }root.append(scores);
  const src=node('div','sources');src.append(node('strong','',`Recorded sources · ${i.sources.length} · all attribution-only`));for(const s of i.sources){const a=node('a','',s.title||s.url);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';src.append(a,node('small','meta',s.publisher+' · '+(s.publishedAt||'Date not confirmed')));}
  if(!i.sources.length)src.append(node('p','hint','No source links are recorded. Lead cannot be reviewed yet.'));
  root.append(src);
  const addBtn=(label,action)=>{const b=node('button','',label);b.onclick=()=>void action();$('actions').append(b);};
  addBtn('Add source URL',async()=>{const url=window.prompt('Paste a public HTTPS source URL (attribution-only):');if(!url)return;const title=window.prompt('Source title:');if(!title)return;try{await post(`/api/v024c/items/${encodeURIComponent(i.id)}/evidence`,{url,title});say('Attributable source added. It has not been independently verified.');await refresh();}catch(e){say('BLOCKED: '+e.message);}});
  for(const agent of ['Rachel','Dimon'])if(!i.reviews[agent]&&!i.attempts[agent])addBtn('Request '+(agent==='Dimon'?'G-Dragon':'Rachel')+' assessment',async()=>{try{say('Submitting one bounded Hermes model review; receipts required…');await post(`/api/v024c/items/${encodeURIComponent(i.id)}/review/${agent}`);say('Observed model review saved.');await refresh();}catch(e){say('BLOCKED: '+e.message);await refresh();}});
  if(i.state!=='ACTIVE_RESEARCH')addBtn('Use active research slot',async()=>{try{await post(`/api/v024c/items/${encodeURIComponent(i.id)}/activate`);say('Activated through two authenticated approvals; research execution remains subject to the original engine.');await refresh();}catch(e){say('BLOCKED: '+e.message);}});
  if(i.caseId){const a=node('a','tag','Open research case');a.href='/one-desk.html#room';a.target='_parent';$('actions').append(a);}
 }
 async function refresh(){try{const [s,l]=await Promise.all([call('/api/v024c/status'),call('/api/v024c/items')]);stats=s;items=l.items;$('total').textContent=s.watchlist;$('active').textContent=`${s.active} / 3`;$('feeds').textContent=s.feedsConfigured;
   const last=s.scans.at(-1);$('scanResult').textContent=last?last.status+' · '+fmt(last.completedAt||last.at):'Never';$('connectivity').textContent=`Scan: every ${s.scanCadenceMinutes} min · model budget ${s.mandate?.enabled?'ON':'OFF'} · email not configured`;
   $('mandateStatus').textContent=s.mandate?`Reviews ${s.mandate.enabled?'ENABLED':'PAUSED'} · ${s.mandate.used}/${s.mandate.maxCalls} attempts · expires ${fmt(s.mandate.expiresAt)}`:'Review mandate disabled; no paid calls authorised.';
   if(!current&&items.length)current=items[0].id;render();}catch(e){say('Backend unavailable: '+e.message);$('connectivity').textContent='RESEARCH BACKEND BLOCKED';}}
 async function navigateChat(kind){try{let url;
   if(kind==='joint'){
    const groups=await call('/api/luna-messenger/groups');let g=(groups.groups||[]).find(x=>x.title==='GD04-C · CEO + CIO Watchlist'&&x.members.length===2&&x.members.includes('Rachel')&&x.members.includes('Dimon'));
    if(!g)g=await post('/api/luna-messenger/groups',{title:'GD04-C · CEO + CIO Watchlist',agents:['Rachel','Dimon']});
    url='/messaging.html?embed=one-desk&group='+encodeURIComponent(g.id);
   }else url='/messaging.html?embed=one-desk&agent='+encodeURIComponent(kind);
   $('chatFrame').hidden=false;$('chatFrame').src=url;say('Showing existing, persistent Messenger. Genuine responses require Hermes; no conversation was simulated.');
  }catch(e){say('Messenger unavailable: '+e.message);}}
 $('refresh').onclick=()=>void refresh();$('scan').onclick=async()=>{try{say('Reading configured public source feeds…');const x=await post('/api/v024c/scan');say(`Cycle ${x.status}: ${x.seen} headlines scanned; ${x.added} new leads. ${x.errors.length} source errors.`);await refresh();}catch(e){say('Scan blocked: '+e.message);}};
 $('addForm').onsubmit=async e=>{e.preventDefault();try{const i=await post('/api/v024c/items',{title:$('title').value,thesis:$('thesis').value});current=i.id;say('Owner lead saved; no agent approval inferred.');$('addForm').reset();await refresh();}catch(err){say('BLOCKED: '+err.message);}};
 $('mandateForm').onsubmit=async e=>{e.preventDefault();if(!$('mandateConsent').checked)return;try{await post('/api/v024c/mandate',{enabled:true,approval:'AUTHORISE GD04C LEADERSHIP RESEARCH',maxCalls:Number($('calls').value),expiresAt:new Date(Date.now()+Number($('hours').value)*3600000).toISOString(),autoReview:$('autoReviews').checked});say('Finite owner research mandate recorded.');await refresh();}catch(err){say('BLOCKED: '+err.message);}};
 $('pauseMandate').onclick=async()=>{try{await post('/api/v024c/mandate',{enabled:false});say('Review authority disabled.');await refresh();}catch(e){say('BLOCKED: '+e.message);}};
 $('chatRachel').onclick=()=>void navigateChat('Rachel');$('chatDimon').onclick=()=>void navigateChat('Dimon');$('chatTogether').onclick=()=>void navigateChat('joint');
 $('report').onclick=async()=>{try{const r=await call('/api/v024c/report');$('reportOutput').textContent=JSON.stringify(r,null,2);say('Report preview only — no email has been sent.');}catch(e){say(e.message);}};
 void refresh();setInterval(()=>void refresh(),20000);
})();
