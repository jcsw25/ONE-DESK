'use strict';
const {randomUUID}=require('node:crypto');
const map=require('../../public/world/map');
const tables=require('../../public/world/table-map');
const roster=require('../roster.v1.3.json');
const eligible=new Map(roster.agents.filter(a=>a.agent_id!=='hale'&&a.allow_standard_hermes_profile).map(a=>[a.agent_id,a]));
const allowedRoom=room=>room==='town'||map.rooms.has(room)&&room!=='tower';
const pos=a=>({room:a.room,x:a.x,y:a.y});
const distance=(a,b)=>a.room===b.room?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
function visible(a,b,radius){
 const length=distance(a,b);
 if(!allowedRoom(a.room)||length>radius||!Number.isFinite(length))return false;
 for(let step=3;step<length;step+=3){
  const t=step/length;
  if(map.blocked(a.room,a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;
 }
 return true;
}
const objects=[];
function object(id,name,point,kind,description,actions,extra={}){
 objects.push({id,name,...pos(point),kind,description,classification:actions.length>1?'INTERACTABLE':'DECORATIVE',actions,...extra});
}
for(const p of map.places.filter(p=>p.id!=='tower')){
 const landing=map.spot(p.id);
 if(p.outdoor)object(p.id,p.name,landing,'landmark',p.subtitle,['inspect']);
 else {
  object('door-'+p.id,p.name+' entrance',landing,'door',p.subtitle,['inspect','enter'],{destination:p.id});
  const b=map.bounds(p.id);
  object('exit-'+p.id,p.name+' exit',{room:p.id,x:b.w/2,y:b.h-20},'door','Door to the town path',['inspect','exit'],{destination:'town'});
 }
}
object('ideas-board','Ideas Studio wish board',{room:'hq',x:642,y:300},'board','Published world improvement requests',['inspect','read']);
for(const t of tables){
 const prefix=t.id==='studio'?'ideas':t.id==='board'?'board':t.id;
 const chairs=t.id==='studio'?[[600,325],[685,325],...t.seats.slice(2)]:t.seats;
 chairs.forEach(([x,y],i)=>object(prefix+'-seat-'+(i+1),t.name+' · seat '+(i+1),{room:t.room,x,y},'seat','A place at '+t.name,['inspect','sit'],{seat:true}));
}
const destinations=map.places.filter(p=>p.id!=='tower').map(({id,name})=>({id,name,visibility:'KNOWN_PUBLIC_DESTINATION'})).concat([{id:'ideas',name:'Ideas Studio',visibility:'KNOWN_PUBLIC_DESTINATION'},...objects.filter(o=>o.seat).map(({id,name})=>({id,name,visibility:'KNOWN_PUBLIC_DESTINATION'}))]);
function observation({actor,actors,player,guest,record,time,revision,radius,occupied,history}){
 const nearbyActors=actors.filter(b=>b.id!==actor.id&&b.id!=='hale'&&visible(actor,b,radius)).map(b=>({id:b.id,name:b.name,...pos(b),activity:b.activity,distance:Math.round(distance(actor,b)),canInteract:eligible.has(b.id)}));
 for(const [id,name,p] of [['owner','Owner',player.pos],['friend',guest?.name,guest?.pos]])if(p&&visible(actor,p,radius))nearbyActors.push({id,name,...pos(p),distance:Math.round(distance(actor,p)),canInteract:false});
 const seen=objects.filter(o=>visible(actor,o,radius)).map(o=>({...o,visibility:'VISIBLE_NOW',...(o.seat?{occupied:occupied(o)}:{})}));
 const action=record?.action;
 return {schemaVersion:2,observationId:randomUUID(),timestamp:time,revision,actor:actor.id,actorDisplayName:actor.name,location:pos(actor),
  area:actor.room==='hq'&&distance(actor,objects.find(o=>o.id==='ideas-board'))<90?'Ideas Studio':map.places.find(p=>p.id===actor.room)?.name||'Town',
  activity:actor.activity,seat:record?.seat||null,seated:actor.seated===true,followTarget:actor.followingOwner?'owner':null,facing:actor.facing||null,
  nearbyActors,objects:seen,destinations,doors:seen.filter(o=>o.kind==='door').map(o=>o.id),action:action?{id:action.id,status:action.status,target:action.target}:null,
  party:player.party.includes(actor.id)?{leader:'Owner',members:player.party.filter(id=>id!=='hale'),guest:guest?.name||null,follow:player.follow}:null,
  memory:history,perception:'STRUCTURED_ONLY',visualInput:{availability:'NOT_REQUESTED'},visibility:{radius,rule:'Same room and unobstructed ground line',availability:'available',freshAt:time},permissionClass:eligible.get(actor.id)?.permission_class||'existing service role'};
}
module.exports={eligible,allowedRoom,pos,distance,visible,objects,destinations,observation};
