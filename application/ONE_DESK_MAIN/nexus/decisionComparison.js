'use strict';

// Stage 4: same-window, paired replay of the archived independent draft and
// Owner-reviewed recommendation. Both are evaluated from the Owner's decision
// timestamp. This measures association, NOT the causal benefit of debate.
const direction = action => action === 'buy' ? 'up' : action === 'sell' ? 'down' : null;
const probability = p => Number.isFinite(p) && p >= 0 && p <= 100 ? p / 100 : null;
const informative = p => direction(p?.action) !== null || probability(p?.probabilityUpPct) !== null;

function prepare(initial, final, benchmark) {
  const base={schemaVersion:1,window:'Owner decision to recorded forward horizon',
    limitation:'Paired descriptive replay, NOT a causal estimate of debate quality, trade return or agent skill.'};
  if(!initial || !final) return {...base,status:'unavailable',reason:'Initial or reviewed proposal was not preserved.'};
  if(initial.horizonDays !== final.horizonDays) return {...base,status:'incomparable',reason:'Original and reviewed forecasts have different horizons.'};
  // A draft with its own explicitly unverified factual claims is not a valid
  // quantitative comparator, even when the reviewed proposal later resolves them.
  if (Array.isArray(initial.unverifiedClaims) && initial.unverifiedClaims.length) {
    return {...base,status:'unscorable',reason:'Initial draft contained unverified claims; do not award debate improvement credit from it.'};
  }
  if(!informative(initial) || !informative(final)) return {...base,status:'unscorable',reason:'Both proposals need an explicit buy/sell direction or up-price probability.'};
  if(benchmark?.status !== 'pending') return {...base,status:'unscorable',reason:'No valid, fresh starting price at Owner decision time.'};
  return {...base,status:'pending',referenceAt:benchmark.createdAt,dueAt:benchmark.dueAt};
}
function score(comparison, benchmark, initial, final) {
  if(comparison?.status !== 'pending' || benchmark?.status !== 'evaluated') return comparison;
  if(!initial || !final || initial.horizonDays !== final.horizonDays ||
      benchmark.dueAt !== comparison.dueAt || benchmark.createdAt !== comparison.referenceAt) {
    return {...comparison,status:'integrity_hold',reason:'Saved comparison and benchmark horizons or timestamps disagree.'};
  }
  const result=benchmark.outcome?.result;
  if(!['up','down','flat'].includes(result))return {...comparison,status:'integrity_hold',reason:'Missing valid recorded outcome.'};
  const id=direction(initial.action),fd=direction(final.action);
  const initialDirectionalCorrect=id===null?null:id===result;
  const finalDirectionalCorrect=fd===null?null:fd===result;
  const ip=probability(initial.probabilityUpPct),fp=probability(final.probabilityUpPct);
  const event=result==='up'?1:0;
  const initialBrier=ip===null?null:(ip-event)**2;
  const finalBrier=fp===null?null:(fp-event)**2;
  return {...comparison,status:'evaluated',outcome:{result,
    initialAction:initial.action,finalAction:final.action,
    initialDirectionalCorrect,finalDirectionalCorrect,
    initialBrier,finalBrier,
    brierImprovement:initialBrier!==null&&finalBrier!==null?initialBrier-finalBrier:null,
    interpretation:'Same observed forward window from Owner decision. Positive improvement means lower squared forecast error; not proof the discussion caused it.'}};
}
function missing(comparison) {
  return comparison?.status==='pending'?{...comparison,status:'missing_outcome',reason:'No eligible source-backed observation in the permitted outcome window.'}:comparison;
}
function integrityHold(comparison) {
  return comparison?.status==='pending'?{...comparison,status:'integrity_hold',reason:'A saved decision snapshot failed its local integrity check.'}:comparison;
}
function summarize(cards) {
  const comparisons=cards.map(c=>c.comparison).filter(Boolean);
  const scored=comparisons.filter(c=>c.status==='evaluated');
  const directional=scored.filter(c=>c.outcome.initialDirectionalCorrect!==null&&c.outcome.finalDirectionalCorrect!==null);
  const probabilities=scored.filter(c=>c.outcome.brierImprovement!==null);
  const sum=(rows,field)=>rows.reduce((n,row)=>n+row.outcome[field],0);
  return {evaluated:scored.length,pending:comparisons.filter(c=>c.status==='pending').length,
    incomparable:comparisons.filter(c=>c.status==='incomparable').length,
    unscorable:comparisons.filter(c=>['unscorable','unavailable'].includes(c.status)).length,
    missingOutcome:comparisons.filter(c=>c.status==='missing_outcome').length,
    integrityHold:comparisons.filter(c=>c.status==='integrity_hold').length,
    directionalPairs:{n:directional.length,improved:directional.filter(c=>!c.outcome.initialDirectionalCorrect&&c.outcome.finalDirectionalCorrect).length,
      worsened:directional.filter(c=>c.outcome.initialDirectionalCorrect&&!c.outcome.finalDirectionalCorrect).length,
      unchanged:directional.filter(c=>c.outcome.initialDirectionalCorrect===c.outcome.finalDirectionalCorrect).length},
    probabilityPairs:{n:probabilities.length,meanDraftBrier:probabilities.length?sum(probabilities,'initialBrier')/probabilities.length:null,
      meanFinalBrier:probabilities.length?sum(probabilities,'finalBrier')/probabilities.length:null,
      meanImprovement:probabilities.length?sum(probabilities,'brierImprovement')/probabilities.length:null},
    limitation:'Paired, descriptive observation with a shared decision-time entry quote. This is NOT a randomized control, causal agent attribution or evidence of trading profits.'};
}
module.exports={prepare,score,missing,integrityHold,summarize};
