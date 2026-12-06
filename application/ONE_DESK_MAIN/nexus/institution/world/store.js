'use strict';
const {DatabaseSync}=require('node:sqlite');
const {createHash,randomUUID}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path');
const map=require('../../public/world/map');
const registry=require('../roster.v1.3.json');
const extras=[['jarvis','JARVIS','Development Director'],['grey','Grey','Independent performance auditor'],['meridian','Meridian','Order routing'],['circuit','Circuit','Execution risk checks']];
const names={chairman:'Bobby',dimon:'G-Dragon',victor:'Kyle',eva:'Minnie'};
const seats=[...registry.agents.map(a=>({id:a.agent_id,name:names[a.agent_id]||a.display_name,role:a.role,avatar:'/agent-avatars/'+a.agent_id+'.webp'})),...extras.map(([id,name,role])=>({id,name,role,avatar:id==='jarvis'?'/jarvis-avatar-v016.svg':'/agent-avatars/'+id+'.svg'}))];
const requireValue=(ok,msg)=>{if(!ok)throw Error(msg);};
const digest=s=>createHash('sha256').update(s).digest('hex');
const appearance={skin:1,hair:1,style:0,eyes:0,eyeColor:0,face:0,outfit:0,coat:0,shoes:0,accessory:0};
const counts={skin:6,hair:9,style:6,eyes:3,eyeColor:5,face:5,outfit:6,coat:7,shoes:4,accessory:6};
function openStore(file,{now=Date.now}={}){
  fs.mkdirSync(path.dirname(file),{recursive:true});
  const db=new DatabaseSync(file);
  db.exec("PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000; PRAGMA foreign_keys=ON;");
  db.exec("CREATE TABLE IF NOT EXISTS world_meta(k TEXT PRIMARY KEY,v TEXT NOT NULL); CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,info TEXT NOT NULL); CREATE TABLE IF NOT EXISTS world_log(seq INTEGER PRIMARY KEY,at INTEGER NOT NULL,actor TEXT NOT NULL,kind TEXT NOT NULL,body TEXT NOT NULL,prev TEXT NOT NULL,hash TEXT NOT NULL); CREATE TABLE IF NOT EXISTS chats(id INTEGER PRIMARY KEY,at INTEGER,scope TEXT,author TEXT,body TEXT,request TEXT UNIQUE); CREATE TABLE IF NOT EXISTS initiatives(id TEXT PRIMARY KEY,state TEXT,data TEXT); CREATE TABLE IF NOT EXISTS trade_reviews(id TEXT PRIMARY KEY,data TEXT); CREATE TABLE IF NOT EXISTS snapshots(day INTEGER PRIMARY KEY,at INTEGER,data TEXT); CREATE TABLE IF NOT EXISTS scores(player TEXT,game TEXT,score INTEGER,PRIMARY KEY(player,game));");
  const one=(sql,...args)=>db.prepare(sql).get(...args);
  const all=(sql,...args)=>db.prepare(sql).all(...args);
  const run=(sql,...args)=>db.prepare(sql).run(...args);
  const get=(k,backup)=>{const r=one('SELECT v FROM world_meta WHERE k=?',k);return r?JSON.parse(r.v):backup;};
  const set=(k,v)=>run('INSERT OR REPLACE INTO world_meta VALUES (?,?)',k,JSON.stringify(v));
  const tx=fn=>{db.exec('BEGIN IMMEDIATE');try{const x=fn();db.exec('COMMIT');return x;}catch(e){db.exec('ROLLBACK');throw e;}};
  function event(actor,kind,data){
    const prev=one('SELECT hash FROM world_log ORDER BY seq DESC LIMIT 1')?.hash||'genesis';
    const at=now(),body=JSON.stringify(data),hash=digest(JSON.stringify([prev,at,actor,kind,body]));
    run('INSERT INTO world_log(at,actor,kind,body,prev,hash) VALUES(?,?,?,?,?,?)',at,actor,kind,body,prev,hash);return hash;
  }
  function verify(){let prev='genesis';for(const e of db.prepare('SELECT * FROM world_log ORDER BY seq').iterate()){if(e.prev!==prev||e.hash!==digest(JSON.stringify([prev,e.at,e.actor,e.kind,e.body])))return {healthy:false,seq:e.seq};prev=e.hash;}return {healthy:true,head:prev};}
  if(!get('format',0))tx(()=>{set('format',1);set('founded',now());event('system','world-founded',{version:1});});
  requireValue(get('format')===1,'This world requires a newer application.');
  if(!get('headquartersRevision'))tx(()=>{
    for(const row of all('SELECT id,info FROM players')){
      const p=JSON.parse(row.info);
      if(p.pos?.room==='hq'&&map.blocked('hq',p.pos.x,p.pos.y)){
        p.pos={room:'hq',x:400,y:475};run('UPDATE players SET info=? WHERE id=?',JSON.stringify(p),row.id);
      }
    }
    set('headquartersRevision',2);
  });
  function player(id){const row=one('SELECT info FROM players WHERE id=?',id);return row?JSON.parse(row.info):{created:false,look:{...appearance},pos:{...map.home},party:[],follow:true,score:0};}
  function save(id,value){run('INSERT OR REPLACE INTO players VALUES (?,?)',id,JSON.stringify(value));return value;}
  function profile(id,look){
    requireValue(look&&Object.keys(counts).every(k=>Number.isInteger(look[k])&&look[k]>=0&&look[k]<counts[k]),'Select a valid character appearance.');
    const p=player(id);p.look=Object.fromEntries(Object.keys(counts).map(k=>[k,look[k]]));p.created=true;return save(id,p);
  }
  function move(id,pos){
    requireValue(pos&&(pos.room==='town'||map.rooms.has(pos.room))&&[pos.x,pos.y].every(Number.isFinite)&&!map.blocked(pos.room,pos.x,pos.y),'Destination is outside the walkable area.');
    const p=player(id);p.pos={room:pos.room,x:Math.round(pos.x*10)/10,y:Math.round(pos.y*10)/10};return save(id,p);
  }
  function party(id,{action,agent},busy=[]){
    const p=player(id);if(action==='invite'){requireValue(seats.some(s=>s.id===agent&&s.id!=='hale'),'Choose an available institution colleague.');requireValue(!busy.includes(agent),'That colleague is in a meeting.');requireValue(p.party.includes(agent)||p.party.length<6,'A party can host six colleagues.');p.party=[...new Set([...p.party,agent])];}
    else if(action==='remove')p.party=p.party.filter(s=>s!==agent);
    else if(action==='disband')p.party=[];else if(action==='follow'||action==='stay')p.follow=action==='follow';else throw Error('Unknown party action.');
    return save(id,p);
  }
  function scope(id,channel,room){requireValue(['world','party','nearby'].includes(channel),'Unknown channel.');return channel==='party'?'party/'+id:channel==='nearby'?'nearby/'+room:'world';}
  function post(id,{channel,text,request}){
    const p=player(id),value=String(text||'').trim();requireValue(p.created&&value.length>0&&value.length<=600,'Enter a message of 1–600 characters.');
    requireValue(/^[a-zA-Z0-9-]{10,80}$/.test(request),'Message identifier required.');
    const key=id+'/'+request,where=scope(id,channel,p.pos.room);
    if(!one('SELECT id FROM chats WHERE request=?',key)){requireValue(!one('SELECT id FROM chats WHERE author=? AND at>? LIMIT 1 OFFSET 11',id,now()-60000),'Please slow down before posting again.');run('INSERT INTO chats(at,scope,author,body,request) VALUES(?,?,?,?,?)',now(),where,id,value,key);}
    return messages(id,channel);
  }
  function messages(id,channel){return all('SELECT id,at,author,body FROM chats WHERE scope=? ORDER BY id DESC LIMIT 60',scope(id,channel,player(id).pos.room)).reverse().map(m=>({id:m.id,at:m.at,name:m.author===id?'You':'Local visitor',text:m.body}));}
  return {db,one,all,run,tx,get,set,event,verify,now,player,save,profile,move,party,post,messages,close:()=>db.close()};
}
module.exports={openStore,seats,appearance,counts,requireValue,digest,randomUUID};
