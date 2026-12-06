'use strict';
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'),{createHash}=require('node:crypto');
function inspect(file,anchor){
 if(!fs.existsSync(file))return {state:'not visited',events:0,head:null};
 let db;try{
  db=new DatabaseSync(file,{readOnly:true});db.exec('PRAGMA query_only=ON;BEGIN');let found=!anchor?.events,prev='genesis',events=0,last=null,discrepancy=null;
  for(const e of db.prepare('SELECT * FROM world_log ORDER BY seq').iterate()){
   const hash=createHash('sha256').update(JSON.stringify([prev,e.at,e.actor,e.kind,e.body])).digest('hex');if(e.hash!==hash||e.prev!==prev){discrepancy=e.seq;break;}prev=e.hash;events++;last=e;if(anchor?.events===events&&e.hash===anchor.head)found=true;}
  if(!found&&!discrepancy)discrepancy=anchor.events;const counts=db.prepare('SELECT state,count(*) AS n FROM initiatives GROUP BY state').all();db.exec('COMMIT');return {state:discrepancy?'discrepancy':'verified',events,head:prev,discrepancy,latest:last&&{at:last.at,actor:last.actor,kind:last.kind},initiatives:counts};
 }catch(e){return {state:'unavailable',error:String(e.message).slice(0,160)};}finally{db?.close();}
}
module.exports={inspect};
