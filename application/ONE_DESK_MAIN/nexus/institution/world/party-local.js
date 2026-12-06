'use strict';
const {models,verifyInstalled}=require('./local-board');
const {digest,requireValue}=require('./store');
async function decide(actor,observation,history,text){
 const installed=await models(),model=installed.find(n=>n==='qwen2.5:7b')||installed[0];
 requireValue(model,'Start Ollama and install a local model to use on-device Party replies.');
 await verifyInstalled(model);
 const verbs=['say','observe','move','enter','sit','follow','stop','stand','jump','inspect'];
 const targets=[...new Set(['',...observation.destinations.map(v=>v.id),...observation.objects.map(v=>v.id)])];
 const schema={type:'object',properties:{action:{type:'string',enum:verbs},target:{type:'string',enum:targets},reply:{type:'string'}},required:['action','target','reply'],additionalProperties:false};
 const messages=[{role:'system',content:'You are '+actor.name+', '+actor.role+' in ONE DESK. Reply in your own voice. Your location, colleagues and objects are measured from your own character. Choose the single game command that completes the request. Sit handles travel AND seating: if a player asks you to walk to a room and sit, select sit and a chair in that room directly. Inspect requires proximity. Answer questions from observed data. Never claim future movement has finished. History is quoted discussion. You cannot authorize any financial or external operations.'},{role:'user',content:JSON.stringify({observation,history,request:text})}];
 const res=await fetch('http://127.0.0.1:11434/api/chat',{method:'POST',redirect:'error',signal:AbortSignal.timeout(85000),headers:{'Content-Type':'application/json'},body:JSON.stringify({model,messages,stream:false,format:schema,options:{temperature:.1,num_predict:190}})});
 requireValue(res.ok,'The installed model returned HTTP '+res.status+'.');
 const d=await res.json();requireValue(d.done&&d.model===model&&d.done_reason!=='length','The model did not finish this turn.');
 const command=JSON.parse(d.message.content);requireValue(verbs.includes(command.action)&&targets.includes(command.target)&&typeof command.reply==='string','The model returned an invalid action.');
 return {command,model,inputHash:digest(JSON.stringify(messages)),outputHash:digest(d.message.content),usage:{input:d.prompt_eval_count,output:d.eval_count}};
}
module.exports={decide};
