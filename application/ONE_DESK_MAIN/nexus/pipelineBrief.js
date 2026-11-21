'use strict';
async function generate(records,{model,guard,request=fetch}={}){
 const sources=records.map((r,sourceIndex)=>({sourceIndex,id:r.id,kind:r.kind,items:r.summaryInput.map((item,itemIndex)=>({itemIndex,title:item.title||`${item.form} filed ${item.filed}; accession ${item.accession}`,publishedAt:item.publishedAt||item.filed}))}));
 const choices=sources.flatMap(s=>s.items.map(i=>s.sourceIndex+':'+i.itemIndex));
 if(!choices.length)throw Error('No supplied headlines or filing metadata');
 const format={type:'object',properties:{items:{type:'array',maxItems:1,items:{type:'object',properties:{selection:{type:'string',enum:choices},comment:{type:'string',maxLength:450}},required:['selection','comment'],additionalProperties:false}}},required:['items'],additionalProperties:false};
 const messages=[{role:'system',content:require('./honestyRules').block()+'You are Sana preparing a SOURCE-ONLY NEWS BRIEF, not answering a conversation. Select one supplied headline or filing metadata items worth reviewing. Return selection as sourceIndex:itemIndex (for example 0:0) plus one short comment explaining what an analyst should check next. Comments are opinions, not established facts. Do not claim full reports were read. Do not add figures, events or claims absent from the items. Return items:[] if nothing can be selected. No other tasks, memories or conversation context apply.'},{role:'user',content:JSON.stringify(sources)}];
 for(let attempt=0;attempt<2;attempt++){
  guard?.permission('Sana','infer');guard?.append('inference','Sana','shared',{purpose:'pipeline_brief',model,attempt:attempt+1,sourceIds:records.map(r=>r.id),recipients:require('./boardProfiles').map(p=>p.name)});
  const response=await request('http://127.0.0.1:11434/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(60000),body:JSON.stringify({model,messages,stream:false,format,options:{temperature:0,num_ctx:4096,num_predict:600}})});
  if(!response.ok)throw Error('Ollama brief HTTP '+response.status);
  const raw=(await response.json()).message?.content;let output,error;
  try{output=JSON.parse(raw);if(!Array.isArray(output?.items)||!output.items.length||output.items.length>1)throw Error('No usable source selections');const seen=new Set();for(const item of output.items){if(typeof item.selection==='string'&&choices.includes(item.selection)){[item.sourceIndex,item.itemIndex]=item.selection.split(':').map(Number);}if(!Number.isInteger(item.sourceIndex)||!Number.isInteger(item.itemIndex)||!sources[item.sourceIndex]?.items[item.itemIndex]||typeof item.comment!=='string'||!item.comment.trim()||item.comment.length>450)throw Error('Invalid source selection or comment');const key=item.sourceIndex+':'+item.itemIndex;if(seen.has(key))throw Error('Repeated source selection');seen.add(key);}}catch(e){error=e.message;}
  guard?.append('claim_validation','Sana','shared',{purpose:'pipeline_brief',attempt:attempt+1,output:output||null,error:error||null,status:error?'unavailable':'source_selection_valid; comments unverified',recipients:require('./boardProfiles').map(p=>p.name)});
  if(!error){guard?.permission('Sana','publish');return {briefVersion:2,text:output.items.map(item=>{const s=sources[item.sourceIndex],record=s.items[item.itemIndex];return record.title+'\nModel interpretation: '+item.comment+'\nSource: '+s.id;}).join('\n\n'),sourceIds:[...new Set(output.items.map(i=>sources[i.sourceIndex].id))],selections:output.items,model};}
  if(attempt===0)messages.push({role:'assistant',content:raw||'{}'},{role:'user',content:'One repair: '+error+'. Use only a listed selection string and a short comment.'});else throw Error(error);
 }
}
module.exports={generate};
