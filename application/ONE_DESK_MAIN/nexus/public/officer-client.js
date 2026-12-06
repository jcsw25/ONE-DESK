'use strict';
// UI client talks DIRECTLY to the separate Officer Hale process on port 3041.
// It never submits the Officer token to the research app on port 3020.
(() => {
 const $=id=>document.getElementById(id);
 if(document.getElementById('claimForm')&&window.parent!==window)window.parent.postMessage('gd10-hale-station-ready','*');
 const API=document.getElementById('claimForm')?'/api/officer/':'http://127.0.0.1:3041/api/officer/';
 let token='',interval=null,epoch=0;
 const fmt=at=>at?new Date(at).toLocaleString('en-AU',{dateStyle:'medium',timeStyle:'short'}):'None recorded';
 async function request(path,{method='GET',body}={}){
  const generation=epoch;const r=await fetch(API+path,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(path==='chat'?50000:12000)});
  let result=await r.json().catch(()=>({}));if(generation!==epoch)throw Error("Session changed");if(!r.ok)throw Error(r.status===401?'Incorrect Officer token':result.error||('Officer HTTP '+r.status));return result;
 }
 const add=(parent,tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!==undefined)n.textContent=String(text);parent.appendChild(n);return n;};
 const cases=$('haleCaseReview'),caseBody=$('haleCaseRecords');
 if(cases)cases.ontoggle=async()=>{if(!cases.open)return;caseBody.replaceChildren();try{const data=await request('research-cases');
  if(!data.cases.length)add(caseBody,'p','', 'No case has been shared for Officer inspection.');
  for(const c of data.cases){const b=add(caseBody,'button','st-button',c.topic);b.onclick=async()=>{try{const d=await request('research-cases?case='+encodeURIComponent(c.id));caseBody.replaceChildren();add(caseBody,'strong','',d.topic);for(const m of d.messages)add(caseBody,'p','',m.author+' · '+m.text);}catch(e){caseBody.textContent=e.message;}};}
 }catch(e){caseBody.textContent=e.message;}};
 function disconnected(message){
  if(cases){cases.open=false;caseBody.replaceChildren();}
  $('officerState').textContent='OFFLINE';$('officerState').className='st-badge st-danger';
  $('haleChatState').textContent='NOT CONNECTED';$('haleConnection').textContent=message;
  $('haleHeartbeat').textContent='No live heartbeat';$('haleInvestigations').textContent='Unavailable';$('haleChecks').textContent='Unavailable';
  $('officerDescription').textContent='The separate local Officer service is not authenticated or reachable. No monitoring can be claimed.';
  $('haleConnectForm').hidden=false;$('haleMessage').placeholder='Connect to the Officer service first';
  $('haleMessage').disabled=true;$('haleSend').disabled=true;$('haleRunCheck').disabled=true;
 }
 function showStatus(s){
  const healthy=s.state==='observing'&&s.signedOfficerLog===true;
  $('officerState').textContent=healthy?'OBSERVING':s.state==='critical'?'CRITICAL':'DEGRADED';$('officerState').className=healthy?'st-badge':s.state==='critical'?'st-badge st-danger':'st-badge st-warn';
  $('haleChatState').textContent='PRIVATE CHANNEL';
  $('haleHeartbeat').textContent=fmt(s.heartbeatAt);
  $('haleInvestigations').textContent=String(s.activeInvestigations??'—');
  $('haleChecks').textContent=String(s.checksCompleted??'—')+' digest-only';
  const isolationMessage=s.isolation==='distinct_windows_sid_with_local_acl_preflight'?'Separate Windows SID and restricted directory passed local preflight; full independent security certification remains outstanding.':'Separate process only; Windows OS-level account and ACL separation not verified.';
  $('officerDescription').textContent=healthy?`Hale's separate service is reading the research ledger (${s.observedEvents} event positions observed). Last scan: ${fmt(s.lastScanAt)}. ${isolationMessage}`:`Hale service is reachable, but source status is ${s.sourceStatus}. ${s.sourceError||'Monitoring may be incomplete.'} ${isolationMessage}`;
  $('haleConnection').textContent=`Officer authentication accepted. Signed private log verified: ${s.signedOfficerLog?'yes':'no'}. Checkpoint: ${s.checkpointIntegrity||'unknown'}. ${isolationMessage}`;
  if(s.world)$('officerDescription').textContent+=' Town audit: '+s.world.state+' · '+(s.world.events??0)+' verified events'+(s.world.discrepancy?' · discrepancy at event '+s.world.discrepancy:'')+'.';
  $('haleConnectForm').hidden=true;$('haleMessage').placeholder='Ask Hale about monitoring, integrity checks or recorded flags';
  $('haleMessage').disabled=false;$('haleSend').disabled=false;$('haleRunCheck').disabled=false;
 }
 function showActivity(entries){
  const host=$('haleActivity');host.replaceChildren();
  if(!entries.length){add(host,'p','st-empty','No independent actions recorded yet. This is not a clean bill of health.');return;}
  for(const a of entries.slice(0,14)){
   const row=add(host,'div','st-hale-event');add(row,'span','st-hale-event-icon',a.type==='spot_check'?'◉':a.type==='review_flag'?'!':'▤');
   const info=add(row,'div');add(info,'strong','',a.type.replaceAll('_',' ').toUpperCase());
   let summary=a.summary || a.reason || (a.type==='spot_check'?`${a.result}: ${(a.sampled||[]).length} record(s) sampled; ${a.integrityChecks||0} digests checked`:'Officer activity recorded');
   add(info,'small','',String(summary).slice(0,220));add(info,'time','',fmt(a.at));
  }
 }
 async function refresh(){
  if(!token)return;
  try{const [status,history]=await Promise.all([request('status'),request('activity')]);showStatus(status);showActivity(history.entries||[]);}
  catch(e){disconnected('Officer service disconnected: '+e.message+' — leave START_OFFICER_HALE.bat open.');}
 }
 $('haleConnectForm').addEventListener('submit',async event=>{
  event.preventDefault();epoch++;token=$('haleToken').value.trim();$('haleToken').value='';
  if(interval)clearInterval(interval);
  try{const s=await request('status');showStatus(s);if($('claimForm')){const log=await request('conversation');const host=$('haleConversation');host.replaceChildren();for(const pair of log.messages){for(const [author,msg,cls] of [['Owner',pair.question,'st-hale-owner'],['Officer Hale',pair.reply,'st-hale-reply']]){const bubble=add(host,'div','st-hale-bubble '+cls);add(bubble,'strong','',author);add(bubble,'p','',msg);}}host.scrollTop=host.scrollHeight;}await refresh();interval=setInterval(refresh,15000);}
  catch(e){token='';disconnected('Connection failed: '+e.message+'. Run START_OFFICER_HALE.bat and use OPEN_HALE_TOKEN.bat.');}
 });
 $('haleChatForm').addEventListener('submit',async event=>{
  event.preventDefault();if(!token)return;
  const field=$('haleMessage'),question=field.value.trim();if(!question)return;
  const host=$('haleConversation');if(host.querySelector('.st-empty'))host.replaceChildren();
  const user=add(host,'div','st-hale-bubble st-hale-owner');add(user,'strong','','Owner');add(user,'p','',question);
  field.disabled=true;$('haleSend').disabled=true;
  try{const answer=await request('chat',{method:'POST',body:{text:question}});const reply=add(host,'div','st-hale-bubble st-hale-reply');add(reply,'strong','','Officer Hale');add(reply,'p','',answer.reply);add(reply,'small','',answer.grounding==='model_advisory_not_evidence'?'Local model advisory; verify factual claims':'Grounded in signed Officer status');field.value='';await refresh();}
  catch(e){if(!token)return;const error=add(host,'p','st-auth-error','Officer reply unavailable: '+e.message);setTimeout(()=>error.remove(),9000);}
  finally{field.disabled=!token;$('haleSend').disabled=!token;host.scrollTop=host.scrollHeight;}
 });
 $('haleRunCheck').addEventListener('click',async()=>{
  if(!token)return;const button=$('haleRunCheck');button.disabled=true;
  try{await request('check',{method:'POST',body:{}});await refresh();}catch(e){$('haleConnection').textContent='Manual audit unavailable: '+e.message;}finally{button.disabled=!token;}
 });
 $('haleLock')?.addEventListener('click',()=>{epoch++;token='';clearInterval(interval);$('haleConversation').replaceChildren();$('haleActivity').replaceChildren();$('claimResult').textContent='';$('haleMessage').value='';disconnected('Station locked. Reconnect to view private records.');});
 $('claimForm')?.addEventListener('submit',async e=>{e.preventDefault();try{if(!token)throw Error('Connect to Hale first');const result=await request('verify',{method:'POST',body:{phrase:e.target.elements.phrase.value}});$('claimResult').textContent=JSON.stringify(result,null,2);}catch(err){$('claimResult').textContent=err.message;}});
 disconnected('Start START_OFFICER_HALE.bat in a second terminal, then enter the token copied by OPEN_HALE_TOKEN.bat.');
})();
