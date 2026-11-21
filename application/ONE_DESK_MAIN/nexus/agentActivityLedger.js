'use strict';
// Durable run/error metadata only; NEVER store raw chat messages, prompts or Owner tokens.
// An unfinished run after a restart becomes an explicit error, never a green light.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
function create({file=path.join(__dirname,'data','agent-activity.json'),clock=Date.now}={}) {
  fs.mkdirSync(path.dirname(file),{recursive:true});
  let stored={runs:[],issues:{},lastFinished:{}};
  try {stored=JSON.parse(fs.readFileSync(file,'utf8'));} catch(e) {if(e.code!=='ENOENT')throw e;}
  if(!Array.isArray(stored.runs)||typeof stored.issues!=='object'||!stored.issues||typeof stored.lastFinished!=='object'||!stored.lastFinished)throw Error('Invalid agent activity state');
  const state={runs:[],issues:{...stored.issues},lastFinished:{...stored.lastFinished}};
  for(const run of stored.runs)if(typeof run.name==='string'){
    state.issues[run.name]={at:clock(),message:'Interrupted work after application restart; retry or review this agent task.',kind:'interrupted'};
  }
  const save=()=>{const tmp=file+'.'+process.pid+'.'+crypto.randomUUID()+'.tmp';fs.writeFileSync(tmp,JSON.stringify(state));fs.renameSync(tmp,file);};
  if(stored.runs.length)save();
  function begin(name,kind='model inference') {
    if(typeof name!=='string'||!require('./boardProfiles').some(a=>a.name===name))return ()=>{};
    const id=crypto.randomUUID(),startedAt=clock();
    state.runs.push({id,name,kind:String(kind).slice(0,80),startedAt});
    save();let ended=false;
    return (error=null)=>{
      if(ended)return;ended=true;
      state.runs=state.runs.filter(run=>run.id!==id);
      if(error)state.issues[name]={at:clock(),kind:'execution_failure',message:String(error.message||error).slice(0,240)};
      else if(!state.runs.some(run=>run.name===name)){delete state.issues[name];state.lastFinished[name]=clock();}
      save();
    };
  }
  function snapshot(){return {runs:state.runs.map(({id,...safe})=>safe),issues:{...state.issues},lastFinished:{...state.lastFinished}};}
  return {begin,snapshot};
}
let current;
function get(){return current||(current=create());}
module.exports={create,get};
