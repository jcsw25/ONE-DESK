'use strict';
const {getAgent}=require('./contextBuilder');
function method(name){return getAgent(name).analytic_method}
function paragraphs(text){return String(text||'').split(/\n+/).map(s=>s.trim()).filter(Boolean)}
function rationale(text){
 const lines=paragraphs(text);
 return (lines.find(s=>/^RATIONALE\s*:/i.test(s))||lines.find(s=>/^THESIS\s*:/i.test(s))||lines[0]||'').replace(/^(RATIONALE|THESIS):\s*/i,'');
}
function shingles(text){const words=text.toLowerCase().replace(/\[live-\d+\]/g,'').match(/[\p{L}\p{N}]+/gu)||[];return new Set(words.slice(3).map((_,i)=>words.slice(i,i+4).join(' ')))}
function assess(text,prior){
 const why=rationale(text),current=shingles(why);
 if(current.size<12)return {why,issue:'Rationale too short to assess'};
 for(const t of prior){const other=shingles(t.review?.why||rationale(t.text));
  const overlap=[...current].filter(x=>other.has(x)).length;
  if(other.size>=12&&overlap/Math.max(1,Math.min(current.size,other.size))>=0.72)return {why,issue:'Substantial wording overlap with '+t.name};
 }
 return {why,issue:null};
}
module.exports={method,assess,rationale};
