'use strict';
const {randomUUID}=require('node:crypto');
const {eligible,distance}=require('./perception');
const {requireValue:check,digest}=require('./store');
const {caseThread}=require('./case-thread');
const tables=require('../../public/world/table-map');
const terminal=new Set(['completed','failed','cancelled','expired']);
const activeLimit=3,minute=60000;

function createActivities(s,agency,activate,healthy=()=>true){
 const chat=caseThread(s.db,s.now),controllers=new Map();
 s.db.exec('CREATE TABLE IF NOT EXISTS world_social_activity(id TEXT PRIMARY KEY, owner TEXT NOT NULL, request TEXT NOT NULL, state TEXT NOT NULL, data TEXT NOT NULL, UNIQUE(owner,request)); CREATE INDEX IF NOT EXISTS world_social_open ON world_social_activity(state,owner)');
 const store=a=>s.run('UPDATE world_social_activity SET state=?,data=? WHERE id=?',a.state,JSON.stringify(a),a.id);
 const get=id=>{const r=s.one('SELECT data FROM world_social_activity WHERE id=?',id);return r&&JSON.parse(r.data);};
 const open=()=>s.all("SELECT data FROM world_social_activity WHERE state IN ('queued','responding','assembling','discussing') ORDER BY rowid LIMIT 32").map(r=>JSON.parse(r.data));
 const stamp=(a,actor,event)=>s.event(actor,'social-'+event,{world:a.owner,activity:a.id,status:a.state,target:a.destination,visibility:'participants'});
 const policy=owner=>s.get('gd14/social/'+owner,{remaining:0,until:0,auto:false,turns:3,topic:'',next:0,actors:[]});
 function configure(owner,b){
  const count=Number(b.budget),turns=Number(b.turns);
  check(Number.isInteger(count)&&count>=0&&count<=12&&[1,2,3,4].includes(turns),'Choose 0–12 recipient turns and 1–4 discussion turns.');
  const actors=Array.isArray(b.actors)?[...new Set(b.actors)]:[];
  check(actors.every(id=>eligible.has(id))&&(!b.auto||actors.length>=2&&String(b.topic||'').trim()),'Select eligible colleagues and an autonomy topic.');
  const p={remaining:count,turns,auto:!!b.auto&&count>0,actors,topic:String(b.topic||'').trim().slice(0,350),until:s.now()+60*minute,next:s.now()+minute};
  s.set('gd14/social/'+owner,p);s.event('Owner','world-social-budget',{world:owner,remaining:count,auto:p.auto});return p;
 }
 const roomFor=destination=>destination==='ideas'?'hq':destination;
 function create(owner,actor,request,c){
  check(eligible.has(actor)&&!agency.settings().paused,'World unavailable.');
  const previous=s.one('SELECT data FROM world_social_activity WHERE owner=? AND request=?',owner,request);
  if(previous){const a=JSON.parse(previous.data);check(a.sender===actor,'Request collision.');return a;}
  const people=[...new Set(Array.isArray(c.recipients)?c.recipients:[c.target])];
  check(people.length>=1&&people.length<=4&&people.every(id=>eligible.has(id)&&id!==actor),'Choose one to four eligible colleagues.');
  const destination=c.action==='message'?null:c.destination;
  check(!destination||['cafe','ideas','hq','chess','arcade','shop','hall'].includes(destination),'Unavailable destination.');
  check(c.action==='message'||destination,'Invitation needs a destination.');
  check(typeof c.text==='string'&&c.text.trim()&&c.text.length<=650,'Enter a short discussion topic or message.');
  const p=policy(owner);check(p.remaining>0&&p.until>s.now(),'Enable a recipient turn budget in World intelligence first.');
  const active=open();check(active.length<activeLimit&&!active.some(a=>a.owner===owner&&[a.sender,...Object.keys(a.members)].some(x=>[actor,...people].includes(x))),'A selected colleague is already in a social activity.');
  const id=randomUUID(),a={id,owner,request,sender:actor,members:Object.fromEntries(people.map(id=>[id,{state:'invited'}])),destination,scope:destination?'local':'direct',state:'queued',topic:c.text.trim(),opened:s.now(),until:Math.min(p.until,s.now()+15*minute),epoch:agency.settings().epoch,issued:0,spoken:0,limit:p.turns};
  s.tx(()=>{s.run('INSERT INTO world_social_activity VALUES(?,?,?,?,?)',id,owner,request,a.state,JSON.stringify(a));chat.post(id,actor,a.topic,'message',id+'/opening');stamp(a,actor,'queued');});return a;
 }
 function close(a,state,reason){
  if(terminal.has(a.state))return;
  controllers.get(a.id)?.abort();a.state=state;a.reason=reason;a.closed=s.now();store(a);stamp(a,a.sender,state);
 }
 for(const a of open())if(a.state==='responding'||a.state==='discussing')close(a,'cancelled','Application restarted during an activation.');
 function cancelAll(){for(const a of open())close(a,'cancelled','Owner paused world intelligence.');}
 function detail(owner,id){
  const a=get(id);check(a&&a.owner===owner,'Activity unavailable.');
  return {...a,owner:undefined,messages:chat.list(a.id)};
 }
 function list(owner){return s.all('SELECT data FROM world_social_activity WHERE owner=? ORDER BY rowid DESC LIMIT 12',owner).map(row=>{const a=JSON.parse(row.data);return {id:a.id,sender:a.sender,members:a.members,state:a.state,topic:a.topic,reason:a.reason,destination:a.destination,at:a.opened};});}
 function participantContext(owner,id){
  return open().filter(a=>a.owner===owner&&(a.sender===id||a.members[id])).map(a=>({id:a.id,scope:a.scope,status:a.state,destination:a.destination,ownStatus:a.members[id]?.state||'organiser'}));
 }
 function here(obs,a){if(obs.location.room!==roomFor(a.destination))return false;
  const table=tables.find(t=>t.id===(a.destination==='ideas'?'studio':a.destination==='cafe'?'cafe-west':''));
  return table?distance(obs.location,table)<=table.radius+40&&!obs.action?.status?.includes('progress'):obs.action?.status!=='in progress';
 }
 function move(a,id,idx){
  const table=tables.find(t=>t.id===(a.destination==='ideas'?'studio':a.destination==='cafe'?'cafe-west':''));
  const target=table?(table.id==='studio'?'ideas':table.id)+'-seat-'+(idx+1):a.destination;
  return agency.act(a.owner,id,a.id+'/travel/'+id,{action:table?'sit':'move',target},false,{epoch:a.epoch});
 }
 let busy=false;
 async function turn(a,id,invitation){
  const p=policy(a.owner);
  if(s.now()>=p.until||p.remaining<=0){close(a,'failed','Recipient turn budget expired or exhausted.');return;}
  const activation=randomUUID();p.remaining--;a.issued++;a.state=invitation?'responding':'discussing';
  const member=a.members[id];if(invitation)Object.assign(member,{state:'delivered',activation});
  s.tx(()=>{s.set('gd14/social/'+a.owner,p);store(a);stamp(a,id,'activation');});
  const controller=new AbortController();controllers.set(a.id,controller);
  const timeout=setTimeout(()=>controller.abort(),145000);timeout.unref();
  try{
   const goal=invitation&&a.destination?'Decide independently whether to go to '+a.destination+'. Finish with exactly DECISION: ACCEPT or DECISION: DECLINE. Explain your own choice.':invitation?'Reply to the addressed message in your own words.':'Contribute one short remark in your own voice to the discussion.';
   const answer=await activate({id,activity:a.id,observation:agency.observe(a.owner,id),history:chat.list(a.id).filter(m=>m.kind==='message'||m.author===id||!invitation).slice(-8).map(m=>({by:m.author,text:m.text})),goal,signal:controller.signal});
   const current=get(a.id);if(controller.signal.aborted||!healthy()||terminal.has(current.state)||a.epoch!==agency.settings().epoch||agency.settings().paused||s.now()>=a.until){if(!terminal.has(current.state))close(current,'cancelled','Activation expired or interrupted.');return;}
   check(answer?.id&&typeof answer.text==='string'&&answer.text.trim(),'No completed recipient response.');
   const text=answer.text.slice(0,3500);chat.post(a.id,id,text,'reply',activation,answer.id);
   if(invitation){
    member.receipt=answer.id;member.respondedAt=s.now();
    if(a.destination){
     const vote=text.trim().match(/(?:^|\n)DECISION:\s*(ACCEPT|DECLINE)\s*[.!]?$/i);
     member.state=vote?(vote[1].toUpperCase()==='ACCEPT'?'accepted':'declined'):'unavailable';
    }else member.state='answered';
    a.state='queued';
   }else{a.spoken++;a.state='assembling';}
   store(a);stamp(a,id,invitation?member.state:'contributed');
  }catch(e){if(!terminal.has(get(a.id).state))close(a,'failed',String(e.message).slice(0,180));}
  finally{clearTimeout(timeout);controllers.delete(a.id);}
 }
 async function advance(a){
  if(s.now()>=a.until||agency.settings().epoch!==a.epoch){close(a,'expired','Invitation expired.');return;}
  const pending=Object.keys(a.members).find(id=>a.members[id].state==='invited');
  if(pending){await turn(a,pending,true);return;}
  const accepted=Object.keys(a.members).filter(id=>['accepted','travelling','arrived'].includes(a.members[id].state));
  if(!a.destination||!accepted.length){close(a,'completed',a.destination?'No participants accepted.':'Messages processed.');return;}
  if(a.state==='queued'){
   a.state='assembling';
   for(const [index,id] of [a.sender,...accepted].entries()){
    try{const r=move(a,id,index);if(id===a.sender)a.organiserMove=r.id;else Object.assign(a.members[id],{state:'travelling',move:r.id});}
    catch(e){if(id===a.sender){close(a,'failed',e.message);return;}Object.assign(a.members[id],{state:'unavailable',reason:e.message});}
   }
   store(a);return;
  }
  const attendees=[a.sender,...accepted];const arrived=attendees.filter(id=>{const o=agency.observe(a.owner,id),expected=id===a.sender?a.organiserMove:a.members[id].move;return o.action?.id===expected&&o.action.status==='completed'&&here(o,a);});
  for(const id of accepted)if(arrived.includes(id)&&a.members[id].state!=='arrived'){a.members[id].state='arrived';stamp(a,id,'arrived');}
  store(a);if(arrived.length!==attendees.length)return;
  if(a.spoken>=a.limit){close(a,'completed','Discussion turn limit reached.');return;}
  await turn(a,arrived[a.spoken%arrived.length],false);
 }
 async function tick(){
  if(busy||!healthy()||agency.settings().paused)return;
  busy=true;try{
   const current=open();if(current.length){await advance(current[0]);return;}
   for(const row of s.all("SELECT k,v FROM world_meta WHERE k LIKE 'gd14/social/%'")){
    const p=JSON.parse(row.v),owner=row.k.slice('gd14/social/'.length);
    if(!p.auto||p.remaining<1||p.until<=s.now()||p.next>s.now())continue;
    p.next=s.now()+10*minute;s.set(row.k,p);
    // The Owner names the opening topic; independently voiced messages start at the recipient.
    const a=create(owner,p.actors[0],randomUUID(),{action:'invite',recipients:p.actors.slice(1,5),destination:'ideas',text:p.topic});
    s.run("UPDATE gd112_messages SET author='Owner' WHERE thread=? AND event=?",a.id,a.id+'/opening');break;
   }
  }finally{busy=false;}
 }
 function leave(owner,id,actor){const a=get(id);check(a?.owner===owner&&(actor===a.sender||a.members[actor]),'Activity unavailable.');close(a,'cancelled','Left by '+actor);return a;}
 return {create,tick,list,detail,participantContext,cancelAll,configure,policy,leave};
}
module.exports={createActivities};
