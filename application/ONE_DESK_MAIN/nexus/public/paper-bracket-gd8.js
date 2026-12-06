'use strict';
(function(root){
 function issues(b,equity){
  const errors=[];
  function range(field,label,min,max,integer=false){const n=b[field];if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))errors.push({field,text:label+' must be '+(integer?'a whole number ':'')+'between '+min.toLocaleString('en-US')+' and '+max.toLocaleString('en-US')+'.'});}
  range('notionalUsd','Size (USD)',50,10000);range('stopPct','Stop loss (%)',0.5,10);range('targetPct','Take profit (%)',1,30);range('holdHours','Exit hours',1,720,true);
  if(!errors.length&&Number.isFinite(equity)){
   const cap=Math.min(10000,equity*.10,equity*.005/(b.stopPct/100));
   if(b.notionalUsd>cap)errors.push({field:'notionalUsd',text:'At this stop distance and current paper equity, size can be at most $'+(Math.floor(cap*100)/100).toLocaleString('en-US')+'.'});
  }
  return errors;
 }
 if(typeof module==='object'&&module.exports)module.exports={issues};else root.paperBracketGD8={issues};
})(typeof window==='undefined'?globalThis:window);
