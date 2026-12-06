'use strict';
const http=require('node:http'),os=require('node:os'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const express=require('express');
const {seats,appearance,counts,digest,requireValue}=require('./store');
const map=require('../../public/world/map'),{openTunnel,prepareTunnel}=require('./visit-tunnel');
const key=()=>crypto.randomBytes(24).toString('base64url');
const text=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
const sameOrigin=(req,expected)=>typeof req.headers.origin==='string'&&req.headers.origin===expected;
function addresses(){return [...new Set(Object.values(os.networkInterfaces()).flat().filter(a=>a&&!a.internal&&(a.family==='IPv4'||a.family===4)).map(a=>a.address))];}
function createVisits({publicRoot,directory,snapshot=()=>[],partyView=null,partySend=null,now=Date.now,tunnel=openTunnel,networks=addresses,probeFetch=fetch}){
 let active=null,recentIssue='';
 const expiresIn=8*3600000,inviteLife=20*60000,recent=9000;
 const assets=new Set(['guest.html','guides-gd05.js','world/guest.js','world/chat-height.js','world/friends.js','world/map.js','world/scene.js','world/avatar.js','world/world.css','world/townhouse.css','world/friends.css',
   ...map.places.map(p=>'world/art/'+p.id+'.webp'),...Array.from(map.rooms).filter(p=>p!=='tower').map(p=>'world/art/'+p+'-interior.webp'),
   ...['beech','sakura'].map(p=>'world/art/'+p+'.webp'),...seats.map(a=>'world/art/people/'+a.id+'.webp')]);
 function roleView(v,id){
  const p=v.players[id];
  return {id:p.id,name:p.name,look:p.look,pos:p.pos,pose:p.pose,poseAt:p.poseAt,walking:p.walking,facing:p.facing||'down',at:p.at,online:now()-p.at<recent,created:p.created};
 }
 function close(v,issue='',notify=false){
   if(active!==v)return;active=null;recentIssue=issue;clearInterval(v.timer);
   const release=()=>{v.abort.abort();v.tunnel?.close();v.server?.close();v.server?.closeAllConnections();};
   if(notify&&v.state==='ready')setTimeout(release,3400).unref();else release();
 }
 function issue(v){v.invite=key();v.inviteHash=digest(v.invite);v.inviteUntil=now()+inviteLife;}
 function activeFor(visitor){return active?.owner===visitor?active:null;}
 function view(visitor){
   const v=activeFor(visitor);if(!v)return {active:false,issue:recentIssue};
   return {active:true,mode:v.mode,state:v.state,ends:v.until,inviteUntil:v.inviteUntil,
    link:v.href&&v.invite&&v.inviteUntil>now()?v.href+'/visit/#'+v.invite:null,guestJoined:!!v.players.friend,partyAdmitted:!!v.partyAdmitted,
    guest:v.players.friend?roleView(v,'friend'):null};
 }
 function peer(name,id,look,pos){return {id,name,look:{...look},pos:{...pos},walking:false,pose:'',poseAt:0,at:now(),created:id==='host'};}
 function validPosition(pos){return pos&&(pos.room==='town'||map.rooms.has(pos.room))&&Number.isFinite(pos.x)&&Number.isFinite(pos.y)&&!map.blocked(pos.room,pos.x,pos.y);}
 function sync(v,id,b){
  const p=v.players[id];requireValue(p,'The visit has ended.');
  const t=now();if(b.pos&&p.created&&validPosition(b.pos)&&(id!=='friend'||b.pos.room!=='tower')){
    if(p.pose==='sit'&&(b.pos.room!==p.pos.room||b.pos.x!==p.pos.x||b.pos.y!==p.pos.y))p.pose='';
    p.pos={room:b.pos.room,x:b.pos.x,y:b.pos.y};
  }
  p.walking=!!b.walking;if(['up','down','left','right'].includes(b.facing))p.facing=b.facing;p.at=t;
  if(b.event){
   const e=b.event;requireValue(p.created&&/^[\w-]{10,80}$/.test(e.id||''),'A completed character and a message ID are required.');
   const mid=id+'/'+e.id;
   if(!v.history.some(row=>row.id===mid)){
    requireValue(!v.history.some((row,i)=>row.author===id&&row.at>t-1800&&v.history.slice(i).filter(x=>x.author===id).length>=5),'Give your friend a moment before sending another message.');
    const kind=e.kind;requireValue(['chat','wave','high-five','sit','stand','jump'].includes(kind),'Unknown visitor interaction.');
    const content=kind==='chat'?text(e.text,600):({wave:'waves hello',sit:'takes a seat',stand:'stands up',jump:'jumps', 'high-five':'offers a high five'})[kind];
    requireValue(content,'Write a message first.');
    if(kind!=='chat'){p.pose=kind;p.poseAt=t;}
    v.history.push({id:mid,author:id,name:p.name,kind,text:content,at:t});if(v.history.length>150)v.history.shift();
   }
  }
  const cursor=b.after?v.history.findIndex(row=>row.id===b.after):-1;
  return {self:id,players:Object.keys(v.players).map(i=>roleView(v,i)),messages:v.history.slice(cursor+1),ends:v.until,now:t};
 }
 function authorizeGuest(v,req){const raw=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith('od_visit='))?.slice(9);
  return !!raw&&raw.length===32&&v.guestHash===digest(raw);}
 function guestApp(v){
   const app=express();app.disable('x-powered-by');app.use((req,res,next)=>{
    res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'"});
    if(active!==v||now()>=v.until)return res.status(410).json({error:'This visit has ended.'});
    if(req.method==='POST'&&!sameOrigin(req,v.href))return res.sendStatus(403);next();
   });
   app.use(express.json({limit:'5kb'}));
   app.get('/visit/',(_q,res)=>res.sendFile(path.join(publicRoot,'guest.html')));
   for(const name of assets)if(name!=='guest.html'&&!name.startsWith('world/art/'))app.get('/'+name,(_q,res)=>res.sendFile(path.join(publicRoot,name)));
   app.get('/visit/ready',(_q,res)=>res.json({visit:v.probe}));
   app.get('/visit/session',(req,res)=>res.json({joined:authorizeGuest(v,req)}));
   const validInvite=code=>v.inviteHash&&typeof code==='string'&&code.length===32&&v.inviteUntil>now()&&digest(code)===v.inviteHash;
   const expired='This invitation has expired or was already used. Ask your host for a new link.';
   app.post('/visit/inspect',(req,res)=>validInvite(req.body?.invite)?res.json({valid:true}):res.status(403).json({error:expired}));
   app.post('/visit/join',(req,res)=>{
    if(authorizeGuest(v,req))return res.json({joined:true});
    const code=req.body?.invite;
    if(!validInvite(code))return res.status(403).json({error:expired});
    const session=key();v.invite=v.inviteHash=null;v.guestHash=digest(session);
    v.players.friend=peer('Friend','friend',appearance,v.players.host.pos);
    res.cookie('od_visit',session,{httpOnly:true,sameSite:'strict',secure:v.mode==='internet',path:'/visit',maxAge:v.until-now()});res.json({joined:true});
   });
   app.use('/visit',(req,res,next)=>authorizeGuest(v,req)?next():res.status(401).json({error:'Your visit has ended. Ask the host for a fresh invitation.'}));
   for(const name of assets)if(name.startsWith('world/art/'))app.get('/visit/art/'+name.slice(10),(_q,res)=>res.sendFile(path.join(publicRoot,name)));
   app.post('/visit/profile',(req,res)=>{
    const p=v.players.friend,b=req.body||{},name=text(b.name,24);
    if(!name||!b.look||!Object.keys(counts).every(k=>Number.isInteger(b.look[k])&&b.look[k]>=0&&b.look[k]<counts[k]))return res.status(400).json({error:'Choose a name and valid character appearance.'});
    p.name=name;p.look=Object.fromEntries(Object.keys(counts).map(k=>[k,b.look[k]]));p.created=true;p.at=now();res.json(roleView(v,'friend'));
   });
   app.get('/visit/world',(req,res)=>{
    if(!v.cast||now()-v.castAt>1000){
     v.cast=snapshot(v.owner).filter(a=>a.id!=='hale'&&a.room!=='tower').map(a=>({id:a.id,name:a.name,x:a.x,y:a.y,room:a.room,attendance:a.attendance,pose:a.pose,poseAt:a.poseAt,facing:a.facing,seated:!!a.seated,activity:a.attendance==='invited'?'Walking to meeting':a.activity?.startsWith('Walking')?'Walking':'At station'}));v.castAt=now();
    }res.json({seats:v.cast,player:roleView(v,'friend'),host:roleView(v,'host'),partyAdmitted:!!v.partyAdmitted});
   });
   app.post('/visit/sync',(req,res)=>{try{res.json(sync(v,'friend',req.body||{}));}catch(e){res.status(400).json({error:e.message});}});
   app.get('/visit/party',(req,res)=>{try{requireValue(v.partyAdmitted&&v.players.friend?.created&&partyView,'Party access is not granted.');res.json(partyView(v.owner));}catch(e){res.status(403).json({error:e.message});}});
   app.post('/visit/party',(req,res)=>{try{requireValue(v.partyAdmitted&&v.players.friend?.created&&partySend,'Party access is not granted.');const b=req.body||{},id=b.request;v.partyRequests??=new Set();requireValue(v.partyRequests.has(id)||v.partyRequests.size<12,'Guest Party message allowance reached.');const result=partySend(v.owner,b,'Guest: '+v.players.friend.name,v.partyGrant);v.partyRequests.add(id);res.json({queued:result.queued??0,messageId:result.message?.id||null});}catch(e){res.status(403).json({error:e.message});}});
   app.post('/visit/leave',(req,res)=>{v.partyAdmitted=false;v.guestHash=null;delete v.players.friend;res.clearCookie('od_visit',{path:'/visit'});res.json({left:true});});
   app.use((_req,res)=>res.sendStatus(404));return app;
 }
 async function start(visitor,profile,b){
   requireValue(profile.created,'Create your character before inviting a friend.');
   requireValue(['internet','lan'].includes(b.mode),'Choose an Internet or local network invite.');
   if(active){requireValue(active.owner===visitor,'Another host is already sharing this world.');return view(visitor);}
   const name=text(b.name,24)||'Host';let addr='127.0.0.1';
   if(b.mode==='lan'){const list=networks();requireValue(list.length,'No local network address is available. Connect to Wi-Fi or use Internet invite.');addr=list.includes(b.address)?b.address:list[0];}
   const v={probe:crypto.randomBytes(16).toString('hex'),owner:visitor,mode:b.mode,state:'opening',href:'',until:now()+expiresIn,players:{host:peer(name,'host',profile.look,profile.pos)},history:[],abort:new AbortController()};
   active=v;recentIssue='';issue(v);
   try{
    v.server=http.createServer({requestTimeout:12000,headersTimeout:10000},guestApp(v));
    await new Promise((ok,no)=>{v.server.once('error',no);v.server.listen(0,addr,()=>{v.server.removeListener('error',no);ok();});});
    v.server.on('error',e=>close(v,e.message));const port=v.server.address().port;
    if(b.mode==='lan'){v.href='http://'+addr+':'+port;v.state='ready';}
    else{void tunnel(directory,port,v.abort.signal,msg=>close(v,msg),v.probe).then(link=>{
       if(active!==v){link.close();return;}v.tunnel=link;v.href=link.href;v.state='ready';issue(v);
     }).catch(err=>close(v,'Could not open the Internet invite. '+err.message));}
    v.timer=setInterval(()=>{if(now()>=v.until)close(v,'This visit expired.');},3000);v.timer.unref();return view(visitor);
   }catch(e){close(v,e.message);throw e;}
 }
 async function checkInvite(visitor){
  const v=activeFor(visitor);
  requireValue(v&&v.state==='ready'&&view(visitor).link,'Create a fresh invitation. The previous one expired or was used.');
  // Only contact the address issued by this visit. Never send the invitation fragment.
  try{
   const r=await probeFetch(v.href+'/visit/ready',{redirect:'error',cache:'no-store',signal:AbortSignal.any([v.abort.signal,AbortSignal.timeout(6000)])});
   requireValue(r.ok&&(await r.json()).visit===v.probe,'Visit identity mismatch');
  }catch{
   throw Error('This guest address could not reach your visit. End the visit and create a new Internet invite.');
  }
  const current=view(visitor);
  requireValue(active===v&&current.link,'The invitation changed during the check. Open Play with a friend again.');
  return current;
 }
 function replace(visitor){
  const v=activeFor(visitor);requireValue(v,'Create a visit first.');v.partyAdmitted=false;v.guestHash=null;delete v.players.friend;v.history.length=0;issue(v);return view(visitor);
 }
 function hostSync(visitor,b){
  const v=activeFor(visitor);if(!v)return {active:false};return {...sync(v,'host',b),active:true};
 }
 return {view,start,replace,checkInvite,hostSync,networks,prepare:async()=>{await prepareTunnel(directory);return {ready:true};},guestGrant(visitor){const v=activeFor(visitor);return v?.partyAdmitted?v.partyGrant:null;},admittedGuest(visitor){const v=activeFor(visitor);return v?.partyAdmitted&&v.players.friend?.created?roleView(v,'friend'):null;},admit(visitor,admitted){const v=activeFor(visitor);requireValue(v?.players.friend?.created,'No connected guest.');if(admitted&&!v.partyAdmitted)v.partyGrant=crypto.randomUUID();if(!admitted)v.partyGrant=null;v.partyAdmitted=admitted;return view(visitor);},stop(visitor){const v=activeFor(visitor);if(v)close(v,'',true);return {active:false};},shutdown(){if(active)close(active);}};
}
module.exports={createVisits};

