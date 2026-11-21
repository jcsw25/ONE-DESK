'use strict';

// Prospective, observational evaluation only; never submits or simulates an order.
// Scores are descriptive, not trading returns, calibrated alpha or agent attribution.
const MS_DAY = 86_400_000;
const MAX_OBSERVATION_DELAY = 72 * 3_600_000;
const MAX_QUOTE_AGE = 120_000;

function validQuote(metric, at) {
  return Boolean(metric && metric.status === 'sourced' && metric.name === 'price' &&
    typeof metric.id === 'string' && metric.id.length > 0 &&
    typeof metric.sourceId === 'string' && metric.sourceId.length > 0 &&
    typeof metric.unit === 'string' && metric.unit.length > 0 &&
    Number.isFinite(metric.value) && metric.value > 0 &&
    Number.isFinite(metric.observedAt) && metric.observedAt <= at &&
    Number.isFinite(metric.fetchedAt) && metric.fetchedAt <= at &&
    metric.fetchedAt >= metric.observedAt &&
    at - metric.observedAt >= 0 && at - metric.observedAt <= MAX_QUOTE_AGE);
}

function initialise(card, at, evidence) {
  const dueAt = at + card.horizonDays * MS_DAY;
  const direction = card.action === 'buy' ? 'up' : card.action === 'sell' ? 'down' : null;
  const probabilityUpPct = Number.isFinite(card.probabilityUpPct) ? card.probabilityUpPct : null;
  const base = {schemaVersion:1,createdAt:at,dueAt,horizonDays:card.horizonDays,
    action:card.action,direction,probabilityUpPct,
    forecastMeaning:'Optional explicit probability that the ending sourced quote is strictly above the starting quote. Subjective confidence is NOT a forecast probability.',
    baseline:'Unconditional 50% probability benchmark; NOT a trading strategy or evidence of alpha.',
    orderPlaced:false};
  if (!direction && probabilityUpPct === null) return {...base,status:'unscorable',reason:'No directional or probabilistic price forecast was issued.'};
  const quote = evidence.find(m => validQuote(m,at));
  if (!quote) return {...base,status:'unscorable',reason:'No cited fresh, source-backed price quote at Owner decision time.'};
  return {...base,status:'pending',reference:{price:quote.value,currency:quote.unit,
    evidenceId:quote.id,sourceId:quote.sourceId,observedAt:quote.observedAt},outcome:null};
}

function evaluate(record, quote, at) {
  if (!record || record.status !== 'pending' || at < record.dueAt || !validQuote(quote,at)) return null;
  // One specific forward horizon: do not backfill a convenient earlier or much later price.
  if (quote.observedAt < record.dueAt || quote.observedAt > record.dueAt + MAX_OBSERVATION_DELAY) return null;
  if (quote.unit !== record.reference.currency || quote.observedAt <= record.reference.observedAt) return null;
  const changePct = (quote.value / record.reference.price - 1) * 100;
  const result = changePct > 0 ? 'up' : changePct < 0 ? 'down' : 'flat';
  const probability = record.probabilityUpPct === null ? null : record.probabilityUpPct / 100;
  const brier = probability === null ? null : (probability - Number(result === 'up')) ** 2;
  return {...record,status:'evaluated',outcome:{observedAt:quote.observedAt,recordedAt:at,
    endPrice:quote.value,sourceId:quote.sourceId,evidenceId:quote.id,
    changePct,result,correctDirection:record.direction ? record.direction === result : null,
    brierScore:brier,baselineBrierScore:brier === null ? null : 0.25,
    scoreMeaning:'Observed quote change only; not simulated execution, net trading return, or proof of investment edge.'}};
}

function expire(record, at) {
  if (!record || record.status !== 'pending' || at <= record.dueAt + MAX_OBSERVATION_DELAY) return null;
  return {...record,status:'missing_outcome',reason:'No valid same-currency sourced quote was captured within the 72-hour observation window.',closedAt:at};
}

function summarize(cards) {
  const active = cards.filter(c => c.benchmark?.status === 'evaluated');
  const directional = active.filter(c => c.benchmark.outcome.correctDirection !== null);
  const probabilistic = active.filter(c => c.benchmark.outcome.brierScore !== null);
  const sum = (items, field) => items.reduce((total, c) => total + c.benchmark.outcome[field], 0);
  const correct = directional.filter(c => c.benchmark.outcome.correctDirection).length;
  return {
    evaluated:active.length,
    pending:cards.filter(c => c.benchmark?.status === 'pending').length,
    unscorable:cards.filter(c => c.benchmark?.status === 'unscorable').length,
    missingOutcome:cards.filter(c => c.benchmark?.status === 'missing_outcome').length,
    directional:{n:directional.length,correct,hitRate:directional.length ? correct/directional.length : null},
    probability:{n:probabilistic.length,meanBrier:probabilistic.length ? sum(probabilistic,'brierScore')/probabilistic.length : null,
      naive50MeanBrier:probabilistic.length ? 0.25 : null},
    limitation:'Descriptive observations only. No agent causality, no net returns, no demonstrated investment edge. Small samples are inconclusive.'
  };
}

module.exports={initialise,evaluate,expire,summarize,validQuote,MAX_OBSERVATION_DELAY};
