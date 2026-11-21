'use strict';
const stop=new Set('what when where which this that with have about from would could should please remember conversation discussed earlier again tell me you your the and for are was our can'.split(' '));
function recall(messages,query,{limit=6,budget=6000}={}){
 const words=[...new Set((query.toLowerCase().match(/[a-z0-9]{3,}/g)||[]).filter(w=>!stop.has(w)))];
 const ranked=messages.map((m,index)=>({m,index,score:words.reduce((n,w)=>n+(m.content?.toLowerCase().includes(w)?1:0),0)})).filter(x=>x.score&&['user','assistant'].includes(x.m.role)&&!['error','interrupted'].includes(x.m.status)).sort((a,b)=>b.score-a.score||b.index-a.index).slice(0,limit).sort((a,b)=>a.index-b.index);
 const result=[];for(const {m} of ranked){if(budget<=0)break;const content=m.content.slice(0,Math.min(1600,budget));budget-=content.length;result.push({id:m.id,at:m.at,role:m.role,content,truncated:content.length<m.content.length});}return result;
}
function context(messages,query){
 const recent=[];let budget=10000,index=messages.length;
 while(index>0){const m=messages[index-1];if(['error','interrupted'].includes(m.status)){index--;continue;}if(m.content.length>budget)break;recent.unshift({role:m.role,content:m.content});budget-=m.content.length;index--;}
 return {recent,older:recall(messages.slice(0,index),query),savedMessages:messages.length};
}
module.exports={recall,context};
