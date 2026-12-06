'use strict';
const crypto=require('node:crypto');
const fs=require('node:fs');
const {write}=require('./persistJSON');
const days=90, name='od_meeting_owner_v8';
const routes=new Set(['/gd07/board-paper','/gd71/meeting-ticket','/gd11-local-board/models','/gd11-local-board/resume','/gd11-local-board/close','/gd11-world-meeting','/gd11-visit','/gd112-room','/gd12-events','/gd12-party','/gd14-world','/gd14-chat']);
function meetingSessions(file,ownerToken){
 const digest=value=>crypto.createHmac('sha256',ownerToken).update(value).digest('hex');
 function read(){return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{};}
 function key(req){const raw=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(name+'='))?.slice(name.length+1);return raw&&/^[a-f0-9]{64}$/.test(raw)?digest(raw):null;}
 function valid(req){const id=key(req),s=id&&read()[id];return !!s&&s.host===req.headers.host&&s.until>Date.now();}
 function set(req,res,lock){
  const rows=read(),old=key(req);if(old)delete rows[old];
  for(const [id,s] of Object.entries(rows))if(s.until<=Date.now())delete rows[id];
  const raw=lock?'':crypto.randomBytes(32).toString('hex');
  if(!lock)rows[digest(raw)]={host:req.headers.host,until:Date.now()+days*86400000};
  write(file,rows);res.cookie(name,raw,{httpOnly:true,sameSite:'strict',secure:req.secure,path:'/api/governance',maxAge:lock?0:days*86400000});
 }
 return {handle(req,res,next,authenticate){
  const origin=req.protocol+'://'+req.headers.host,same=req.headers.origin===origin;
  if(req.path==='/gd8/session'){
   if(req.method==='GET')return res.json({unlocked:valid(req)});
   if(!same)return res.sendStatus(403);
   if(req.method==='POST'&&authenticate(req.headers.authorization?.replace(/^Bearer /,''))){set(req,res,false);return res.json({unlocked:true});}
   if(req.method==='DELETE'){set(req,res,true);return res.json({unlocked:false});}
   return res.sendStatus(401);
  }
  if(req.method==='POST'&&routes.has(req.path)&&same&&valid(req))return next();
  if(!authenticate(req.headers.authorization?.replace(/^Bearer /,'')))return res.sendStatus(401);
  return next();
 }};
}
module.exports={meetingSessions};
