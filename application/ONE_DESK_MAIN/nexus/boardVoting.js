'use strict';
const profiles = require('./boardProfiles');
function build(current, report) {
  const candidates = (report?.rankedCandidates || []).filter(candidate =>
    current.decisions.some(decision => decision.symbol === candidate.symbol && decision.stance === candidate.stance)
  ).slice(0, 5);
  const lines = [], ballots = [];
  for (const [index, candidate] of candidates.entries()) {
    const direction = candidate.stance.startsWith('LONG') ? 'LONG' : 'SHORT';
    const topic = 'Vote ' + (index + 1) + ' · ' + direction + ' ' + candidate.symbol;
    const id = current.id + '-vote-' + candidate.symbol;
    ballots.push({ id, topic, candidate, direction, offsetMs:index*60000, votes: [], status: 'pending', requiredYes: 8, electorate: profiles.map(person => person.name), reportId: report.id });
    const base = index * 60000;
    lines.push({ speaker: 'Elon', to: 'Board', topic, text: 'I propose ' + direction.toLowerCase() + ' ' + candidate.symbol + ' for human review. ' + candidate.reason + ' This vote authorises a recommendation, with trading still off.', kind: 'vote-open', ballotId: id, offsetMs: base, sources: [{ title: candidate.symbol + ' evidence', url: candidate.source }] });
    lines.push({ speaker: 'Dalio', to: 'Board', topic, text: 'I second this conditional direction. ' + candidate.invalidation + ' The financing, valuation and portfolio gaps stay attached to the recommendation.', offsetMs: base + 4000, sources: [] });
    for (const [number, person] of profiles.entries()) {
      const choice = {name:person.name,yes:null,reason:'Awaiting actual individual AI vote'};
      lines.push({ speaker: person.name, to: 'Bobby', topic, text: (choice.yes ? 'YES. ' : 'NO. ') + choice.reason, kind: 'vote-cast', ballotId: id, choice, offsetMs: base + 8000 + number * 2800, sources: [] });
    }
    lines.push({ speaker: 'Bobby', to: 'Board', topic, kind: 'vote-result', ballotId: id, text: '', offsetMs: base + 55000, sources: [] });
  }
  if (!lines.length) lines.push({ speaker: 'Bobby', to: 'Board', topic: 'Voting — no supported proposal', text: 'No fresh hourly candidate matches the evidence discussed in this session. No long or short proposal goes to a vote. Record the unresolved research mandate.', offsetMs: 0, sources: [] });
  return { lines, ballots, decisions: [], summary: 'Voting results are recorded below. Only passed proposals request human review; trading remains off.', capturedAt: Date.now() };
}
module.exports = { build };
