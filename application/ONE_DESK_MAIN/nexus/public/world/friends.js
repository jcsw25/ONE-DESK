'use strict';
window.WorldFriends = function({scene,exchange,onUpdate,onEvent,onClosed}){
 let active=false,epoch=0,busy=false,timer=null,received=[],ids=new Set(),queue=[],self='',remote=null,last='',interval=200,lastPos=0,lastContact=0;
 const uuid=()=>Array.from(crypto.getRandomValues(new Uint8Array(14)),x=>x.toString(16).padStart(2,'0')).join('');
 function reset(){
  epoch++;active=false;busy=false;clearTimeout(timer);scene.setPeers([]);received=[];queue=[];ids.clear();remote=null;self='';last='';
 }
 function stop(msg){reset();onClosed?.(msg);}
 function start(){if(active)return;reset();active=true;lastContact=Date.now();void run();}
 async function run(){
  if(!active||busy)return;busy=true;const ticket=epoch,event=queue[0];
  try{
   const pos=scene.pos,signature=pos.room+'/'+pos.x+'/'+pos.y,t=Date.now();
   if(last!==signature)lastPos=t;last=signature;
   const d=await exchange({pos,walking:t-lastPos<350,facing:scene.facing,event,after:received.at(-1)?.id||''});
   if(ticket!==epoch)return;
   if(d.active===false){stop();return;}
   lastContact=Date.now();self=d.self;const me=d.players.find(p=>p.id===self);remote=d.players.find(p=>p.id!==self&&p.created)||null;
   scene.setPeers(remote?.online?[remote]:[]);
   if(event&&queue[0]?.id===event.id)queue.shift();
   for(const m of d.messages){
    if(ids.has(m.id))continue;ids.add(m.id);received.push(m);
    if(Date.now()-m.at<15000)onEvent?.(m,m.author===self?'owner':'visitor/'+m.author);
   }
   if(received.length>150){received=received.slice(-150);ids=new Set(received.map(e=>e.id));}
   onUpdate?.({me,remote,messages:received,self});interval=200;
  }catch(e){
   if(ticket!==epoch)return;
   if(e.closed||Date.now()-lastContact>45000){stop(e.closed?e.message:'The host is unreachable. Reopen this visit to try again.');return;}
   if(event&&e.rejected)queue.shift();
   interval=Math.min(1800,Math.max(400,interval*2));onUpdate?.({me:null,remote,messages:received,self,issue:e.message||'Reconnecting to the visit…'});
  }finally{if(ticket===epoch){busy=false;if(active)timer=setTimeout(run,document.hidden?1600:interval);}}
 }
 function send(kind,text=''){
   if(!active)throw Error('Open a visit first.');
   if(queue.length>=8)throw Error('Wait for the previous messages to be delivered.');
   if(kind==='chat'&&(!text.trim()||text.trim().length>600))throw Error('Enter a message of 1–600 characters.');
   queue.push({kind,text:text.trim(),id:uuid()});
   if(!busy){clearTimeout(timer);void run();}
 }
 function joinFriend(){
   if(!remote?.created||!remote.online)throw Error('Your friend is not in town right now.');
   const p=remote.pos;
   const n=[[13,7],[-13,7],[0,12],[0,0]].map(([x,y])=>({room:p.room,x:p.x+x,y:p.y+y})).find(p=>!TownMap.blocked(p.room,p.x,p.y));
   if(n)scene.teleport(n);
 }
 return {start,stop,send,joinFriend,get active(){return active;},get remote(){return remote;},get messages(){return received;},get self(){return self;}};
};

