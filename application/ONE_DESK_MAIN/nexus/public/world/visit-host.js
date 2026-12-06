'use strict';
window.WorldHostVisit=function({scene,api,request,state,panel,box,button,field,el,line,row,select,close,social}){
 let info=null,timer=null,sig='',polling=false,wasActive=false;
 const $=id=>document.getElementById(id);
 const network=WorldFriends({scene,exchange:async body=>{
  const res=await fetch('/api/world/visit/sync',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const d=await res.json();if(!res.ok){const err=Error(d.error||'Visit unavailable.');err.rejected=res.status===409;throw err;}return d;
 },onUpdate:s=>{if(s.me)scene.setLabel(s.me.name);social().friends(s);if(info?.active){$('visit-button').textContent=s.remote?.online?'● '+s.remote.name:'Invite a friend';}},
 onEvent:(m,id)=>social().bubble(id,m.kind==='chat'?m.text:m.name+' '+m.text),
 onClosed:()=>{scene.setLabel('Owner');social().friends({messages:[],remote:null,issue:'This visit has ended.'});$('visit-button').textContent='Play with a friend';}});
 async function manage(action,extra={}){return request('/api/governance/gd11-visit',{action,...extra});}
 async function status(){
  const d=await api('visit');info=d;if(d.active){network.start();wasActive=true;}else if(wasActive){wasActive=false;network.stop();}
  return d;
 }
 async function locked(target,start,auth){
  if(auth.unlocked)return true;
  const secret=target.querySelector('input[type=password]');if(!secret?.value.trim()){target.querySelector('.visit-message').textContent='Enter the local Owner token to enable sharing.';secret?.focus();return false;}
  const res=await fetch('/api/governance/gd8/session',{method:'POST',headers:{Authorization:'Bearer '+secret.value.trim()}});secret.value='';
  if(!res.ok){target.querySelector('.visit-message').textContent='The Owner token was declined.';return false;}
  auth.unlocked=true;return true;
 }
 async function show(){
  const target=panel('Multiplayer','Play with a friend','visit');clearInterval(timer);sig='';
  const d=await status(),auth=await request('/api/governance/gd8/session');if(box()!==target)return;
  if(!d.active){
   if(d.issue)target.append(line(d.issue));
   const name=el('input');name.maxLength=24;name.value=localStorage.getItem('gd111-host-name')||'Host';
   const mode=select([['internet','Internet · friend anywhere'],['lan','Same Wi-Fi or private network']]);
   const nic=select((d.networks||[]).map(v=>[v,v]));const nicLabel=field('Local network address',nic);nicLabel.hidden=true;
   const details=line('Create a link and leave ONE DESK open while your friend plays. The link appears when the public address reaches your visit.');
   mode.onchange=()=>{nicLabel.hidden=mode.value!=='lan';details.textContent=mode.value==='internet'?'Internet sharing checks the included relay and the public connection.':'Choose the address of the network you share. Windows may ask to allow the guest service on your private network.';};
   target.append(field('Your name in this visit',name),field('How will your friend join?',mode),nicLabel,details);
   if(!auth.unlocked){const pw=el('input');pw.type='password';pw.autocomplete='off';target.append(field('Unlock sharing with your local Owner token',pw));}
   const feedback=el('p','visit-message');feedback.setAttribute('role','status');
   const start=button('Create invite link',async()=>{if(start.disabled)return;start.disabled=true;
    try{if(!await locked(target,start,auth))return;localStorage.setItem('gd111-host-name',name.value.trim()||'Host');feedback.textContent='Opening a guest visit…';
     await manage('start',{mode:mode.value,address:nic.value,name:name.value});await show();}catch(e){feedback.textContent=e.message;}finally{start.disabled=false;}},'primary');
   target.append(start,feedback,button('Check sharing helper',async()=>{if(!await locked(target,start,auth))return;if(!confirm('Check the included sharing helper and download the official helper if needed?'))return;feedback.textContent='Preparing the relay…';try{await manage('prepare');feedback.textContent='Relay prepared. Select Create invite link.';}catch(e){feedback.textContent=e.message;}}));return;
  }
  const content=el('section','visit-card');target.append(content);
  async function display(){
    if(box()!==target||!document.getElementById('panel').open){clearInterval(timer);return;}
    if(polling)return;polling=true;
    try{
     const v=await status();if(box()!==target)return;
     const key=JSON.stringify([v.active,v.state,v.link,v.guestJoined,v.guest?.name,v.guest?.online,v.issue,v.partyAdmitted]);if(key===sig)return;sig=key;content.replaceChildren();
     if(!v.active){content.append(line(v.issue||'The visit has ended.'),button('Retry',show));return;}
     if(v.state==='opening')content.append(line('Checking that the public address reaches this game. If verification fails, a specific error and Retry will appear.'));
     if(v.link){
      const linkBox=el('input');linkBox.readOnly=true;linkBox.value=v.link;linkBox.setAttribute('aria-label','Guest invite link');
      const copied=el('span','inline-feedback');copied.setAttribute('role','status');
      const copy=button('Copy invite link',async()=>{
       copy.disabled=true;copied.textContent='Checking the guest address…';
       try{
        const current=await manage('check');
        linkBox.value=current.link;linkBox.select();
        try{await navigator.clipboard.writeText(current.link);copied.textContent='Guest address checked. Link copied.';}
        catch{copied.textContent='Guest address checked. Press Ctrl+C to copy the selected link.';}
       }catch(e){linkBox.value='';copied.textContent=e.message;}
       finally{copy.disabled=false;}
      },'primary');
      const expires=new Date(v.inviteUntil).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
      content.append(field('Guest invitation',linkBox),row(copy,copied),line('Send the entire link, including the part after #. One guest can join before '+expires+'. Keep ONE DESK running during the visit.'));
     }else if(v.guestJoined){content.append(line((v.guest?.name||'Your friend')+(v.guest?.online?' is here.':' can reconnect in the browser used to join.')));}
     else if(v.state==='ready')content.append(line('The invitation has expired.'));
     if(v.guestJoined)content.append(row(button('Open friends chat',async()=>{close();await social().select('friends');}),button('Meet friend',()=>{network.joinFriend();close();})));
     if(v.guest?.created)content.append(button(v.partyAdmitted?'Remove friend from Party':'Add friend to Party',async()=>{if(!v.partyAdmitted&&!confirm('Your friend can read the active Party history and send up to 12 messages that may incur configured model charges. Continue?'))return;await manage('party',{admitted:!v.partyAdmitted});await display();}));
     if(!v.link&&v.state==='ready'){const replace=button(v.guestJoined?'Disconnect guest and issue new link':'Renew invitation',async()=>{await manage('replace');await display();});content.append(replace);}
     content.append(button('End visit for everyone',async()=>{await manage('end');await status();await show();}));
    }catch(e){content.append(line(e.message));}finally{polling=false;}
  }
  await display();if(box()===target)timer=setInterval(()=>void display(),1500);
 }
 function friendAction(){if(!network.active)return show();return social().select('friends');}
 $('visit-button').onclick=()=>void show().catch(e=>social().friends({messages:[],issue:e.message}));
 function react(kind){
   const action=scene.pose(kind==='high-five'?'wave':kind);
   if(network.active&&kind!=='dance'){
     try{network.send(kind==='high-five'?kind:action);}catch(e){$('chat-state').textContent=e.message;}
   }
   return action;
 }
 $('wave-friend').onclick=()=>react('wave');
 $('five-friend').onclick=()=>react('high-five');
 $('meet-friend').onclick=()=>{try{network.joinFriend();}catch(e){$('chat-state').textContent=e.message;}};
 return {network,show,status,friendAction,react,get partyAdmitted(){return !!info?.partyAdmitted;},async setParty(admitted){if(admitted&&!confirm('This friend will see the active Party history and may send 12 addressed model requests. Continue?'))return;info=await manage('party',{admitted});}};
};

