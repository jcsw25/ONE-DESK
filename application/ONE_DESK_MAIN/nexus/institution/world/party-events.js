'use strict';
const crypto=require('node:crypto');
function reactToPartyEvent({s,roster,healthy,send},id,agent,kind,type='invite',key=crypto.randomUUID()){
  const grant=s.get('gd12/event-grant/'+id),now=s.now();
  if(!grant||grant.remaining<=0||grant.until<=now||!roster(id).includes(agent)||!healthy())return;
  if(type!=='invite'&&grant.scope!=='party-activity')return;
  const marker=type+'/'+key;
  if((grant.seen||[]).includes(marker)||now-(grant.lastAttempt||0)<8000)return;
  grant.seen=[...(grant.seen||[]),marker].slice(-24);grant.lastAttempt=now;s.set('gd12/event-grant/'+id,grant);
  const eventId=crypto.randomUUID();
  try{
   send(id,{body:'Confirmed world event: '+kind+'. Give one brief, relevant spoken reaction to your Party.',images:[],worldSender:'World event',worldRequest:eventId,target:agent});
   grant.remaining--;s.set('gd12/event-grant/'+id,grant);s.event('Owner','world-event-admitted',{eventId,kind,agent,remaining:grant.remaining});
  }catch(e){s.event('system','world-event-blocked',{eventId,reason:String(e.message).slice(0,240)});}
 }
module.exports={reactToPartyEvent};
