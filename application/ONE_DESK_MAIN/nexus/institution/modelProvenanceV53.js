'use strict';
/**
 * A restricted, explicit display of upstream-reported usage. NEVER an attestation.
 * No tokens, tickets, raw payloads, prompts, identifiers with arbitrary contents,
 * or credentials are copied into persistent mission records.
 */
const SAFE_ID=/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,95}$/;
function text(value){return typeof value==='string'&&SAFE_ID.test(value)?value:null;}
function count(value){return Number.isSafeInteger(value)&&value>=0&&value<=100_000_000?value:null;}
function amount(value){return typeof value==='number'&&Number.isFinite(value)&&value>=0&&value<=10_000?value:null;}
function extract(payload){
 if(!payload||typeof payload!=='object'||Array.isArray(payload))return null;
 const usage=payload.usage&&typeof payload.usage==='object'?payload.usage:{};
 const provider=text(payload.providerReported)||text(payload.provider)||text(usage.provider);
 const model=text(payload.modelReported)||text(payload.model)||text(usage.model);
 const requestId=text(payload.requestIdReported)||text(payload.request_id)||text(payload.requestId);
 const inputTokens=count(payload.inputTokensReported??usage.input_tokens??usage.prompt_tokens);
 const outputTokens=count(payload.outputTokensReported??usage.output_tokens??usage.completion_tokens);
 const costUsd=amount(payload.costUsdReported??usage.cost_usd??payload.cost_usd);
 if(!provider&&!model&&!requestId&&inputTokens===null&&outputTokens===null&&costUsd===null)return null;
 return {providerReported:provider,modelReported:model,requestIdReported:requestId,
  inputTokensReported:inputTokens,outputTokensReported:outputTokens,costUsdReported:costUsd,
  attribution:'GATEWAY_REPORTED_UNVERIFIED',providerAttested:false,
  limitations:'Gateway event metadata has not been independently reconciled against provider billing.'};
}
function summarize(responses){
 const receipts=responses.map(r=>r.modelReceipt||null);
 const providers=[...new Set(receipts.map(x=>x?.providerReported).filter(Boolean))];
 const models=[...new Set(receipts.map(x=>x?.modelReported).filter(Boolean))];
 const knownCosts=receipts.map(x=>x?.costUsdReported).filter(x=>x!==null&&x!==undefined);
 return {gatewayCompletionsObserved:responses.length,actualProvider:'UNVERIFIED',actualModel:'UNVERIFIED',
  gatewayReportedProviders:providers,gatewayReportedModels:models,
  gatewayReportedCostUsd:knownCosts.length===responses.length?Number(knownCosts.reduce((a,b)=>a+b,0).toFixed(6)):null,
  estimatedCostUsd:null,providerAttested:false,modelAttested:false,verifiedBilling:false,
  costStatus:knownCosts.length===responses.length?'gateway_reported_not_reconciled':'unknown_not_zero',
  upstreamToolUse:'zero-tools-enforced-by-session-policy',researchTruthIndependentlyVerified:false,
  ownerSigned:false,trading:'OFF'};
}
module.exports={extract,summarize};
