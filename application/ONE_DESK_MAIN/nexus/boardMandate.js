'use strict';
const fs = require('fs');
const path = require('path');
const research = require('./boardResearch');
const news = require('./meetingNews');
const localClock = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
});

function sydneyTime(now = Date.now()) {
  const parts = Object.fromEntries(localClock.formatToParts(now).map(part => [part.type, part.value]));
  return { day: parts.year + '-' + parts.month + '-' + parts.day, hour: Number(parts.hour) };
}

function noon(day) {
  const utc = Date.parse(day + 'T12:00:00Z');
  // Determine the offset at noon itself, including Sydney's DST transition days.
  for (const offset of [10, 11]) {
    const candidate = utc - offset * 3600000;
    const local = sydneyTime(candidate);
    if (local.day === day && local.hour === 12) return candidate;
  }
  throw Error('Could not resolve Sydney noon');
}

function nextNoon(now) {
  const day = sydneyTime(now).day;
  if (now < noon(day)) return noon(day);
  const tomorrow = new Date(Date.parse(day + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
  return noon(tomorrow);
}

function rankCandidates(decisions, now) {
  const eligible = decisions.filter(item => {
    const direction = ['LONG WATCHLIST', 'SHORT WATCHLIST'].includes(item.stance);
    const maxAge = item.assetClass === 'Crypto' ? 2 * 86400000 : 5 * 86400000;
    return direction && Number.isFinite(item.momentum) && Number.isFinite(item.rms) && item.rms > 0 &&
      Number.isFinite(item.observedAt) && item.observedAt <= now && now - item.observedAt <= maxAge;
  });
  return eligible.map(item => ({ ...item, rank: Math.abs(item.momentum) / item.rms }))
    .sort((a, b) => b.rank - a.rank || a.symbol.localeCompare(b.symbol));
}
function selectCandidate(decisions, now) { return rankCandidates(decisions, now)[0] || null; }

function create(getDesk, options = {}) {
  const file = options.file || path.join(__dirname, 'data', 'board-mandate.json');
  const stockResearch = options.stocks || research.stocks;
  const cryptoResearch = options.crypto || (() => research.crypto(getDesk));
  const headlines = options.news || news.create({ includeResearch: true });
  const agents = options.agents || require('./newsAgents').create();
  let saved = { version: 1, reports: [], dailyReviews: [], alerts: [] };
  if (fs.existsSync(file)) saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  let running = false;
  let timer = null;
  let failure = null;
  let retryAt = 0;
  const listeners = new Set();

  function save() {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file + '.tmp', JSON.stringify(saved, null, 2));
    fs.renameSync(file + '.tmp', file);
    for (const listener of listeners) listener();
  }

  function latest() { return saved.reports.at(-1) || null; }

  function alert(candidate, origin, now, report, sessionId = null) {
    const direction = candidate.stance.startsWith('LONG') ? 'LONG' : 'SHORT';
    const day = sydneyTime(now).day;
    const existing = saved.alerts.find(item => item.day === day && item.symbol === candidate.symbol &&
      item.direction === direction && !['withdrawn', 'expired'].includes(item.status));
    if (existing) {
      existing.origins = [...new Set([...existing.origins, origin])];
      existing.lastCheckedAt = now;
      if (sessionId && !existing.sessions.includes(sessionId)) existing.sessions.push(sessionId);
      return existing;
    }
    const item = {
      id: day + '-' + candidate.symbol + '-' + direction + '-' + now,
      day, symbol: candidate.symbol, assetClass: candidate.assetClass, direction,
      title: direction + ' ' + candidate.symbol + ' — human review requested',
      status: 'needs-review', createdAt: now, lastCheckedAt: now, expiresAt: nextNoon(noon(day)),
      origins: [origin], sessions: sessionId ? [sessionId] : [], reportId: report.id,
      rationale: candidate.reason, invalidation: candidate.invalidation,
      evidenceAt: candidate.observedAt, source: candidate.source, missing: candidate.missing,
      consensus: 'Passed board ballot on an Elon–Dalio proposal. Votes are rule-generated and share daily-price evidence.',
      requestedAction: 'Review the thesis, current executable prices, instrument availability and risk before deciding whether to place a trade manually.',
      execution: 'No order placed. Trading is OFF.',
      allocationPct: 0
    };
    saved.alerts.push(item);
    return item;
  }

  function evaluateDeadline(now) {
    const day = sydneyTime(now).day;
    if (now < noon(day)) return;
    const existing = saved.dailyReviews.find(review => review.day === day);
    const report = latest();
    if (!report || now - report.finishedAt > 90 * 60000) return;
    const approved = saved.alerts.find(item => item.day === day && ['needs-review','reviewed'].includes(item.status) && item.expiresAt > now);
    const candidate = approved && report.decisions.find(item => item.symbol === approved.symbol && item.stance === approved.direction + ' WATCHLIST');
    if (existing?.status === 'recommendation' && candidate) return;
    if (existing?.status === 'unresolved' && !candidate && existing.reportId === report.id) return;
    const review = {
      day, deadlineAt: noon(day), reviewedAt: now, reportId: report.id,
      late: now > noon(day) + 60000,
      status: candidate ? 'recommendation' : 'unresolved',
      result: candidate ? candidate.stance.replace(' WATCHLIST', '') + ' ' + candidate.symbol : 'No currently supported proposal has passed a board vote today.',
      reason: candidate ? candidate.reason : 'Awaiting a passed table vote on supported evidence. The unmet noon mandate remains visible; subsequent votes can resolve it late.'
    };
    if (candidate) review.alertId = approved.id;
    if (existing) Object.assign(existing, review);
    else saved.dailyReviews.push(review);
    save();
  }

  async function cycle(now = Date.now()) {
    if (running || now < retryAt) return;
    const slot = Math.floor(now / 3600000);
    if (latest()?.slot === slot) { evaluateDeadline(now); return; }
    running = true;
    failure = null;
    for (const listener of listeners) listener();
    try {
      const work = Promise.all([stockResearch(), cryptoResearch(), headlines.check(), agents.research()]);
      for (const listener of listeners) listener();
      const [stocks, crypto, feed, agentReports] = await work;
      const finishedAt = Date.now();
      const decisions = [...stocks, ...crypto];
      const rankedCandidates = rankCandidates(decisions, finishedAt);
      const candidate = rankedCandidates[0] || null;
      const articles = feed.dayItems || feed.items || [];
      const report = {
        id: 'research-' + slot, slot, startedAt: now, finishedAt,
        decisions, candidate, rankedCandidates, feeds: feed.feeds, articles, agents:agentReports,
        elon: {
          status: 'Completed rule-based research pass',
          topics: agentReports.find(agent=>agent.name==='Elon')?.articles||[],
          conclusion: candidate ? 'Support ' + candidate.stance.toLowerCase() + ' for ' + candidate.symbol + ' on measured price evidence. Business value and breakthrough impact remain unverified.' : 'No eligible directional candidate. Business and technology headlines require follow-up.'
        },
        dalio: {
          status: 'Completed rule-based research pass',
          topics: agentReports.find(agent=>agent.name==='Dalio')?.articles||[],
          conclusion: candidate ? 'Support the same conditional direction for ' + candidate.symbol + '. Financing conditions, country risk and portfolio concentration remain unresolved.' : 'No eligible directional candidate. Macro claims cannot replace missing price evidence.'
        },
        method: 'Select the strongest absolute 20-session return divided by daily return RMS among aligned price/50-session-average and momentum readings. This is a ranking rule, not a probability or expected return.',
        limitation: 'Publisher headlines are scanned and linked. Full-article verification, independent model reasoning and causal event-impact analysis are unavailable.'
      };
      saved.reports.push(report);
      for (const item of saved.alerts) {
        if (['withdrawn', 'expired'].includes(item.status)) continue;
        const updated = decisions.find(decision => decision.symbol === item.symbol);
        const supported = updated?.stance === item.direction + ' WATCHLIST';
        if (finishedAt >= item.expiresAt || !supported) {
          item.status = finishedAt >= item.expiresAt ? 'expired' : 'withdrawn';
          item.withdrawalReason = supported ? 'Recommendation validity window ended.' : 'The refreshed evidence no longer supports the recorded direction or is unavailable.';
        }
        item.lastCheckedAt = finishedAt;
      }
      save();
      evaluateDeadline(finishedAt);
    } catch (error) {
      failure = error.message;
      retryAt = Date.now() + 5 * 60000;
    } finally {
      running = false;
      for (const listener of listeners) listener();
    }
  }

  function recordVote(session, ballot) {
    if (ballot.status !== 'passed') return;
    const report = latest();
    if (!report || Date.now() - report.finishedAt > 90 * 60000) return;
    const candidate = report.decisions.find(decision => decision.symbol === ballot.candidate.symbol && decision.stance === ballot.candidate.stance) || (Number.isFinite(ballot.candidate.observedAt)&&Date.now()-ballot.candidate.observedAt<5*86400000&&/^https:\/\/(query1\.finance\.yahoo\.com|api\.exchange\.coinbase\.com)\//.test(ballot.candidate.source||'')?ballot.candidate:null);
    if (!candidate) return;
    const approved = alert(candidate, 'Passed table vote', Date.now(), report, session.id);
    approved.ballot = { id: ballot.id, yes: ballot.votes.filter(choice=>choice.yes).length, total: ballot.electorate.length, averageConfidence:ballot.averageConfidence, votes: ballot.votes };
    save();
    evaluateDeadline(Date.now());
    return approved.id;
  }

  function status(now = Date.now()) {
    const today = sydneyTime(now).day;
    const report = latest();
    return {
      running, failure, latest: report, agents:agents.status(), nextResearchAt: (Math.floor(now / 3600000) + 1) * 3600000,
      deadlineAt: noon(today), nextDeadlineAt: nextNoon(now), timeZone: 'Australia/Sydney',
      dailyReview: saved.dailyReviews.find(review => review.day === today) || null,
      alerts: saved.alerts.slice(-40).reverse().map(item => ({ ...item,
        status: item.expiresAt <= now && !['withdrawn', 'expired'].includes(item.status) ? 'expired' : item.status,
        evidenceStale: now - item.lastCheckedAt > 90 * 60000
      })),
      recentReports: saved.reports.slice(-24).reverse().map(item => ({ id: item.id, at: item.finishedAt, candidate: item.candidate?.symbol || null })),
      trading: 'OFF', modelConnection: 'Feed service; live AI status is reported separately by the board agents.'
    };
  }

  function acknowledge(id) {
    const item = saved.alerts.find(alert => alert.id === id);
    if (!item) return false;
    if (item.status === 'needs-review') { item.status = 'reviewed'; item.reviewedAt = Date.now(); save(); }
    return true;
  }

  function start() {
    if (timer) return;
    void cycle();
    timer = setInterval(() => void cycle(), 15000);
  }
  return { start, cycle, status, recordVote, acknowledge, subscribe: listener => listeners.add(listener) };
}
module.exports = { create, selectCandidate, rankCandidates, sydneyTime, noon, nextNoon };
