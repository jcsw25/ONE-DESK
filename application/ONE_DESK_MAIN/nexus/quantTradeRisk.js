'use strict';
/** Deterministic paper-plan risk preview. NO side effects, no broker keys, no API
 * orders, and no automatic strategy/model admission. This is not a live risk engine. */
const ASSETS=new Set(['sp500','btc','gold','oil','nvda']);
const SETTINGS=Object.freeze({maxNotionalUsd:2500,maxPlanRiskUsd:125,maxTotalExposureUsd:10000,minNetRewardRisk:1.5,maxQuoteAgeMs:90000,entryDeviationPct:2.5,feeBps:10,slippageBps:5,maxPaperLeverage:1});
function finite(value){return typeof value==='number'&&Number.isFinite(value)&&value>0;}
function round(v,d=2){return Number(v.toFixed(d));}
function validate(plan,{quote,paper,now=Date.now(),settings=SETTINGS}={}){
 if(!plan||typeof plan!=='object'||!ASSETS.has(plan.assetId)||!['long','short'].includes(plan.side))throw Error('Choose a supported asset and long or short direction');
 const {entryPrice,stopPrice,targetPrice,notionalUsd}=plan;
 if(![entryPrice,stopPrice,targetPrice,notionalUsd].every(finite))throw Error('Entry, stop, target and notional must be positive finite numbers');
 const reasons=[];
 if(notionalUsd>settings.maxNotionalUsd||notionalUsd<25)reasons.push('Notional must be between $25 and the paper desk limit of $2,500.');
 if(plan.side==='long'&&(stopPrice>=entryPrice||targetPrice<=entryPrice))reasons.push('Long plan requires stop below entry and target above entry.');
 if(plan.side==='short'&&(stopPrice<=entryPrice||targetPrice>=entryPrice))reasons.push('Short plan requires stop above entry and target below entry.');
 const quoteValid=quote?.status==='observed'&&finite(quote.price)&&Number.isFinite(Date.parse(quote.sourceAt))&&Number.isFinite(Date.parse(quote.fetchedAt));
 if(!quoteValid)reasons.push('A real, sourced market quote is unavailable; no trade plan can be admitted.');
 else{
  const received=Date.parse(quote.fetchedAt),origin=Date.parse(quote.sourceAt);
  if(received>now+30000||origin>now+30000||now-received>settings.maxQuoteAgeMs||now-origin>72*3600000)reasons.push('Reference quote is expired, future-dated or source-stale.');
  if(Math.abs(entryPrice-quote.price)/quote.price*100>settings.entryDeviationPct)reasons.push('Entry is too far from the observed reference quote; update the proposed entry.');
 }
 const existing=paper&&typeof paper==='object'?paper:{};
 if(existing.paperEnabled!==true)reasons.push('Paper simulator must be explicitly enabled before any simulated order.');
 if(existing.positions?.[plan.assetId])reasons.push('An existing position in this asset must be closed first.');
 if(Number.isFinite(existing.openExposureUsd)&&existing.openExposureUsd+notionalUsd>settings.maxTotalExposureUsd)reasons.push('Aggregate paper exposure limit exceeded.');
 if(!['sp500','btc','gold','oil','nvda'].includes(plan.assetId))reasons.push('Unsupported market');
 const qty=notionalUsd/entryPrice,stopLossUsd=qty*Math.abs(entryPrice-stopPrice),grossRewardUsd=qty*Math.abs(targetPrice-entryPrice);
 const roundTripCosts=notionalUsd*(settings.feeBps+settings.slippageBps)*2/10000;
 const worstCaseLossUsd=stopLossUsd+roundTripCosts;
 const netExpectedRewardUsd=grossRewardUsd-roundTripCosts;
 const rewardRisk=worstCaseLossUsd>0?netExpectedRewardUsd/worstCaseLossUsd:0;
 if(worstCaseLossUsd>settings.maxPlanRiskUsd)reasons.push('Worst-case stop-loss plus modeled fees/slippage exceeds $125 paper risk budget.');
 if(!Number.isFinite(rewardRisk)||rewardRisk<settings.minNetRewardRisk)reasons.push('Modeled net reward-to-risk is below 1.5 after fees and slippage.');
 const checks=[
  {name:'Market quote & provenance',state:quoteValid?'observed':'missing'},
  {name:'Correct stop and target direction',state:reasons.some(x=>x.includes('Long plan')||x.includes('Short plan'))?'blocked':'passed'},
  {name:'Paper notional and exposure',state:reasons.some(x=>/Notional|exposure|existing position/.test(x))?'blocked':'passed'},
  {name:'Stop risk and cost model',state:worstCaseLossUsd<=settings.maxPlanRiskUsd?'passed':'blocked'},
  {name:'Net reward-to-risk',state:rewardRisk>=settings.minNetRewardRisk?'passed':'blocked'},
  {name:'Venue/testnet/live authority',state:'NOT AVAILABLE — live orders disabled'}
 ];
 return {
  verdict:reasons.length?'BLOCKED':'PAPER_REVIEW_ELIGIBLE',
  reasons,checks,simulatedOnly:true,liveOrderAuthority:false,executionInitiated:false,
  source:quoteValid?{provider:quote.provider||'unattributed',sourceAt:quote.sourceAt,fetchedAt:quote.fetchedAt,referencePrice:quote.price}:null,
  metrics:{quantity:round(qty,8),grossStopLossUsd:round(stopLossUsd),modeledRoundTripCostsUsd:round(roundTripCosts),worstCaseLossUsd:round(worstCaseLossUsd),netTargetRewardUsd:round(netExpectedRewardUsd),netRewardRisk:round(rewardRisk),paperExposureAfterUsd:round((Number(existing.openExposureUsd)||0)+notionalUsd)},
  limits:settings,disclaimer:'Preview does not submit a paper or live order. Reference market prices are not fills. Gaps, partial fills, borrow/funding and tail outcomes can exceed modelled risk.'
 };
}
module.exports={validate,SETTINGS};
