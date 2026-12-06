'use strict';
let directory,expires=0;
const normalize=name=>String(name||'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\b(incorporated|inc|corporation|corp|limited|ltd|plc)\b/g,' ').replace(/\s+/g,' ').trim();
function findIssuer(directory,subject){
 const name=normalize(subject),padded=' '+name+' ';
 const listed=directory.filter(x=>['NASDAQ','NYSE','AMEX'].includes(x.exchange));
 const exact=listed.filter(x=>x.name===name);
 if(exact.length)return exact;
 const inside=listed.filter(x=>x.name.length>=6&&x.name.includes(' ')&&padded.includes(' '+x.name+' '));
 const distinct=[...new Set(inside.map(x=>x.name))];
 if(distinct.length!==1)return [];
 return inside;
}
async function listedSecurities(){
 if(!directory||Date.now()>expires){
  const response=await fetch('https://www.sec.gov/files/company_tickers_exchange.json',{signal:AbortSignal.timeout(5000)});
  if(!response.ok)throw Error('HTTP '+response.status);
  const {data,fields}=await response.json();const col=k=>fields.indexOf(k);
  if(!Array.isArray(data)||['name','ticker','exchange'].some(k=>col(k)<0))throw Error('Unrecognized directory');
  directory=data.map(row=>({name:normalize(row[col('name')]),displayName:row[col('name')],symbol:row[col('ticker')],exchange:String(row[col('exchange')]).toUpperCase()}));expires=Date.now()+86400000;
 }
 return directory;
}
async function identify(subject){
 const directory=await listedSecurities();
 const matches=findIssuer(directory,subject);
 if(matches.length===1)return matches[0];
 // Some issuers also list warrants. Confirm the common stock's security description before using it.
 if(matches.length===2){
  const [base,other]=matches.sort((a,b)=>a.symbol.length-b.symbol.length);
  if(other.exchange===base.exchange&&[base.symbol+'W',base.symbol+'WS'].includes(other.symbol)){
   const url='https://api.nasdaq.com/api/quote/'+encodeURIComponent(base.symbol)+'/info?assetclass=stocks';
   const response=await fetch(url,{signal:AbortSignal.timeout(5000)});
   if(response.ok){const info=(await response.json()).data;if(info?.symbol===base.symbol&&/common stock|ordinary shares/i.test(info.companyName)&&!/warrant/i.test(info.companyName))return base}
  }
 }
 return null;
}
// Verify an operator's reported parent from its own published record. A name in a
// question is never sufficient evidence of a listing or an executable quote.
async function operatorReference(subject,request=fetch){
 if(!/\b(?:simba\s+telecom|tuas\s+limited)\b/i.test(subject))return null;
 const url='https://support.simba.sg/api/v2/help_center/en-us/articles/5667203186713.json';
 const response=await request(url,{signal:AbortSignal.timeout(6500)});
 if(!response.ok)throw Error('SIMBA company record HTTP '+response.status);
 const {article}=await response.json();
 const body=String(article?.body||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;|\u00a0/g,' ').replace(/\s+/g,' ');
 const verified=body.match(/SIMBA Telecom\s+is the primary business entity of\s+(Tuas Limited)\s*\(\s*ASX\s*:\s*([A-Z]{2,5})\s*\)/i);
 if(!verified||!Number.isFinite(Date.parse(article?.updated_at)))throw Error('The operator document does not establish a dated listed-parent relationship.');
 return {name:verified[1],exchange:'ASX',symbol:verified[2].toUpperCase(),provider:'SIMBA Telecom',url,reportedAt:article.updated_at,
  excerpt:'In its corporate profile, SIMBA Telecom identifies '+verified[1]+' (ASX:'+verified[2].toUpperCase()+') as its listed parent. This document supports the reported entity relationship. Current trading status, financial performance and executable price require separate evidence.'};
}
module.exports={identify,findIssuer,operatorReference,listedSecurities,normalize};
