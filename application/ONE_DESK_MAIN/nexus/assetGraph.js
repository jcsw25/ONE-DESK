'use strict';
const crypto=require('crypto');
const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
const definitions={revenue:['RevenueFromContractWithCustomerExcludingAssessedTax','Revenues','SalesRevenueNet'],operatingExpenses:['OperatingExpenses'],costsAndExpenses:['CostsAndExpenses'],netIncome:['NetIncomeLoss','ProfitLoss'],operatingIncome:['OperatingIncomeLoss'],operatingCashFlow:['NetCashProvidedByUsedInOperatingActivities'],capitalExpenditure:['PaymentsToAcquirePropertyPlantAndEquipment'],equity:['StockholdersEquity'],assets:['Assets'],liabilities:['Liabilities'],currentDebt:['LongTermDebtCurrent'],noncurrentDebt:['LongTermDebtNoncurrent'],shortTermBorrowings:['ShortTermBorrowings'],interestExpense:['InterestExpense','InterestAndDebtExpense']};
const instant=new Set(['equity','assets','liabilities','currentDebt','noncurrentDebt','shortTermBorrowings']);
const unknown=(name,reason)=>({name,status:'unknown',value:null,reason});
function date(value){const n=Date.parse(value);return Number.isFinite(n)?n:null;}
function select(facts,tags,asOf,isInstant){
 for(const tag of tags){const rows=(facts?.[tag]?.units?.USD||[]).filter(r=>Number.isFinite(r.val)&&date(r.end)!==null&&date(r.filed)!==null&&date(r.end)<=asOf&&date(r.filed)<=asOf&&['10-K','10-Q','10-K/A','10-Q/A'].includes(r.form)&&r.accn&&(isInstant?!r.start:date(r.start)!==null&&date(r.start)<date(r.end)));
  if(!rows.length)continue;
  rows.sort((a,b)=>date(b.end)-date(a.end)||(isInstant?0:(date(a.end)-date(a.start))-(date(b.end)-date(b.start)))||date(b.filed)-date(a.filed));
  const latest=rows[0],duration=isInstant?0:Math.round((date(latest.end)-date(latest.start))/86400000)+1;
  // A sequential quarter is *not* a year-over-year comparison. Compare only
  // with the equivalent period approximately one calendar year earlier.
  const oneYearEarlier=iso=>{const d=new Date(iso+'T00:00:00Z');d.setUTCFullYear(d.getUTCFullYear()-1);return d.getTime();};
  const within10Days=(actual,target)=>Math.abs(date(actual)-target)<=10*86400000;
  const previous=rows.filter(r=>r.end!==latest.end&&within10Days(r.end,oneYearEarlier(latest.end))&&
   (isInstant||(
    Math.abs((date(r.end)-date(r.start))-(date(latest.end)-date(latest.start)))<=10*86400000&&
    within10Days(r.start,oneYearEarlier(latest.start))
   ))).sort((a,b)=>Math.abs(date(a.end)-oneYearEarlier(latest.end))-Math.abs(date(b.end)-oneYearEarlier(latest.end))||date(b.filed)-date(a.filed))[0];
  return {tag,latest,previous,duration};
 }return null;
}
function build({asset='TSLA',assetClass='Stock',record,rawFacts,records=[],now=Date.now(),guard=null}){
 const metrics={},sourceUsable=record?.status==='available'&&!record.stale&&!record.unavailable&&Number.isFinite(record.fetchedAt)&&record.fetchedAt<=now&&now-record.fetchedAt<=172800000;
 function put(name,value,unit,support,formula){const node={name,value,unit,status:'sourced',asset,...support,...(formula?{formula}:{} )};node.id='metric-'+hash(node);metrics[name]=node;guard?.append('evidence','System','shared',{tool:'asset_graph',result:node,verification:'Code-matched source values/formula; not investment advice'},{id:node.id});return node;}
 for(const [name,tags] of Object.entries(definitions)){
  const found=sourceUsable?select(rawFacts?.facts?.['us-gaap'],tags,now,instant.has(name)):null;
  if(!found){metrics[name]=unknown(name,sourceUsable?'No compatible reported USD concept':'Current validated company-facts retrieval unavailable');continue;}
  const {latest:r,tag,duration,previous}=found;
  const support={sourceId:record.id,source:record.source,fetchedAt:record.fetchedAt,asOf:r.end,filed:r.filed,start:r.start||null,durationDays:duration,form:r.form,accession:r.accn,concept:tag,rawRef:record.rawRef};
  put(name,r.val,'USD',support);
  if(previous){const priorSupport={...support,asOf:previous.end,filed:previous.filed,start:previous.start||null,durationDays:duration,form:previous.form,accession:previous.accn};const prior=put(name+'Previous',previous.val,'USD',priorSupport);if(previous.val!==0)put(name+'ChangePct',(r.val-previous.val)/Math.abs(previous.val)*100,'percent',{...support,inputs:[metrics[name].id,prior.id],comparisonType:'year_over_year',comparisonPeriod:previous.end,comparisonStart:previous.start||null},'(current - same-period prior year) / abs(same-period prior year) * 100');else metrics[name+'ChangePct']=unknown(name+'ChangePct','Prior-year period has a zero denominator');}
  else{metrics[name+'Previous']=unknown(name+'Previous','No filing for the same reporting period one year earlier');metrics[name+'ChangePct']=unknown(name+'ChangePct','Year-over-year comparison requires the same reporting period one year earlier');}
 }
 function ratio(name,numerator,denominator,multiplier=1){const a=metrics[numerator],b=metrics[denominator];if(a?.status!=='sourced'||b?.status!=='sourced'||a.asOf!==b.asOf||a.start!==b.start||b.value<=0){metrics[name]=unknown(name,'Requires matching periods and a positive denominator');return;}
  put(name,a.value/b.value*multiplier,multiplier===100?'percent':'ratio',{sourceId:record.id,source:record.source,rawRef:record.rawRef,fetchedAt:record.fetchedAt,asOf:a.asOf,start:a.start,inputs:[a.id,b.id]},`${numerator} / ${denominator}${multiplier===100?' * 100':''}`);
 }
 ratio('netMarginPct','netIncome','revenue',100);ratio('operatingMarginPct','operatingIncome','revenue',100);
 // Do not silently equate a long-term debt subtotal with total debt or infer missing borrowing as zero.
 const parts=['currentDebt','noncurrentDebt','shortTermBorrowings'].map(n=>metrics[n]);
 if(parts.every(p=>p.status==='sourced')&&new Set(parts.map(p=>p.asOf)).size===1){put('totalDebt',parts.reduce((n,p)=>n+p.value,0),'USD',{sourceId:record.id,source:record.source,rawRef:record.rawRef,fetchedAt:record.fetchedAt,asOf:parts[0].asOf,start:null,inputs:parts.map(p=>p.id)},'current long-term debt + noncurrent long-term debt + reported short-term borrowings');}else metrics.totalDebt=unknown('totalDebt','Complete debt components for the same date are unavailable; no missing component assumed zero');
 ratio('debtToEquity','totalDebt','equity');ratio('interestCoverageOperatingIncome','operatingIncome','interestExpense');
 const cash=metrics.operatingCashFlow,capex=metrics.capitalExpenditure;
 if(cash.status==='sourced'&&capex.status==='sourced'&&cash.asOf===capex.asOf&&cash.start===capex.start)put('freeCashFlow',cash.value-capex.value,'USD',{sourceId:record.id,source:record.source,rawRef:record.rawRef,fetchedAt:record.fetchedAt,asOf:cash.asOf,start:cash.start,inputs:[cash.id,capex.id]},'operating cash flow minus property/plant/equipment acquisition payments');else metrics.freeCashFlow=unknown('freeCashFlow','Cash flow and capex periods do not match or are missing');
 const market=records.filter(r=>r.asset===asset&&['yahoo_quote','crypto_quote','metal','yahoo_history'].includes(r.kind));
 for(const r of market.filter(r=>r.status==='available'&&!r.unavailable&&!r.stale)){
  if(Number.isFinite(r.value?.price)&&Number.isFinite(r.observedAt)&&r.observedAt<=now&&now-r.observedAt<=120000&&Number.isFinite(r.fetchedAt)&&r.fetchedAt<=now&&r.fetchedAt>=r.observedAt)put('price',r.value.price,r.value.currency||'USD',{sourceId:r.id,source:r.source,rawRef:r.rawRef,fetchedAt:r.fetchedAt,observedAt:r.observedAt,asOf:new Date(r.observedAt).toISOString()});
  if(r.kind==='yahoo_history'&&r.value?.rows?.length>=50){const values=r.value.rows.map(row=>row.value);put('momentum20SessionsPct',(values.at(-1)/values.at(-21)-1)*100,'percent',{sourceId:r.id,source:r.source,rawRef:r.rawRef,fetchedAt:r.fetchedAt,observedAt:r.observedAt,asOf:new Date(r.observedAt).toISOString()},'(latest completed close / close 20 sessions ago - 1) * 100');}
 }
 metrics.price??=unknown('price','Fresh source quote unavailable; market may be closed');
 const nodes=Object.values(metrics).filter(m=>m.id),anomalies=nodes.filter(m=>m.name.endsWith('ChangePct')&&Math.abs(m.value)>50).map(m=>({metricId:m.id,text:'Absolute comparable-period movement exceeds 50%; inspect reporting periods and restatements. This is a review flag, not a finding.'}));
 const news=records.filter(r=>r.kind==='rss'&&r.status==='available'&&!r.stale).flatMap(r=>(r.value?.articles||[]).filter(a=>new RegExp(asset==='TSLA'?'tesla|tsla':asset,'i').test(a.title)).map(a=>({...a,sourceId:r.id,verification:'headline_only'}))).slice(0,15);
 return {schemaVersion:1,asset,assetClass,builtAt:now,metrics,edges:nodes.flatMap(n=>(n.inputs||[n.sourceId]).map(id=>({from:n.id,to:id,type:n.formula?'derived_from':'reported_in'}))),news,anomalies,relationships:{competitors:[],suppliers:[],sectorIndices:[],commodities:[],status:'unknown',reason:'No verified relationship sources ingested; no static relationships invented'},opportunities:[],risks:[...(metrics.totalDebt.status==='unknown'?['Total debt completeness is unresolved.']:[]),...(metrics.price.status==='unknown'?['No fresh quote is available.']:[])],interpretation:'Financial values and formulas are source-matched. Credit quality, causality and investment implications require analysis; debt ratios do not establish safety.',tradeExecution:'OFF'};
}
module.exports={build,select};
