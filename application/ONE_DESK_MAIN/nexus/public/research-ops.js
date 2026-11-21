'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=String(text);return node;};
 let token='',supervised=false;
 const show=(id,text)=>{$(id).textContent=text;};
 function badge(id,text,cls){const item=$(id);item.className='pill '+cls;item.textContent=text;}
 async function api(url,{method='GET',body,auth=false}={}){
  const headers={};if(auth){if(!token)throw Error('Owner authentication required');headers.Authorization='Bearer '+token;}
  if(body!==undefined)headers['Content-Type']='application/json';
  const r=await fetch(url,{method,headers,body:body?JSON.stringify(body):undefined,cache:'no-store'});
  let json;try{json=await r.json();}catch{throw Error('Invalid server response');}
  if(!r.ok)throw Error(json.error||json.state||'HTTP '+r.status);
  return json;
 }
 async function status(){
  try{const data=await api('/api/institution/v15/status');
   show('releaseBadge',data.release.version+' · '+data.release.codeStatus);
   const grid=$('gateGrid');grid.replaceChildren();
   for(const gate of data.gates){const card=el('article','gate'),name=el('strong','',gate.id+' · '+gate.name),flag=el('small','',gate.status),note=el('p','',gate.next);card.append(name,flag,note);grid.append(card);}
  }catch(e){show('releaseBadge','Release status unavailable');show('gateGrid',e.message);}
 }
 async function gateway(){badge('gatewayState','Checking','');try{const r=await api('/api/hermes/connection-check');
  badge('gatewayState',r.state,r.state==='reachable'?'good':r.state==='unavailable'?'bad':'warn');
  show('gatewayDetail',r.state==='reachable'?'Authenticated Hermes gateway capability probe succeeded. No prompt or session created.':
   'Gateway '+r.state+'. A connection check is opt-in and may require your approved Hermes Desktop attach settings.');
 }catch(e){badge('gatewayState','Unavailable','bad');show('gatewayDetail',e.message);}}
 async function refreshJournal(){
  try{const r=await api('/api/governance/research-journal',{auth:true});
   badge('journalState',r.status.count+' records','good');const host=$('records');host.replaceChildren();
   if(!r.entries.length){host.append(el('p','muted','No research records yet. Add a sourced observation above.'));return;}
   for(const item of r.entries){const box=el('article','record');box.append(el('strong','',item.payload.title));
    box.append(el('small','',`#${item.sequence} · ${item.at} · ${item.payload.kind} · UNVERIFIED`));
    box.append(el('p','',item.payload.finding));box.append(el('small','','Limitations: '+item.payload.limitations));
    if(item.payload.sourceUrl){const a=el('a','','Source link ↗');a.href=item.payload.sourceUrl;a.target='_blank';a.rel='noopener noreferrer';box.append(a);}
    host.append(box);}
  }catch(e){badge('journalState','Unavailable','bad');show('noteFeedback',e.message);}
 }
 async function checkSupervised(){
  try{const s=await api('/api/governance/supervised-research',{auth:true});
   supervised=!!s.enabled;badge('supervisedState',supervised?'Manual test enabled':'Disabled',supervised?'good':'warn');
   $('runResearch').disabled=!supervised;show('runFeedback',s.reason);
  }catch(e){supervised=false;badge('supervisedState','Unavailable','bad');show('runFeedback',e.message);}
 }
 $('refreshGateway').addEventListener('click',gateway);
 $('unlock').addEventListener('click',async()=>{
  token=$('ownerToken').value.trim();$('ownerToken').value='';
  if(!token){show('authMessage','Enter your existing Luna Desk Owner token.');return;}
  try{await api('/api/governance/research-journal',{auth:true});badge('authState','Unlocked','good');
   show('authMessage','Owner access verified. Token kept in this page memory only.');
   $('saveNote').disabled=false;$('refreshJournal').disabled=false;
   await Promise.all([refreshJournal(),checkSupervised()]);
  }catch(e){token='';badge('authState','Locked','bad');show('authMessage','Authentication failed or notebook unavailable: '+e.message);}
 });
 $('refreshJournal').addEventListener('click',refreshJournal);
 $('saveNote').addEventListener('click',async()=>{
  $('saveNote').disabled=true;try{
   const input={kind:'observation',title:$('noteTitle').value,finding:$('noteFinding').value,
    limitations:$('noteLimitations').value,sourceUrl:$('noteSource').value,question:'',method:'Owner manual note'};
   const saved=await api('/api/governance/research-journal',{method:'POST',auth:true,body:input});
   show('noteFeedback','Saved entry #'+saved.entry.sequence+' as locally recorded and unverified.');
   ['noteTitle','noteFinding','noteLimitations','noteSource'].forEach(id=>$(id).value='');await refreshJournal();
  }catch(e){show('noteFeedback','Not saved: '+e.message);}finally{$('saveNote').disabled=!token;}
 });
 $('runResearch').addEventListener('click',async()=>{
  if(!supervised||!token)return;
  if(!$('consent').checked){show('runFeedback','Check explicit research-only consent first.');return;}
  $('runResearch').disabled=true;show('runFeedback','Running one supervised gateway session. No tools or trading permitted.');
  try{const r=await api('/api/governance/supervised-research',{method:'POST',auth:true,
   body:{question:$('researchQuestion').value,authorization:'AUTHORISE RESEARCH ONLY'}});
   $('runResult').hidden=false;$('runResult').textContent=r.responseText;
   show('runFeedback','Response recorded as unverified model text; journal entry #'+r.entrySequence);
   await refreshJournal();
  }catch(e){show('runFeedback','No completed recorded research: '+e.message);}
  finally{$('runResearch').disabled=!supervised;$('consent').checked=false;}
 });
 status();gateway();
})();
