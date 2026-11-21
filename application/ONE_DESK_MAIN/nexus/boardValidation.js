'use strict';
function errors(output,context={}){
 const issues=[];
 const text=output?.text||'';
 for(const m of text.matchAll(/\b(increase|rise|gain|decrease|fall|decline|drop)\w*\s+from\s+\$?([\d,]+(?:\.\d+)?)\s+to\s+\$?([\d,]+(?:\.\d+)?)/gi)){
  const a=Number(m[2].replace(/,/g,'')),b=Number(m[3].replace(/,/g,''));const up=/^(increase|rise|gain)/i.test(m[1]);
  if(up?b<=a:b>=a)issues.push(`Numerical contradiction: ${m[2]} to ${m[3]} is ${b>a?'an increase':b<a?'a decrease':'unchanged'}, not ${m[1]}. Correct the interpretation using the actual observations; do not alter the prices.`);
 }
 if(context.agentName==='Ada'&&context.assignedTask&&output?.taskUpdate?.status!=='blocked'&&!output?.assignments?.length)issues.push('Your coordinator task requires a concrete next action assigned to a named owner with a measurable acceptance criterion using assignments, or taskUpdate.status=blocked with the exact blocker. Commentary alone does not complete coordination.');
 return issues;
}
module.exports={errors};
