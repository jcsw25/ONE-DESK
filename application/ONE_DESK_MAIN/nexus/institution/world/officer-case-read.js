'use strict';
const fs=require('node:fs'),{DatabaseSync}=require('node:sqlite');
function inspect(file,caseId){
 if(!fs.existsSync(file))return {cases:[]};
 const db=new DatabaseSync(file,{readOnly:true});
 try{db.exec('PRAGMA query_only=ON;BEGIN');if(!db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='gd112_sessions'").get())return {cases:[]};
  if(!caseId)return {cases:db.prepare("SELECT id,json_extract(data,'$.topic') topic FROM gd112_sessions WHERE json_extract(data,'$.officerAccess')=1 ORDER BY rowid DESC").all()};
  const c=db.prepare("SELECT id,json_extract(data,'$.topic') topic FROM gd112_sessions WHERE id=? AND json_extract(data,'$.officerAccess')=1").get(caseId);if(!c)throw Error('This case has no current Officer inspection grant.');
  const run=db.prepare('SELECT data FROM gd10_runs WHERE task=? ORDER BY rowid DESC LIMIT 1').get(caseId),r=run?JSON.parse(run.data):{};
  const report=new Map([...(r.reports||[]),...(r.supplements||[])].filter(x=>x.status==='returned').map(x=>[x.taskId,x.text]));
  return {...c,messages:db.prepare('SELECT author,at,kind,body,receipt FROM gd112_messages WHERE thread=? ORDER BY seq').all(caseId).map(m=>({author:m.author,at:m.at,kind:m.kind,receipt:m.receipt,text:m.body??report.get(m.receipt)??''}))};
 }finally{db.close();}
}
module.exports={inspect};
